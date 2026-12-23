#!/usr/bin/env node
/**
 * P11 Dynamic Security & Business-Rule QA Verification Script (PA#4 Rubric S1-S5, Auth & Validation)
 *
 * Usage:
 *   DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/gradstudio_test" node checks/p11-security-qa.mjs
 *
 * Runs real HTTP requests against the Express app bound to an ephemeral localhost port (127.0.0.1:0)
 * using Node built-ins (fetch, crypto, child_process, fs) + existing server/src modules.
 * Writes full audit results to checks/p11/security-audit.json.
 */

import { execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import app from '../server/src/app.js';
import env from '../server/src/config/env.js';
import { pool, query } from '../server/src/db/pool.js';
import { seedDatabase } from '../server/src/db/seed.js';
import { buildVnpaySignData, signVnpayData } from '../server/src/services/paymentGateway.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SERVER_DIR = path.join(REPO_ROOT, 'server');
const SERVER_SRC_DIR = path.join(SERVER_DIR, 'src');
const OUTPUT_JSON_PATH = path.join(REPO_ROOT, 'checks', 'p11', 'security-audit.json');

const DEMO_ACCOUNTS = Object.freeze({
  linh: { id: 'u-linh', email: 'linh@gradstudio.test', password: 'linh-demo', role: 'customer' },
  customer2: { id: 'u-customer2', email: 'customer2@gradstudio.test', password: 'customer2-demo', role: 'customer' },
  thao: { id: 'u-thao', email: 'thao@gradstudio.test', password: 'thao-demo', role: 'admin' },
  mai: { id: 'u-mai', email: 'mai@gradstudio.test', password: 'mai-demo', role: 'staff' },
  tuan: { id: 'u-tuan', email: 'tuan@gradstudio.test', password: 'tuan-demo', role: 'staff' },
  staff3: { id: 'u-staff3', email: 'staff3@gradstudio.test', password: 'staff3-demo', role: 'staff' },
  superadmin: { id: 'u-superadmin', email: 'superadmin@gradstudio.test', password: 'superadmin-demo', role: 'superadmin' },
});

const VALID_1X1_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

const VALID_1X1_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
  'base64'
);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5,242,880

// Global audit collector
const checks = [];

function recordCheck({ section, id, name, passed, expected, actual, details = null }) {
  checks.push({
    section,
    id,
    name,
    status: passed ? 'PASS' : 'FAIL',
    expected,
    actual,
    ...(details !== null ? { details } : {}),
  });
}

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function hasStackOrInternalLeak(textOrObj) {
  const raw = typeof textOrObj === 'string' ? textOrObj : JSON.stringify(textOrObj ?? {});
  if (isPlainObject(textOrObj)) {
    if (Object.prototype.hasOwnProperty.call(textOrObj, 'stack')) return true;
    if (isPlainObject(textOrObj.error) && Object.prototype.hasOwnProperty.call(textOrObj.error, 'stack')) {
      return true;
    }
  }
  return (
    /\n\s+at\s+/.test(raw) ||
    raw.includes('node_modules') ||
    /syntax error at or near/i.test(raw) ||
    /relation ".*" does not exist/i.test(raw)
  );
}

function isValidErrorShape(body) {
  if (!isPlainObject(body) || !isPlainObject(body.error)) return false;
  const { code, message, fields } = body.error;
  if (typeof code !== 'string' || !/^[A-Z0-9_]+$/.test(code)) return false;
  if (typeof message !== 'string' || message.trim().length === 0) return false;
  if (!isPlainObject(fields)) return false;
  if (hasStackOrInternalLeak(body)) return false;
  return true;
}

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function signHs256Jwt(payload, secret) {
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerB64}.${payloadB64}`;
  const sig = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${data}.${sig}`;
}

function createAlgNoneJwt(payload) {
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  return `${headerB64}.${payloadB64}.`;
}

