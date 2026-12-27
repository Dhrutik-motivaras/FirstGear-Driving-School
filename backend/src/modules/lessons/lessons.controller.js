import { query } from '../../config/db.js';
import { sendSuccess, sendError } from '../../utils/response.js';

// Match these to your PostgreSQL `lesson_status` enum labels
const VALID_STATUSES = ['Scheduled', 'Completed', 'Absent', 'Cancelled'];

// Allow LMV_Manual and LMV_Automatic to match each other
const isVehicleCompatible = (vehicleType, courseCategory) => {
  if (vehicleType === courseCategory) return true;
  const lmvTypes = ['LMV_Manual', 'LMV_Automatic'];
  return lmvTypes.includes(vehicleType) && lmvTypes.includes(courseCategory);
};

// Ensure assigned vehicle type is compatible with the enrolled course's vehicle_category
const validateVehicleMatchesCourse = async (vehicleId, enrollmentId) => {
  if (!vehicleId) return { ok: true };

  const res = await query(
    `SELECT v.id, v.type AS vehicle_type, v.model, c.vehicle_category, c.title AS course_title
     FROM vehicles v
     JOIN enrollments e ON e.id = $2
     JOIN courses c ON c.id = e.course_id
     WHERE v.id = $1`,
    [Number(vehicleId), Number(enrollmentId)]
  );

  if (res.rows.length === 0) {
    return { ok: false, status: 404, message: 'Vehicle or enrollment not found.' };
  }

  const { vehicle_type, model, vehicle_category, course_title } = res.rows[0];
  if (!isVehicleCompatible(vehicle_type, vehicle_category)) {
    return {
      ok: false,
      status: 400,
      message: `Vehicle "${model}" (${vehicle_type}) does not match course "${course_title}" (${vehicle_category}).`,
    };
  }

  return { ok: true };
};

