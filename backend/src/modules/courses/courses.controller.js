import { query } from '../../config/db.js';
import { sendSuccess, sendError } from '../../utils/response.js';

// Helper to auto-generate a URL-friendly slug from the course title
const toSlug = (text) =>
  text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);

// Public / Authenticated: List courses (Learners/Instructors see active only)
export const listCourses = async (req, res, next) => {
  try {
    const { is_active, vehicle_category, search } = req.query;
    const isAdminOrStaff = ['Admin', 'Staff'].includes(req.user?.role);

    const conditions = [];
    const values = [];

    if (!isAdminOrStaff) {
      conditions.push('is_active = TRUE');
    } else if (is_active !== undefined && is_active !== '') {
      values.push(is_active === 'true');
      conditions.push(`is_active = $${values.length}`);
    }

    if (vehicle_category && vehicle_category.trim()) {
      values.push(vehicle_category.trim());
      conditions.push(`LOWER(vehicle_category::text) = LOWER($${values.length})`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(
        `(title ILIKE $${values.length} OR description ILIKE $${values.length} OR slug ILIKE $${values.length})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT id, title, slug, description, vehicle_category, theory_hours, practical_hours, total_sessions, fee, is_active, created_at
       FROM courses
       ${whereClause}
       ORDER BY created_at DESC`,
      values
    );

    return sendSuccess(res, 200, 'Courses fetched successfully.', {
      count: result.rows.length,
      courses: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// Get single course by ID
export const getCourseById = async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return sendError(res, 400, 'Invalid course ID.');
    }

    const result = await query(
      `SELECT id, title, slug, description, vehicle_category, theory_hours, practical_hours, total_sessions, fee, is_active, created_at
       FROM courses
       WHERE id = $1`,
      [courseId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Course not found.');
    }

    return sendSuccess(res, 200, 'Course fetched successfully.', {
      course: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Admin only: Create a new course
export const createCourse = async (req, res, next) => {
  try {
    const {
      title,
      slug,
      description,
      vehicle_category,
      theory_hours,
      practical_hours,
      total_sessions,
      fee,
    } = req.body;

    if (!title || !title.trim()) {
      return sendError(res, 400, 'Course title is required.');
    }
    if (!vehicle_category || !vehicle_category.trim()) {
      return sendError(res, 400, 'Vehicle category is required.');
    }
    if (fee === undefined || fee === null || Number(fee) < 0 || Number.isNaN(Number(fee))) {
      return sendError(res, 400, 'Please enter a valid course fee.');
    }
    if (!total_sessions || Number(total_sessions) <= 0) {
      return sendError(res, 400, 'Total sessions must be greater than 0.');
    }

    const finalSlug = slug?.trim() ? toSlug(slug) : toSlug(title);

    const existing = await query(
      `SELECT id FROM courses WHERE LOWER(title) = LOWER($1) OR LOWER(slug) = LOWER($2)`,
      [title.trim(), finalSlug]
    );
    if (existing.rows.length > 0) {
      return sendError(res, 409, 'A course with this title or slug already exists.');
    }

    const result = await query(
      `INSERT INTO courses (
         title, slug, description, vehicle_category, theory_hours, practical_hours, total_sessions, fee, is_active
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
       RETURNING id, title, slug, description, vehicle_category, theory_hours, practical_hours, total_sessions, fee, is_active, created_at`,
      [
        title.trim(),
        finalSlug,
        description?.trim() || null,
        vehicle_category.trim(),
        theory_hours !== undefined ? Number(theory_hours) : 0,
        practical_hours !== undefined ? Number(practical_hours) : 0,
        Number(total_sessions),
        Number(fee),
      ]
    );

    return sendSuccess(res, 201, 'Course created successfully.', {
      course: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Admin only: Update course details
export const updateCourse = async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return sendError(res, 400, 'Invalid course ID.');
    }

    const {
      title,
      slug,
      description,
      vehicle_category,
      theory_hours,
      practical_hours,
      total_sessions,
      fee,
    } = req.body;

    if (fee !== undefined && (Number(fee) < 0 || Number.isNaN(Number(fee)))) {
      return sendError(res, 400, 'Course fee must be a valid non-negative number.');
    }
    if (total_sessions !== undefined && Number(total_sessions) <= 0) {
      return sendError(res, 400, 'Total sessions must be greater than 0.');
    }

    const finalSlug = slug !== undefined ? toSlug(slug) : null;

    const result = await query(
      `UPDATE courses
       SET title = COALESCE($1, title),
           slug = COALESCE($2, slug),
           description = COALESCE($3, description),
           vehicle_category = COALESCE($4, vehicle_category),
           theory_hours = COALESCE($5, theory_hours),
           practical_hours = COALESCE($6, practical_hours),
           total_sessions = COALESCE($7, total_sessions),
           fee = COALESCE($8, fee)
       WHERE id = $9
       RETURNING id, title, slug, description, vehicle_category, theory_hours, practical_hours, total_sessions, fee, is_active, created_at`,
      [
        title?.trim() || null,
        finalSlug,
        description !== undefined ? description?.trim() || null : null,
        vehicle_category?.trim() || null,
        theory_hours !== undefined ? Number(theory_hours) : null,
        practical_hours !== undefined ? Number(practical_hours) : null,
        total_sessions !== undefined ? Number(total_sessions) : null,
        fee !== undefined ? Number(fee) : null,
        courseId,
      ]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Course not found.');
    }

    return sendSuccess(res, 200, 'Course updated successfully.', {
      course: result.rows[0],
    });
  } catch (err) {
    if (err.code === '23505') {
      return sendError(res, 409, 'Another course with this title or slug already exists.');
    }
    next(err);
  }
};

// Admin only: Activate / Deactivate course
export const toggleCourseStatus = async (req, res, next) => {
  try {
    const courseId = Number(req.params.id);
    const { is_active } = req.body;

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return sendError(res, 400, 'Invalid course ID.');
    }
    if (typeof is_active !== 'boolean') {
      return sendError(res, 400, 'is_active must be true or false.');
    }

    const result = await query(
      `UPDATE courses
       SET is_active = $1
       WHERE id = $2
       RETURNING id, title, slug, vehicle_category, fee, is_active`,
      [is_active, courseId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Course not found.');
    }

    return sendSuccess(
      res,
      200,
      `Course ${is_active ? 'activated' : 'deactivated'} successfully.`,
      { course: result.rows[0] }
    );
  } catch (err) {
    next(err);
  }
};