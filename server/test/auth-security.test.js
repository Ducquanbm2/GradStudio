import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import env from '../src/config/env.js';
import { pool } from '../src/db/pool.js';
import { seedDatabase } from '../src/db/seed.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertNoStackLeak(body) {
  const serialized = JSON.stringify(body ?? {});
  assert.equal(Object.prototype.hasOwnProperty.call(body ?? {}, 'stack'), false);
  if (isPlainObject(body?.error)) {
    assert.equal(Object.prototype.hasOwnProperty.call(body.error, 'stack'), false);
  }
  assert.equal(/\n\s+at\s+/.test(serialized), false, 'Response must not expose stack traces');
  assert.equal(
    serialized.includes('node_modules'),
    false,
    'Response must not expose internal paths',
  );
}

function assertErrorShape(
  body,
  { expectedCode, requireFields = false, expectedFieldKeys = [], expectEmptyFields = false } = {},
) {
  assert.ok(isPlainObject(body), 'Error response body must be a JSON object');
  assert.ok(isPlainObject(body.error), 'Error response must contain an "error" object');

  const { code, message, fields } = body.error;
  assert.equal(typeof code, 'string', 'error.code must be a string');
  assert.match(code, /^[A-Z0-9_]+$/, 'error.code must be UPPER_SNAKE_CASE');

  if (expectedCode) {
    if (Array.isArray(expectedCode)) {
      assert.ok(
        expectedCode.includes(code),
        `Expected error.code to be one of ${expectedCode.join(', ')}, got ${code}`,
      );
    } else {
      assert.equal(code, expectedCode);
    }
  }

  assert.equal(typeof message, 'string', 'error.message must be a string');
  assert.ok(message.trim().length > 0, 'error.message must not be empty');
  assert.ok(isPlainObject(fields), 'error.fields must be a plain object');

  if (requireFields) {
    assert.ok(
      Object.keys(fields).length > 0,
      'error.fields must include field-level error messages',
    );
    for (const [key, val] of Object.entries(fields)) {
      assert.equal(typeof val, 'string', `error.fields.${key} must be a string`);
      assert.ok(val.trim().length > 0, `error.fields.${key} must not be empty`);
    }
  }

  for (const key of expectedFieldKeys) {
    assert.equal(
      typeof fields[key],
      'string',
      `Expected validation message for error.fields.${key}`,
    );
    assert.ok(fields[key].trim().length > 0, `error.fields.${key} must not be empty`);
  }

  if (expectEmptyFields) {
    assert.deepEqual(fields, {});
  }

  assertNoStackLeak(body);
}

function assertNoPasswordLeak(body) {
  const serialized = JSON.stringify(body ?? {});
  assert.equal(
    serialized.includes('password_hash'),
    false,
    'Response must not expose password_hash',
  );
  assert.equal(serialized.includes('passwordHash'), false, 'Response must not expose passwordHash');
  assert.equal(
    serialized.includes('linh-demo'),
    false,
    'Response must not expose plaintext password',
  );
  assert.equal(
    serialized.includes('thao-demo'),
    false,
    'Response must not expose plaintext password',
  );
  assert.equal(
    serialized.includes('superadmin-demo'),
    false,
    'Response must not expose plaintext password',
  );
}

