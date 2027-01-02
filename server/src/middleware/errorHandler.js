import { AppError, notFound } from '../utils/appError.js';

const DEFAULT_STATUS_CODES = Object.freeze({
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
});

function normalizeFields(fields) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
    return {};
  }

  const normalized = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'string' && value.trim().length > 0) {
      normalized[key] = value;
    }
  }
  return normalized;
}

function normalizeErrorCode(code, status) {
  if (typeof code === 'string' && /^[A-Z0-9_]+$/.test(code)) {
    return code;
  }
  return DEFAULT_STATUS_CODES[status] || (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST');
}

export function notFoundHandler(_req, _res, next) {
  next(notFound('Không tìm thấy tài nguyên yêu cầu.'));
}

/**
 * Single centralized Express error handler enforcing the contract's One Error Shape:
 * { "error": { "code": "...", "message": "...", "fields": {} } }
 * Never exposes stack traces or raw database error details.
 */
export function errorHandler(err, _req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON payload from express.json()
  if (
    (err instanceof SyntaxError &&
      (err.status === 400 || err.statusCode === 400) &&
      'body' in err) ||
    err?.type === 'entity.parse.failed'
  ) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu JSON không hợp lệ.',
        fields: {},
      },
    });
  }

  // Request body or multipart upload too large
  if (err?.type === 'entity.too.large' || err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Dữ liệu hoặc tệp tải lên vượt quá dung lượng cho phép.',
        fields: {},
      },
    });
  }

  // Application-defined HTTP errors
  if (err instanceof AppError) {
    const status =
      Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
    return res.status(status).json({
      error: {
        code: normalizeErrorCode(err.code, status),
        message:
          status >= 500
            ? 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.'
            : err.message || 'Yêu cầu không hợp lệ.',
        fields: status >= 500 ? {} : normalizeFields(err.fields),
      },
    });
  }

  // Structured 4xx business/HTTP errors with explicit numeric status
  const rawStatus = Number.isInteger(err?.status)
    ? err.status
    : Number.isInteger(err?.statusCode)
      ? err.statusCode
      : null;

  if (rawStatus !== null && rawStatus >= 400 && rawStatus < 500) {
    return res.status(rawStatus).json({
      error: {
        code: normalizeErrorCode(err?.code, rawStatus),
        message:
          typeof err?.message === 'string' && err.message.trim().length > 0 && err.expose !== false
            ? err.message
            : 'Yêu cầu không hợp lệ.',
        fields: normalizeFields(err?.fields),
      },
    });
  }

  // Unexpected internal errors (never leak err.message or err.stack to clients)
  console.error('[server] Unhandled error:', err?.name || 'Error', err?.code || '');
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
      fields: {},
    },
  });
}

export default errorHandler;
