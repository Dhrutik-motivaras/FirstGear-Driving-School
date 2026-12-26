import { query } from '../../config/db.js';
import { hashPassword } from '../../utils/hash.js';
import { sendSuccess, sendError } from '../../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = ['Admin', 'Staff', 'Instructor', 'Learner'];

export const createStaffOrInstructor = async (req, res, next) => {
  try {
    const { full_name, email, phone, password, role } = req.body;

    if (!full_name || !full_name.trim()) {
      return sendError(res, 400, 'Full name is required.');
    }
    if (!email || !EMAIL_REGEX.test(email.trim())) {
      return sendError(res, 400, 'Please enter a valid email address.');
    }
    if (!password || password.length < 6) {
      return sendError(res, 400, 'Temporary password must be at least 6 characters long.');
    }
    if (!['Staff', 'Instructor'].includes(role)) {
      return sendError(res, 400, 'Role must be either Staff or Instructor.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return sendError(res, 409, 'An account with this email already exists.');
    }

    const passwordHash = await hashPassword(password);
    const result = await query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
      VALUES ($1, $2, $3, $4, $5, TRUE)
      RETURNING id, full_name, email, phone, role, is_active, is_verified, created_at`,
      [full_name.trim(), normalizedEmail, phone?.trim() || null, passwordHash, role]
    );

    return sendSuccess(res, 201, `${role} account created successfully.`, {
      user: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const createWalkInLearner = async (req, res, next) => {
  try {
    const { full_name, email, phone, password } = req.body;

    if (!full_name || !full_name.trim()) {
      return sendError(res, 400, 'Learner full name is required.');
    }
    if (!email || !EMAIL_REGEX.test(email.trim())) {
      return sendError(res, 400, 'Please enter a valid email address.');
    }
    if (!password || password.length < 6) {
      return sendError(res, 400, 'Temporary password must be at least 6 characters long.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return sendError(res, 409, 'An account with this email already exists.');
    }

    const passwordHash = await hashPassword(password);
    const result = await query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
      VALUES ($1, $2, $3, $4, 'Learner', TRUE)
      RETURNING id, full_name, email, phone, role, is_active, is_verified, created_at`,
      [full_name.trim(), normalizedEmail, phone?.trim() || null, passwordHash]
    );

    return sendSuccess(res, 201, 'Learner account created successfully.', {
      user: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const listUsers = async (req, res, next) => {
  try {
    const { role } = req.query;

    if (role && !VALID_ROLES.includes(role)) {
      return sendError(res, 400, 'Invalid role filter. Use Admin, Staff, Instructor, or Learner.');
    }

    const params = [];
    let sql = `SELECT id, full_name, email, phone, role, is_active, created_at FROM users`;

    if (role) {
      params.push(role);
      sql += ` WHERE role = $1`;
    }

    sql += ` ORDER BY created_at DESC`;
    const result = await query(sql, params);

    return sendSuccess(res, 200, 'Users fetched successfully.', { users: result.rows });
  } catch (err) {
    next(err);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const { is_active } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return sendError(res, 400, 'Invalid user ID.');
    }
    if (typeof is_active !== 'boolean') {
      return sendError(res, 400, 'is_active must be true or false.');
    }
    if (userId === req.user.id && !is_active) {
      return sendError(res, 400, 'You cannot deactivate your own Admin account.');
    }

    const result = await query(
      `UPDATE users
       SET is_active = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, full_name, email, phone, role, is_active`,
      [is_active, userId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'User not found.');
    }

    const statusText = is_active ? 'activated' : 'deactivated';
    return sendSuccess(res, 200, `User account ${statusText} successfully.`, {
      user: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};