function toBase64Url(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

async function loginAs(email, password) {
  return request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send({ email, password });
}

describe('Auth, Security (S1-S3), Validation & Catalogue API', () => {
  before(async () => {
    await seedDatabase();
  });

  after(async () => {
    await pool.end();
  });

  test('S1 login and catalogue resist SQL and NoSQL injection', async () => {
    // Positive assertions so the test cannot pass trivially before routes exist
    const validLogin = await loginAs('linh@gradstudio.test', 'linh-demo');
    assert.equal(validLogin.status, 200);
    assert.equal(typeof validLogin.body?.token, 'string');
    assert.equal(validLogin.body?.user?.id, 'u-linh');

    const baselineCatalogue = await request(app).get('/api/catalogue');
    assert.equal(baselineCatalogue.status, 200);
    assert.ok(Array.isArray(baselineCatalogue.body?.services));
    assert.ok(Array.isArray(baselineCatalogue.body?.packages));
    assert.ok(Array.isArray(baselineCatalogue.body?.extras));
    assert.ok(Array.isArray(baselineCatalogue.body?.samplePhotos));
    assert.ok(Array.isArray(baselineCatalogue.body?.reviews));
    assert.ok(baselineCatalogue.body.packages.length > 0);

    const baselineCounts = {
      services: baselineCatalogue.body.services.length,
      packages: baselineCatalogue.body.packages.length,
      extras: baselineCatalogue.body.extras.length,
      samplePhotos: baselineCatalogue.body.samplePhotos.length,
      reviews: baselineCatalogue.body.reviews.length,
    };

    // SQLi & NoSQLi payloads against POST /api/auth/login
    const loginPayloads = [
      { email: "' OR '1'='1", password: 'any-password' },
      { email: "'; DROP TABLE users; --", password: 'any-password' },
      { email: 'linh@gradstudio.test', password: "' OR '1'='1" },
      { email: 'linh@gradstudio.test', password: "'; DROP TABLE users; --" },
      { email: { $ne: null }, password: 'linh-demo' },
      { email: 'linh@gradstudio.test', password: { $ne: null } },
      { email: { $ne: null }, password: { $ne: null } },
    ];

    for (const payload of loginPayloads) {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send(payload);

      assert.notEqual(
        res.status,
        500,
        `Login injection payload must not return 500: ${JSON.stringify(payload)}`,
      );
      assert.ok(
        res.status === 400 || res.status === 401,
        `Expected 400 or 401 for login injection payload, got ${res.status}`,
      );
      assertErrorShape(res.body, {
        expectedCode: res.status === 400 ? 'VALIDATION_ERROR' : 'INVALID_CREDENTIALS',
      });
      assert.equal(res.body.token, undefined);
      assert.equal(res.body.user, undefined);
      assertNoPasswordLeak(res.body);
    }

    // SQLi & NoSQLi payloads against GET /api/catalogue documented filter (serviceId)
    const serviceIdInjections = [
      `/api/catalogue?serviceId=${encodeURIComponent("' OR '1'='1")}`,
      `/api/catalogue?serviceId=${encodeURIComponent("'; DROP TABLE users; --")}`,
      '/api/catalogue?serviceId[$ne]=null',
    ];

    for (const url of serviceIdInjections) {
      const res = await request(app).get(url);
      assert.notEqual(res.status, 500, `Catalogue serviceId injection must not return 500: ${url}`);
      assert.equal(res.status, 400, `Invalid serviceId must return 400: ${url}`);
      assertErrorShape(res.body, {
        expectedCode: 'VALIDATION_ERROR',
        requireFields: true,
        expectedFieldKeys: ['serviceId'],
      });
    }

    // SQLi & NoSQLi payloads against search / filter / sort query params on GET /api/catalogue
    const catalogueQueryInjections = [
      `/api/catalogue?search=${encodeURIComponent("' OR '1'='1")}`,
      `/api/catalogue?search=${encodeURIComponent("'; DROP TABLE users; --")}`,
      '/api/catalogue?search[$ne]=null',
      `/api/catalogue?filter=${encodeURIComponent("' OR '1'='1")}`,
      `/api/catalogue?filter=${encodeURIComponent("'; DROP TABLE users; --")}`,
      '/api/catalogue?filter[$ne]=null',
      `/api/catalogue?sort=${encodeURIComponent("' OR '1'='1")}`,
      `/api/catalogue?sort=${encodeURIComponent('price; DROP TABLE users; --')}`,
      '/api/catalogue?sort[$ne]=null',
    ];

    for (const url of catalogueQueryInjections) {
      const res = await request(app).get(url);
      assert.notEqual(res.status, 500, `Catalogue query injection must not return 500: ${url}`);
      assert.ok(
        res.status === 200 || res.status === 400,
        `Expected 200 or 400 for catalogue query injection (${url}), got ${res.status}`,
      );

      if (res.status === 400) {
        assertErrorShape(res.body, { expectedCode: 'VALIDATION_ERROR' });
      } else {
        assert.ok(Array.isArray(res.body.services));
        assert.ok(Array.isArray(res.body.packages));
        assert.ok(Array.isArray(res.body.extras));
        assert.ok(Array.isArray(res.body.samplePhotos));
        assert.ok(Array.isArray(res.body.reviews));
        assert.ok(res.body.services.length <= baselineCounts.services);
        assert.ok(res.body.packages.length <= baselineCounts.packages);
        assert.ok(res.body.extras.length <= baselineCounts.extras);
        assert.ok(res.body.samplePhotos.length <= baselineCounts.samplePhotos);
        assert.ok(res.body.reviews.length <= baselineCounts.reviews);
        assertNoPasswordLeak(res.body);
      }
    }

    // SQLi payloads against GET /api/packages/:id
    const packageIdInjections = [
      `/api/packages/${encodeURIComponent("' OR '1'='1")}`,
      `/api/packages/${encodeURIComponent("'; DROP TABLE users; --")}`,
    ];

    for (const url of packageIdInjections) {
      const res = await request(app).get(url);
      assert.notEqual(res.status, 500, `Package id injection must not return 500: ${url}`);
      assert.ok(
        res.status === 400 || res.status === 404,
        `Expected 400 or 404 for package id injection, got ${res.status}`,
      );
      assertErrorShape(res.body, {
        expectedCode: res.status === 400 ? 'VALIDATION_ERROR' : 'NOT_FOUND',
      });
    }

    // Confirm users table was not dropped and valid login still works
    const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM users');
    assert.equal(rows[0].total, 7, 'users table must remain intact after SQLi attempts');

    const afterLogin = await loginAs('linh@gradstudio.test', 'linh-demo');
    assert.equal(afterLogin.status, 200);
  });

  test('S2 server refuses to start without JWT_SECRET', async () => {
    // Positive check: running app with valid JWT_SECRET responds to /api/health
    const healthRes = await request(app).get('/api/health');
    assert.equal(healthRes.status, 200);
    assert.deepEqual(healthRes.body, { ok: true });

    const cases = [
      { label: 'empty JWT_SECRET', value: '' },
      { label: 'whitespace-only JWT_SECRET', value: '   ' },
    ];

    const hasDotEnv = fs.existsSync(path.join(SERVER_ROOT, '.env'));
    if (!hasDotEnv) {
      cases.push({ label: 'unset JWT_SECRET', value: undefined });
    }

    for (const testCase of cases) {
      const childEnv = {
        ...process.env,
        DATABASE_URL: env.DATABASE_URL,
        PORT: '0',
      };

      if (testCase.value === undefined) {
        delete childEnv.JWT_SECRET;
      } else {
        childEnv.JWT_SECRET = testCase.value;
      }

      const result = spawnSync(process.execPath, ['src/index.js'], {
        cwd: SERVER_ROOT,
        env: childEnv,
        encoding: 'utf8',
        timeout: 5000,
      });

      assert.equal(
        result.signal,
        null,
        `Server must exit immediately rather than hang for ${testCase.label}`,
      );
      assert.notEqual(
        result.status,
        0,
        `Server must exit with non-zero status for ${testCase.label}`,
      );
      const output = `${result.stderr || ''}\n${result.stdout || ''}`;
      assert.match(
        output,
        /JWT_SECRET/i,
        `Server startup error must clearly mention JWT_SECRET for ${testCase.label}`,
      );
    }
  });

  test('S3 rejects untrusted Origin header', async () => {
    const untrustedOrigin = 'http://attacker.example';

    const res = await request(app).get('/api/catalogue').set('Origin', untrustedOrigin);

    // Must return 200 on the real route so the test fails before /api/catalogue is implemented
    assert.equal(res.status, 200);
    assert.notEqual(res.headers['access-control-allow-origin'], '*');
    assert.notEqual(res.headers['access-control-allow-origin'], untrustedOrigin);
    assert.equal(res.headers['access-control-allow-origin'], undefined);

    const preflightRes = await request(app)
      .options('/api/catalogue')
      .set('Origin', untrustedOrigin)
      .set('Access-Control-Request-Method', 'GET');

    assert.notEqual(preflightRes.headers['access-control-allow-origin'], '*');
    assert.notEqual(preflightRes.headers['access-control-allow-origin'], untrustedOrigin);
    assert.equal(preflightRes.headers['access-control-allow-origin'], undefined);
  });

  test('Auth login returns HS256 JWT (exp <= 24h), hides password_hash, and stores hashed passwords', async () => {
    const linhRes = await loginAs('linh@gradstudio.test', 'linh-demo');
    assert.equal(linhRes.status, 200);
    assert.equal(typeof linhRes.body.token, 'string');
    assert.deepEqual(linhRes.body.user, {
      id: 'u-linh',
      name: 'Linh',
      email: 'linh@gradstudio.test',
      role: 'customer',
      specialty: null,
    });
    assertNoPasswordLeak(linhRes.body);

    const linhDecoded = jwt.decode(linhRes.body.token, { complete: true });
    assert.ok(linhDecoded, 'JWT must be decodable');
    assert.equal(linhDecoded.header.alg, 'HS256');
    const linhVerified = jwt.verify(linhRes.body.token, env.JWT_SECRET, { algorithms: ['HS256'] });
    assert.equal(typeof linhVerified.iat, 'number');
    assert.equal(typeof linhVerified.exp, 'number');
    assert.ok(linhVerified.exp > linhVerified.iat, 'JWT exp must be after iat');
    assert.ok(linhVerified.exp - linhVerified.iat <= 24 * 60 * 60, 'JWT exp must be <= 24h');
    assert.equal(linhVerified.role, 'customer');

    const thaoRes = await loginAs('thao@gradstudio.test', 'thao-demo');
    assert.equal(thaoRes.status, 200);
    assert.equal(typeof thaoRes.body.token, 'string');
    assert.deepEqual(thaoRes.body.user, {
      id: 'u-thao',
      name: 'Thảo',
      email: 'thao@gradstudio.test',
      role: 'admin',
      specialty: null,
    });
    assertNoPasswordLeak(thaoRes.body);

    const thaoDecoded = jwt.decode(thaoRes.body.token, { complete: true });
    assert.equal(thaoDecoded.header.alg, 'HS256');
    const thaoVerified = jwt.verify(thaoRes.body.token, env.JWT_SECRET, { algorithms: ['HS256'] });
    assert.ok(thaoVerified.exp > thaoVerified.iat);
    assert.ok(thaoVerified.exp - thaoVerified.iat <= 24 * 60 * 60);
    assert.equal(thaoVerified.role, 'admin');

    // Verify passwords in users table are hashed and never stored in plaintext
    const { rows: users } = await pool.query('SELECT id, email, password_hash FROM users');
    assert.equal(users.length, 7);

    const demoPlaintexts = {
      'u-linh': 'linh-demo',
      'u-customer2': 'customer2-demo',
      'u-thao': 'thao-demo',
      'u-mai': 'mai-demo',
      'u-tuan': 'tuan-demo',
      'u-staff3': 'staff3-demo',
      'u-superadmin': 'superadmin-demo',
    };

    for (const user of users) {
      const plaintext = demoPlaintexts[user.id];
      assert.ok(plaintext, `Unexpected user id in seed: ${user.id}`);
      assert.notEqual(
        user.password_hash,
        plaintext,
        `Password for ${user.id} must not be plaintext`,
      );
      assert.match(
        user.password_hash,
        /^\$2[aby]\$\d{2}\$/,
        `Password for ${user.id} must be bcrypt-hashed`,
      );
      assert.equal(await bcrypt.compare(plaintext, user.password_hash), true);
    }
  });

  test('Auth login returns identical 401 status and error payload for wrong password and unknown email', async () => {
    // Positive check
    const validRes = await loginAs('linh@gradstudio.test', 'linh-demo');
    assert.equal(validRes.status, 200);

    const wrongPasswordRes = await loginAs('linh@gradstudio.test', 'sai-mat-khau-123');
    const unknownEmailRes = await loginAs('khong-ton-tai@gradstudio.test', 'sai-mat-khau-123');

    assert.equal(wrongPasswordRes.status, 401);
    assert.equal(unknownEmailRes.status, 401);

    assertErrorShape(wrongPasswordRes.body, {
      expectedCode: 'INVALID_CREDENTIALS',
      expectEmptyFields: true,
    });
    assertErrorShape(unknownEmailRes.body, {
      expectedCode: 'INVALID_CREDENTIALS',
      expectEmptyFields: true,
    });

    assert.deepEqual(
      wrongPasswordRes.body,
      unknownEmailRes.body,
      'Wrong password and unknown email must return the exact same 401 error body',
    );
  });

  test('Auth GET /api/auth/me returns 200 for valid token and 401 for missing/invalid/alg:none/expired/tampered tokens', async () => {
    const loginRes = await loginAs('linh@gradstudio.test', 'linh-demo');
    assert.equal(loginRes.status, 200);
    const validToken = loginRes.body.token;

    // 1. Valid token -> 200 OK
    const validMeRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${validToken}`);

    assert.equal(validMeRes.status, 200);
    assert.deepEqual(validMeRes.body, {
      user: {
        id: 'u-linh',
        name: 'Linh',
        email: 'linh@gradstudio.test',
        role: 'customer',
        specialty: null,
      },
    });
    assertNoPasswordLeak(validMeRes.body);

    // 2. Missing Authorization header -> 401
    const missingTokenRes = await request(app).get('/api/auth/me');
    assert.equal(missingTokenRes.status, 401);
    assertErrorShape(missingTokenRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // 3. Token signed with wrong secret -> 401
    const wrongSecretToken = jwt.sign(
      { sub: 'u-linh', id: 'u-linh', role: 'customer', email: 'linh@gradstudio.test' },
      `${env.JWT_SECRET}-wrong-secret`,
      { algorithm: 'HS256', expiresIn: '1h' },
    );
    const wrongSecretRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${wrongSecretToken}`);
    assert.equal(wrongSecretRes.status, 401);
    assertErrorShape(wrongSecretRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // 4. Token with alg: "none" -> 401
    const nowSec = Math.floor(Date.now() / 1000);
    const algNoneToken = `${toBase64Url({ alg: 'none', typ: 'JWT' })}.${toBase64Url({
      sub: 'u-linh',
      id: 'u-linh',
      role: 'superadmin',
      iat: nowSec,
      exp: nowSec + 3600,
    })}.`;
    const algNoneRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${algNoneToken}`);
    assert.equal(algNoneRes.status, 401);
    assertErrorShape(algNoneRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // 5. Expired token -> 401
    const expiredToken = jwt.sign(
      { sub: 'u-linh', id: 'u-linh', role: 'customer', email: 'linh@gradstudio.test' },
      env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: -60 },
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expiredRes.status, 401);
    assertErrorShape(expiredRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    // 6. Tampered payload token (valid header + modified payload + original signature) -> 401
    const [headerPart, payloadPart, signaturePart] = validToken.split('.');
    const parsedPayload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
    const tamperedPayloadPart = toBase64Url({ ...parsedPayload, role: 'superadmin' });
    const tamperedToken = `${headerPart}.${tamperedPayloadPart}.${signaturePart}`;

    const tamperedRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tamperedToken}`);
    assert.equal(tamperedRes.status, 401);
    assertErrorShape(tamperedRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });
  });

  test('Auth POST /api/auth/logout requires valid token and returns contract payload', async () => {
    const unauthRes = await request(app)
      .post('/api/auth/logout')
      .set('Content-Type', 'application/json')
      .send({});
    assert.equal(unauthRes.status, 401);
    assertErrorShape(unauthRes.body, {
      expectedCode: 'UNAUTHORIZED',
      expectEmptyFields: true,
    });

    const loginRes = await loginAs('linh@gradstudio.test', 'linh-demo');
    assert.equal(loginRes.status, 200);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
      .set('Content-Type', 'application/json')
      .send({});

    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.body.ok, true);
    assert.equal(typeof logoutRes.body.message, 'string');
    assert.ok(logoutRes.body.message.trim().length > 0);
  });

  test('Auth ignores role: "Superadmin" in request body and returns 403 error shape for wrong role', async () => {
    // Attempt role escalation via extra field in POST /api/auth/login body
    const escalatedLoginRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send({
        email: 'linh@gradstudio.test',
        password: 'linh-demo',
        role: 'Superadmin',
      });

    assert.ok(
      escalatedLoginRes.status === 200 || escalatedLoginRes.status === 400,
      `Expected 200 (ignore unknown field) or 400 (reject unknown field), got ${escalatedLoginRes.status}`,
    );

    if (escalatedLoginRes.status === 200) {
      assert.equal(escalatedLoginRes.body.user.role, 'customer');
      const verified = jwt.verify(escalatedLoginRes.body.token, env.JWT_SECRET, {
        algorithms: ['HS256'],
      });
      assert.equal(verified.role, 'customer');

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${escalatedLoginRes.body.token}`);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.user.role, 'customer');
    } else {
      assertErrorShape(escalatedLoginRes.body, { expectedCode: 'VALIDATION_ERROR' });
    }

    // Confirm DB role was never altered
    const { rows } = await pool.query('SELECT role FROM users WHERE id = $1', ['u-linh']);
    assert.equal(rows[0].role, 'customer');

    // Verify role-enforcement middleware rejects wrong roles with 403 even if req.body.role is "Superadmin"
    const authMiddleware = await import('../src/middleware/auth.js');
    const requireAuth = authMiddleware.requireAuth ?? authMiddleware.authenticate;
    const requireRole = authMiddleware.requireRole ?? authMiddleware.authorize;

    assert.equal(
      typeof requireAuth,
      'function',
      'server/src/middleware/auth.js must export requireAuth (or authenticate)',
    );
    assert.equal(
      typeof requireRole,
      'function',
      'server/src/middleware/auth.js must export requireRole (or authorize)',
    );

    const roleProbeApp = express();
    roleProbeApp.use(express.json());
    roleProbeApp.post(
      '/api/role-probe/superadmin',
      requireAuth,
      requireRole('superadmin'),
      (req, res) => {
        res.status(200).json({ ok: true, role: req.user.role });
      },
    );
    roleProbeApp.use(errorHandler);

    const linhLogin = await loginAs('linh@gradstudio.test', 'linh-demo');
    const thaoLogin = await loginAs('thao@gradstudio.test', 'thao-demo');
    const superadminLogin = await loginAs('superadmin@gradstudio.test', 'superadmin-demo');

    assert.equal(linhLogin.status, 200);
    assert.equal(thaoLogin.status, 200);
    assert.equal(superadminLogin.status, 200);

    // Customer calling superadmin-only route with role: "Superadmin" in body -> 403
    const customerForbiddenRes = await request(roleProbeApp)
      .post('/api/role-probe/superadmin')
      .set('Authorization', `Bearer ${linhLogin.body.token}`)
      .set('Content-Type', 'application/json')
      .send({ role: 'Superadmin' });

    assert.equal(customerForbiddenRes.status, 403);
    assertErrorShape(customerForbiddenRes.body, {
      expectedCode: 'FORBIDDEN',
      expectEmptyFields: true,
    });

    // Admin calling superadmin-only route with role: "superadmin" in body -> 403
    const adminForbiddenRes = await request(roleProbeApp)
      .post('/api/role-probe/superadmin')
      .set('Authorization', `Bearer ${thaoLogin.body.token}`)
      .set('Content-Type', 'application/json')
      .send({ role: 'superadmin' });

    assert.equal(adminForbiddenRes.status, 403);
    assertErrorShape(adminForbiddenRes.body, {
      expectedCode: 'FORBIDDEN',
      expectEmptyFields: true,
    });

    // Positive check: Superadmin calling superadmin-only route -> 200
    const superadminAllowedRes = await request(roleProbeApp)
      .post('/api/role-probe/superadmin')
      .set('Authorization', `Bearer ${superadminLogin.body.token}`)
      .set('Content-Type', 'application/json')
      .send({});

    assert.equal(superadminAllowedRes.status, 200);
    assert.deepEqual(superadminAllowedRes.body, { ok: true, role: 'superadmin' });
  });

  test('Validation and malformed JSON return 400 with standard error shape and no stack trace', async () => {
    // 1. Missing required fields
    const missingFieldsRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send({});

    assert.equal(missingFieldsRes.status, 400);
    assertErrorShape(missingFieldsRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['email', 'password'],
    });

    // 2. Invalid email format and short password (matching 01-auth.md example)
    const invalidFormatRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send({ email: 'khong-phai-email', password: '' });

    assert.equal(invalidFormatRes.status, 400);
    assertErrorShape(invalidFormatRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['email', 'password'],
    });

    // 3. Wrong data types
    const wrongTypesRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send({ email: 12345, password: true });

    assert.equal(wrongTypesRes.status, 400);
    assertErrorShape(wrongTypesRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['email', 'password'],
    });

    // 4. Malformed JSON syntax -> 400 (never 500, no stack)
    const malformedJsonRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "linh@gradstudio.test", invalid-json');

    assert.equal(malformedJsonRes.status, 400);
    assertErrorShape(malformedJsonRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      expectEmptyFields: true,
    });

    // 5. Invalid catalogue serviceId query param -> 400 with field error
    const invalidServiceIdRes = await request(app).get(
      '/api/catalogue?serviceId=invalid_service_id!',
    );
    assert.equal(invalidServiceIdRes.status, 400);
    assertErrorShape(invalidServiceIdRes.body, {
      expectedCode: 'VALIDATION_ERROR',
      requireFields: true,
      expectedFieldKeys: ['serviceId'],
    });
  });

  test('Catalogue GET /api/catalogue and GET /api/packages/:id match contract', async () => {
    const res = await request(app).get('/api/catalogue');
    assert.equal(res.status, 200);

    // Studio info
    assert.deepEqual(res.body.studio, {
      name: 'GradStudio',
      tagline: 'Studio chụp ảnh tốt nghiệp, kỷ yếu và chân dung chuyên nghiệp.',
      address: 'Phòng B · 128 Nguyễn Văn Cừ, Q.5, TP.HCM',
      openingHours: '08:00–20:00',
      holdPolicy:
        'Lịch được giữ sau khi thanh toán cọc 30% thành công và hệ thống kiểm tra lại tài nguyên.',
    });

    // Services
    assert.ok(Array.isArray(res.body.services));
    assert.equal(res.body.services.length, 3);
    assert.deepEqual(
      res.body.services.map((s) => s.id),
      ['class', 'graduation', 'portrait'],
    );
    for (const svc of res.body.services) {
      assert.equal(typeof svc.id, 'string');
      assert.equal(typeof svc.name, 'string');
      assert.equal(typeof svc.startingPrice, 'number');
      assert.equal(typeof svc.unit, 'string');
      assert.equal(typeof svc.description, 'string');
    }

    // Packages
    assert.ok(Array.isArray(res.body.packages));
    const gradPkg = res.body.packages.find((p) => p.id === 'pkg-grad-premium');
    assert.ok(gradPkg, 'Catalogue must include pkg-grad-premium');
    assert.deepEqual(gradPkg, {
      id: 'pkg-grad-premium',
      serviceId: 'graduation',
      name: 'Gói Tốt nghiệp Premium',
      shootType: 'Tốt nghiệp cá nhân',
      durationHours: 2,
      editedPhotosLimit: 30,
      price: 1800000,
      depositRate: 30,
      depositAmount: 540000,
      remainingAmount: 1260000,
      description:
        'Gói chụp tốt nghiệp cá nhân trong 2 giờ, hỗ trợ make-up và chọn tối đa 30 ảnh chỉnh sửa.',
      includes: ['Chụp ảnh 2 giờ', 'Make-up trước buổi chụp', '30 ảnh chỉnh sửa'],
    });

    // Extras
    assert.ok(Array.isArray(res.body.extras));
    const makeupExtra = res.body.extras.find((e) => e.id === 'ext-makeup');
    assert.ok(makeupExtra, 'Catalogue must include ext-makeup');
    assert.deepEqual(makeupExtra, {
      id: 'ext-makeup',
      name: 'Make-up chuyên nghiệp',
      price: 350000,
      unit: '/lần',
      description: 'Trang điểm và làm tóc trước buổi chụp 60 phút.',
    });

    // Sample photos
    assert.ok(Array.isArray(res.body.samplePhotos));
    const samplePhoto = res.body.samplePhotos.find((p) => p.id === 'photo-sample-01');
    assert.ok(samplePhoto, 'Catalogue must include photo-sample-01');
    assert.deepEqual(samplePhoto, {
      id: 'photo-sample-01',
      serviceId: 'graduation',
      title: 'Góc chụp tốt nghiệp tối giản',
      imageUrl: '/api/assets/studio.webp',
      alt: 'Mũ tốt nghiệp xanh coban và cuộn bằng trên bục trắng tại phòng studio ánh sáng tự nhiên',
    });

    // Reviews
    assert.ok(Array.isArray(res.body.reviews));
    const review = res.body.reviews.find((r) => r.id === 'rev-01');
    assert.ok(review, 'Catalogue must include rev-01');
    assert.deepEqual(review, {
      id: 'rev-01',
      author: 'Khách hàng M.H.',
      packageName: 'Gói Tốt nghiệp Premium',
      rating: 5,
      comment: 'Tư vấn giờ chụp và make-up rõ ràng, chọn ảnh online rất tiện.',
      date: '2026-10-12',
    });

    // Filter by serviceId=graduation
    const filteredGradRes = await request(app).get('/api/catalogue?serviceId=graduation');
    assert.equal(filteredGradRes.status, 200);
    assert.ok(filteredGradRes.body.packages.length > 0);
    assert.ok(filteredGradRes.body.packages.every((p) => p.serviceId === 'graduation'));
    assert.ok(filteredGradRes.body.samplePhotos.every((p) => p.serviceId === 'graduation'));

    // Filter by serviceId=portrait (no graduation packages should appear)
    const filteredPortraitRes = await request(app).get('/api/catalogue?serviceId=portrait');
    assert.equal(filteredPortraitRes.status, 200);
    assert.ok(filteredPortraitRes.body.packages.every((p) => p.serviceId === 'portrait'));
    assert.ok(filteredPortraitRes.body.samplePhotos.every((p) => p.serviceId === 'portrait'));

    // GET /api/packages/:id -> 200 for valid ID
    const pkgDetailRes = await request(app).get('/api/packages/pkg-grad-premium');
    assert.equal(pkgDetailRes.status, 200);
    assert.deepEqual(pkgDetailRes.body, { package: gradPkg });

    // GET /api/packages/:id -> 404 for non-existent ID
    const pkgMissingRes = await request(app).get('/api/packages/pkg-khong-ton-tai');
    assert.equal(pkgMissingRes.status, 404);
    assertErrorShape(pkgMissingRes.body, {
      expectedCode: 'NOT_FOUND',
      expectEmptyFields: true,
    });
  });
});
