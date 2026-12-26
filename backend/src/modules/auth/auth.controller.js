import { pool, query } from '../../config/db.js';
import { hashPassword, comparePassword } from '../../utils/hash.js';
import { signToken } from '../../utils/jwt.js';
import { generateOtp, getOtpExpiry, normalizeIndianPhone } from '../../utils/otp.js';
import { sendOtpSms } from '../../utils/smsSender.js';
import { sendSuccess, sendError } from '../../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const issueOtpForUser = async (userId, phone, dbClient = null) => {
  const exec = dbClient ? (text, params) => dbClient.query(text, params) : query;

  // Invalidate any previous unused OTPs for this user
  await exec(
    'UPDATE otp_verifications SET used = TRUE WHERE user_id = $1 AND used = FALSE',
    [userId]
  );

  const otp = generateOtp();
  const otpHash = await hashPassword(otp);
  const expiresAt = getOtpExpiry(10);

  await exec(
    `INSERT INTO otp_verifications (user_id, otp_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, otpHash, expiresAt]
  );

  return otp;
};

// Helper to calculate exact age from YYYY-MM-DD
const calculateAge = (dobString) => {
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

export const registerLearner = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const {
      full_name,
      email,
      phone,
      date_of_birth,
      password,
    } = req.body;

    // 1. Validate required fields
    if (!full_name || !full_name.trim()) {
      return sendError(res, 400, 'Full name is required.');
    }
    if (!email || !EMAIL_REGEX.test(email.trim())) {
      return sendError(res, 400, 'Please enter a valid email address.');
    }
    const normalizedPhone = normalizeIndianPhone(phone);
    if (!normalizedPhone) {
      return sendError(res, 400, 'Please enter a valid 10-digit Indian mobile number.');
    }
    if (!date_of_birth) {
      return sendError(res, 400, 'Date of birth is required.');
    }
    const age = calculateAge(date_of_birth);
    if (age === null || age < 16 || age > 100) {
      return sendError(
        res,
        400,
        'You must be at least 16 years old to register (16+ for gearless two-wheelers, 18+ for cars/geared vehicles).'
      );
    }
    if (!password || password.length < 6) {
      return sendError(res, 400, 'Password must be at least 6 characters long.');
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Start transaction
    await client.query('BEGIN');

    // Check BOTH email and phone for duplicates
    const existingRes = await client.query(
      `SELECT id, email, phone, is_verified
       FROM users
       WHERE email = $1 OR phone = $2`,
      [normalizedEmail, normalizedPhone]
    );

    const existingUsers = existingRes.rows;

    // Block if ANY matching account is already verified
    const verifiedMatch = existingUsers.find((u) => u.is_verified);
    if (verifiedMatch) {
      await client.query('ROLLBACK');
      if (verifiedMatch.phone === normalizedPhone) {
        return sendError(res, 409, 'An account with this mobile number already exists. Please log in instead.');
      }
      return sendError(res, 409, 'An account with this email already exists. Please log in instead.');
    }

    // Block if email belongs to one unverified user and phone belongs to a DIFFERENT unverified user
    if (existingUsers.length > 1) {
      await client.query('ROLLBACK');
      return sendError(
        res,
        409,
        'The email and mobile number are associated with different pending registrations. Please use matching details.'
      );
    }

    const passwordHash = await hashPassword(password);
    let user;

    if (existingUsers.length === 1) {
      // Resume abandoned unverified registration by updating details & re-issuing OTP
      const unverifiedUser = existingUsers[0];
      const updatedRes = await client.query(
        `UPDATE users
         SET full_name = $1,
             email = $2,
             phone = $3,
             date_of_birth = $4,
             password_hash = $5,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6
         RETURNING id, full_name, email, phone, date_of_birth, role, is_active, is_verified, created_at`,
        [
          full_name.trim(),
          normalizedEmail,
          normalizedPhone,
          date_of_birth,
          passwordHash,
          unverifiedUser.id,
        ]
      );
      user = updatedRes.rows[0];
    } else {
      // Brand new Learner user (unverified until OTP step)
      const userRes = await client.query(
        `INSERT INTO users (full_name, email, phone, date_of_birth, password_hash, role, is_verified)
         VALUES ($1, $2, $3, $4, $5, 'Learner', FALSE)
         RETURNING id, full_name, email, phone, date_of_birth, role, is_active, is_verified, created_at`,
        [full_name.trim(), normalizedEmail, normalizedPhone, date_of_birth, passwordHash]
      );
      user = userRes.rows[0];
    }

    // 3. Invalidate old OTPs (if any) & generate a fresh OTP in the same transaction
    const otp = await issueOtpForUser(user.id, normalizedPhone, client);

    await client.query('COMMIT');

    // 4. Send/print OTP only after transaction commits
    await sendOtpSms(normalizedPhone, otp);

    return sendSuccess(
      res,
      existingUsers.length === 1 ? 200 : 201,
      existingUsers.length === 1
        ? 'Pending registration found. A fresh 6-digit OTP has been sent to verify your account.'
        : 'Enter the 6-digit OTP to verify.',
      {
        user,
        requires_verification: true,
        resumed: existingUsers.length === 1,
      }
    );
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    const normalizedPhone = normalizeIndianPhone(phone);

    if (!normalizedPhone) {
      return sendError(res, 400, 'Please enter a valid mobile number.');
    }
    if (!otp || String(otp).trim().length !== 6) {
      return sendError(res, 400, 'Please enter the 6-digit OTP.');
    }

    const userResult = await query(
      `SELECT id, full_name, email, phone, date_of_birth, role, is_active, is_verified, created_at
       FROM users
       WHERE phone = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [normalizedPhone]
    );

    if (userResult.rows.length === 0) {
      return sendError(res, 404, 'No account found with this mobile number.');
    }

    const user = userResult.rows[0];
    if (user.is_verified) {
      const token = signToken(user);
      return sendSuccess(res, 200, 'Account is already verified.', { token, user });
    }

    const otpResult = await query(
      `SELECT id, otp_hash, expires_at
       FROM otp_verifications
       WHERE user_id = $1 AND used = FALSE
       ORDER BY created_at DESC
       LIMIT 1`,
      [user.id]
    );

    if (otpResult.rows.length === 0) {
      return sendError(res, 400, 'No active OTP found. Please request a new OTP.');
    }

    const record = otpResult.rows[0];
    if (new Date() > new Date(record.expires_at)) {
      await query('UPDATE otp_verifications SET used = TRUE WHERE id = $1', [record.id]);
      return sendError(res, 400, 'OTP has expired. Please request a new one.');
    }

    const isMatch = await comparePassword(String(otp).trim(), record.otp_hash);
    if (!isMatch) {
      return sendError(res, 400, 'Invalid OTP. Please check the code and try again.');
    }

    await query('UPDATE otp_verifications SET used = TRUE WHERE id = $1', [record.id]);
    const updatedUser = await query(
      `UPDATE users
       SET is_verified = TRUE, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, full_name, email, phone, date_of_birth, role, is_active, is_verified, created_at`,
      [user.id]
    );

    const verifiedUser = updatedUser.rows[0];
    const token = signToken(verifiedUser);

    return sendSuccess(res, 200, 'Mobile number verified successfully!', {
      token,
      user: verifiedUser,
    });
  } catch (err) {
    next(err);
  }
};

