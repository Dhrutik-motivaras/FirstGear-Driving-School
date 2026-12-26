import { query } from '../../config/db.js';
import { sendSuccess, sendError } from '../../utils/response.js';

const VALID_STATUSES = ['Pending', 'Approved', 'Rejected', 'Completed', 'Cancelled'];

// List enrollments (Admin/Staff see all; Learner sees only their own)
export const listEnrollments = async (req, res, next) => {
  try {
    const { status, course_id, search } = req.query;
    const isAdminOrStaff = ['Admin', 'Staff'].includes(req.user?.role);

    const conditions = [];
    const values = [];

    if (!isAdminOrStaff) {
      values.push(req.user.id);
      conditions.push(`e.learner_id = $${values.length}`);
    }

    if (status && status.trim()) {
      values.push(status.trim());
      conditions.push(`LOWER(e.status::text) = LOWER($${values.length})`);
    }

    if (course_id && Number.isInteger(Number(course_id))) {
      values.push(Number(course_id));
      conditions.push(`e.course_id = $${values.length}`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(
        `(l.full_name ILIKE $${values.length} OR l.phone ILIKE $${values.length} OR c.title ILIKE $${values.length})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT e.id,
              e.learner_id,
              l.full_name AS learner_name,
              l.phone AS learner_phone,
              e.course_id,
              c.title AS course_title,
              c.vehicle_category,
              c.fee AS course_fee,
              e.status,
              e.approved_by,
              a.full_name AS approved_by_name,
              e.transmission,
              e.preferred_time,
              e.pickup_address,
              e.applied_at,
              e.updated_at
       FROM enrollments e
       JOIN users l ON l.id = e.learner_id
       JOIN courses c ON c.id = e.course_id
       LEFT JOIN users a ON a.id = e.approved_by
       ${whereClause}
       ORDER BY e.applied_at DESC`,
      values
    );

    return sendSuccess(res, 200, 'Enrollments fetched successfully.', {
      count: result.rows.length,
      enrollments: result.rows,
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid filter value for enrollment status.');
    }
    next(err);
  }
};

// Get single enrollment by ID
export const getEnrollmentById = async (req, res, next) => {
  try {
    const enrollmentId = Number(req.params.id);
    if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
      return sendError(res, 400, 'Invalid enrollment ID.');
    }

    const result = await query(
      `SELECT e.id,
              e.learner_id,
              l.full_name AS learner_name,
              l.phone AS learner_phone,
              e.course_id,
              c.title AS course_title,
              c.vehicle_category,
              c.fee AS course_fee,
              e.status,
              e.approved_by,
              a.full_name AS approved_by_name,
              e.transmission,
              e.preferred_time,
              e.pickup_address,
              e.applied_at,
              e.updated_at
       FROM enrollments e
       JOIN users l ON l.id = e.learner_id
       JOIN courses c ON c.id = e.course_id
       LEFT JOIN users a ON a.id = e.approved_by
       WHERE e.id = $1`,
      [enrollmentId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Enrollment not found.');
    }

    const enrollment = result.rows[0];
    const isAdminOrStaff = ['Admin', 'Staff'].includes(req.user?.role);

    if (!isAdminOrStaff && enrollment.learner_id !== req.user.id) {
      return sendError(res, 403, 'You do not have permission to view this enrollment.');
    }

    return sendSuccess(res, 200, 'Enrollment fetched successfully.', {
      enrollment,
    });
  } catch (err) {
    next(err);
  }
};

// Learner (or Admin/Staff on behalf of learner): Apply for a course
export const createEnrollment = async (req, res, next) => {
  try {
    const isAdminOrStaff = ['Admin', 'Staff'].includes(req.user?.role);
    const {
      learner_id,
      course_id,
      transmission,
      preferred_time,
      pickup_address,
    } = req.body;

    const targetLearnerId =
      isAdminOrStaff && learner_id ? Number(learner_id) : req.user.id;

    if (!Number.isInteger(Number(course_id)) || Number(course_id) <= 0) {
      return sendError(res, 400, 'A valid course_id is required.');
    }

    // Ensure course exists and is active
    const courseRes = await query(
      `SELECT id, is_active FROM courses WHERE id = $1`,
      [Number(course_id)]
    );
    if (courseRes.rows.length === 0) {
      return sendError(res, 404, 'Course not found.');
    }
    if (!courseRes.rows[0].is_active) {
      return sendError(res, 400, 'This course is currently inactive.');
    }

    // Prevent duplicate Pending/Approved enrollment for the same course
    const existing = await query(
      `SELECT id FROM enrollments
       WHERE learner_id = $1
         AND course_id = $2
         AND status::text IN ('Pending', 'Approved')`,
      [targetLearnerId, Number(course_id)]
    );
    if (existing.rows.length > 0) {
      return sendError(
        res,
        409,
        'You already have an active or pending enrollment for this course.'
      );
    }

    const result = await query(
      `INSERT INTO enrollments (
         learner_id, course_id, status, transmission, preferred_time, pickup_address
       )
       VALUES ($1, $2, 'Pending', $3, $4, $5)
       RETURNING id, learner_id, course_id, status, approved_by, transmission, preferred_time, pickup_address, applied_at, updated_at`,
      [
        targetLearnerId,
        Number(course_id),
        transmission?.trim() || null,
        preferred_time?.trim() || null,
        pickup_address?.trim() || null,
      ]
    );

    return sendSuccess(res, 201, 'Enrollment request submitted successfully.', {
      enrollment: result.rows[0],
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid enrollment status or input value.');
    }
    next(err);
  }
};

// Admin / Staff only: Approve, Reject, or update enrollment status
export const updateEnrollmentStatus = async (req, res, next) => {
  try {
    const enrollmentId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
      return sendError(res, 400, 'Invalid enrollment ID.');
    }
    if (!status || !VALID_STATUSES.includes(status)) {
      return sendError(
        res,
        400,
        `Invalid status. Use one of: ${VALID_STATUSES.join(', ')}.`
      );
    }

    const approvedBy = status === 'Approved' ? req.user.id : null;

    const result = await query(
      `UPDATE enrollments
       SET status = $1,
           approved_by = COALESCE($2, approved_by),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, learner_id, course_id, status, approved_by, transmission, preferred_time, pickup_address, applied_at, updated_at`,
      [status, approvedBy, enrollmentId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Enrollment not found.');
    }

    return sendSuccess(res, 200, `Enrollment marked as ${status}.`, {
      enrollment: result.rows[0],
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid status value.');
    }
    next(err);
  }
};