const FORBIDDEN_FIELD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const DEFAULT_ERROR_CODES = Object.freeze({
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
});

const DEFAULT_ERROR_MESSAGES = Object.freeze({
  400: 'Dữ liệu gửi lên không hợp lệ.',
  401: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy tài nguyên yêu cầu.',
  409: 'Thao tác xung đột với trạng thái hiện tại.',
  413: 'Dữ liệu hoặc tệp tải lên vượt quá dung lượng cho phép.',
});

export const DEFAULT_SESSION_EXPIRED_MESSAGE =
  'Phiên đăng nhập đã hết hạn hoặc không còn hợp lệ. Vui lòng đăng nhập lại.';

export class ApiError extends Error {
  constructor({ status, code, message, fields = {} }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = normalizeErrorFields(fields);
  }
}

let tokenGetter = () => null;
let unauthorizedHandler = null;

export function configureApiClient({ getToken, onUnauthorized } = {}) {
  tokenGetter = getToken || (() => null);
  unauthorizedHandler = onUnauthorized || null;
}

export function normalizeErrorFields(fields) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
    return {};
  }

  const normalized = {};
  for (const [key, value] of Object.entries(fields)) {
    if (FORBIDDEN_FIELD_KEYS.has(key)) continue;
    if (typeof value === 'string' && value.trim()) {
      normalized[key] = value.trim();
    }
  }
  return normalized;
}

export function getFieldErrorEntries(fields) {
  return Object.entries(normalizeErrorFields(fields));
}

export function formatApiErrorMessage(error, fallbackMessage = 'Đã xảy ra lỗi. Vui lòng thử lại.') {
  const isServerError =
    error instanceof ApiError ||
    (error &&
      typeof error === 'object' &&
      Number.isInteger(error.status) &&
      typeof error.message === 'string');

  if (!isServerError) {
    return fallbackMessage;
  }

  const baseMessage = typeof error.message === 'string' ? error.message.trim() : '';
  const extraMessages = [];
  for (const [, fieldMessage] of getFieldErrorEntries(error.fields)) {
    if (!baseMessage.includes(fieldMessage) && !extraMessages.includes(fieldMessage)) {
      extraMessages.push(fieldMessage);
    }
  }

  const combined = [baseMessage, ...extraMessages].filter(Boolean).join(' ');
  return combined || fallbackMessage;
}

export function applyApiErrorToForm(
  error,
  {
    setError,
    setFocus,
    supportedFields = null,
    fieldMap = null,
    alertRef = null,
    fallbackMessage = 'Không thể kết nối máy chủ. Vui lòng thử lại.',
  } = {},
) {
  const isServerError =
    error instanceof ApiError ||
    (error &&
      typeof error === 'object' &&
      Number.isInteger(error.status) &&
      typeof error.message === 'string');

  if (!isServerError) {
    setError?.('root.server', { type: 'network', message: fallbackMessage });
    if (alertRef) {
      setTimeout(() => alertRef.current?.focus(), 0);
    }
    return { firstFocusedField: null, message: fallbackMessage };
  }

  const supported =
    supportedFields instanceof Set ? supportedFields : new Set(supportedFields || []);
  const extraMessages = [];
  let firstFocusedField = null;

  for (const [rawField, fieldMessage] of getFieldErrorEntries(error.fields)) {
    const mappedField =
      fieldMap && Object.prototype.hasOwnProperty.call(fieldMap, rawField)
        ? fieldMap[rawField]
        : rawField;

    if (supported.has(mappedField)) {
      setError?.(mappedField, { type: 'server', message: fieldMessage });
      if (!firstFocusedField) firstFocusedField = mappedField;
    } else if (!extraMessages.includes(fieldMessage)) {
      extraMessages.push(fieldMessage);
    }
  }

  const baseMessage = typeof error.message === 'string' ? error.message.trim() : '';
  const unrepeatedExtra = extraMessages.filter((msg) => !baseMessage.includes(msg));
  const combinedMessage =
    [baseMessage, ...unrepeatedExtra].filter(Boolean).join(' ') || fallbackMessage;

  setError?.('root.server', { type: 'server', message: combinedMessage });

  if (firstFocusedField && typeof setFocus === 'function') {
    setFocus(firstFocusedField);
  } else if (alertRef) {
    setTimeout(() => alertRef.current?.focus(), 0);
  }

  return { firstFocusedField, message: combinedMessage };
}