// Sync vehicle status based on whether it has any Scheduled lessons
const syncVehicleStatus = async (vehicleId) => {
  if (!vehicleId) return;

  const vehRes = await query(
    `SELECT status::text AS status FROM vehicles WHERE id = $1`,
    [Number(vehicleId)]
  );
  if (vehRes.rows.length === 0) return;

  const currentStatus = vehRes.rows[0].status;
  if (currentStatus === 'Maintenance' || currentStatus === 'Retired') return;

  const scheduledRes = await query(
    `SELECT COUNT(*)::int AS cnt
     FROM lessons
     WHERE vehicle_id = $1 AND status::text = 'Scheduled'`,
    [Number(vehicleId)]
  );

  // NOTE: Make sure 'In_Use' matches your exact PostgreSQL `vehicle_status` enum label
  const nextStatus = scheduledRes.rows[0].cnt > 0 ? 'In_Use' : 'Available';

  if (currentStatus !== nextStatus) {
    await query(
      `UPDATE vehicles SET status = $1 WHERE id = $2`,
      [nextStatus, Number(vehicleId)]
    );
  }
};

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
              v.status AS vehicle_status,
              TO_CHAR(ls.lesson_date, 'YYYY-MM-DD') AS lesson_date,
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
              v.status AS vehicle_status,
              TO_CHAR(ls.lesson_date, 'YYYY-MM-DD') AS lesson_date,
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

    const vehCheck = await validateVehicleMatchesCourse(vehicle_id, enrollment_id);
    if (!vehCheck.ok) {
      return sendError(res, vehCheck.status, vehCheck.message);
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
       RETURNING id, enrollment_id, instructor_id, vehicle_id, TO_CHAR(lesson_date, 'YYYY-MM-DD') AS lesson_date, start_time, end_time, status, instructor_notes, created_at`,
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

    if (vehicle_id) {
      await syncVehicleStatus(vehicle_id);
    }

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
       RETURNING id, enrollment_id, instructor_id, vehicle_id, TO_CHAR(lesson_date, 'YYYY-MM-DD') AS lesson_date, start_time, end_time, status, instructor_notes, created_at`,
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

    await syncVehicleStatus(result.rows[0].vehicle_id);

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

// Admin / Staff: Reschedule a lesson (date, time, instructor, vehicle, status, notes)
export const rescheduleLesson = async (req, res, next) => {
  try {
    const lessonId = Number(req.params.id);
    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      return sendError(res, 400, 'Invalid lesson ID.');
    }

    const existingRes = await query(
      `SELECT id, enrollment_id, instructor_id, vehicle_id, TO_CHAR(lesson_date, 'YYYY-MM-DD') AS lesson_date, start_time, end_time, status, instructor_notes
       FROM lessons
       WHERE id = $1`,
      [lessonId]
    );

    if (existingRes.rows.length === 0) {
      return sendError(res, 404, 'Lesson not found.');
    }

    const current = existingRes.rows[0];

    const newInstructorId = req.body.instructor_id
      ? Number(req.body.instructor_id)
      : current.instructor_id;
    const newVehicleId =
      req.body.vehicle_id !== undefined
        ? req.body.vehicle_id
          ? Number(req.body.vehicle_id)
          : null
        : current.vehicle_id;
    const newDate = req.body.lesson_date || current.lesson_date;
    const newStartTime = req.body.start_time || current.start_time;
    const newEndTime = req.body.end_time || current.end_time;
    const newStatus = req.body.status || current.status;
    const newNotes =
      req.body.instructor_notes !== undefined
        ? req.body.instructor_notes?.trim() || null
        : current.instructor_notes;

    if (!VALID_STATUSES.includes(newStatus)) {
      return sendError(
        res,
        400,
        `Invalid status. Use one of: ${VALID_STATUSES.join(', ')}.`
      );
    }

    if (newStartTime >= newEndTime) {
      return sendError(res, 400, 'end_time must be after start_time.');
    }

    const vehCheck = await validateVehicleMatchesCourse(newVehicleId, current.enrollment_id);
    if (!vehCheck.ok) {
      return sendError(res, vehCheck.status, vehCheck.message);
    }

    // Only check slot overlaps if the lesson is Scheduled
    if (newStatus === 'Scheduled') {
      const instConflict = await query(
        `SELECT id FROM lessons
         WHERE instructor_id = $1
           AND lesson_date = $2
           AND status::text = 'Scheduled'
           AND id <> $5
           AND start_time < $4
           AND end_time > $3`,
        [newInstructorId, newDate, newStartTime, newEndTime, lessonId]
      );
      if (instConflict.rows.length > 0) {
        return sendError(
          res,
          409,
          'This instructor already has another scheduled lesson during that time slot.'
        );
      }

      if (newVehicleId) {
        const vehConflict = await query(
          `SELECT id FROM lessons
           WHERE vehicle_id = $1
             AND lesson_date = $2
             AND status::text = 'Scheduled'
             AND id <> $5
             AND start_time < $4
             AND end_time > $3`,
          [newVehicleId, newDate, newStartTime, newEndTime, lessonId]
        );
        if (vehConflict.rows.length > 0) {
          return sendError(
            res,
            409,
            'This vehicle is already booked during that time slot.'
          );
        }
      }
    }

    const result = await query(
      `UPDATE lessons
       SET instructor_id = $1,
           vehicle_id = $2,
           lesson_date = $3,
           start_time = $4,
           end_time = $5,
           status = $6,
           instructor_notes = $7
       WHERE id = $8
       RETURNING id, enrollment_id, instructor_id, vehicle_id, TO_CHAR(lesson_date, 'YYYY-MM-DD') AS lesson_date, start_time, end_time, status, instructor_notes, created_at`,
      [
        newInstructorId,
        newVehicleId,
        newDate,
        newStartTime,
        newEndTime,
        newStatus,
        newNotes,
        lessonId,
      ]
    );

    // Sync both old and new vehicle in case the vehicle was swapped or status changed
    await syncVehicleStatus(current.vehicle_id);
    if (newVehicleId && newVehicleId !== current.vehicle_id) {
      await syncVehicleStatus(newVehicleId);
    }

    return sendSuccess(res, 200, 'Lesson rescheduled successfully.', {
      lesson: result.rows[0],
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid date, time, or status value.');
    }
    next(err);
  }
};

// Instructor: Get unique list of learners assigned to them
export const getInstructorLearners = async (req, res, next) => {
  try {
    const instructorId = req.user.id;

    const result = await query(
      `SELECT learner.id AS learner_id,
              learner.full_name,
              learner.phone,
              e.id AS enrollment_id,
              c.title AS course_title,
              c.vehicle_category,
              c.total_sessions,
              COUNT(ls.id)::int AS scheduled_sessions,
              COUNT(ls.id) FILTER (WHERE ls.status::text = 'Completed')::int AS completed_sessions,
              TO_CHAR(
                MIN(ls.lesson_date) FILTER (WHERE ls.status::text = 'Scheduled' AND ls.lesson_date >= CURRENT_DATE),
                'YYYY-MM-DD'
              ) AS next_lesson_date
       FROM lessons ls
       JOIN enrollments e ON e.id = ls.enrollment_id
       JOIN users learner ON learner.id = e.learner_id
       JOIN courses c ON c.id = e.course_id
       WHERE ls.instructor_id = $1
       GROUP BY learner.id, learner.full_name, learner.phone, e.id, c.title, c.vehicle_category, c.total_sessions
       ORDER BY learner.full_name ASC`,
      [instructorId]
    );

    return sendSuccess(res, 200, 'Assigned learners fetched successfully.', {
      count: result.rows.length,
      learners: result.rows,
    });
  } catch (err) {
    next(err);
  }
};