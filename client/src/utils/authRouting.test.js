import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROUTE_BY_ROLE,
  getDefaultRouteForRole,
  getReturnPath,
  getRoleHomeCta,
  sanitizeReturnFrom,
} from './authRouting.js';

describe('authRouting', () => {
  it('maps each role to its default route and falls back to / for unknown roles', () => {
    assert.equal(getDefaultRouteForRole('customer'), '/review');
    assert.equal(getDefaultRouteForRole('staff'), '/staff');
    assert.equal(getDefaultRouteForRole('admin'), '/advice');
    assert.equal(getDefaultRouteForRole('superadmin'), '/superadmin');
    assert.equal(getDefaultRouteForRole('unknown'), '/');
    assert.equal(getDefaultRouteForRole(null), '/');
    assert.deepEqual(Object.keys(DEFAULT_ROUTE_BY_ROLE), [
      'customer',
      'staff',
      'admin',
      'superadmin',
    ]);
  });

  it('returns role home CTA metadata when authenticated', () => {
    assert.deepEqual(getRoleHomeCta('customer'), { to: '/review', label: 'Lịch chụp của tôi' });
    assert.deepEqual(getRoleHomeCta('staff'), { to: '/staff', label: 'Công việc của tôi' });
    assert.deepEqual(getRoleHomeCta('admin'), { to: '/advice', label: 'Tư vấn và lịch' });
    assert.deepEqual(getRoleHomeCta('superadmin'), { to: '/superadmin', label: 'Quản trị hệ thống' });
    assert.equal(getRoleHomeCta(null), null);
  });

  it('preserves pathname, search, and hash for valid internal locations', () => {
    const from = { pathname: '/review', search: '?tab=details', hash: '#summary' };
    assert.equal(sanitizeReturnFrom(from), '/review?tab=details#summary');
    assert.equal(getReturnPath(from, 'customer'), '/review?tab=details#summary');

    assert.equal(
      getReturnPath({ pathname: '/advice' }, 'admin'),
      '/advice',
    );
  });

  it('keeps valid cross-role from paths so ProtectedRoute enforces 403', () => {
    assert.equal(getReturnPath({ pathname: '/advice' }, 'customer'), '/advice');
    assert.equal(getReturnPath({ pathname: '/superadmin' }, 'admin'), '/superadmin');
  });

  it('rejects external URLs, protocol-relative paths, backslashes, and control characters', () => {
    const unsafeInputs = [
      'https://evil.example/review',
      'http://localhost:3000/review',
      '//evil.example/review',
      { pathname: '//evil.example/review' },
      { pathname: '/\\evil.example' },
      { pathname: '/review\\..\\admin' },
      { pathname: '/review', search: '?next=\\evil' },
      { pathname: '/review', hash: '#\nscript' },
      { pathname: '/review\u0000' },
      { pathname: 'review' },
      { pathname: '/review', search: 'tab=details' },
      { pathname: '/review', hash: 'summary' },
    ];

    for (const input of unsafeInputs) {
      assert.equal(sanitizeReturnFrom(input), null);
      assert.equal(getReturnPath(input, 'customer'), '/review');
    }
  });

  it('rejects /login destinations to prevent redirect loops', () => {
    assert.equal(sanitizeReturnFrom({ pathname: '/login' }), null);
    assert.equal(sanitizeReturnFrom({ pathname: '/login', search: '?next=/review' }), null);
    assert.equal(sanitizeReturnFrom({ pathname: '/login/callback' }), null);
    assert.equal(getReturnPath({ pathname: '/login' }, 'admin'), '/advice');
  });
});
