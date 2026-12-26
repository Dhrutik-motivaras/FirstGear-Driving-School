import { pool, query } from '../../config/db.js';
import { hashPassword, comparePassword } from '../../utils/hash.js';
import { signToken } from '../../utils/jwt.js';
import { generateOtp, getOtpExpiry, normalizeIndianPhone } from '../../utils/otp.js';
import { sendOtpSms } from '../../utils/smsSender.js';
import { sendSuccess, sendError } from '../../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const issueOtpForUser = async (userId, phone) => {
  // Invalidate any previous unused OTPs for this user
  await query(
    'UPDATE otp_verifications SET used = TRUE WHERE user_id = $1 AND used = FALSE',
    [userId]
  );

  const otp = generateOtp();
  const otpHash = await hashPassword(otp);
  const expiresAt = getOtpExpiry(10);

  await query(
    `INSERT INTO otp_verifications (user_id, otp_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, otpHash, expiresAt]
  );

  await sendOtpSms(phone, otp);
};

export const registerLearner = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const {
      full_name,
      email,
      phone,
      password,
      course_slug,       // e.g. 'two-wheeler', 'car-learner', 'car-licence', 'refresher'
      transmission,      // 'manual' | 'automatic'
      preferred_time,    // e.g. '06:00-09:00'
      pickup_address,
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
    if (!password || password.length < 6) {
      return sendError(res, 400, 'Password must be at least 6 characters long.');
    }
    if (!course_slug) {
      return sendError(res, 400, 'Please select a course.');
    }
    if (!preferred_time) {
      return sendError(res, 400, 'Please select your preferred time slot.');
    }
    if (!pickup_address || !pickup_address.trim()) {
      return sendError(res, 400, 'Pickup address is required.');
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Start transaction
    await client.query('BEGIN');

    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [normalizedEmail]
    );
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return sendError(res, 409, 'An account with this email already exists. Please log in instead.');
    }

    // 3. Look up selected course by slug
    const courseRes = await client.query(
      'SELECT id, title FROM courses WHERE slug = $1 AND is_active = TRUE',
      [course_slug]
    );
    if (courseRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return sendError(res, 400, 'Selected course is invalid or unavailable.');
    }
    const course = courseRes.rows[0];

    // 4. Create Learner user (unverified until OTP step)
    const passwordHash = await hashPassword(password);
    const userRes = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
       VALUES ($1, $2, $3, $4, 'Learner', FALSE)
       RETURNING id, full_name, email, phone, role, is_active, is_verified, created_at`,
      [full_name.trim(), normalizedEmail, normalizedPhone, passwordHash]
    );
    const user = userRes.rows[0];

    // 5. Create Pending enrollment linked to the user & course
    const enrollmentRes = await client.query(
      `INSERT INTO enrollments (learner_id, course_id, status, transmission, preferred_time, pickup_address)
       VALUES ($1, $2, 'Pending', $3, $4, $5)
       RETURNING id, course_id, status, transmission, preferred_time, pickup_address, applied_at`,
      [
        user.id,
        course.id,
        ['manual', 'automatic'].includes(transmission) ? transmission : 'manual',
        preferred_time,
        pickup_address.trim(),
      ]
    );

    // 6. Generate & store OTP in same transaction
    const otp = generateOtp();
    const otpHash = await hashPassword(otp);
    const expiresAt = getOtpExpiry(10);

    await client.query(
      `INSERT INTO otp_verifications (user_id, otp_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, otpHash, expiresAt]
    );

    await client.query('COMMIT');

    // 7. Print OTP in console (after commit so we never send OTP for a rolled-back user)
    await sendOtpSms(normalizedPhone, otp);

    return sendSuccess(
      res,
      201,
      'Account created! Enter the 6-digit OTP printed in the server console to verify.',
      {
        user,
        enrollment: { ...enrollmentRes.rows[0], course_title: course.title },
        requires_verification: true,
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
      `SELECT id, full_name, email, phone, role, is_active, is_verified, created_at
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
       RETURNING id, full_name, email, phone, role, is_active, is_verified, created_at`,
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

    await issueOtpForUser(user.id, normalizedPhone);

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
      `SELECT id, full_name, email, phone, role, is_active, is_verified, password_hash, created_at
       FROM users
       WHERE phone = $1`,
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