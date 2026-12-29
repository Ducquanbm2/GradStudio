import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { forbidden, unauthorized } from '../utils/appError.js';

export const VALID_ROLES = Object.freeze(['customer', 'staff', 'admin', 'superadmin']);

const VALID_ROLE_SET = new Set(VALID_ROLES);

function extractBearerToken(authorizationHeader) {
  if (typeof authorizationHeader !== 'string') {
    return null;
  }

  const trimmed = authorizationHeader.trim();
  if (!trimmed) {
    return null;
  }

  const parts = trimmed.split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
    return null;
  }

  return parts[1];
}

/**
 * Verifies the Bearer JWT using HS256 and env.JWT_SECRET (no fallback, no jwt.decode).
 * Populates req.user strictly from the verified JWT claims.
 */
export function requireAuth(req, _res, next) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return next(unauthorized('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'));
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
  } catch {
    return next(unauthorized('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'));
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return next(unauthorized('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'));
  }

  const userId =
    typeof payload.sub === 'string' && payload.sub.trim()
      ? payload.sub.trim()
      : typeof payload.id === 'string' && payload.id.trim()
        ? payload.id.trim()
        : null;

  const role = typeof payload.role === 'string' ? payload.role : null;

  if (!userId || !role || !VALID_ROLE_SET.has(role)) {
    return next(unauthorized('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'));
  }

  req.user = Object.freeze({
    id: userId,
    role,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    name: typeof payload.name === 'string' ? payload.name : undefined,
  });

  return next();
}

/**
 * Enforces role-based authorization strictly from req.user.role (verified JWT claim),
 * never reading role from req.body, req.query, or custom headers.
 */
export function requireRole(...allowedRoles) {
  const allowed = new Set(
    allowedRoles.flat().filter((role) => typeof role === 'string' && VALID_ROLE_SET.has(role)),
  );

  return function roleGuard(req, _res, next) {
    if (!req.user || typeof req.user.role !== 'string') {
      return next(unauthorized('Bạn cần đăng nhập để thực hiện thao tác này.'));
    }

    if (!allowed.has(req.user.role)) {
      return next(forbidden('Bạn không có quyền thực hiện thao tác này.'));
    }

    return next();
  };
}

export default {
  VALID_ROLES,
  requireAuth,
  requireRole,
};
