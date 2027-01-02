import { badRequest } from '../utils/appError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isValidCalendarDate(dateStr) {
  if (!DATE_PATTERN.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map((part) => Number.parseInt(part, 10));
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

function isValidHttpUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function pickMessage(rule, key, fallback) {
  if (rule?.messages && typeof rule.messages[key] === 'string' && rule.messages[key].trim()) {
    return rule.messages[key];
  }
  if (typeof rule?.message === 'string' && rule.message.trim()) {
    return rule.message;
  }
  return fallback;
}

function validateStringLike(rawValue, rule, fieldPath, errors) {
  if (typeof rawValue !== 'string') {
    errors[fieldPath] = pickMessage(rule, 'type', 'Giá trị phải là chuỗi ký tự hợp lệ.');
    return undefined;
  }

  const shouldTrim = rule.trim !== undefined ? Boolean(rule.trim) : true;
  let value = shouldTrim ? rawValue.trim() : rawValue;

  if (value.length === 0) {
    if (rule.required) {
      errors[fieldPath] = pickMessage(rule, 'required', 'Trường này là bắt buộc.');
      return undefined;
    }
    if (rule.minLength !== undefined && rule.minLength > 0) {
      errors[fieldPath] = pickMessage(
        rule,
        'minLength',
        `Độ dài tối thiểu là ${rule.minLength} ký tự.`,
      );
      return undefined;
    }
  }

  if (rule.lowercase) {
    value = value.toLowerCase();
  }

  if (rule.minLength !== undefined && value.length < rule.minLength) {
    errors[fieldPath] = pickMessage(
      rule,
      'minLength',
      `Độ dài tối thiểu là ${rule.minLength} ký tự.`,
    );
    return undefined;
  }

  if (rule.maxLength !== undefined && value.length > rule.maxLength) {
    errors[fieldPath] = pickMessage(rule, 'maxLength', `Độ dài tối đa là ${rule.maxLength} ký tự.`);
    return undefined;
  }

  if (rule.type === 'email' && !EMAIL_PATTERN.test(value)) {
    errors[fieldPath] = pickMessage(rule, 'format', 'Email không đúng định dạng.');
    return undefined;
  }

  if (rule.type === 'date' && !isValidCalendarDate(value)) {
    errors[fieldPath] = pickMessage(rule, 'format', 'Ngày phải có định dạng hợp lệ YYYY-MM-DD.');
    return undefined;
  }

  if (rule.type === 'time' && !TIME_PATTERN.test(value)) {
    errors[fieldPath] = pickMessage(rule, 'format', 'Giờ phải có định dạng hợp lệ HH:mm.');
    return undefined;
  }

  if (rule.type === 'url' && !isValidHttpUrl(value)) {
    errors[fieldPath] = pickMessage(rule, 'format', 'Đường dẫn URL không hợp lệ.');
    return undefined;
  }

  if (rule.pattern instanceof RegExp && !rule.pattern.test(value)) {
    errors[fieldPath] = pickMessage(rule, 'pattern', 'Giá trị không đúng định dạng cho phép.');
    return undefined;
  }

  if (Array.isArray(rule.enum) && !rule.enum.includes(value)) {
    errors[fieldPath] = pickMessage(rule, 'enum', 'Giá trị không nằm trong danh sách cho phép.');
    return undefined;
  }

  return value;
}

function validateNumberLike(rawValue, rule, fieldPath, errors) {
  let value = rawValue;

  if (rule.coerce && typeof rawValue === 'string' && rawValue.trim() !== '') {
    const trimmed = rawValue.trim();
    const numericPattern = rule.type === 'integer' ? /^-?\d+$/ : /^-?\d+(?:\.\d+)?$/;
    if (!numericPattern.test(trimmed)) {
      errors[fieldPath] = pickMessage(
        rule,
        'type',
        rule.type === 'integer'
          ? 'Giá trị phải là số nguyên hợp lệ.'
          : 'Giá trị phải là số hợp lệ.',
      );
      return undefined;
    }
    value = Number(trimmed);
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors[fieldPath] = pickMessage(
      rule,
      'type',
      rule.type === 'integer' ? 'Giá trị phải là số nguyên hợp lệ.' : 'Giá trị phải là số hợp lệ.',
    );
    return undefined;
  }

  if (rule.type === 'integer' && !Number.isInteger(value)) {
    errors[fieldPath] = pickMessage(rule, 'type', 'Giá trị phải là số nguyên hợp lệ.');
    return undefined;
  }

  if (rule.min !== undefined && value < rule.min) {
    errors[fieldPath] = pickMessage(rule, 'min', `Giá trị phải lớn hơn hoặc bằng ${rule.min}.`);
    return undefined;
  }

  if (rule.max !== undefined && value > rule.max) {
    errors[fieldPath] = pickMessage(rule, 'max', `Giá trị phải nhỏ hơn hoặc bằng ${rule.max}.`);
    return undefined;
  }

  if (Array.isArray(rule.enum) && !rule.enum.includes(value)) {
    errors[fieldPath] = pickMessage(rule, 'enum', 'Giá trị không nằm trong danh sách cho phép.');
    return undefined;
  }

  return value;
}

function validateBoolean(rawValue, rule, fieldPath, errors) {
  let value = rawValue;

  if (rule.coerce && typeof rawValue === 'string') {
    const normalized = rawValue.trim().toLowerCase();
    if (normalized === 'true') {
      value = true;
    } else if (normalized === 'false') {
      value = false;
    }
  }

  if (typeof value !== 'boolean') {
    errors[fieldPath] = pickMessage(rule, 'type', 'Giá trị phải là kiểu đúng/sai (boolean).');
    return undefined;
  }

  return value;
}

function validateArray(rawValue, rule, fieldPath, errors, unknownFields) {
  if (!Array.isArray(rawValue)) {
    errors[fieldPath] = pickMessage(rule, 'type', 'Giá trị phải là một danh sách (array).');
    return undefined;
  }

  if (rule.minItems !== undefined && rawValue.length < rule.minItems) {
    errors[fieldPath] = pickMessage(
      rule,
      'minItems',
      `Danh sách phải có ít nhất ${rule.minItems} phần tử.`,
    );
    return undefined;
  }

  if (rule.maxItems !== undefined && rawValue.length > rule.maxItems) {
    errors[fieldPath] = pickMessage(
      rule,
      'maxItems',
      `Danh sách không được vượt quá ${rule.maxItems} phần tử.`,
    );
    return undefined;
  }

  if (!rule.items) {
    return [...rawValue];
  }

  const sanitizedItems = [];
  for (let i = 0; i < rawValue.length; i += 1) {
    const itemErrors = {};
    const sanitizedItem = validateField(
      rawValue[i],
      rule.items,
      fieldPath,
      itemErrors,
      unknownFields,
    );
    if (Object.keys(itemErrors).length > 0) {
      errors[fieldPath] = Object.values(itemErrors)[0];
      return undefined;
    }
    sanitizedItems.push(sanitizedItem);
  }

  return sanitizedItems;
}

function validateField(rawValue, rule, fieldPath, errors, unknownFields) {
  if (rawValue === undefined) {
    if (rule.required) {
      errors[fieldPath] = pickMessage(rule, 'required', 'Trường này là bắt buộc.');
    }
    return undefined;
  }

  if (rawValue === null) {
    if (rule.nullable) {
      return null;
    }
    errors[fieldPath] = rule.required
      ? pickMessage(rule, 'required', 'Trường này là bắt buộc.')
      : pickMessage(rule, 'type', 'Giá trị không hợp lệ.');
    return undefined;
  }

  let sanitized;
  switch (rule.type) {
    case 'string':
    case 'email':
    case 'date':
    case 'time':
    case 'url':
      sanitized = validateStringLike(rawValue, rule, fieldPath, errors);
      break;
    case 'number':
    case 'integer':
      sanitized = validateNumberLike(rawValue, rule, fieldPath, errors);
      break;
    case 'boolean':
      sanitized = validateBoolean(rawValue, rule, fieldPath, errors);
      break;
    case 'array':
      sanitized = validateArray(rawValue, rule, fieldPath, errors, unknownFields);
      break;
    case 'object': {
      if (!isPlainObject(rawValue)) {
        errors[fieldPath] = pickMessage(rule, 'type', 'Giá trị phải là đối tượng (object) hợp lệ.');
        return undefined;
      }
      if (rule.properties) {
        const nested = validateSchemaObject(rawValue, rule.properties, {
          unknownFields,
          prefix: fieldPath,
        });
        if (Object.keys(nested.errors).length > 0) {
          Object.assign(errors, nested.errors);
          return undefined;
        }
        sanitized = nested.data;
      } else {
        sanitized = {};
      }
      break;
    }
    default:
      errors[fieldPath] = pickMessage(rule, 'type', 'Kiểu dữ liệu không được hỗ trợ.');
      return undefined;
  }

  if (errors[fieldPath] === undefined && typeof rule.custom === 'function') {
    const customError = rule.custom(sanitized);
    if (typeof customError === 'string' && customError.trim()) {
      errors[fieldPath] = customError;
      return undefined;
    }
  }

  return sanitized;
}

export function validateSchemaObject(input, schema, { unknownFields = 'strip', prefix = '' } = {}) {
  const errors = {};
  const data = {};

  const source = isPlainObject(input) ? input : {};
  const allowedKeys = new Set(Object.keys(schema));

  if (unknownFields === 'reject' && isPlainObject(input)) {
    for (const key of Object.keys(input)) {
      if (FORBIDDEN_KEYS.has(key) || !allowedKeys.has(key)) {
        const fieldPath = prefix ? `${prefix}.${key}` : key;
        errors[fieldPath] = 'Trường này không được hỗ trợ.';
      }
    }
  }

  for (const [key, rule] of Object.entries(schema)) {
    if (FORBIDDEN_KEYS.has(key)) {
      continue;
    }
    const fieldPath = prefix ? `${prefix}.${key}` : key;
    const rawValue = Object.prototype.hasOwnProperty.call(source, key) ? source[key] : undefined;
    const value = validateField(rawValue, rule, fieldPath, errors, unknownFields);
    if (value !== undefined) {
      data[key] = value;
    }
  }

  return { data, errors };
}

/**
 * Request validation middleware for body, params, and query.
 * - Enforces strict types (preventing object/NoSQL payloads like {"$ne": null} from causing 500s).
 * - Strips (default) or rejects unknown fields not declared in the schema.
 * - Passes a 400 VALIDATION_ERROR with field-level messages to the centralized error handler.
 */
export function validate(schemas = {}, options = {}) {
  const { message = 'Dữ liệu gửi lên không hợp lệ.', unknownFields = 'strip', refine } = options;

  return function validateRequest(req, _res, next) {
    const allErrors = {};
    const validated = {};

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) {
        continue;
      }

      const rawPart = req[part];
      if (part === 'body' && rawPart !== undefined && !isPlainObject(rawPart)) {
        // Populate required field messages if body is not a JSON object (e.g. array/primitive)
        const { errors } = validateSchemaObject({}, schema, { unknownFields: 'strip' });
        if (Object.keys(errors).length > 0) {
          Object.assign(allErrors, errors);
        } else {
          allErrors.body = 'Dữ liệu gửi lên phải là đối tượng JSON hợp lệ.';
        }
        continue;
      }

      const { data, errors } = validateSchemaObject(rawPart, schema, { unknownFields });
      if (Object.keys(errors).length > 0) {
        Object.assign(allErrors, errors);
      } else {
        validated[part] = data;
      }
    }

    if (Object.keys(allErrors).length === 0 && typeof refine === 'function') {
      const addError = (field, msg) => {
        if (typeof field === 'string' && field && typeof msg === 'string' && msg.trim()) {
          allErrors[field] = msg;
        }
      };
      refine(validated, addError, req);
    }

    if (Object.keys(allErrors).length > 0) {
      return next(badRequest(message, allErrors));
    }

    if (validated.params !== undefined) {
      req.params = validated.params;
    }
    if (validated.query !== undefined) {
      req.query = validated.query;
    }
    if (validated.body !== undefined) {
      req.body = validated.body;
    }
    req.validated = validated;

    return next();
  };
}

export default validate;
