import AppError from '../utils/AppError.js';
import config from '../config.js';

export function notFoundHandler(req, res, next) {
  next(AppError.notFound(`No route for ${req.method} ${req.originalUrl}`));
}

function toHttpError(err) {
  if (err instanceof AppError) return err;

  // express.json() failing to parse the body
  if (err.type === 'entity.parse.failed') {
    return AppError.badRequest('Request body is not valid JSON', undefined, 'INVALID_JSON');
  }

  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return new AppError(409, 'A record with the same value already exists', undefined, 'DUPLICATE');
  }
  if (err.code?.startsWith('SQLITE_CONSTRAINT')) {
    return AppError.badRequest('The data does not satisfy database constraints', undefined, 'CONSTRAINT_FAILED');
  }

  return null;
}

// Express needs all four params to treat this as an error handler.
export function errorHandler(err, req, res, next) {
  const httpError = toHttpError(err);

  if (!httpError) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    return res.status(500).json({
      error: {
        message: 'Something went wrong on the server',
        code: 'SERVER_ERROR',
        ...(config.env === 'development' && { details: err.message }),
      },
    });
  }

  res.status(httpError.statusCode).json({
    error: {
      message: httpError.message,
      ...(httpError.code && { code: httpError.code }),
      ...(httpError.details && { details: httpError.details }),
    },
  });
}