export const resendOtp = async (req, res, next) => {
  try {
    const { phone } = req.body;
    const normalizedPhone = normalizeIndianPhone(phone);

    if (!normalizedPhone) {
      return sendError(res, 400, 'Please enter a valid mobile number.');
    }

    const userResult = await query(
      `SELECT id, phone, is_verified
       FROM users
       WHERE phone = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [normalizedPhone]
    );

    if (userResult.rows.length === 0) {
      return sendError(res, 404, 'No account found with this mobile number.');
    }

    const user = userResult.rows[0];
    if (user.is_verified) {
      return sendError(res, 400, 'This account is already verified. Please log in.');
    }

    // 60-second cooldown check
    const recentOtp = await query(
      `SELECT created_at
       FROM otp_verifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [user.id]
    );

    if (recentOtp.rows.length > 0) {
      const elapsedMs = Date.now() - new Date(recentOtp.rows[0].created_at).getTime();
      if (elapsedMs < 60 * 1000) {
        const waitSec = Math.ceil((60 * 1000 - elapsedMs) / 1000);
        return sendError(res, 429, `Please wait ${waitSec} seconds before requesting a new OTP.`);
      }
    }

    const otp = await issueOtpForUser(user.id, normalizedPhone);
    await sendOtpSms(normalizedPhone, otp);

    return sendSuccess(res, 200, 'A new OTP has been printed in the server console.');
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return sendError(res, 400, 'Please enter both mobile number and password.');
    }

    const normalizedPhone = normalizeIndianPhone(phone);
    if (!normalizedPhone) {
      return sendError(res, 400, 'Please enter a valid 10-digit Indian mobile number.');
    }

    const result = await query(
      `SELECT id, full_name, email, phone, date_of_birth, role, is_active, is_verified, password_hash, created_at
       FROM users
       WHERE phone = $1
       ORDER BY is_verified DESC, created_at DESC
       LIMIT 1`,
      [normalizedPhone]
    );

    if (result.rows.length === 0) {
      return sendError(res, 401, 'Invalid mobile number or password.');
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return sendError(res, 403, 'Your account has been deactivated. Please contact the driving school office.');
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      return sendError(res, 401, 'Invalid mobile number or password.');
    }

    if (!user.is_verified) {
      return sendError(res, 403, 'Please verify your mobile number using the OTP first.', {
        requires_verification: true,
        phone: user.phone,
      });
    }

    const { password_hash, ...safeUser } = user;
    const token = signToken(safeUser);

    return sendSuccess(res, 200, `Welcome back, ${safeUser.full_name}!`, {
      token,
      user: safeUser,
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  return sendSuccess(res, 200, 'User profile fetched.', { user: req.user });
};

export const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return sendError(res, 400, 'Please enter both your current and new password.');
    }
    if (new_password.length < 6) {
      return sendError(res, 400, 'New password must be at least 6 characters long.');
    }
    if (current_password === new_password) {
      return sendError(res, 400, 'New password must be different from your current password.');
    }

    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const isMatch = await comparePassword(current_password, result.rows[0].password_hash);

    if (!isMatch) {
      return sendError(res, 400, 'Your current password is incorrect.');
    }

    const newHash = await hashPassword(new_password);
    await query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newHash, req.user.id]
    );

    return sendSuccess(res, 200, 'Password updated successfully.');
  } catch (err) {
    next(err);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { phone } = req.body;
    const normalizedPhone = normalizeIndianPhone(phone);

    if (!normalizedPhone) {
      return sendError(res, 400, 'Please enter a valid 10-digit Indian mobile number.');
    }

    const userResult = await query(
      `SELECT id, phone, is_active
       FROM users
       WHERE phone = $1
       ORDER BY is_verified DESC, created_at DESC
       LIMIT 1`,
      [normalizedPhone]
    );

    if (userResult.rows.length === 0) {
      return sendError(res, 404, 'No account found with this mobile number.');
    }

    const user = userResult.rows[0];
    if (!user.is_active) {
      return sendError(res, 403, 'Your account has been deactivated. Please contact the driving school office.');
    }

    // Same 60-second cooldown check as resendOtp
    const recentOtp = await query(
      `SELECT created_at
       FROM otp_verifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [user.id]
    );

    if (recentOtp.rows.length > 0) {
      const elapsedMs = Date.now() - new Date(recentOtp.rows[0].created_at).getTime();
      if (elapsedMs < 60 * 1000) {
        const waitSec = Math.ceil((60 * 1000 - elapsedMs) / 1000);
        return sendError(res, 429, `Please wait ${waitSec} seconds before requesting a new OTP.`);
      }
    }

    const otp = await issueOtpForUser(user.id, normalizedPhone);
    await sendOtpSms(normalizedPhone, otp);

    return sendSuccess(
      res,
      200,
      'A 6-digit password reset OTP has been printed in the server console.',
      { phone: normalizedPhone }
    );
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { phone, otp, new_password } = req.body;
    const normalizedPhone = normalizeIndianPhone(phone);

    if (!normalizedPhone) {
      return sendError(res, 400, 'Please enter a valid mobile number.');
    }
    if (!otp || String(otp).trim().length !== 6) {
      return sendError(res, 400, 'Please enter the 6-digit OTP.');
    }
    if (!new_password || new_password.length < 6) {
      return sendError(res, 400, 'New password must be at least 6 characters long.');
    }

    const userResult = await query(
      `SELECT id, password_hash
       FROM users
       WHERE phone = $1
       ORDER BY is_verified DESC, created_at DESC
       LIMIT 1`,
      [normalizedPhone]
    );

    if (userResult.rows.length === 0) {
      return sendError(res, 404, 'No account found with this mobile number.');
    }

    const user = userResult.rows[0];

    const otpResult = await query(
      `SELECT id, otp_hash, expires_at
       FROM otp_verifications
       WHERE user_id = $1 AND used = FALSE
       ORDER BY created_at DESC
       LIMIT 1`,
      [user.id]
    );

    if (otpResult.rows.length === 0) {
      return sendError(res, 400, 'No active OTP found. Please request a new OTP.');
    }

    const record = otpResult.rows[0];
    if (new Date() > new Date(record.expires_at)) {
      await query('UPDATE otp_verifications SET used = TRUE WHERE id = $1', [record.id]);
      return sendError(res, 400, 'OTP has expired. Please request a new one.');
    }

    const isOtpMatch = await comparePassword(String(otp).trim(), record.otp_hash);
    if (!isOtpMatch) {
      return sendError(res, 400, 'Invalid OTP. Please check the code and try again.');
    }

    const isSamePassword = await comparePassword(new_password, user.password_hash);
    if (isSamePassword) {
      return sendError(res, 400, 'New password must be different from your current password.');
    }

    const newHash = await hashPassword(new_password);

    await query('UPDATE otp_verifications SET used = TRUE WHERE id = $1', [record.id]);
    await query(
      `UPDATE users
       SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [newHash, user.id]
    );

    return sendSuccess(res, 200, 'Password reset successfully! You can now log in.');
  } catch (err) {
    next(err);
  }
};