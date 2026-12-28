export const DEFAULT_ROUTE_BY_ROLE = {
  customer: '/my-bookings',
  staff: '/staff',
  admin: '/advice',
  superadmin: '/superadmin',
};

export const ROLE_HOME_CTA = {
  customer: { to: '/my-bookings', label: 'Lịch chụp của tôi' },
  staff: { to: '/staff', label: 'Công việc của tôi' },
  admin: { to: '/advice', label: 'Tư vấn và lịch' },
  superadmin: { to: '/superadmin', label: 'Quản trị hệ thống' },
};

const DUMMY_ORIGIN = 'https://gradstudio.local';

function hasControlChar(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function getDefaultRouteForRole(role) {
  return DEFAULT_ROUTE_BY_ROLE[role] || '/';
}

export function getRoleHomeCta(role) {
  return ROLE_HOME_CTA[role] || null;
}

function isSafePathSegment(value, prefix) {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string') return false;
  if (hasControlChar(value) || value.includes('\\')) return false;
  return value.startsWith(prefix);
}

/**
 * Validate and reconstruct an internal return path (`pathname + search + hash`).
 * Rejects external origins, protocol-relative URLs, backslashes, control characters,
 * and `/login` targets that would cause a redirect loop.
 */
export function sanitizeReturnFrom(from) {
  if (!from) return null;

  let candidate = '';

  if (typeof from === 'string') {
    if (
      !from.startsWith('/') ||
      from.startsWith('//') ||
      from.includes('\\') ||
      hasControlChar(from)
    ) {
      return null;
    }
    candidate = from;
  } else if (typeof from === 'object') {
    const { pathname, search = '', hash = '' } = from;
    if (
      typeof pathname !== 'string' ||
      !pathname.startsWith('/') ||
      pathname.startsWith('//') ||
      pathname.includes('\\') ||
      hasControlChar(pathname)
    ) {
      return null;
    }
    if (!isSafePathSegment(search, '?') || !isSafePathSegment(hash, '#')) {
      return null;
    }
    candidate = `${pathname}${search}${hash}`;
  } else {
    return null;
  }

  try {
    const parsed = new URL(candidate, DUMMY_ORIGIN);
    if (parsed.origin !== DUMMY_ORIGIN) return null;
    if (!parsed.pathname.startsWith('/') || parsed.pathname.startsWith('//')) return null;
    if (parsed.pathname === '/login' || parsed.pathname.startsWith('/login/')) return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function getReturnPath(from, role) {
  return sanitizeReturnFrom(from) || getDefaultRouteForRole(role);
}
