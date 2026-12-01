const vndNumberFormatter = new Intl.NumberFormat('vi-VN');
const viDateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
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
