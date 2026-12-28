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
    assert.equal(getDefaultRouteForRole('customer'), '/my-bookings');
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
    assert.deepEqual(getRoleHomeCta('customer'), {
      to: '/my-bookings',
      label: 'Lịch chụp của tôi',
    });
    assert.deepEqual(getRoleHomeCta('staff'), { to: '/staff', label: 'Công việc của tôi' });
    assert.deepEqual(getRoleHomeCta('admin'), { to: '/advice', label: 'Tư vấn và lịch' });
    assert.deepEqual(getRoleHomeCta('superadmin'), {
      to: '/superadmin',
      label: 'Quản trị hệ thống',
    });
    assert.equal(getRoleHomeCta(null), null);
  });

  it('preserves pathname, search, and hash for valid internal locations', () => {
    const from = { pathname: '/my-bookings', search: '?bookingId=GS-1024', hash: '#summary' };
    assert.equal(sanitizeReturnFrom(from), '/my-bookings?bookingId=GS-1024#summary');
    assert.equal(getReturnPath(from, 'customer'), '/my-bookings?bookingId=GS-1024#summary');

    assert.equal(getReturnPath({ pathname: '/advice' }, 'admin'), '/advice');
  });

  it('keeps valid cross-role from paths so ProtectedRoute enforces 403', () => {
    assert.equal(getReturnPath({ pathname: '/advice' }, 'customer'), '/advice');
    assert.equal(getReturnPath({ pathname: '/superadmin' }, 'admin'), '/superadmin');
  });

  it('rejects external URLs, protocol-relative paths, backslashes, and control characters', () => {
    const unsafeInputs = [
      'https://evil.example/my-bookings',
      'http://localhost:3000/my-bookings',
      '//evil.example/my-bookings',
      { pathname: '//evil.example/my-bookings' },
      { pathname: '/\\evil.example' },
      { pathname: '/my-bookings\\..\\admin' },
      { pathname: '/my-bookings', search: '?next=\\evil' },
      { pathname: '/my-bookings', hash: '#\nscript' },
      { pathname: '/my-bookings\u0000' },
      { pathname: 'my-bookings' },
      { pathname: '/my-bookings', search: 'tab=details' },
      { pathname: '/my-bookings', hash: 'summary' },
    ];

    for (const input of unsafeInputs) {
      assert.equal(sanitizeReturnFrom(input), null);
      assert.equal(getReturnPath(input, 'customer'), '/my-bookings');
    }
  });

  it('rejects /login destinations to prevent redirect loops', () => {
    assert.equal(sanitizeReturnFrom({ pathname: '/login' }), null);
    assert.equal(sanitizeReturnFrom({ pathname: '/login', search: '?next=/review' }), null);
    assert.equal(sanitizeReturnFrom({ pathname: '/login/callback' }), null);
    assert.equal(getReturnPath({ pathname: '/login' }, 'admin'), '/advice');
  });
});
