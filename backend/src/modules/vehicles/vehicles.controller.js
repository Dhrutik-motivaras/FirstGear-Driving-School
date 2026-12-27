import { query } from '../../config/db.js';
import { sendSuccess, sendError } from '../../utils/response.js';

const VALID_VEHICLE_TYPES = ['LMV_Manual', 'LMV_Automatic', 'Two_Wheeler', 'Heavy'];
const VALID_STATUSES = ['Available', 'In_Use', 'Maintenance', 'Retired'];

// Auto-sync all non-Maintenance/non-Retired vehicles based on current IST time
export const syncAllVehicleStatuses = async () => {
  await query(`
    UPDATE vehicles v
    SET status = CASE
      WHEN EXISTS (
        SELECT 1
        FROM lessons ls
        WHERE ls.vehicle_id = v.id
          AND ls.status::text = 'Scheduled'
          AND (ls.lesson_date + ls.start_time) <= (NOW() AT TIME ZONE 'Asia/Kolkata')
          AND (ls.lesson_date + ls.end_time) > (NOW() AT TIME ZONE 'Asia/Kolkata')
      ) THEN 'In_Use'::vehicle_status
      ELSE 'Available'::vehicle_status
    END
    WHERE v.status::text NOT IN ('Maintenance', 'Retired')
  `);
};

