const vndNumberFormatter = new Intl.NumberFormat('vi-VN');
const viDateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});
const viDateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Ho_Chi_Minh',
});
const viTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function formatCurrencyVnd(amount) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) return '—';
  return `${vndNumberFormatter.format(numericAmount)}đ`;
}

export function formatDateVi(dateString) {
  if (typeof dateString !== 'string' || !dateString.trim()) return '—';
  const trimmed = dateString.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsedUtc = new Date(`${trimmed}T00:00:00Z`);
    if (!Number.isNaN(parsedUtc.getTime())) {
      return viDateFormatter.format(parsedUtc);
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return viDateFormatter.format(parsed);
  }

  return trimmed;
}

export function formatDateTimeVi(isoString) {
  if (typeof isoString !== 'string' || !isoString.trim()) return '—';
  const parsed = new Date(isoString.trim());
  if (Number.isNaN(parsed.getTime())) return isoString.trim();
  return viDateTimeFormatter.format(parsed);
}

export function formatTimeVi(isoString) {
  if (typeof isoString !== 'string' || !isoString.trim()) return '';
  const parsed = new Date(isoString.trim());
  if (Number.isNaN(parsed.getTime())) return '';
  return viTimeFormatter.format(parsed);
}