function buildRawMultipart({ fieldName = 'file', filename, contentType, contentBuffer }) {
  const boundary = `----GradStudioAuditBoundary${crypto.randomBytes(8).toString('hex')}`;
  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\n` +
      `Content-Type: ${contentType}\r\n\r\n`,
    'utf8'
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  return {
    contentType: `multipart/form-data; boundary=${boundary}`,
    body: Buffer.concat([head, contentBuffer, tail]),
  };
}

async function listUploadFiles() {
  try {
    const entries = await fs.readdir(env.UPLOAD_DIR);
    return entries.sort();
  } catch (err) {
    if (err?.code === 'ENOENT') return [];
    throw err;
  }
}

async function listJsFilesRecursive(dir) {
  const results = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await listJsFilesRecursive(full)));
    } else if (entry.isFile() && /\.(js|mjs|cjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results.sort();
}

function buildSignedVnpReturnParams({ txnRef, amountVnd, responseCode = '00', transactionStatus = '00' }) {
  const params = {
    vnp_Amount: String(Math.round(amountVnd) * 100),
    vnp_BankCode: 'NCB',
    vnp_BankTranNo: 'VNP14002026',
    vnp_CardType: 'ATM',
    vnp_OrderInfo: `Thanh toan ${txnRef}`,
    vnp_PayDate: '20261023140500',
    vnp_ResponseCode: responseCode,
    vnp_TmnCode: env.VNP.tmnCode || 'DEMO_TMN_CODE',
    vnp_TransactionNo: '14002026',
    vnp_TransactionStatus: transactionStatus,
    vnp_TxnRef: txnRef,
  };
  const signData = buildVnpaySignData(params);
  params.vnp_SecureHash = signVnpayData(signData, env.VNP.hashSecret);
  return params;
}

async function startEphemeralServer() {
  const server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, baseUrl };
}

function createHttpClient(baseUrl) {
  return async function httpRequest(method, urlPath, { token, headers = {}, json, rawBody, contentType } = {}) {
    const reqHeaders = { ...headers };
    if (token) {
      reqHeaders.Authorization = `Bearer ${token}`;
    }
    let body;
    if (json !== undefined) {
      reqHeaders['Content-Type'] = contentType || 'application/json';
      body = JSON.stringify(json);
    } else if (rawBody !== undefined) {
      if (contentType) reqHeaders['Content-Type'] = contentType;
      body = rawBody;
    }

    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers: reqHeaders,
      body,
    });

    const respContentType = res.headers.get('content-type') || '';
    const arrayBuf = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const text = buffer.toString('utf8');
    let parsedJson = null;
    if (respContentType.includes('application/json') || (text.startsWith('{') && text.endsWith('}'))) {
      try {
        parsedJson = JSON.parse(text);
      } catch {
        parsedJson = null;
      }
    }

    return {
      status: res.status,
      headers: Object.fromEntries(res.headers.entries()),
      contentType: respContentType,
      text,
      json: parsedJson,
      buffer,
    };
  };
}

async function loginAllDemoAccounts(httpRequest) {
  const tokens = {};
  for (const [key, acc] of Object.entries(DEMO_ACCOUNTS)) {
    const res = await httpRequest('POST', '/api/auth/login', {
      json: { email: acc.email, password: acc.password },
    });
    if (res.status !== 200 || !res.json?.token) {
      throw new Error(`Failed to login demo account "${key}": HTTP ${res.status} ${res.text}`);
    }
    tokens[key] = res.json.token;
  }
  return tokens;
}

// ============================================================================
// SECTION 1: S1 — SQL / NoSQL Injection across ALL 9 resources
// ============================================================================
async function runS1InjectionAudit(httpRequest, tokens) {
  const SQL_TAUTOLOGY = "' OR '1'='1";
  const SQL_DROP = "'; DROP TABLE users; --";
  const NOSQL_STR = '{"$ne": null}';
  const NOSQL_OBJ = { $ne: null };

  const stringPayloads = [
    { label: 'sql_tautology', value: SQL_TAUTOLOGY },
    { label: 'sql_drop', value: SQL_DROP },
    { label: 'nosql_str', value: NOSQL_STR },
  ];

  // 1. POST /api/auth/login
  const loginCases = [
    { label: 'email_sql_tautology', body: { email: SQL_TAUTOLOGY, password: SQL_TAUTOLOGY } },
    { label: 'email_sql_drop', body: { email: SQL_DROP, password: 'linh-demo' } },
    { label: 'password_sql_tautology', body: { email: 'linh@gradstudio.test', password: SQL_TAUTOLOGY } },
    { label: 'email_and_password_nosql_obj', body: { email: NOSQL_OBJ, password: NOSQL_OBJ } },
    { label: 'password_nosql_obj', body: { email: 'linh@gradstudio.test', password: NOSQL_OBJ } },
  ];

  for (const tc of loginCases) {
    const res = await httpRequest('POST', '/api/auth/login', { json: tc.body });
    const passed =
      (res.status === 400 || res.status === 401) &&
      !res.json?.token &&
      isValidErrorShape(res.json) &&
      !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: `S1-auth-${tc.label}`,
      name: `POST /api/auth/login rejects ${tc.label}`,
      passed,
      expected: 'HTTP 400/401, no token, One Error Shape, no stack leak',
      actual: `HTTP ${res.status}, token=${Boolean(res.json?.token)}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // 2. GET /api/catalogue?serviceId=...&search=...&filter=...&sort=...
  for (const p of stringPayloads) {
    const q = new URLSearchParams({
      serviceId: p.value,
      search: p.value,
      filter: p.value,
      sort: p.value,
    }).toString();
    const res = await httpRequest('GET', `/api/catalogue?${q}`);
    const passed =
      res.status !== 500 &&
      !hasStackOrInternalLeak(res.text) &&
      (res.status >= 400 ? isValidErrorShape(res.json) : (res.json?.services?.length ?? 99) <= 3);
    recordCheck({
      section: 'S1',
      id: `S1-catalogue-allparams-${p.label}`,
      name: `GET /api/catalogue?serviceId&search&filter&sort resists ${p.label}`,
      passed,
      expected: 'HTTP != 500, no stack leak, valid error shape or no extra rows',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'OK'}`,
    });

    // Also test search/filter/sort without invalid serviceId so query executes cleanly
    const q2 = new URLSearchParams({
      search: p.value,
      filter: p.value,
      sort: p.value,
    }).toString();
    const res2 = await httpRequest('GET', `/api/catalogue?${q2}`);
    const passed2 =
      res2.status !== 500 &&
      !hasStackOrInternalLeak(res2.text) &&
      (res2.status === 200
        ? Array.isArray(res2.json?.services) &&
          res2.json.services.length === 3 &&
          Array.isArray(res2.json?.packages) &&
          res2.json.packages.length === 3
        : isValidErrorShape(res2.json));
    recordCheck({
      section: 'S1',
      id: `S1-catalogue-sfs-${p.label}`,
      name: `GET /api/catalogue?search&filter&sort resists ${p.label}`,
      passed: passed2,
      expected: 'HTTP 200 (exact 3 services / 3 packages) or 400 One Error Shape, never 500',
      actual: `HTTP ${res2.status}, services=${res2.json?.services?.length ?? 'N/A'}, packages=${res2.json?.packages?.length ?? 'N/A'}`,
    });
  }

  // 3. GET /api/packages/<payload>
  for (const p of stringPayloads) {
    const res = await httpRequest('GET', `/api/packages/${encodeURIComponent(p.value)}`);
    const passed =
      (res.status === 400 || res.status === 404) &&
      isValidErrorShape(res.json) &&
      !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: `S1-packages-${p.label}`,
      name: `GET /api/packages/<${p.label}> rejected safely`,
      passed,
      expected: 'HTTP 400/404, One Error Shape, no stack leak',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // 4. GET /api/conversations?status=<payload> + POST /api/conversations NoSQL body
  for (const p of stringPayloads) {
    const res = await httpRequest('GET', `/api/conversations?status=${encodeURIComponent(p.value)}`, {
      token: tokens.linh,
    });
    const passed =
      res.status !== 500 &&
      !hasStackOrInternalLeak(res.text) &&
      (res.status >= 400 ? isValidErrorShape(res.json) : true);
    recordCheck({
      section: 'S1',
      id: `S1-conversations-get-${p.label}`,
      name: `GET /api/conversations?status=<${p.label}> rejected safely`,
      passed,
      expected: 'HTTP 400 One Error Shape, never 500',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'OK'}`,
    });
  }
  {
    const res = await httpRequest('POST', '/api/conversations', {
      token: tokens.linh,
      json: {
        packageId: NOSQL_OBJ,
        preferredDate: NOSQL_OBJ,
        preferredTime: NOSQL_OBJ,
        message: NOSQL_OBJ,
      },
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: 'S1-conversations-post-nosql_obj',
      name: 'POST /api/conversations rejects NoSQL object payload',
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // 5. GET /api/schedule/resources?date=<payload> + POST /api/schedule/clash-check NoSQL body
  for (const p of stringPayloads) {
    const res = await httpRequest('GET', `/api/schedule/resources?date=${encodeURIComponent(p.value)}`, {
      token: tokens.thao,
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: `S1-schedule-resources-${p.label}`,
      name: `GET /api/schedule/resources?date=<${p.label}> rejected safely`,
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }
  {
    const res = await httpRequest('POST', '/api/schedule/clash-check', {
      token: tokens.thao,
      json: {
        date: NOSQL_OBJ,
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: NOSQL_OBJ,
        roomId: NOSQL_OBJ,
      },
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: 'S1-schedule-clash-nosql_obj',
      name: 'POST /api/schedule/clash-check rejects NoSQL object payload',
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // 6. GET /api/bookings?status=<payload>&search=<payload>&sort=<payload> + POST /api/bookings NoSQL body
  for (const p of stringPayloads) {
    const q = new URLSearchParams({
      status: p.value,
      search: p.value,
      sort: p.value,
    }).toString();
    const res = await httpRequest('GET', `/api/bookings?${q}`, { token: tokens.linh });
    const passed =
      res.status === 400 &&
      isValidErrorShape(res.json) &&
      !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: `S1-bookings-get-${p.label}`,
      name: `GET /api/bookings?status&search&sort resists ${p.label}`,
      passed,
      expected: 'HTTP 400 One Error Shape, never 500',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }
  {
    const res = await httpRequest('POST', '/api/bookings', {
      token: tokens.thao,
      json: { conversationId: NOSQL_OBJ },
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: 'S1-bookings-post-nosql_obj',
      name: 'POST /api/bookings rejects NoSQL object payload',
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // 7. GET /api/payments?bookingId=<payload> + POST /api/payments NoSQL body
  for (const p of stringPayloads) {
    const res = await httpRequest('GET', `/api/payments?bookingId=${encodeURIComponent(p.value)}`, {
      token: tokens.linh,
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: `S1-payments-get-${p.label}`,
      name: `GET /api/payments?bookingId=<${p.label}> rejected safely`,
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }
  {
    const res = await httpRequest('POST', '/api/payments', {
      token: tokens.linh,
      json: { bookingId: NOSQL_OBJ, type: NOSQL_OBJ },
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: 'S1-payments-post-nosql_obj',
      name: 'POST /api/payments rejects NoSQL object payload',
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // 8. GET /api/staff/jobs?date=<payload> + PATCH /api/staff/jobs NoSQL body
  for (const p of stringPayloads) {
    const res = await httpRequest('GET', `/api/staff/jobs?date=${encodeURIComponent(p.value)}`, {
      token: tokens.tuan,
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: `S1-staff-jobs-get-${p.label}`,
      name: `GET /api/staff/jobs?date=<${p.label}> rejected safely`,
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }
  {
    const res = await httpRequest('PATCH', '/api/staff/jobs/JOB-1023-SHOOT', {
      token: tokens.tuan,
      json: { status: NOSQL_OBJ },
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: 'S1-staff-jobs-patch-nosql_obj',
      name: 'PATCH /api/staff/jobs/:id rejects NoSQL object payload',
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // 9. GET /api/notifications?bookingId=<payload>
  for (const p of stringPayloads) {
    const res = await httpRequest('GET', `/api/notifications?bookingId=${encodeURIComponent(p.value)}`, {
      token: tokens.linh,
    });
    const passed = res.status === 400 && isValidErrorShape(res.json) && !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'S1',
      id: `S1-notifications-get-${p.label}`,
      name: `GET /api/notifications?bookingId=<${p.label}> rejected safely`,
      passed,
      expected: 'HTTP 400 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // Verify users table intact (7 seeded users)
  const { rows: countRows } = await query('SELECT COUNT(*)::int AS cnt FROM users');
  const userCount = countRows[0]?.cnt ?? -1;
  recordCheck({
    section: 'S1',
    id: 'S1-users-table-intact',
    name: 'users table remains intact with 7 seeded users after all injection payloads',
    passed: userCount === 7,
    expected: '7 users',
    actual: `${userCount} users`,
  });
}

// ============================================================================
// SECTION 2: S2 — Secrets & Environment Audit
// ============================================================================
async function runS2SecretsAudit() {
  // 2.1 git log --all --name-only check
  const gitOutput = execFileSync('git', ['log', '--all', '--name-only', '--pretty=format:'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  const historicalFiles = [...new Set(gitOutput.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))];
  const forbiddenCommitted = historicalFiles.filter((filePath) => {
    const base = path.posix.basename(filePath);
    if (base === '.env.example') return false;
    if (/^\.env(\..+)?$/.test(base)) return true;
    if (base === 'marking.env') return true;
    if (/(^|\/)uploads\//.test(filePath)) return true;
    return false;
  });

  recordCheck({
    section: 'S2',
    id: 'S2-git-history-no-secrets-or-uploads',
    name: 'git log --all contains no .env, marking.env, or uploads/ files',
    passed: forbiddenCommitted.length === 0,
    expected: '0 forbidden files in git history',
    actual: `${forbiddenCommitted.length} forbidden file(s)`,
    details: forbiddenCommitted.length > 0 ? { forbiddenCommitted } : null,
  });

  // 2.2 Scan server/src/**/*.js for process.env usage & hardcoded secret fallbacks
  const jsFiles = await listJsFilesRecursive(SERVER_SRC_DIR);
  const envFileRel = 'server/src/config/env.js';
  const illegalProcessEnv = [];
  const secretFallbacks = [];

  for (const absPath of jsFiles) {
    const relPath = path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
    const content = await fs.readFile(absPath, 'utf8');
    const lines = content.split(/\r?\n/);

    lines.forEach((line, idx) => {
      if (/\bprocess\.env\b/.test(line) && relPath !== envFileRel) {
        illegalProcessEnv.push({ file: relPath, line: idx + 1, text: line.trim() });
      }
      if (
        /(\|\||\?\?)\s*['"][^'"]*secret[^'"]*['"]/i.test(line) ||
        /JWT_SECRET\s*(\|\||\?\?)\s*['"`]/i.test(line) ||
        /HASH_SECRET\s*(\|\||\?\?)\s*['"`]/i.test(line)
      ) {
        secretFallbacks.push({ file: relPath, line: idx + 1, text: line.trim() });
      }
    });
  }

  recordCheck({
    section: 'S2',
    id: 'S2-process-env-centralized',
    name: 'process.env appears ONLY in server/src/config/env.js',
    passed: illegalProcessEnv.length === 0,
    expected: '0 occurrences outside server/src/config/env.js',
    actual: `${illegalProcessEnv.length} unauthorized occurrence(s)`,
    details: illegalProcessEnv.length > 0 ? { illegalProcessEnv } : null,
  });

  recordCheck({
    section: 'S2',
    id: 'S2-no-hardcoded-secret-fallbacks',
    name: 'No hardcoded secret fallbacks in server/src/**/*.js',
    passed: secretFallbacks.length === 0,
    expected: '0 hardcoded secret fallbacks',
    actual: `${secretFallbacks.length} match(es)`,
    details: secretFallbacks.length > 0 ? { secretFallbacks } : null,
  });

  // 2.3 Spawn node server/src/index.js with JWT_SECRET=""
  const spawnResult = await new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(SERVER_SRC_DIR, 'index.js')], {
      cwd: SERVER_DIR,
      env: {
        ...process.env,
        DATABASE_URL: env.DATABASE_URL,
        JWT_SECRET: '',
        PORT: '0',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve({ timedOut: true, exitCode: null, stdout, stderr });
    }, 5000);

    child.once('exit', (code) => {
      clearTimeout(timer);
      resolve({ timedOut: false, exitCode: code, stdout, stderr });
    });
  });

  const jwtExitPassed =
    !spawnResult.timedOut &&
    spawnResult.exitCode !== 0 &&
    /JWT_SECRET/i.test(spawnResult.stderr);

  recordCheck({
    section: 'S2',
    id: 'S2-missing-jwt-secret-exits-nonzero',
    name: 'node server/src/index.js with JWT_SECRET="" exits non-zero with clear stderr',
    passed: jwtExitPassed,
    expected: 'exitCode !== 0 and stderr mentioning JWT_SECRET',
    actual: `timedOut=${spawnResult.timedOut}, exitCode=${spawnResult.exitCode}, stderr=${JSON.stringify(spawnResult.stderr.trim())}`,
  });

  // 2.4 Every env var read in server/src/config/env.js is documented in server/.env.example
  const envJsContent = await fs.readFile(path.join(SERVER_SRC_DIR, 'config', 'env.js'), 'utf8');
  const envExampleContent = await fs.readFile(path.join(SERVER_DIR, '.env.example'), 'utf8');

  const varsReadInEnvJs = new Set();
  for (const m of envJsContent.matchAll(/readTrimmed\(\s*['"]([A-Z0-9_]+)['"]\s*\)/g)) {
    varsReadInEnvJs.add(m[1]);
  }
  for (const m of envJsContent.matchAll(/process\.env\.([A-Z0-9_]+)/g)) {
    varsReadInEnvJs.add(m[1]);
  }
  for (const m of envJsContent.matchAll(/process\.env\[['"]([A-Z0-9_]+)['"]\]/g)) {
    varsReadInEnvJs.add(m[1]);
  }

  const varsInEnvExample = new Set();
  for (const line of envExampleContent.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^([A-Z0-9_]+)\s*=/);
    if (match) varsInEnvExample.add(match[1]);
  }

  const missingInExample = [...varsReadInEnvJs].filter((v) => !varsInEnvExample.has(v)).sort();
  recordCheck({
    section: 'S2',
    id: 'S2-env-example-completeness',
    name: 'Every env var read in server/src/config/env.js is documented in server/.env.example',
    passed: missingInExample.length === 0,
    expected: '0 undocumented env vars',
    actual: missingInExample.length === 0 ? 'All documented' : `Missing in .env.example: ${missingInExample.join(', ')}`,
    details: {
      varsReadInEnvJs: [...varsReadInEnvJs].sort(),
      varsInEnvExample: [...varsInEnvExample].sort(),
      missingInExample,
    },
  });
}

// ============================================================================
// SECTION 3: S3 — Strict CORS
// ============================================================================
async function runS3CorsAudit(httpRequest, tokens) {
  const ATTACKER_ORIGIN = 'http://attacker.example';
  const corsCases = [
    {
      id: 'S3-get-catalogue',
      method: 'GET',
      path: '/api/catalogue',
      headers: { Origin: ATTACKER_ORIGIN },
    },
    {
      id: 'S3-options-catalogue',
      method: 'OPTIONS',
      path: '/api/catalogue',
      headers: {
        Origin: ATTACKER_ORIGIN,
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Authorization, Content-Type',
      },
    },
    {
      id: 'S3-post-login',
      method: 'POST',
      path: '/api/auth/login',
      headers: { Origin: ATTACKER_ORIGIN },
      json: { email: DEMO_ACCOUNTS.linh.email, password: DEMO_ACCOUNTS.linh.password },
    },
    {
      id: 'S3-get-bookings',
      method: 'GET',
      path: '/api/bookings',
      token: tokens.linh,
      headers: { Origin: ATTACKER_ORIGIN },
    },
  ];

  for (const tc of corsCases) {
    const res = await httpRequest(tc.method, tc.path, {
      token: tc.token,
      headers: tc.headers,
      json: tc.json,
    });
    const acao = res.headers['access-control-allow-origin'] ?? null;
    const passed = acao !== '*' && acao !== ATTACKER_ORIGIN;
    recordCheck({
      section: 'S3',
      id: tc.id,
      name: `${tc.method} ${tc.path} with Origin: ${ATTACKER_ORIGIN} does not emit * or echo origin`,
      passed,
      expected: 'Access-Control-Allow-Origin absent (neither * nor http://attacker.example)',
      actual: `HTTP ${res.status}, Access-Control-Allow-Origin=${acao === null ? '<absent>' : acao}`,
    });
  }
}

// ============================================================================
// SECTION 4: S4 — Exact Rubric Ownership & Role Matrix (on real GS-1024)
// ============================================================================
async function captureDbSnapshot() {
  const [bookings, payments, selections, previews, jobs, users, settings, notifications] = await Promise.all([
    query('SELECT id, status, payment_status, booking_date, shoot_start, shoot_end, final_link, cancel_reason FROM bookings ORDER BY id'),
    query('SELECT id, booking_id, customer_id, payment_type, amount, status FROM payments ORDER BY id'),
    query('SELECT booking_id, preview_id FROM booking_photo_selections ORDER BY booking_id, preview_id'),
    query('SELECT id, booking_id, file_name, stored_file_name FROM booking_previews ORDER BY id'),
    query('SELECT id, booking_id, staff_id, task_type, status FROM staff_jobs ORDER BY id'),
    query('SELECT id, email, role FROM users ORDER BY id'),
    query('SELECT id, opening_start, opening_end, reminder_hours_before FROM system_settings ORDER BY id'),
    query('SELECT id, booking_id, customer_id, email_status FROM notifications ORDER BY id'),
  ]);
  return JSON.stringify({
    bookings: bookings.rows,
    payments: payments.rows,
    selections: selections.rows,
    previews: previews.rows,
    jobs: jobs.rows,
    users: users.rows,
    settings: settings.rows,
    notifications: notifications.rows,
  });
}

async function setupRealGs1024Flow(httpRequest, tokens) {
  // 1. thao sends proposal on CONV-1024
  const propRes = await httpRequest('POST', '/api/conversations/CONV-1024/proposal', {
    token: tokens.thao,
    json: {
      date: '2026-10-24',
      makeupStart: '13:00',
      makeupEnd: '14:00',
      makeupStaffId: 'u-mai',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
      note: 'Chốt khung giờ chiều 24/10 với Mai và Tuấn tại Phòng B.',
    },
  });
  if (propRes.status !== 200) {
    throw new Error(`Setup failed (proposal): HTTP ${propRes.status} ${propRes.text}`);
  }

  // 2. linh agrees
  const agreeRes = await httpRequest('POST', '/api/conversations/CONV-1024/proposal/respond', {
    token: tokens.linh,
    json: { decision: 'accepted', note: 'Mình đồng ý khung giờ này.' },
  });
  if (agreeRes.status !== 200) {
    throw new Error(`Setup failed (proposal respond): HTTP ${agreeRes.status} ${agreeRes.text}`);
  }

  // 3. thao creates GS-1024
  const bookRes = await httpRequest('POST', '/api/bookings', {
    token: tokens.thao,
    json: { conversationId: 'CONV-1024' },
  });
  if (bookRes.status !== 201 || bookRes.json?.booking?.id !== 'GS-1024') {
    throw new Error(`Setup failed (create GS-1024): HTTP ${bookRes.status} ${bookRes.text}`);
  }

  // 4. linh initiates deposit (540000) and confirms with valid HMAC-SHA512 signed gatewayParams
  const payInitRes = await httpRequest('POST', '/api/payments', {
    token: tokens.linh,
    json: { bookingId: 'GS-1024', type: 'deposit' },
  });
  if (payInitRes.status !== 201 || payInitRes.json?.payment?.amount !== 540000) {
    throw new Error(`Setup failed (init deposit): HTTP ${payInitRes.status} ${payInitRes.text}`);
  }
  const payment = payInitRes.json.payment;
  const checkoutUrlObj = new URL(payment.checkoutUrl);
  const txnRef = checkoutUrlObj.searchParams.get('vnp_TxnRef') || payment.id;

  const gatewayParams = buildSignedVnpReturnParams({
    txnRef,
    amountVnd: 540000,
    responseCode: '00',
    transactionStatus: '00',
  });

  const payConfirmRes = await httpRequest('POST', `/api/payments/${payment.id}/confirm`, {
    token: tokens.linh,
    json: { gatewayParams },
  });
  if (payConfirmRes.status !== 200 || payConfirmRes.json?.booking?.status !== 'Đã đặt lịch') {
    throw new Error(`Setup failed (confirm deposit): HTTP ${payConfirmRes.status} ${payConfirmRes.text}`);
  }

  // Verify jobs & reminder created
  const { rows: jobRows } = await query(
    `SELECT id, staff_id, task_type, status FROM staff_jobs WHERE booking_id = 'GS-1024' ORDER BY id`
  );
  const { rows: remRows } = await query(
    `SELECT id, booking_id, customer_id FROM notifications WHERE booking_id = 'GS-1024'`
  );
  const jobIds = jobRows.map((r) => r.id);
  const hasMakeupJob = jobIds.includes('JOB-1024-MAKEUP');
  const hasShootJob = jobIds.includes('JOB-1024-SHOOT');
  const hasReminder = remRows.some((r) => r.id === 'N-GS-1024-REMINDER');

  recordCheck({
    section: 'S4',
    id: 'S4-setup-gs1024-flow',
    name: 'Create GS-1024 via real API flow (proposal -> agree -> booking -> signed deposit -> jobs + reminder)',
    passed: hasMakeupJob && hasShootJob && hasReminder,
    expected: 'GS-1024 Đã đặt lịch with JOB-1024-MAKEUP, JOB-1024-SHOOT, N-GS-1024-REMINDER',
    actual: `status=${payConfirmRes.json.booking.status}, jobs=${JSON.stringify(jobIds)}, reminders=${JSON.stringify(remRows.map((r) => r.id))}`,
  });

  // 5. Complete JOB-1024-SHOOT as tuan (Chưa thực hiện -> Đang thực hiện -> Hoàn thành)
  const startJobRes = await httpRequest('PATCH', '/api/staff/jobs/JOB-1024-SHOOT', {
    token: tokens.tuan,
    json: { status: 'Đang thực hiện' },
  });
  if (startJobRes.status !== 200) {
    throw new Error(`Setup failed (start JOB-1024-SHOOT): HTTP ${startJobRes.status} ${startJobRes.text}`);
  }
  const completeJobRes = await httpRequest('PATCH', '/api/staff/jobs/JOB-1024-SHOOT', {
    token: tokens.tuan,
    json: { status: 'Hoàn thành' },
  });
  if (completeJobRes.status !== 200) {
    throw new Error(`Setup failed (complete JOB-1024-SHOOT): HTTP ${completeJobRes.status} ${completeJobRes.text}`);
  }

  // 6. Upload valid PNG preview into GS-1024 as tuan
  const mp = buildRawMultipart({
    fieldName: 'file',
    filename: 'gs1024-seed-preview.png',
    contentType: 'image/png',
    contentBuffer: VALID_1X1_PNG,
  });
  const uploadRes = await httpRequest('POST', '/api/bookings/GS-1024/previews', {
    token: tokens.tuan,
    contentType: mp.contentType,
    rawBody: mp.body,
  });
  if (uploadRes.status !== 201 || !uploadRes.json?.preview?.id) {
    throw new Error(`Setup failed (upload PREV_1024): HTTP ${uploadRes.status} ${uploadRes.text}`);
  }

  return {
    previewId: uploadRes.json.preview.id,
  };
}

async function runS4OwnershipAndRoleAudit(httpRequest, tokens, previewId) {
  const dbBefore = await captureDbSnapshot();
  const uploadsBefore = await listUploadFiles();

  function assertStatus(section, id, name, res, allowedStatuses) {
    const passed =
      allowedStatuses.includes(res.status) &&
      isValidErrorShape(res.json) &&
      !hasStackOrInternalLeak(res.text);
    recordCheck({
      section,
      id,
      name,
      passed,
      expected: `HTTP ${allowedStatuses.join('/')} with One Error Shape`,
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // --- As customer2 ---
  assertStatus(
    'S4',
    'S4-01-customer2-get-booking',
    'customer2 GET /api/bookings/GS-1024 -> 403/404',
    await httpRequest('GET', '/api/bookings/GS-1024', { token: tokens.customer2 }),
    [403, 404]
  );

  assertStatus(
    'S4',
    'S4-02a-customer2-post-payment-deposit',
    'customer2 POST /api/payments (deposit) for GS-1024 -> 403/404',
    await httpRequest('POST', '/api/payments', {
      token: tokens.customer2,
      json: { bookingId: 'GS-1024', type: 'deposit' },
    }),
    [403, 404]
  );

  assertStatus(
    'S4',
    'S4-02b-customer2-post-payment-remaining',
    'customer2 POST /api/payments (remaining) for GS-1024 -> 403/404',
    await httpRequest('POST', '/api/payments', {
      token: tokens.customer2,
      json: { bookingId: 'GS-1024', type: 'remaining' },
    }),
    [403, 404]
  );

  assertStatus(
    'S4',
    'S4-03-customer2-put-gallery-selection',
    'customer2 PUT /api/bookings/GS-1024/gallery/selection -> 403/404',
    await httpRequest('PUT', '/api/bookings/GS-1024/gallery/selection', {
      token: tokens.customer2,
      json: { selectedPhotoIds: [previewId] },
    }),
    [403, 404]
  );

  assertStatus(
    'S4',
    'S4-04-customer2-get-conversation',
    'customer2 GET /api/conversations/CONV-1024 -> 403/404',
    await httpRequest('GET', '/api/conversations/CONV-1024', { token: tokens.customer2 }),
    [403, 404]
  );

  assertStatus(
    'S4',
    'S4-05-customer2-get-preview-file',
    `customer2 GET /api/bookings/GS-1024/previews/${previewId}/file -> 403/404`,
    await httpRequest('GET', `/api/bookings/GS-1024/previews/${previewId}/file`, {
      token: tokens.customer2,
    }),
    [403, 404]
  );

  // --- As staff3 ---
  assertStatus(
    'S4',
    'S4-06-staff3-patch-job',
    'staff3 PATCH /api/staff/jobs/JOB-1024-SHOOT -> 403/404',
    await httpRequest('PATCH', '/api/staff/jobs/JOB-1024-SHOOT', {
      token: tokens.staff3,
      json: { status: 'Đang thực hiện' },
    }),
    [403, 404]
  );

  {
    const mp = buildRawMultipart({
      fieldName: 'file',
      filename: 'unassigned-upload.png',
      contentType: 'image/png',
      contentBuffer: VALID_1X1_PNG,
    });
    assertStatus(
      'S4',
      'S4-07-staff3-post-previews',
      'staff3 POST /api/bookings/GS-1024/previews -> 403/404',
      await httpRequest('POST', '/api/bookings/GS-1024/previews', {
        token: tokens.staff3,
        contentType: mp.contentType,
        rawBody: mp.body,
      }),
      [403, 404]
    );
  }

  assertStatus(
    'S4',
    'S4-08a-staff3-get-booking',
    'staff3 GET /api/bookings/GS-1024 -> 403/404',
    await httpRequest('GET', '/api/bookings/GS-1024', { token: tokens.staff3 }),
    [403, 404]
  );

  assertStatus(
    'S4',
    'S4-08b-staff3-get-gallery',
    'staff3 GET /api/bookings/GS-1024/gallery -> 403/404',
    await httpRequest('GET', '/api/bookings/GS-1024/gallery', { token: tokens.staff3 }),
    [403, 404]
  );

  assertStatus(
    'S4',
    'S4-08c-staff3-get-preview-file',
    `staff3 GET /api/bookings/GS-1024/previews/${previewId}/file -> 403/404`,
    await httpRequest('GET', `/api/bookings/GS-1024/previews/${previewId}/file`, {
      token: tokens.staff3,
    }),
    [403, 404]
  );

  // --- As linh ---
  assertStatus(
    'S4',
    'S4-09-linh-post-bookings',
    'linh POST /api/bookings -> 403',
    await httpRequest('POST', '/api/bookings', {
      token: tokens.linh,
      json: { conversationId: 'CONV-1024' },
    }),
    [403]
  );

  assertStatus(
    'S4',
    'S4-10a-linh-patch-booking-reschedule',
    'linh PATCH /api/bookings/GS-1024 (reschedule) -> 403',
    await httpRequest('PATCH', '/api/bookings/GS-1024', {
      token: tokens.linh,
      json: {
        action: 'reschedule',
        date: '2026-10-25',
        makeupStart: '13:00',
        makeupEnd: '14:00',
        makeupStaffId: 'u-mai',
        shootStart: '14:00',
        shootEnd: '16:00',
        photographerId: 'u-tuan',
        roomId: 'room-b',
      },
    }),
    [403]
  );

  assertStatus(
    'S4',
    'S4-10b-linh-patch-booking-cancel',
    'linh PATCH /api/bookings/GS-1024 (cancel) -> 403',
    await httpRequest('PATCH', '/api/bookings/GS-1024', {
      token: tokens.linh,
      json: { action: 'cancel', cancelReason: 'Khách hàng thử tự hủy trái phép.' },
    }),
    [403]
  );

  assertStatus(
    'S4',
    'S4-11-linh-patch-final-link',
    'linh PATCH /api/bookings/GS-1024/final-link -> 403',
    await httpRequest('PATCH', '/api/bookings/GS-1024/final-link', {
      token: tokens.linh,
      json: { finalLink: 'https://drive.example.com/unauthorized-final-link' },
    }),
    [403]
  );

  // --- As thao ---
  assertStatus(
    'S4',
    'S4-12-thao-post-admin-accounts',
    'thao POST /api/admin/accounts -> 403',
    await httpRequest('POST', '/api/admin/accounts', {
      token: tokens.thao,
      json: { name: 'Admin Unauthorized', email: 'unauth-admin@gradstudio.test', password: 'password123' },
    }),
    [403]
  );

  assertStatus(
    'S4',
    'S4-13-thao-put-admin-settings',
    'thao PUT /api/admin/settings -> 403',
    await httpRequest('PUT', '/api/admin/settings', {
      token: tokens.thao,
      json: { openingHours: { start: '07:00', end: '22:00' }, reminderHoursBefore: 12 },
    }),
    [403]
  );

  // --- Unauthenticated ---
  assertStatus(
    'S4',
    'S4-14-unauth-preview-file',
    `Unauthenticated GET /api/bookings/GS-1024/previews/${previewId}/file -> 401`,
    await httpRequest('GET', `/api/bookings/GS-1024/previews/${previewId}/file`),
    [401]
  );

  const unauthRoutes = [
    { id: 'S4-15a-unauth-booking', path: '/api/bookings/GS-1024' },
    { id: 'S4-15b-unauth-conversations', path: '/api/conversations' },
    { id: 'S4-15c-unauth-staff-jobs', path: '/api/staff/jobs' },
    { id: 'S4-15d-unauth-notifications', path: '/api/notifications' },
    { id: 'S4-15e-unauth-admin-accounts', path: '/api/admin/accounts' },
  ];
  for (const r of unauthRoutes) {
    assertStatus(
      'S4',
      r.id,
      `Unauthenticated GET ${r.path} -> 401`,
      await httpRequest('GET', r.path),
      [401]
    );
  }

  // --- List scoping checks ---
  {
    const bRes = await httpRequest('GET', '/api/bookings', { token: tokens.customer2 });
    const bookings = bRes.json?.bookings ?? [];
    const passed =
      bRes.status === 200 &&
      Array.isArray(bookings) &&
      bookings.length > 0 &&
      bookings.every((b) => b.customerId === 'u-customer2' && b.id !== 'GS-1024');
    recordCheck({
      section: 'S4',
      id: 'S4-16a-customer2-list-bookings-scoped',
      name: 'customer2 GET /api/bookings returns ONLY u-customer2 rows (never GS-1024)',
      passed,
      expected: 'HTTP 200, only u-customer2 bookings',
      actual: `HTTP ${bRes.status}, ids=${JSON.stringify(bookings.map((b) => b.id))}`,
    });

    const cRes = await httpRequest('GET', '/api/conversations', { token: tokens.customer2 });
    const conversations = cRes.json?.conversations ?? [];
    const cPassed =
      cRes.status === 200 &&
      Array.isArray(conversations) &&
      conversations.length > 0 &&
      conversations.every((c) => c.customerId === 'u-customer2' && c.id !== 'CONV-1024');
    recordCheck({
      section: 'S4',
      id: 'S4-16b-customer2-list-conversations-scoped',
      name: 'customer2 GET /api/conversations returns ONLY u-customer2 rows (never CONV-1024)',
      passed: cPassed,
      expected: 'HTTP 200, only u-customer2 conversations',
      actual: `HTTP ${cRes.status}, ids=${JSON.stringify(conversations.map((c) => c.id))}`,
    });

    const pRes = await httpRequest('GET', '/api/payments', { token: tokens.customer2 });
    const payments = pRes.json?.payments ?? [];
    const pPassed =
      pRes.status === 200 &&
      Array.isArray(payments) &&
      payments.length > 0 &&
      payments.every((p) => p.customerId === 'u-customer2' && p.bookingId !== 'GS-1024');
    recordCheck({
      section: 'S4',
      id: 'S4-16c-customer2-list-payments-scoped',
      name: 'customer2 GET /api/payments returns ONLY u-customer2 rows (never GS-1024)',
      passed: pPassed,
      expected: 'HTTP 200, only u-customer2 payments',
      actual: `HTTP ${pRes.status}, ids=${JSON.stringify(payments.map((p) => p.id))}`,
    });

    const nRes = await httpRequest('GET', '/api/notifications', { token: tokens.customer2 });
    const notifications = nRes.json?.notifications ?? [];
    const nPassed =
      nRes.status === 200 &&
      Array.isArray(notifications) &&
      notifications.length > 0 &&
      notifications.every((n) => n.bookingId !== 'GS-1024' && n.id !== 'N-GS-1024-REMINDER');
    recordCheck({
      section: 'S4',
      id: 'S4-16d-customer2-list-notifications-scoped',
      name: 'customer2 GET /api/notifications returns ONLY u-customer2 rows (never GS-1024)',
      passed: nPassed,
      expected: 'HTTP 200, only u-customer2 notifications',
      actual: `HTTP ${nRes.status}, ids=${JSON.stringify(notifications.map((n) => n.id))}`,
    });
  }

  {
    const jRes = await httpRequest('GET', '/api/staff/jobs', { token: tokens.staff3 });
    const jobs = jRes.json?.jobs ?? [];
    const jPassed =
      jRes.status === 200 &&
      Array.isArray(jobs) &&
      jobs.length > 0 &&
      jobs.every(
        (j) =>
          j.staffId === 'u-staff3' &&
          j.bookingId !== 'GS-1024' &&
          j.id !== 'JOB-1024-SHOOT' &&
          j.id !== 'JOB-1024-MAKEUP'
      );
    recordCheck({
      section: 'S4',
      id: 'S4-17-staff3-list-jobs-scoped',
      name: 'staff3 GET /api/staff/jobs returns ONLY u-staff3 jobs (never JOB-1024-SHOOT)',
      passed: jPassed,
      expected: 'HTTP 200, only u-staff3 jobs',
      actual: `HTTP ${jRes.status}, ids=${JSON.stringify(jobs.map((j) => j.id))}`,
    });
  }

  // Verify ZERO DB mutations and ZERO unauthorized uploads during S4 matrix
  const dbAfter = await captureDbSnapshot();
  const uploadsAfter = await listUploadFiles();
  recordCheck({
    section: 'S4',
    id: 'S4-zero-db-and-disk-mutations',
    name: 'All S4 unauthorized attempts caused ZERO DB mutations and ZERO new files on disk',
    passed: dbBefore === dbAfter && JSON.stringify(uploadsBefore) === JSON.stringify(uploadsAfter),
    expected: 'DB snapshot and upload dir unchanged',
    actual: `dbUnchanged=${dbBefore === dbAfter}, uploadsUnchanged=${JSON.stringify(uploadsBefore) === JSON.stringify(uploadsAfter)}`,
  });
}

// ============================================================================
// SECTION 5: S5 — Exact Rubric Upload Matrix (on GS-1024)
// ============================================================================
async function runS5UploadAudit(httpRequest, tokens) {
  // Case 1: PNG 1 byte over limit (5,242,881 bytes)
  {
    const filesBefore = await listUploadFiles();
    const oversizedPng = Buffer.alloc(MAX_UPLOAD_BYTES + 1, 0x00);
    VALID_1X1_PNG.copy(oversizedPng, 0);

    const mp = buildRawMultipart({
      fieldName: 'file',
      filename: 'oversized.png',
      contentType: 'image/png',
      contentBuffer: oversizedPng,
    });

    const res = await httpRequest('POST', '/api/bookings/GS-1024/previews', {
      token: tokens.tuan,
      contentType: mp.contentType,
      rawBody: mp.body,
    });
    const filesAfter = await listUploadFiles();
    const newFiles = filesAfter.filter((f) => !filesBefore.includes(f));

    const passed =
      (res.status === 400 || res.status === 413) &&
      isValidErrorShape(res.json) &&
      !hasStackOrInternalLeak(res.text) &&
      newFiles.length === 0;
    recordCheck({
      section: 'S5',
      id: 'S5-01-oversized-png',
      name: 'Oversized PNG (5,242,881 bytes) rejected with 400/413 One Error Shape and 0 files stored',
      passed,
      expected: 'HTTP 400/413, One Error Shape, 0 new files in UPLOAD_DIR',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}, newFiles=${newFiles.length}`,
    });
  }

  // Case 2: HTML named photo.jpg sent as image/jpeg
  {
    const filesBefore = await listUploadFiles();
    const htmlPayload = Buffer.from('<html><script>alert(1)</script></html>', 'utf8');
    const mp = buildRawMultipart({
      fieldName: 'file',
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
      contentBuffer: htmlPayload,
    });

    const res = await httpRequest('POST', '/api/bookings/GS-1024/previews', {
      token: tokens.tuan,
      contentType: mp.contentType,
      rawBody: mp.body,
    });
    const filesAfter = await listUploadFiles();
    const newFiles = filesAfter.filter((f) => !filesBefore.includes(f));

    const passed =
      res.status === 400 &&
      isValidErrorShape(res.json) &&
      !hasStackOrInternalLeak(res.text) &&
      newFiles.length === 0;
    recordCheck({
      section: 'S5',
      id: 'S5-02-spoofed-html-as-jpg',
      name: 'Spoofed HTML named photo.jpg (image/jpeg) rejected with 400 One Error Shape and 0 files stored',
      passed,
      expected: 'HTTP 400, One Error Shape, 0 new files in UPLOAD_DIR',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}, newFiles=${newFiles.length}`,
    });
  }

  // Case 3: Real JPEG sent with raw multipart filename="../../index.js"
  {
    const filesBefore = await listUploadFiles();
    const traversalTargets = [
      path.resolve(env.UPLOAD_DIR, '../../index.js'),
      path.resolve(env.SERVER_ROOT, 'index.js'),
      path.resolve(REPO_ROOT, 'index.js'),
    ];
    const existedBefore = new Map();
    for (const t of traversalTargets) {
      try {
        await fs.stat(t);
        existedBefore.set(t, true);
      } catch {
        existedBefore.set(t, false);
      }
    }

    const mp = buildRawMultipart({
      fieldName: 'file',
      filename: '../../index.js',
      contentType: 'image/jpeg',
      contentBuffer: VALID_1X1_JPEG,
    });

    const res = await httpRequest('POST', '/api/bookings/GS-1024/previews', {
      token: tokens.tuan,
      contentType: mp.contentType,
      rawBody: mp.body,
    });

    const filesAfter = await listUploadFiles();
    const newFiles = filesAfter.filter((f) => !filesBefore.includes(f));
    const previewId = res.json?.preview?.id;

    let storedFileName = null;
    if (previewId) {
      const { rows } = await query('SELECT stored_file_name FROM booking_previews WHERE id = $1', [previewId]);
      storedFileName = rows[0]?.stored_file_name ?? null;
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/i;
    const storedIsUuid = typeof storedFileName === 'string' && uuidRegex.test(storedFileName);
    const storedInUploadDir = Boolean(storedFileName && newFiles.includes(storedFileName));

    let traversalCreated = false;
    for (const t of traversalTargets) {
      if (!existedBefore.get(t)) {
        try {
          await fs.stat(t);
          traversalCreated = true;
        } catch {
          // Good: file does not exist
        }
      }
    }

    const fetchRes = previewId
      ? await httpRequest('GET', `/api/bookings/GS-1024/previews/${previewId}/file`, {
          token: tokens.linh,
        })
      : null;

    const servedAsJpeg =
      Boolean(fetchRes) &&
      fetchRes.status === 200 &&
      /^image\/jpeg\b/i.test(fetchRes.contentType) &&
      !fetchRes.contentType.toLowerCase().includes('html') &&
      fetchRes.buffer.equals(VALID_1X1_JPEG);

    const passed =
      res.status === 201 &&
      storedIsUuid &&
      storedInUploadDir &&
      !traversalCreated &&
      servedAsJpeg;

    recordCheck({
      section: 'S5',
      id: 'S5-03-jpeg-path-traversal-filename',
      name: 'Real JPEG with filename="../../index.js" -> 201, stored as UUID in UPLOAD_DIR, no traversal, served as image/jpeg',
      passed,
      expected: 'HTTP 201, UUID.jpg inside UPLOAD_DIR, no ../../index.js created, GET /file 200 image/jpeg',
      actual: `uploadHTTP=${res.status}, storedFileName=${storedFileName}, traversalCreated=${traversalCreated}, getHTTP=${fetchRes?.status ?? 'N/A'}, getContentType=${fetchRes?.contentType ?? 'N/A'}`,
    });
  }
}

// ============================================================================
// SECTION 6: Auth/JWT & Validation Spot-Checks (Criteria 1 & 5)
// ============================================================================
async function runAuthAndValidationAudit(httpRequest, tokens) {
  const nowSec = Math.floor(Date.now() / 1000);

  // Build 5 invalid JWT cases
  const wrongSecretJwt = signHs256Jwt(
    { sub: 'u-superadmin', id: 'u-superadmin', role: 'superadmin', exp: nowSec + 3600 },
    'definitely-wrong-jwt-secret-key'
  );
  const algNoneJwt = createAlgNoneJwt({
    sub: 'u-superadmin',
    id: 'u-superadmin',
    role: 'superadmin',
    exp: nowSec + 3600,
  });
  const expiredJwt = signHs256Jwt(
    { sub: 'u-superadmin', id: 'u-superadmin', role: 'superadmin', iat: nowSec - 7200, exp: nowSec - 3600 },
    env.JWT_SECRET
  );
  // Tamper linh's real token payload to escalate role to superadmin while keeping original signature
  const [linhH, , linhS] = tokens.linh.split('.');
  const tamperedPayloadB64 = base64UrlEncode(
    JSON.stringify({
      sub: 'u-linh',
      id: 'u-linh',
      role: 'superadmin',
      email: 'linh@gradstudio.test',
      name: 'Linh',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const tamperedJwt = `${linhH}.${tamperedPayloadB64}.${linhS}`;

  const invalidTokenCases = [
    { label: 'no_token', token: undefined },
    { label: 'wrong_secret', token: wrongSecretJwt },
    { label: 'alg_none', token: algNoneJwt },
    { label: 'expired', token: expiredJwt },
    { label: 'tampered_payload', token: tamperedJwt },
  ];

  const protectedEndpoints = [
    '/api/bookings',
    '/api/staff/jobs',
    '/api/admin/accounts',
    '/api/notifications',
  ];

  for (const endpoint of protectedEndpoints) {
    for (const tc of invalidTokenCases) {
      const res = await httpRequest('GET', endpoint, { token: tc.token });
      const passed =
        res.status === 401 &&
        isValidErrorShape(res.json) &&
        !hasStackOrInternalLeak(res.text);
      recordCheck({
        section: 'Auth-Validation',
        id: `JWT-${endpoint.replace(/^\/api\//, '').replace(/\//g, '-')}-${tc.label}`,
        name: `GET ${endpoint} rejects ${tc.label} with 401`,
        passed,
        expected: 'HTTP 401 One Error Shape',
        actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
      });
    }
  }

  // Wrong password vs unknown email exact same 401 message
  {
    const wrongPw = await httpRequest('POST', '/api/auth/login', {
      json: { email: 'linh@gradstudio.test', password: 'wrong-password-123' },
    });
    const unknownEmail = await httpRequest('POST', '/api/auth/login', {
      json: { email: 'does-not-exist@gradstudio.test', password: 'wrong-password-123' },
    });
    const passed =
      wrongPw.status === 401 &&
      unknownEmail.status === 401 &&
      isValidErrorShape(wrongPw.json) &&
      isValidErrorShape(unknownEmail.json) &&
      wrongPw.json.error.code === unknownEmail.json.error.code &&
      wrongPw.json.error.message === unknownEmail.json.error.message;
    recordCheck({
      section: 'Auth-Validation',
      id: 'Auth-uniform-401-login-error',
      name: 'Wrong password and unknown email return identical 401 error code & message',
      passed,
      expected: 'Identical 401 code & message',
      actual: `wrongPw=(${wrongPw.status}, ${wrongPw.json?.error?.code}, ${JSON.stringify(wrongPw.json?.error?.message)}), unknownEmail=(${unknownEmail.status}, ${unknownEmail.json?.error?.code}, ${JSON.stringify(unknownEmail.json?.error?.message)})`,
    });
  }

  // Broken JSON `{broken`
  {
    const res = await httpRequest('POST', '/api/auth/login', {
      contentType: 'application/json',
      rawBody: '{broken',
    });
    const passed =
      res.status === 400 &&
      isValidErrorShape(res.json) &&
      !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'Auth-Validation',
      id: 'Val-broken-json',
      name: 'Broken JSON `{broken` returns 400 One Error Shape, never 500, no stack',
      passed,
      expected: 'HTTP 400 One Error Shape, no stack',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // Missing IDs -> 404 One Error Shape
  const missingIdCases = [
    { id: 'Val-404-booking', method: 'GET', path: '/api/bookings/GS-9999', token: tokens.thao },
    { id: 'Val-404-conversation', method: 'GET', path: '/api/conversations/CONV-9999', token: tokens.thao },
    { id: 'Val-404-payment', method: 'GET', path: '/api/payments/PAY-9999', token: tokens.thao },
    {
      id: 'Val-404-job',
      method: 'PATCH',
      path: '/api/staff/jobs/JOB-9999',
      token: tokens.thao,
      json: { status: 'Hoàn thành' },
    },
    { id: 'Val-404-package', method: 'GET', path: '/api/packages/pkg-9999' },
  ];

  for (const tc of missingIdCases) {
    const res = await httpRequest(tc.method, tc.path, { token: tc.token, json: tc.json });
    const passed =
      res.status === 404 &&
      isValidErrorShape(res.json) &&
      !hasStackOrInternalLeak(res.text);
    recordCheck({
      section: 'Auth-Validation',
      id: tc.id,
      name: `${tc.method} ${tc.path} returns 404 One Error Shape`,
      passed,
      expected: 'HTTP 404 One Error Shape',
      actual: `HTTP ${res.status}, code=${res.json?.error?.code ?? 'N/A'}`,
    });
  }

  // Verify no plaintext demo password exists in users table
  {
    const { rows } = await query('SELECT id, email, password_hash FROM users ORDER BY id');
    const demoPlaintexts = Object.values(DEMO_ACCOUNTS).map((a) => a.password);
    const badRows = [];
    for (const row of rows) {
      const hash = String(row.password_hash || '');
      const isBcrypt = /^\$2[aby]\$\d{2}\$.{53}$/.test(hash);
      const containsPlaintext = demoPlaintexts.some((pw) => hash === pw || hash.includes(pw));
      if (!isBcrypt || containsPlaintext) {
        badRows.push({ id: row.id, email: row.email, isBcrypt, containsPlaintext });
      }
    }
    const passed = rows.length === 7 && badRows.length === 0;
    recordCheck({
      section: 'Auth-Validation',
      id: 'Auth-no-plaintext-passwords-in-db',
      name: 'All 7 users in DB have bcrypt password hashes and no plaintext demo passwords',
      passed,
      expected: '7 bcrypt hashes, 0 plaintext passwords',
      actual: `rows=${rows.length}, invalidHashes=${badRows.length}`,
      details: badRows.length > 0 ? { badRows } : null,
    });
  }
}

// ============================================================================
// MAIN
// ============================================================================
async function main() {
  const initialUploads = new Set(await listUploadFiles());
  const { server, baseUrl } = await startEphemeralServer();
  const httpRequest = createHttpClient(baseUrl);

  try {
    // Fresh seed for S1, S2, S3
    await seedDatabase();
    const tokens = await loginAllDemoAccounts(httpRequest);

    await runS1InjectionAudit(httpRequest, tokens);
    await runS2SecretsAudit();
    await runS3CorsAudit(httpRequest, tokens);

    // Fresh seed for S4 & S5 on real GS-1024 flow + Auth/Validation
    await seedDatabase();
    const tokens2 = await loginAllDemoAccounts(httpRequest);
    const { previewId } = await setupRealGs1024Flow(httpRequest, tokens2);

    await runS4OwnershipAndRoleAudit(httpRequest, tokens2, previewId);
    await runS5UploadAudit(httpRequest, tokens2);
    await runAuthAndValidationAudit(httpRequest, tokens2);
  } finally {
    // Clean up any files created in UPLOAD_DIR during this audit run
    const finalUploads = await listUploadFiles();
    const createdDuringAudit = finalUploads.filter((f) => !initialUploads.has(f));
    for (const fileName of createdDuringAudit) {
      await fs.unlink(path.join(env.UPLOAD_DIR, fileName)).catch(() => {});
    }

    // Close HTTP server and PostgreSQL pool cleanly
    await new Promise((resolve) => server.close(() => resolve()));
    await pool.end();
  }

  // Summarize results
  const total = checks.length;
  const passedCount = checks.filter((c) => c.status === 'PASS').length;
  const failedChecks = checks.filter((c) => c.status === 'FAIL');

  const bySection = {};
  for (const c of checks) {
    if (!bySection[c.section]) {
      bySection[c.section] = { total: 0, passed: 0, failed: 0 };
    }
    bySection[c.section].total += 1;
    if (c.status === 'PASS') bySection[c.section].passed += 1;
    else bySection[c.section].failed += 1;
  }

  const report = {
    generatedAt: new Date().toISOString(),
    databaseTarget: env.DATABASE_URL.replace(/\/\/[^@]+@/, '//***:***@'),
    overallStatus: failedChecks.length === 0 ? 'PASS' : 'FAIL',
    summary: {
      total,
      passed: passedCount,
      failed: failedChecks.length,
      bySection,
    },
    failedChecks,
    checks,
  };

  await fs.mkdir(path.dirname(OUTPUT_JSON_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_JSON_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  // Print concise pass/fail table
  console.log('\n=== P11 Dynamic Security & Business-Rule Audit Results ===');
  console.log(`Target DB : ${report.databaseTarget}`);
  console.log(`Overall   : ${report.overallStatus} (${passedCount}/${total} passed, ${failedChecks.length} failed)\n`);

  console.log('Section Summary:');
  console.log('------------------------------------------------------------');
  console.log(`${'Section'.padEnd(18)} | ${'Passed'.padStart(6)} | ${'Failed'.padStart(6)} | ${'Total'.padStart(6)}`);
  console.log('------------------------------------------------------------');
  for (const [sec, stats] of Object.entries(bySection)) {
    console.log(
      `${sec.padEnd(18)} | ${String(stats.passed).padStart(6)} | ${String(stats.failed).padStart(6)} | ${String(stats.total).padStart(6)}`
    );
  }
  console.log('------------------------------------------------------------\n');

  console.log('Detailed Checks:');
  for (const c of checks) {
    const icon = c.status === 'PASS' ? 'PASS' : 'FAIL';
    console.log(`[${icon}] [${c.section}] ${c.id} — ${c.name}`);
    if (c.status === 'FAIL') {
      console.log(`       expected: ${c.expected}`);
      console.log(`       actual  : ${c.actual}`);
    }
  }

  console.log(`\nFull JSON report written to: ${OUTPUT_JSON_PATH}`);

  if (failedChecks.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Audit script crashed:', err);
  process.exit(1);
});
