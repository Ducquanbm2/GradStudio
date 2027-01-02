import assert from 'node:assert/strict';
import { after, beforeEach, describe, test } from 'node:test';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { seedDatabase } from '../src/db/seed.js';

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertErrorShape(
  body,
  { expectedCode, requireFields = false, expectedFieldKeys = [], expectEmptyFields = false } = {},
) {
  assert.ok(isPlainObject(body), 'Error body must be a JSON object');
  assert.ok(isPlainObject(body.error), 'Error body must contain an "error" object');

  const { code, message, fields } = body.error;
  assert.equal(typeof code, 'string');
  assert.match(code, /^[A-Z0-9_]+$/);
  if (expectedCode) {
    assert.equal(code, expectedCode);
  }
  assert.equal(typeof message, 'string');
  assert.ok(message.trim().length > 0);
  assert.ok(isPlainObject(fields));

  if (requireFields) {
    assert.ok(Object.keys(fields).length > 0);
  }
  for (const key of expectedFieldKeys) {
    assert.equal(typeof fields[key], 'string', `Expected error message for fields.${key}`);
    assert.ok(fields[key].trim().length > 0);
  }
  if (expectEmptyFields) {
    assert.deepEqual(fields, {});
  }

  const serialized = JSON.stringify(body);
  assert.equal(/\n\s+at\s+/.test(serialized), false, 'Response must not leak stack trace');
  assert.equal(serialized.includes('node_modules'), false, 'Response must not leak internal paths');
}

function assertNoPasswordLeak(body) {
  const serialized = JSON.stringify(body ?? {});
  assert.equal(serialized.includes('password_hash'), false);
  assert.equal(serialized.includes('passwordHash'), false);
  assert.equal(serialized.includes('minh-admin-demo'), false);
  assert.equal(serialized.includes('thao-demo'), false);
}

async function loginAs(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(res.status, 200, `Login failed for ${email}: ${JSON.stringify(res.body)}`);
  return res.body.token;
}

async function getDemoTokens() {
  const [linh, mai, thao, superadmin] = await Promise.all([
    loginAs('linh@gradstudio.test', 'linh-demo'),
    loginAs('mai@gradstudio.test', 'mai-demo'),
    loginAs('thao@gradstudio.test', 'thao-demo'),
    loginAs('superadmin@gradstudio.test', 'superadmin-demo'),
  ]);
  return { linh, mai, thao, superadmin };
}

