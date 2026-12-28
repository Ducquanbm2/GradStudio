export class AppError extends Error {
  constructor(status, code, message, fields = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields && typeof fields === 'object' && !Array.isArray(fields) ? fields : {};
  }
}

export function badRequest(
  message = 'Dữ liệu gửi lên không hợp lệ.',
  fields = {},
  code = 'VALIDATION_ERROR',
) {
  return new AppError(400, code, message, fields);
}

export function unauthorized(message = 'Vui lòng đăng nhập để tiếp tục.', code = 'UNAUTHORIZED') {
  return new AppError(401, code, message, {});
}

export function forbidden(
  message = 'Bạn không có quyền thực hiện thao tác này.',
  code = 'FORBIDDEN',
) {
  return new AppError(403, code, message, {});
}

export function notFound(message = 'Không tìm thấy tài nguyên yêu cầu.', code = 'NOT_FOUND') {
  return new AppError(404, code, message, {});
}

export function conflict(message = 'Yêu cầu xung đột với trạng thái hiện tại.', code = 'CONFLICT') {
  return new AppError(409, code, message, {});
}

export function payloadTooLarge(
  message = 'Dữ liệu hoặc tệp tải lên vượt quá dung lượng cho phép.',
  code = 'PAYLOAD_TOO_LARGE',
) {
  return new AppError(413, code, message, {});
}