export function formatSessionExpiredMessage(error) {
  const serverMessage =
    error instanceof ApiError && typeof error.message === 'string' ? error.message.trim() : '';

  if (!serverMessage) {
    return DEFAULT_SESSION_EXPIRED_MESSAGE;
  }

  if (/đăng nhập lại/i.test(serverMessage)) {
    return serverMessage;
  }

  const punctuated = /[.!?…]$/.test(serverMessage) ? serverMessage : `${serverMessage}.`;
  return `${punctuated} Vui lòng đăng nhập lại.`;
}

export function isProtectedPreviewUrl(url) {
  return (
    typeof url === 'string' && /^\/api\/bookings\/[^/]+\/previews\/[^/]+\/file(?:\?|$)/.test(url)
  );
}

function parseResponseBody(rawBody) {
  if (!rawBody) return null;

  try {
    return JSON.parse(rawBody);
  } catch {
    return null;
  }
}

function buildApiError(status, data) {
  const payloadError = data?.error && typeof data.error === 'object' ? data.error : null;
  const code =
    typeof payloadError?.code === 'string' && payloadError.code.trim()
      ? payloadError.code.trim()
      : DEFAULT_ERROR_CODES[status] || (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST');
  const message =
    typeof payloadError?.message === 'string' && payloadError.message.trim()
      ? payloadError.message.trim()
      : DEFAULT_ERROR_MESSAGES[status] || 'Đã xảy ra lỗi. Vui lòng thử lại.';
  const fields = normalizeErrorFields(payloadError?.fields);

  return new ApiError({ status, code, message, fields });
}

function buildRequestHeaders({ headers, skipAuth = false, body } = {}) {
  const requestHeaders = new Headers(headers);

  if (!skipAuth && !requestHeaders.has('Authorization')) {
    const rawToken = tokenGetter();
    const token = typeof rawToken === 'string' ? rawToken.trim() : '';
    if (token) {
      requestHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json; charset=utf-8');
  }

  return { requestHeaders, isFormData };
}

function assertRelativeApiPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/api/')) {
    throw new Error('API requests must use a relative /api/... path.');
  }
}

const ALLOWED_PREVIEW_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function isValidImageBlob(blob) {
  if (!blob || blob.size <= 0 || typeof blob.type !== 'string') return false;
  const mimeType = blob.type.split(';')[0].trim().toLowerCase();
  return ALLOWED_PREVIEW_IMAGE_TYPES.has(mimeType);
}

export function extractBearerToken(headers) {
  const auth = headers instanceof Headers ? headers.get('Authorization') : null;
  if (typeof auth !== 'string') return null;
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() || null : null;
}

export function shouldHandleUnauthorized(currentToken, requestToken) {
  if (typeof currentToken !== 'string' || !currentToken.trim()) return false;
  if (typeof requestToken !== 'string' || !requestToken.trim()) return false;
  return currentToken.trim() === requestToken.trim();
}

export async function apiClient(
  path,
  { body, headers, skipAuth = false, skipUnauthorizedHandler = false, ...options } = {},
) {
  assertRelativeApiPath(path);

  const { requestHeaders, isFormData } = buildRequestHeaders({ headers, skipAuth, body });
  const requestToken = extractBearerToken(requestHeaders);

  const response = await fetch(path, {
    ...options,
    headers: requestHeaders,
    body:
      body === undefined || isFormData || typeof body === 'string' ? body : JSON.stringify(body),
  });
  const data = parseResponseBody(await response.text());

  if (!response.ok) {
    const apiError = buildApiError(response.status, data);

    if (
      response.status === 401 &&
      path !== '/api/auth/login' &&
      !skipAuth &&
      !skipUnauthorizedHandler
    ) {
      unauthorizedHandler?.(apiError, { requestToken });
    }

    throw apiError;
  }

  return data;
}

export async function apiBlobClient(
  path,
  { headers, skipAuth = false, skipUnauthorizedHandler = false, ...options } = {},
) {
  assertRelativeApiPath(path);

  const { requestHeaders } = buildRequestHeaders({ headers, skipAuth });
  const requestToken = extractBearerToken(requestHeaders);

  const response = await fetch(path, {
    ...options,
    headers: requestHeaders,
  });

  if (!response.ok) {
    const data = parseResponseBody(await response.text());
    const apiError = buildApiError(response.status, data);

    if (response.status === 401 && !skipAuth && !skipUnauthorizedHandler) {
      unauthorizedHandler?.(apiError, { requestToken });
    }

    throw apiError;
  }

  return response.blob();
}
