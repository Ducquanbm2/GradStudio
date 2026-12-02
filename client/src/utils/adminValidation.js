import { isValidTime24h } from './chatValidation.js';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export function validateCancelReason(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length < 5) {
    return 'Vui lòng nhập lý do hủy tối thiểu 5 ký tự.';
  }
  if (trimmed.length > 300) {
    return 'Lý do hủy tối đa 300 ký tự.';
  }
  return true;
}

export function validateFinalLinkUrl(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length < 10 || trimmed.length > 500 || !/^https?:\/\//.test(trimmed)) {
    return 'Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.';
  }
  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname) {
      return 'Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.';
    }
    return true;
  } catch {
    return 'Vui lòng nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.';
  }
}

export function validateAdminName(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length < 2 || trimmed.length > 80) {
    return 'Tên hiển thị phải từ 2 đến 80 ký tự.';
  }
  return true;
}

export function validateAdminEmail(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length < 5 || trimmed.length > 120 || !EMAIL_PATTERN.test(trimmed)) {
    return 'Email không đúng định dạng.';
  }
  return true;
}

export function validateAdminPassword(value) {
  if (typeof value !== 'string' || value.length < 6) {
    return 'Mật khẩu phải có ít nhất 6 ký tự.';
  }
  if (value.length > 100) {
    return 'Mật khẩu không được vượt quá 100 ký tự.';
  }
  return true;
}

export function validateReminderHours(value, badInput = false) {
  if (badInput) {
    return 'Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.';
  }
  const raw = typeof value === 'string' ? value.trim() : String(value ?? '');
  if (!/^-?\d+$/.test(raw)) {
    return 'Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.';
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 168) {
    return 'Thời gian nhắc lịch phải là số nguyên từ 1 đến 168 giờ.';
  }
  return true;
}

export function validateOpeningHoursPair(
  openingStart,
  openingEnd,
  startBadInput = false,
  endBadInput = false,
) {
  const errors = {};
  if (startBadInput || !isValidTime24h(openingStart)) {
    errors.openingStart = 'Vui lòng nhập giờ mở cửa hợp lệ (HH:mm).';
  }
  if (endBadInput || !isValidTime24h(openingEnd)) {
    errors.openingEnd = 'Vui lòng nhập giờ đóng cửa hợp lệ (HH:mm).';
  } else if (!errors.openingStart && openingStart >= openingEnd) {
    errors.openingEnd = 'Giờ đóng cửa phải sau giờ mở cửa.';
  }
  return errors;
}