describe('Admin Accounts & System Settings API (S4, R9 & PO #7 Q4/Q13)', () => {
  beforeEach(async () => {
    await seedDatabase();
  });

  after(async () => {
    await pool.end();
  });

  test('S4 superadmin-only admin accounts enforce role guard, bcryptjs hashing, case-insensitive duplicate 409, and ignore client role elevation', async () => {
    const tokens = await getDemoTokens();

    // Unauthenticated & non-superadmin GET
    const noAuthGet = await request(app).get('/api/admin/accounts');
    assert.equal(noAuthGet.status, 401);
    assertErrorShape(noAuthGet.body, { expectedCode: 'UNAUTHORIZED', expectEmptyFields: true });

    for (const token of [tokens.thao, tokens.linh, tokens.mai]) {
      const forbiddenGet = await request(app)
        .get('/api/admin/accounts')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(forbiddenGet.status, 403);
      assertErrorShape(forbiddenGet.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });

      const forbiddenPost = await request(app)
        .post('/api/admin/accounts')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Phụ', email: 'phu@gradstudio.test', password: 'phu-admin-demo' });
      assert.equal(forbiddenPost.status, 403);
      assertErrorShape(forbiddenPost.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });
    }

    // Superadmin GET lists admin accounts without leaking passwords
    const listRes = await request(app)
      .get('/api/admin/accounts')
      .set('Authorization', `Bearer ${tokens.superadmin}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.accounts.some((a) => a.id === 'u-thao' && a.role === 'admin'));
    assertNoPasswordLeak(listRes.body);

    // Validation 400
    const badRes = await request(app)
      .post('/api/admin/accounts')
      .set('Authorization', `Bearer ${tokens.superadmin}`)
      .send({ name: 'A', email: 'khong-hop-le', password: '123' });
    assert.equal(badRes.status, 400);
    assertErrorShape(badRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['name', 'email', 'password'],
    });

    // Create Admin ignoring role: 'superadmin' elevation; bcryptjs hash persisted
    const createRes = await request(app)
      .post('/api/admin/accounts')
      .set('Authorization', `Bearer ${tokens.superadmin}`)
      .send({
        name: 'Minh',
        email: 'minh@gradstudio.test',
        password: 'minh-admin-demo',
        role: 'superadmin',
      });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.account.name, 'Minh');
    assert.equal(createRes.body.account.email, 'minh@gradstudio.test');
    assert.equal(createRes.body.account.role, 'admin');
    assertNoPasswordLeak(createRes.body);

    const { rows: dbUsers } = await pool.query(
      'SELECT role, password_hash FROM users WHERE LOWER(email) = $1',
      ['minh@gradstudio.test'],
    );
    assert.equal(dbUsers.length, 1);
    assert.equal(dbUsers[0].role, 'admin');
    assert.match(dbUsers[0].password_hash, /^\$2[aby]\$/);
    assert.equal(await bcrypt.compare('minh-admin-demo', dbUsers[0].password_hash), true);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'minh@gradstudio.test', password: 'minh-admin-demo' });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.user.role, 'admin');

    // Case-insensitive duplicate email -> 409 CONFLICT
    const dupRes = await request(app)
      .post('/api/admin/accounts')
      .set('Authorization', `Bearer ${tokens.superadmin}`)
      .send({
        name: 'Thảo Trùng',
        email: 'THAO@GRADSTUDIO.TEST',
        password: 'thao-demo-2',
      });
    assert.equal(dupRes.status, 409);
    assertErrorShape(dupRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });
  });

  test('S4 system settings enforce superadmin-only writes, admin/superadmin reads, and validation rules', async () => {
    const tokens = await getDemoTokens();

    const noAuth = await request(app).get('/api/admin/settings');
    assert.equal(noAuth.status, 401);
    assertErrorShape(noAuth.body, { expectedCode: 'UNAUTHORIZED', expectEmptyFields: true });

    for (const token of [tokens.linh, tokens.mai]) {
      const forbiddenGet = await request(app)
        .get('/api/admin/settings')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(forbiddenGet.status, 403);
      assertErrorShape(forbiddenGet.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });
    }

    for (const token of [tokens.thao, tokens.linh, tokens.mai]) {
      const forbiddenPut = await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${token}`)
        .send({ openingHours: { start: '08:00', end: '21:00' }, reminderHoursBefore: 12 });
      assert.equal(forbiddenPut.status, 403);
      assertErrorShape(forbiddenPut.body, { expectedCode: 'FORBIDDEN', expectEmptyFields: true });
    }

    for (const token of [tokens.thao, tokens.superadmin]) {
      const getRes = await request(app)
        .get('/api/admin/settings')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(getRes.status, 200);
      assert.deepEqual(getRes.body.settings.openingHours, { start: '08:00', end: '20:00' });
      assert.equal(getRes.body.settings.reminderHoursBefore, 24);
    }

    // Both openingHours and reminderHoursBefore errors reported together
    const badRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${tokens.superadmin}`)
      .send({ openingHours: { start: '20:00', end: '08:00' }, reminderHoursBefore: 0 });
    assert.equal(badRes.status, 400);
    assertErrorShape(badRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectedFieldKeys: ['openingHours', 'reminderHoursBefore'],
    });

    const okRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${tokens.superadmin}`)
      .send({ openingHours: { start: '08:00', end: '21:00' }, reminderHoursBefore: 12 });
    assert.equal(okRes.status, 200);
    assert.deepEqual(okRes.body.settings.openingHours, { start: '08:00', end: '21:00' });
    assert.equal(okRes.body.settings.reminderHoursBefore, 12);

    const verifyRes = await request(app)
      .get('/api/admin/settings')
      .set('Authorization', `Bearer ${tokens.thao}`);
    assert.equal(verifyRes.status, 200);
    assert.deepEqual(verifyRes.body.settings.openingHours, { start: '08:00', end: '21:00' });
    assert.equal(verifyRes.body.settings.reminderHoursBefore, 12);
  });

  test('R9 and PO #7 Q4/Q13 updating settings preserves existing reminders and existing bookings while applying to future reschedules', async () => {
    const tokens = await getDemoTokens();

    const { rows: beforeReminders } = await pool.query(
      `SELECT id, remind_at FROM notifications WHERE id IN ('N-GS-1023-REMINDER', 'N-GS-1021-REMINDER') ORDER BY id ASC`,
    );
    const beforeMap = new Map(
      beforeReminders.map((r) => [r.id, new Date(r.remind_at).toISOString()]),
    );

    const putRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${tokens.superadmin}`)
      .send({ openingHours: { start: '09:00', end: '18:00' }, reminderHoursBefore: 48 });
    assert.equal(putRes.status, 200);

    // Existing reminders remain unchanged (PO #7 Q13)
    const { rows: afterReminders } = await pool.query(
      `SELECT id, remind_at FROM notifications WHERE id IN ('N-GS-1023-REMINDER', 'N-GS-1021-REMINDER') ORDER BY id ASC`,
    );
    for (const row of afterReminders) {
      assert.equal(new Date(row.remind_at).toISOString(), beforeMap.get(row.id));
    }

    // Existing booking GS-1021 remains unchanged (PO #7 Q4)
    const { rows: beforeBooking } = await pool.query(
      `SELECT booking_date, shoot_start, shoot_end FROM bookings WHERE id = 'GS-1021'`,
    );
    assert.equal(beforeBooking[0].booking_date, '2026-10-28');
    assert.equal(String(beforeBooking[0].shoot_start).trim(), '10:00');
    assert.equal(String(beforeBooking[0].shoot_end).trim(), '12:00');

    // Rescheduling outside new 09:00-18:00 opening hours -> 409 CONFLICT
    const outsideRes = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        action: 'reschedule',
        date: '2026-10-29',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '17:00',
        shootEnd: '19:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(outsideRes.status, 409);
    assertErrorShape(outsideRes.body, { expectedCode: 'CONFLICT', expectEmptyFields: true });

    // Rescheduling inside new opening hours recalculates reminder with NEW 48h lead time!
    const okResched = await request(app)
      .patch('/api/bookings/GS-1021')
      .set('Authorization', `Bearer ${tokens.thao}`)
      .send({
        action: 'reschedule',
        date: '2026-10-29',
        makeupStart: null,
        makeupEnd: null,
        makeupStaffId: null,
        shootStart: '10:00',
        shootEnd: '12:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      });
    assert.equal(okResched.status, 200);

    const { rows: updatedNotif } = await pool.query(
      `SELECT remind_at FROM notifications WHERE id = 'N-GS-1021-REMINDER'`,
    );
    const expectedMs = Date.parse('2026-10-29T10:00:00+07:00') - 48 * 3600 * 1000;
    assert.equal(new Date(updatedNotif[0].remind_at).getTime(), expectedMs);
  });
});
