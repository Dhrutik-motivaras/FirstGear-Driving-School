import { query } from '../../config/db.js';
import { sendSuccess, sendError } from '../../utils/response.js';

const VALID_VEHICLE_TYPES = ['LMV_Manual', 'LMV_Automatic', 'Two_Wheeler', 'Heavy'];
const VALID_STATUSES = ['Available', 'In_Use', 'Maintenance'];

// List vehicles (with optional category, status, and search filters)
export const listVehicles = async (req, res, next) => {
  try {
    const { vehicle_type, status, is_active, search } = req.query;
    const isAdminOrStaff = ['Admin', 'Staff'].includes(req.user?.role);

    const conditions = [];
    const values = [];

    if (!isAdminOrStaff) {
      conditions.push('is_active = TRUE');
    } else if (is_active !== undefined && is_active !== '') {
      values.push(is_active === 'true');
      conditions.push(`is_active = $${values.length}`);
    }

    if (vehicle_type && vehicle_type.trim()) {
      values.push(vehicle_type.trim());
      conditions.push(`vehicle_type = $${values.length}`);
    }

    if (status && status.trim()) {
      values.push(status.trim());
      conditions.push(`LOWER(status::text) = LOWER($${values.length})`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(
        `(vehicle_number ILIKE $${values.length} OR model ILIKE $${values.length})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT id, vehicle_number, model, vehicle_type, status, is_active, created_at
       FROM vehicles
       ${whereClause}
       ORDER BY created_at DESC`,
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
    const vehicleId = Number(req.params.id);
    if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
      return sendError(res, 400, 'Invalid vehicle ID.');
    }

    const result = await query(
      `SELECT id, vehicle_number, model, vehicle_type, status, is_active, created_at
       FROM vehicles
       WHERE id = $1`,
      [vehicleId]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, 'Vehicle not found.');
    }

    return sendSuccess(res, 200, 'Vehicle fetched successfully.', {
      vehicle: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Admin only: Add a new vehicle
export const createVehicle = async (req, res, next) => {
  try {
    const { vehicle_number, model, vehicle_type, status } = req.body;

    if (!vehicle_number || !vehicle_number.trim()) {
      return sendError(res, 400, 'Vehicle registration number is required.');
    }
    if (!model || !model.trim()) {
      return sendError(res, 400, 'Vehicle model/name is required.');
    }
    if (!VALID_VEHICLE_TYPES.includes(vehicle_type)) {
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

    const normalizedNumber = vehicle_number.trim().toUpperCase();

    const existing = await query(
      `SELECT id FROM vehicles WHERE UPPER(vehicle_number) = $1`,
      [normalizedNumber]
    );
    if (existing.rows.length > 0) {
      return sendError(res, 409, 'A vehicle with this registration number already exists.');
    }

    const result = await query(
      `INSERT INTO vehicles (vehicle_number, model, vehicle_type, status, is_active)
       VALUES ($1, $2, $3, $4, TRUE)
       RETURNING id, vehicle_number, model, vehicle_type, status, is_active, created_at`,
      [normalizedNumber, model.trim(), vehicle_type, finalStatus]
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

    const { vehicle_number, model, vehicle_type, status } = req.body;

    if (vehicle_type !== undefined && !VALID_VEHICLE_TYPES.includes(vehicle_type)) {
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

    const normalizedNumber = vehicle_number
      ? vehicle_number.trim().toUpperCase()
      : null;

    const result = await query(
      `UPDATE vehicles
       SET vehicle_number = COALESCE($1, vehicle_number),
           model = COALESCE($2, model),
           vehicle_type = COALESCE($3, vehicle_type),
           status = COALESCE($4, status)
       WHERE id = $5
       RETURNING id, vehicle_number, model, vehicle_type, status, is_active, created_at`,
      [normalizedNumber, model?.trim() || null, vehicle_type || null, status || null, vehicleId]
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

// Admin / Staff: Update operational status (Available / In_Use / Maintenance)
export const updateVehicleStatus = async (req, res, next) => {
  try {
    const vehicleId = Number(req.params.id);
    const { status, is_active } = req.body;

    if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
      return sendError(res, 400, 'Invalid vehicle ID.');
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return sendError(
        res,
        400,
        `Invalid status. Use one of: ${VALID_STATUSES.join(', ')}.`
      );
    }
    if (is_active !== undefined && typeof is_active !== 'boolean') {
      return sendError(res, 400, 'is_active must be true or false.');
    }

    const result = await query(
      `UPDATE vehicles
       SET status = COALESCE($1, status),
           is_active = COALESCE($2, is_active)
       WHERE id = $3
       RETURNING id, vehicle_number, model, vehicle_type, status, is_active`,
      [status || null, is_active !== undefined ? is_active : null, vehicleId]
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