import { query } from '../../config/db.js';
import { sendSuccess, sendError } from '../../utils/response.js';

// Match these to your PostgreSQL `lesson_status` enum labels
const VALID_STATUSES = ['Scheduled', 'Completed', 'Absent', 'Cancelled'];

// List lessons (role-scoped with optional filters)
export const listLessons = async (req, res, next) => {
  try {
    const { status, lesson_date, instructor_id, enrollment_id, search } = req.query;
    const role = req.user?.role;

    const conditions = [];
    const values = [];

    if (role === 'Instructor') {
      values.push(req.user.id);
      conditions.push(`ls.instructor_id = $${values.length}`);
    } else if (role === 'Learner') {
      values.push(req.user.id);
      conditions.push(`e.learner_id = $${values.length}`);
    }

    if (status && status.trim()) {
      values.push(status.trim());
      conditions.push(`LOWER(ls.status::text) = LOWER($${values.length})`);
    }

    if (lesson_date && lesson_date.trim()) {
      values.push(lesson_date.trim());
      conditions.push(`ls.lesson_date = $${values.length}`);
    }

    if (instructor_id && Number.isInteger(Number(instructor_id))) {
      values.push(Number(instructor_id));
      conditions.push(`ls.instructor_id = $${values.length}`);
    }

    if (enrollment_id && Number.isInteger(Number(enrollment_id))) {
      values.push(Number(enrollment_id));
      conditions.push(`ls.enrollment_id = $${values.length}`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(
        `(learner.full_name ILIKE $${values.length}
          OR inst.full_name ILIKE $${values.length}
          OR c.title ILIKE $${values.length}
          OR v.registration_no ILIKE $${values.length})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT ls.id,
              ls.enrollment_id,
              e.learner_id,
              learner.full_name AS learner_name,
              learner.phone AS learner_phone,
              c.title AS course_title,
              c.vehicle_category,
              ls.instructor_id,
              inst.full_name AS instructor_name,
              ls.vehicle_id,
              v.registration_no AS vehicle_registration_no,
              v.model AS vehicle_model,
              ls.lesson_date,
              ls.start_time,
              ls.end_time,
              ls.status,
              ls.instructor_notes,
              ls.created_at
       FROM lessons ls
       JOIN enrollments e ON e.id = ls.enrollment_id
       JOIN users learner ON learner.id = e.learner_id
       JOIN courses c ON c.id = e.course_id
       JOIN users inst ON inst.id = ls.instructor_id
       LEFT JOIN vehicles v ON v.id = ls.vehicle_id
       ${whereClause}
       ORDER BY ls.lesson_date DESC, ls.start_time ASC`,
      values
    );

    return sendSuccess(res, 200, 'Lessons fetched successfully.', {
      count: result.rows.length,
      lessons: result.rows,
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid filter value for status or date.');
    }
    next(err);
  }
};

// Get single lesson by ID
export const getLessonById = async (req, res, next) => {
  try {
    const lessonId = Number(req.params.id);
    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      return sendError(res, 400, 'Invalid lesson ID.');
    }

    const result = await query(
      `SELECT ls.id,
              ls.enrollment_id,
              e.learner_id,
              learner.full_name AS learner_name,
              learner.phone AS learner_phone,
              c.title AS course_title,
              c.vehicle_category,
              ls.instructor_id,
              inst.full_name AS instructor_name,
              ls.vehicle_id,
              v.registration_no AS vehicle_registration_no,
              v.model AS vehicle_model,
              ls.lesson_date,
              ls.start_time,
              ls.end_time,
              ls.status,
              ls.instructor_notes,
              ls.created_at
       FROM lessons ls
       JOIN enrollments e ON e.id = ls.enrollment_id
       JOIN users learner ON learner.id = e.learner_id
       JOIN courses c ON c.id = e.course_id
       JOIN users inst ON inst.id = ls.instructor_id
       LEFT JOIN vehicles v ON v.id = ls.vehicle_id
       WHERE ls.id = $1`,
      [lessonId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Lesson not found.');
    }

    const lesson = result.rows[0];
    const role = req.user?.role;

    if (role === 'Instructor' && lesson.instructor_id !== req.user.id) {
      return sendError(res, 403, 'You do not have permission to view this lesson.');
    }
    if (role === 'Learner' && lesson.learner_id !== req.user.id) {
      return sendError(res, 403, 'You do not have permission to view this lesson.');
    }

    return sendSuccess(res, 200, 'Lesson fetched successfully.', { lesson });
  } catch (err) {
    next(err);
  }
};

// Admin / Staff: Schedule a new lesson
export const createLesson = async (req, res, next) => {
  try {
    const {
      enrollment_id,
      instructor_id,
      vehicle_id,
      lesson_date,
      start_time,
      end_time,
      instructor_notes,
    } = req.body;

    if (!enrollment_id || !instructor_id || !lesson_date || !start_time || !end_time) {
      return sendError(
        res,
        400,
        'enrollment_id, instructor_id, lesson_date, start_time, and end_time are required.'
      );
    }

    if (start_time >= end_time) {
      return sendError(res, 400, 'end_time must be after start_time.');
    }

    // Check enrollment exists and is Approved
    const enrRes = await query(
      `SELECT id, status FROM enrollments WHERE id = $1`,
      [Number(enrollment_id)]
    );
    if (enrRes.rows.length === 0) {
      return sendError(res, 404, 'Enrollment not found.');
    }
    if (enrRes.rows[0].status !== 'Approved') {
      return sendError(res, 400, 'Lessons can only be scheduled for Approved enrollments.');
    }

    // Check instructor overlap on same date
    const instConflict = await query(
      `SELECT id FROM lessons
       WHERE instructor_id = $1
         AND lesson_date = $2
         AND status::text = 'Scheduled'
         AND start_time < $4
         AND end_time > $3`,
      [Number(instructor_id), lesson_date, start_time, end_time]
    );
    if (instConflict.rows.length > 0) {
      return sendError(
        res,
        409,
        'This instructor already has a scheduled lesson during that time slot.'
      );
    }

    // Check vehicle overlap if vehicle_id is provided
    if (vehicle_id) {
      const vehConflict = await query(
        `SELECT id FROM lessons
         WHERE vehicle_id = $1
           AND lesson_date = $2
           AND status::text = 'Scheduled'
           AND start_time < $4
           AND end_time > $3`,
        [Number(vehicle_id), lesson_date, start_time, end_time]
      );
      if (vehConflict.rows.length > 0) {
        return sendError(
          res,
          409,
          'This vehicle is already booked during that time slot.'
        );
      }
    }

    const result = await query(
      `INSERT INTO lessons (
         enrollment_id, instructor_id, vehicle_id, lesson_date, start_time, end_time, status, instructor_notes
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'Scheduled', $7)
       RETURNING id, enrollment_id, instructor_id, vehicle_id, lesson_date, start_time, end_time, status, instructor_notes, created_at`,
      [
        Number(enrollment_id),
        Number(instructor_id),
        vehicle_id ? Number(vehicle_id) : null,
        lesson_date,
        start_time,
        end_time,
        instructor_notes?.trim() || null,
      ]
    );

    return sendSuccess(res, 201, 'Lesson scheduled successfully.', {
      lesson: result.rows[0],
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid date, time, or status value.');
    }
    next(err);
  }
};

// Admin / Staff / assigned Instructor: Update lesson status or notes
export const updateLessonStatus = async (req, res, next) => {
  try {
    const lessonId = Number(req.params.id);
    const { status, instructor_notes } = req.body;

    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      return sendError(res, 400, 'Invalid lesson ID.');
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return sendError(
        res,
        400,
        `Invalid status. Use one of: ${VALID_STATUSES.join(', ')}.`
      );
    }

    // Ensure instructor can only update their own assigned lesson
    if (req.user?.role === 'Instructor') {
      const check = await query(
        `SELECT instructor_id FROM lessons WHERE id = $1`,
        [lessonId]
      );
      if (check.rows.length === 0) {
        return sendError(res, 404, 'Lesson not found.');
      }
      if (check.rows[0].instructor_id !== req.user.id) {
        return sendError(res, 403, 'You can only update your own assigned lessons.');
      }
    }

    const result = await query(
      `UPDATE lessons
       SET status = COALESCE($1, status),
           instructor_notes = CASE
             WHEN $2::boolean THEN $3
             ELSE instructor_notes
           END
       WHERE id = $4
       RETURNING id, enrollment_id, instructor_id, vehicle_id, lesson_date, start_time, end_time, status, instructor_notes, created_at`,
      [
        status || null,
        instructor_notes !== undefined,
        instructor_notes !== undefined ? instructor_notes?.trim() || null : null,
        lessonId,
      ]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Lesson not found.');
    }

    return sendSuccess(res, 200, 'Lesson updated successfully.', {
      lesson: result.rows[0],
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid status value.');
    }
    next(err);
  }
};