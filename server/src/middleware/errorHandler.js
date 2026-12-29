export class AppError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
    this.isOperational = true;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.code === 'ER_DUP_ENTRY' || err.code === '23505') {
    status = 409;
    message = 'A student with this email already exists';
  } else if (err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_DB_ERROR' || err.code === '42P01') {
    status = 503;
    message = 'Database is not initialized. Run npm run db:setup';
  } else if (err.code === 'ER_DATA_TOO_LONG') {
    status = 400;
    message = 'One or more fields exceed the allowed length';
  } else if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') {
    status = 503;
    message = 'Unable to connect to the database';
  } else if (status === 500) {
    console.error('[error]', err);
    message = 'Internal server error';
  }

  res.status(status).json({
    success: false,
    error: message,
    ...(details ? { details } : {}),
  });
}
