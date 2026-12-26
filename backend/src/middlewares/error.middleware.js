import { sendError } from '../utils/response.js';

export const errorHandler = (err, req, res, next) => {
  console.error('Unhandled error:', err);

  // PostgreSQL unique violation (like duplicate email)
  if (err.code === '23505') {
    return sendError(res, 409, 'An account with this email already exists.');
  }

  // PostgreSQL invalid input syntax (like bad ID format or enum value)
  if (err.code === '22P02') {
    return sendError(res, 400, 'Invalid input format provided.');
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Invalid JSON payload.');
  }

  const statusCode = err.statusCode || 500;
  const message =
    err.statusCode && err.message
      ? err.message
      : 'Something went wrong on our end. Please try again.';

  return sendError(res, statusCode, message);
};