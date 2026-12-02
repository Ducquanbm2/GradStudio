const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function isValidCalendarDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function isValidTime24h(value) {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

export function validatePreferredDate(value, badInput = false) {
  if (badInput) return 'Ngày mong muốn không hợp lệ (YYYY-MM-DD).';
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) return 'Vui lòng chọn ngày chụp mong muốn.';
  if (!isValidCalendarDate(trimmed)) return 'Ngày mong muốn không hợp lệ (YYYY-MM-DD).';
  return true;
}

export function validatePreferredTime(value, badInput = false) {
  if (badInput) return 'Giờ mong muốn không hợp lệ (HH:mm).';
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) return 'Vui lòng chọn giờ chụp mong muốn.';
  if (!isValidTime24h(trimmed)) return 'Giờ mong muốn không hợp lệ (HH:mm).';
  return true;
}

export function validateBookingMessage(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length < 5) return 'Tin nhắn cần có ít nhất 5 ký tự.';
  if (trimmed.length > 1000) return 'Tin nhắn tối đa 1000 ký tự.';
  return true;
}

export function validateChatMessageContent(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length < 1) return 'Vui lòng nhập nội dung tin nhắn (1–1000 ký tự).';
  if (trimmed.length > 1000) return 'Vui lòng nhập nội dung tin nhắn (1–1000 ký tự).';
  return true;
}

export function validateProposalDecision(value) {
  if (value === 'accepted' || value === 'rejected') return true;
  return 'Vui lòng chọn Đồng ý hoặc Từ chối khung giờ đề xuất.';
}

export function validateOptionalNote500(value) {
  if (value === undefined || value === null || value === '') return true;
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length > 500) return 'Ghi chú tối đa 500 ký tự.';
  return true;
}