// List vehicles (with optional type, status, and search filters)
export const listVehicles = async (req, res, next) => {
  try {
    // Automatically free up vehicles whose scheduled slot has ended
    await syncAllVehicleStatuses();

    const { type, status, search } = req.query;
    const conditions = [];
    const values = [];

    // Instructors only see vehicles assigned to them OR vehicles that are Available
    if (req.user?.role === 'Instructor') {
      values.push(req.user.id);
      conditions.push(
        `(v.assigned_instructor_id = $${values.length} OR v.status = 'Available')`
      );
    }

    if (type && type.trim()) {
      values.push(type.trim());
      conditions.push(`v.type = $${values.length}`);
    }

    if (status && status.trim()) {
      values.push(status.trim());
      conditions.push(`LOWER(v.status::text) = LOWER($${values.length})`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(
        `(v.registration_no ILIKE $${values.length} OR v.model ILIKE $${values.length})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT v.id,
              v.registration_no,
              v.model,
              v.type,
              v.status,
              v.assigned_instructor_id,
              u.full_name AS assigned_instructor_name,
              v.created_at
       FROM vehicles v
       LEFT JOIN users u ON u.id = v.assigned_instructor_id
       ${whereClause}
       ORDER BY v.created_at DESC`,
      values
    );

    return sendSuccess(res, 200, 'Vehicles fetched successfully.', {
      count: result.rows.length,
      vehicles: result.rows,
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid filter value for vehicle type or status.');
    }
    next(err);
  }
};

// Get single vehicle by ID
export const getVehicleById = async (req, res, next) => {
  try {
    await syncAllVehicleStatuses();

    const vehicleId = Number(req.params.id);
    if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
      return sendError(res, 400, 'Invalid vehicle ID.');
    }

    const result = await query(
      `SELECT v.id,
              v.registration_no,
              v.model,
              v.type,
              v.status,
              v.assigned_instructor_id,
              u.full_name AS assigned_instructor_name,
              v.created_at
       FROM vehicles v
       LEFT JOIN users u ON u.id = v.assigned_instructor_id
       WHERE v.id = $1`,
      [vehicleId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Vehicle not found.');
    }

    const vehicle = result.rows[0];

    if (
      req.user?.role === 'Instructor' &&
      vehicle.assigned_instructor_id !== req.user.id &&
      vehicle.status !== 'Available'
    ) {
      return sendError(res, 403, 'You do not have permission to view this vehicle.');
    }

    return sendSuccess(res, 200, 'Vehicle fetched successfully.', {
      vehicle,
    });
  } catch (err) {
    next(err);
  }
};

// Admin only: Add a new vehicle
export const createVehicle = async (req, res, next) => {
  try {
    const { registration_no, model, type, status, assigned_instructor_id } = req.body;

    if (!registration_no || !registration_no.trim()) {
      return sendError(res, 400, 'Vehicle registration number is required.');
    }
    if (!model || !model.trim()) {
      return sendError(res, 400, 'Vehicle model/name is required.');
    }
    if (!VALID_VEHICLE_TYPES.includes(type)) {
      return sendError(
        res,
        400,
        `Invalid vehicle type. Use one of: ${VALID_VEHICLE_TYPES.join(', ')}.`
      );
    }

    const finalStatus = status || 'Available';
    if (!VALID_STATUSES.includes(finalStatus)) {
      return sendError(
        res,
        400,
        `Invalid status. Use one of: ${VALID_STATUSES.join(', ')}.`
      );
    }

    const normalizedRegNo = registration_no.trim().toUpperCase();

    const existing = await query(
      `SELECT id FROM vehicles WHERE UPPER(registration_no) = $1`,
      [normalizedRegNo]
    );
    if (existing.rows.length > 0) {
      return sendError(res, 409, 'A vehicle with this registration number already exists.');
    }

    const result = await query(
      `INSERT INTO vehicles (registration_no, model, type, status, assigned_instructor_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, registration_no, model, type, status, assigned_instructor_id, created_at`,
      [
        normalizedRegNo,
        model.trim(),
        type,
        finalStatus,
        assigned_instructor_id ? Number(assigned_instructor_id) : null,
      ]
    );

    return sendSuccess(res, 201, 'Vehicle added successfully.', {
      vehicle: result.rows[0],
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid vehicle type or status value.');
    }
    next(err);
  }
};

// Admin only: Update vehicle details
export const updateVehicle = async (req, res, next) => {
  try {
    const vehicleId = Number(req.params.id);
    if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
      return sendError(res, 400, 'Invalid vehicle ID.');
    }

    const { registration_no, model, type, status, assigned_instructor_id } = req.body;

    if (type !== undefined && !VALID_VEHICLE_TYPES.includes(type)) {
      return sendError(
        res,
        400,
        `Invalid vehicle type. Use one of: ${VALID_VEHICLE_TYPES.join(', ')}.`
      );
    }
    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return sendError(
        res,
        400,
        `Invalid status. Use one of: ${VALID_STATUSES.join(', ')}.`
      );
    }

    const normalizedRegNo = registration_no
      ? registration_no.trim().toUpperCase()
      : null;

    const result = await query(
      `UPDATE vehicles
       SET registration_no = COALESCE($1, registration_no),
           model = COALESCE($2, model),
           type = COALESCE($3, type),
           status = COALESCE($4, status),
           assigned_instructor_id = CASE
             WHEN $5::boolean THEN $6::int
             ELSE assigned_instructor_id
           END
       WHERE id = $7
       RETURNING id, registration_no, model, type, status, assigned_instructor_id, created_at`,
      [
        normalizedRegNo,
        model?.trim() || null,
        type || null,
        status || null,
        assigned_instructor_id !== undefined,
        assigned_instructor_id ? Number(assigned_instructor_id) : null,
        vehicleId,
      ]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Vehicle not found.');
    }

    return sendSuccess(res, 200, 'Vehicle updated successfully.', {
      vehicle: result.rows[0],
    });
  } catch (err) {
    if (err.code === '23505') {
      return sendError(res, 409, 'Another vehicle with this registration number already exists.');
    }
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid vehicle type or status value.');
    }
    next(err);
  }
};

// Admin / Staff: Update operational status (Available / In_Use / Maintenance / Retired)
export const updateVehicleStatus = async (req, res, next) => {
  try {
    const vehicleId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
      return sendError(res, 400, 'Invalid vehicle ID.');
    }
    if (!status || !VALID_STATUSES.includes(status)) {
      return sendError(
        res,
        400,
        `Invalid status. Use one of: ${VALID_STATUSES.join(', ')}.`
      );
    }

    const result = await query(
      `UPDATE vehicles
       SET status = $1
       WHERE id = $2
       RETURNING id, registration_no, model, type, status, assigned_instructor_id`,
      [status, vehicleId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Vehicle not found.');
    }

    return sendSuccess(res, 200, 'Vehicle status updated successfully.', {
      vehicle: result.rows[0],
    });
  } catch (err) {
    if (err.code === '22P02') {
      return sendError(res, 400, 'Invalid status value.');
    }
    next(err);
  }
};