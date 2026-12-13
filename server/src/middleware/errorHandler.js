import { AppError, notFound } from '../utils/appError.js';

function normalizeFields(fields) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
    return {};
  }
  return fields;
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
    (err instanceof SyntaxError && err.status === 400 && 'body' in err) ||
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
    const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
    return res.status(status).json({
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
        fields: normalizeFields(err.fields),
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
