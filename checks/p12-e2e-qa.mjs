import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DevTools } from '../client/tests/browser/devtools.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SERVER_ROOT = path.join(REPO_ROOT, 'server');
const CLIENT_ROOT = path.join(REPO_ROOT, 'client');
const AUDIT_DIR = path.join(REPO_ROOT, 'checks', 'p12');
const AUDIT_PATH = path.join(AUDIT_DIR, 'e2e-audit.json');

const API_PORT = 3001;
const UI_PORT = 4173;
const UI_BASE = `http://127.0.0.1:${UI_PORT}`;
const API_BASE = `http://127.0.0.1:${API_PORT}`;
const TEST_DB_URL = 'postgresql://postgres:postgres@127.0.0.1:5432/gradstudio_test';
const APP_NOW_FIXED = '2026-10-23T14:00';
const VNP_RETURN_URL = 'http://localhost:4173/thanh-toan/ket-qua';
const TOKEN_STORAGE_KEY = 'gradstudio.auth.token';

// Valid 8x8 PNG (solid blue square, 100% real PNG header/IHDR/IDAT/IEND).
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAADklEQVR4nGP4z8DAwMDAwAABAAH///8f2x7pAAAAAElFTkSuQmCC';

function parseEnvFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const out = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function encodeVnpayValue(value) {
  return encodeURIComponent(String(value)).replace(/%20/g, '+');
}

function buildVnpaySignData(params) {
  const keys = Object.keys(params)
    .filter((key) => {
      if (!key.startsWith('vnp_')) return false;
      if (key === 'vnp_SecureHash' || key === 'vnp_SecureHashType') return false;
      const value = params[key];
      if (value === undefined || value === null) return false;
      if (typeof value === 'object') return false;
      return String(value) !== '';
    })
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  return keys.map((key) => `${encodeVnpayValue(key)}=${encodeVnpayValue(params[key])}`).join('&');
}

function signVnpayData(signData, hashSecret) {
  return crypto
    .createHmac('sha512', hashSecret)
    .update(Buffer.from(signData, 'utf8'))
    .digest('hex');
}

function buildSignedReturnUrl({ tmnCode, txnRef, amountSubunits, orderInfo, hashSecret, payDate = '20261023140000' }) {
  const params = {
    vnp_Amount: String(amountSubunits),
    vnp_BankCode: 'NCB',
    vnp_BankTranNo: 'VNP12345678',
    vnp_CardType: 'ATM',
    vnp_OrderInfo: orderInfo,
    vnp_PayDate: payDate,
    vnp_ResponseCode: '00',
    vnp_TmnCode: tmnCode,
    vnp_TransactionNo: '14000001',
    vnp_TransactionStatus: '00',
    vnp_TxnRef: txnRef,
  };
  const signData = buildVnpaySignData(params);
  const secureHash = signVnpayData(signData, hashSecret);
  return `${UI_BASE}/thanh-toan/ket-qua?${signData}&vnp_SecureHash=${secureHash}`;
}

function decodeQuotedPrintable(input) {
  const unfolded = input.replace(/=\r?\n/g, '');
  const chunks = [];
  let i = 0;

  while (i < unfolded.length) {
    if (
      unfolded[i] === '=' &&
      i + 2 < unfolded.length &&
      /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))
    ) {
      chunks.push(Buffer.from([Number.parseInt(unfolded.slice(i + 1, i + 3), 16)]));
      i += 3;
    } else {
      const codePoint = unfolded.codePointAt(i);
      const ch = String.fromCodePoint(codePoint);
      chunks.push(Buffer.from(ch, 'utf8'));
      i += ch.length;
    }
  }

  return Buffer.concat(chunks).toString('utf8');
}

function decodeMimeWords(value) {
  if (typeof value !== 'string' || !value.includes('=?')) {
    return value ?? '';
  }
  const compacted = value.replace(/(\?=)[ \t]+(=\?[^?]+\?[BbQq]\?)/g, '$1$2');
  return compacted.replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_match, _charset, encoding, text) => {
    if (encoding.toUpperCase() === 'B') {
      return Buffer.from(text, 'base64').toString('utf8');
    }
    return decodeQuotedPrintable(text.replace(/_/g, ' '));
  });
}

function parseMimeHeaders(headerBlock) {
  const unfolded = headerBlock.replace(/\r?\n[ \t]+/g, ' ');
  const headers = {};
  for (const line of unfolded.split(/\r?\n/)) {
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const name = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();
    headers[name] = headers[name] ? `${headers[name]}, ${val}` : val;
  }
  return headers;
}

function decodeMimeEntity(rawEntity) {
  const separatorMatch = /\r?\n\r?\n/.exec(rawEntity);
  if (!separatorMatch) {
    return { headers: {}, decodedBody: rawEntity };
  }
  const headerBlock = rawEntity.slice(0, separatorMatch.index);
  const rawBody = rawEntity.slice(separatorMatch.index + separatorMatch[0].length);
  const headers = parseMimeHeaders(headerBlock);
  const contentType = headers['content-type'] || 'text/plain; charset=utf-8';
  const transferEncoding = (headers['content-transfer-encoding'] || '7bit').trim().toLowerCase();

  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
  if (/multipart\//i.test(contentType) && boundaryMatch) {
    const boundary = boundaryMatch[1] || boundaryMatch[2];
    const parts = rawBody.split(`--${boundary}`);
    const decodedParts = [];
    for (const part of parts.slice(1)) {
      const trimmed = part.trim();
      if (!trimmed || trimmed === '--' || trimmed.startsWith('--')) continue;
      const normalizedPart = part.replace(/^\r?\n/, '');
      const decodedPart = decodeMimeEntity(normalizedPart);
      if (decodedPart.decodedBody) decodedParts.push(decodedPart.decodedBody);
    }
    return { headers, decodedBody: decodedParts.join('\n') };
  }

  let decodedBody = rawBody;
  if (transferEncoding === 'base64') {
    decodedBody = Buffer.from(rawBody.replace(/\s+/g, ''), 'base64').toString('utf8');
  } else if (transferEncoding === 'quoted-printable') {
    decodedBody = decodeQuotedPrintable(rawBody);
  }
  return { headers, decodedBody };
}

function extractAddress(commandLine) {
  const angleMatch = /<([^>]+)>/.exec(commandLine);
  if (angleMatch) return angleMatch[1].trim();
  const colonIdx = commandLine.indexOf(':');
  if (colonIdx === -1) return '';
  return commandLine.slice(colonIdx + 1).trim().split(/\s+/)[0].replace(/^<|>$/g, '');
}

async function startLocalSmtpServer() {
  const messages = [];
  const sockets = new Set();

  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.setEncoding('utf8');
    let buffer = '';
    let inData = false;
    let mailFrom = '';
    let rcptTo = [];
    let dataLines = [];

    const writeLine = (line) => {
      if (!socket.destroyed && socket.writable) {
        socket.write(`${line}\r\n`);
      }
    };
    const resetEnvelope = () => {
      mailFrom = '';
      rcptTo = [];
      dataLines = [];
      inData = false;
    };

    writeLine('220 gradstudio.local ESMTP Test');

    socket.on('data', (chunk) => {
      buffer += chunk;
      while (true) {
        const newlineIdx = buffer.indexOf('\n');
        if (newlineIdx === -1) break;
        let line = buffer.slice(0, newlineIdx);
        buffer = buffer.slice(newlineIdx + 1);
        if (line.endsWith('\r')) line = line.slice(0, -1);

        if (inData) {
          if (line === '.') {
            const raw = dataLines.join('\r\n');
            const { headers, decodedBody } = decodeMimeEntity(raw);
            const subject = decodeMimeWords(headers.subject || '');
            messages.push({
              mailFrom,
              rcptTo: [...rcptTo],
              subject,
              decodedBody,
              decodedText: `${subject}\n${decodedBody}`,
            });
            resetEnvelope();
            writeLine('250 2.0.0 Ok: queued');
          } else {
            dataLines.push(line.startsWith('..') ? line.slice(1) : line);
          }
          continue;
        }

        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO')) {
          writeLine('250-gradstudio.local');
          writeLine('250 8BITMIME');
        } else if (upper.startsWith('HELO')) {
          writeLine('250 gradstudio.local');
        } else if (upper.startsWith('MAIL FROM:')) {
          mailFrom = extractAddress(line);
          rcptTo = [];
          writeLine('250 2.1.0 Ok');
        } else if (upper.startsWith('RCPT TO:')) {
          rcptTo.push(extractAddress(line));
          writeLine('250 2.1.5 Ok');
        } else if (upper === 'DATA') {
          inData = true;
          dataLines = [];
          writeLine('354 End data with <CR><LF>.<CR><LF>');
        } else if (upper === 'RSET') {
          resetEnvelope();
          writeLine('250 2.0.0 Ok');
        } else if (upper === 'NOOP') {
          writeLine('250 2.0.0 Ok');
        } else if (upper === 'QUIT') {
          writeLine('221 2.0.0 Bye');
          socket.end();
          break;
        } else {
          writeLine('500 5.5.2 Command not recognized');
        }
      }
    });

    socket.on('error', () => {});
    socket.on('close', () => sockets.delete(socket));
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });

  const { port } = server.address();
  return {
    port,
    messages,
    async close() {
      for (const s of sockets) {
        if (!s.destroyed) s.destroy();
      }
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHttp(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
      lastErr = new Error(`HTTP ${res.status} from ${url}`);
    } catch (err) {
      lastErr = err;
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${url}: ${lastErr?.message || lastErr}`);
}

async function runOneShot(command, args, { cwd, env }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

async function stopProcessGroup(child, label = 'process') {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      return;
    }
  }
  const exited = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 4000);
    timer.unref();
    child.once('close', () => {
      clearTimeout(timer);
      resolve(true);
    });
  });
  if (!exited) {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      try {
        child.kill('SIGKILL');
      } catch {
        // Ignore already-exited
      }
    }
    await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(), 2000);
      timer.unref();
      child.once('close', () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  if (label === 'ignored') return;
}

async function launchExpress(envOverrides) {
  const stderrChunks = [];
  const child = spawn(process.execPath, ['src/index.js'], {
    cwd: SERVER_ROOT,
    env: { ...process.env, ...envOverrides },
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', () => {});
  child.stderr.on('data', (d) => stderrChunks.push(d.toString()));
  await waitForHttp(`${API_BASE}/api/health`, 15000).catch((err) => {
    throw new Error(`${err.message}\nExpress stderr: ${stderrChunks.join('')}`);
  });
  return { child, getStderr: () => stderrChunks.join('') };
}

async function launchVitePreview() {
  const stderrChunks = [];
  const stdoutChunks = [];
  const child = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(UI_PORT), '--strictPort'],
    {
      cwd: CLIENT_ROOT,
      env: { ...process.env },
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  child.stdout.on('data', (d) => stdoutChunks.push(d.toString()));
  child.stderr.on('data', (d) => stderrChunks.push(d.toString()));
  await waitForHttp(`${UI_BASE}/`, 15000).catch((err) => {
    throw new Error(`${err.message}\nVite stdout: ${stdoutChunks.join('')}\nVite stderr: ${stderrChunks.join('')}`);
  });
  return { child, getStderr: () => stderrChunks.join('') };
}

async function launchChrome(userDataDir) {
  const child = spawn(
    'google-chrome',
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-default-apps',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    {
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );

  const wsBrowserUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error(`Chrome launch timeout. stderr: ${stderr}`)), 15000);
    timer.unref();
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const match = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderr);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    child.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely with code ${code}. stderr: ${stderr}`));
    });
  });

  const parsed = new URL(wsBrowserUrl);
  const targetsRes = await waitForHttp(`http://${parsed.host}/json/list`, 10000);
  const targets = await targetsRes.json();
  const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  if (!pageTarget) {
    throw new Error(`No page target found in Chrome /json/list: ${JSON.stringify(targets)}`);
  }

  const devtools = await DevTools.connect(pageTarget.webSocketDebuggerUrl);
  await devtools.send('Page.enable');
  await devtools.send('Runtime.enable');
  await devtools.send('DOM.enable');
  await devtools.send('Network.enable');
  await devtools.send('Log.enable');

  return { child, devtools };
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, ok: res.ok, body };
}

function createAuditTracker() {
  const startedAt = new Date().toISOString();
  const checks = [];
  const consoleErrors = [];
  const pageErrors = [];
  const expectedNegativeLogs = [];

  return {
    startedAt,
    checks,
    consoleErrors,
    pageErrors,
    expectedNegativeLogs,
    recordCheck(group, name, status, detail = {}) {
      checks.push({ group, name, status, detail });
      const icon = status === 'PASS' ? 'PASS' : 'FAIL';
      console.log(`[${icon}] ${group}: ${name}`);
      if (status !== 'PASS') {
        console.log(`       Detail: ${JSON.stringify(detail)}`);
      }
    },
  };
}

async function run() {
  const audit = createAuditTracker();
  const serverEnvFromFile = parseEnvFile(path.join(SERVER_ROOT, '.env'));

  if (!serverEnvFromFile.JWT_SECRET || !serverEnvFromFile.VNP_HASH_SECRET) {
    throw new Error('server/.env must contain JWT_SECRET and VNP_HASH_SECRET');
  }

  const originalJwtSecret = serverEnvFromFile.JWT_SECRET;
  const vnpHashSecret = serverEnvFromFile.VNP_HASH_SECRET;
  const rotatedJwtSecret = crypto.randomBytes(32).toString('hex');

  const tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'gradstudio-p12-'));
  const tempProfileDir = path.join(tempRoot, 'chrome-profile');
  const tempUploadDir = path.join(tempRoot, 'uploads');
  const samplePngPath = path.join(tempRoot, 'e2e-preview.png');
  await fsp.mkdir(tempProfileDir, { recursive: true });
  await fsp.mkdir(tempUploadDir, { recursive: true });
  await fsp.writeFile(samplePngPath, Buffer.from(SAMPLE_PNG_BASE64, 'base64'));

  let smtp = null;
  let expressProc = null;
  let viteProc = null;
  let chromeProc = null;
  let devtools = null;
  let allowExpectedNegativeErrors = false;
  const interceptedPaymentUrls = [];
  const paymentCreateResponses = [];
  const favicon404s = [];
  let fatalError = null;
  let cleanupStatus = 'pending';

  const makeExpressEnv = (jwtSecret) => ({
    ...serverEnvFromFile,
    DATABASE_URL: TEST_DB_URL,
    PORT: String(API_PORT),
    JWT_SECRET: jwtSecret,
    APP_NOW: APP_NOW_FIXED,
    UPLOAD_DIR: tempUploadDir,
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(smtp.port),
    SMTP_USER: '',
    SMTP_PASS: '',
    MAIL_FROM: 'no-reply@gradstudio.local',
    VNP_RETURN_URL,
  });

  // Helper to run an individual check safely and record exact pass/fail without hiding failure.
  async function runCheck(group, name, fn) {
    try {
      const detail = (await fn()) || {};
      audit.recordCheck(group, name, 'PASS', detail);
      return detail;
    } catch (err) {
      audit.recordCheck(group, name, 'FAIL', { error: err?.message || String(err) });
      throw err;
    }
  }

  async function navigate(url) {
    await devtools.send('Page.navigate', { url });
    await sleep(100);
    await devtools.wait(`document.readyState === 'complete'`, 15000);
  }

  async function setInputValue(selector, value) {
    const ok = await devtools.read(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const proto = el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : el.tagName === 'SELECT'
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(el, ${JSON.stringify(String(value))});
      else el.value = ${JSON.stringify(String(value))};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    assert.equal(ok, true, `Could not find input/select/textarea: ${selector}`);
  }

  async function setCheckbox(selector, checked) {
    const current = await devtools.read(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      return el ? el.checked : null;
    })()`);
    assert.notEqual(current, null, `Checkbox not found: ${selector}`);
    if (current !== checked) {
      await devtools.click(selector);
      await sleep(80);
    }
    const after = await devtools.read(`document.querySelector(${JSON.stringify(selector)}).checked`);
    assert.equal(after, checked, `Checkbox ${selector} did not transition to ${checked}`);
  }

  async function clickButtonByText(text, scopeSelector = 'body') {
    const clicked = await devtools.read(`(() => {
      const scope = document.querySelector(${JSON.stringify(scopeSelector)});
      if (!scope) return false;
      const btns = Array.from(scope.querySelectorAll('button, a.button'));
      const target = btns.find((b) => b.textContent.trim().includes(${JSON.stringify(text)}));
      if (!target) return false;
      if (target.disabled) throw new Error('Target button is disabled: ' + target.textContent.trim());
      target.scrollIntoView({ block: 'center' });
      target.click();
      return true;
    })()`);
    assert.equal(clicked, true, `Button containing "${text}" not found in ${scopeSelector}`);
  }

  async function getToken() {
    return devtools.read(`localStorage.getItem(${JSON.stringify(TOKEN_STORAGE_KEY)})`);
  }

  async function logoutIfAuthenticated() {
    const hasLogout = await devtools.read(`Array.from(document.querySelectorAll('header button')).some(b => b.textContent.trim() === 'Đăng xuất')`);
    if (hasLogout) {
      await devtools.read(`Array.from(document.querySelectorAll('header button')).find(b => b.textContent.trim() === 'Đăng xuất').click()`);
      await devtools.wait(`location.pathname === '/login' && localStorage.getItem(${JSON.stringify(TOKEN_STORAGE_KEY)}) === null`, 10000);
    } else {
      await devtools.read(`localStorage.clear(); sessionStorage.clear();`);
      await navigate(`${UI_BASE}/login`);
    }
    await devtools.wait(`Boolean(document.querySelector('#login-email'))`, 10000);
  }

  async function loginViaUi(email, password) {
    await logoutIfAuthenticated();
    await setInputValue('#login-email', email);
    await setInputValue('#login-password', password);
    await devtools.click('form button[type="submit"]');
    await devtools.wait(`location.pathname !== '/login' && Boolean(localStorage.getItem(${JSON.stringify(TOKEN_STORAGE_KEY)}))`, 10000);
    await sleep(150);
  }

  async function runRemindersJob() {
    return runOneShot(process.execPath, ['src/jobs/reminders.js'], {
      cwd: SERVER_ROOT,
      env: makeExpressEnv(originalJwtSecret),
    });
  }

  try {
    // 0. Start offline SMTP sink
    smtp = await startLocalSmtpServer();
    console.log(`Local SMTP sink listening on 127.0.0.1:${smtp.port}`);

    // 0. Seed fresh gradstudio_test
    await runCheck('Setup', 'Seed fresh gradstudio_test database', async () => {
      const seedEnv = makeExpressEnv(originalJwtSecret);
      const res = await runOneShot(process.execPath, ['src/db/seed.js'], {
        cwd: SERVER_ROOT,
        env: seedEnv,
      });
      assert.equal(res.code, 0, `seed.js failed (code ${res.code}): ${res.stderr}`);
      return { exitCode: res.code };
    });

    // 0. Start Express, Vite preview, and Headless Chrome
    expressProc = await launchExpress(makeExpressEnv(originalJwtSecret));
    viteProc = await launchVitePreview();
    const chrome = await launchChrome(tempProfileDir);
    chromeProc = chrome.child;
    devtools = chrome.devtools;

    // Install blob URL spy before any page script executes
    await devtools.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => {
        if (window.__blobSpy) return;
        const created = [];
        const revoked = [];
        const origCreate = URL.createObjectURL.bind(URL);
        const origRevoke = URL.revokeObjectURL.bind(URL);
        URL.createObjectURL = function(obj) {
          const url = origCreate(obj);
          created.push({ url, path: location.pathname, ts: Date.now() });
          return url;
        };
        URL.revokeObjectURL = function(url) {
          revoked.push({ url, path: location.pathname, ts: Date.now() });
          return origRevoke(url);
        };
        window.__blobSpy = { created, revoked };
      })();`,
    });

    // Intercept VNPay external sandbox navigation so browser never hits live internet
    await devtools.send('Fetch.enable', {
      patterns: [{ urlPattern: '*sandbox.vnpayment.vn*', requestStage: 'Request' }],
    });
    devtools.on('Fetch.requestPaused', async (params) => {
      interceptedPaymentUrls.push(params.request.url);
      await devtools.send('Fetch.abortRequest', {
        requestId: params.requestId,
        errorReason: 'Aborted',
      }).catch(() => {});
    });

    // Track POST /api/payments responses cleanly and capture /favicon.ico 404s separately
    const pendingPaymentReqIds = new Map();
    devtools.on('Network.responseReceived', async (params) => {
      const { response, requestId } = params;
      if (response.url.includes('/api/payments') && (response.status === 200 || response.status === 201)) {
        pendingPaymentReqIds.set(requestId, response.url);
      }
      if (response.status >= 400 && !allowExpectedNegativeErrors) {
        if (response.url.endsWith('/favicon.ico') && response.status === 404) {
          favicon404s.push(`HTTP 404 ${response.url}`);
        } else if (!response.url.includes('sandbox.vnpayment.vn')) {
          audit.consoleErrors.push(`HTTP ${response.status} ${response.url}`);
        }
      }
    });
    devtools.on('Network.loadingFinished', async (params) => {
      if (!pendingPaymentReqIds.has(params.requestId)) return;
      pendingPaymentReqIds.delete(params.requestId);
      try {
        const bodyRes = await devtools.send('Network.getResponseBody', { requestId: params.requestId });
        const parsed = JSON.parse(bodyRes.body);
        if (parsed?.payment?.checkoutUrl) {
          paymentCreateResponses.push(parsed.payment);
        }
      } catch {
        // Ignore if body unavailable
      }
    });

    devtools.on('Runtime.consoleAPICalled', (params) => {
      if (params.type === 'error') {
        const text = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
        if (allowExpectedNegativeErrors) {
          audit.expectedNegativeLogs.push(`console.error: ${text}`);
        } else {
          audit.consoleErrors.push(text);
        }
      }
    });

    devtools.on('Log.entryAdded', (params) => {
      const entry = params.entry || {};
      if (entry.level === 'error') {
        const msg = `${entry.source || 'log'}: ${entry.text || ''} (${entry.url || ''})`;
        if (allowExpectedNegativeErrors) {
          audit.expectedNegativeLogs.push(msg);
        } else if ((entry.url || '').endsWith('/favicon.ico') && /404/.test(entry.text || '')) {
          favicon404s.push(msg);
        } else if ((entry.url || '').includes('sandbox.vnpayment.vn') && /ERR_ABORTED|Failed to load/.test(entry.text || '')) {
          audit.expectedNegativeLogs.push(msg);
        } else {
          audit.consoleErrors.push(msg);
        }
      }
    });

    devtools.on('Runtime.exceptionThrown', (params) => {
      const msg = params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'Uncaught exception';
      audit.pageErrors.push(msg);
    });

    // =========================================================================
    // G1 — Trang chủ & Catalogue (/)
    // =========================================================================
    await runCheck('G1', 'Trang chủ hiển thị 3 dịch vụ, 3 gói, ảnh studio.webp, extras không tính thêm phí', async () => {
      await navigate(`${UI_BASE}/`);
      await devtools.wait(`document.querySelectorAll('.service-card').length === 3`, 10000);
      await devtools.wait(`document.querySelectorAll('.home-package-card').length === 3`, 10000);
      // Sample photos use loading="lazy"; scroll into view like a real user so Chrome fetches studio.webp.
      await devtools.read(`document.querySelector('img[src="/api/assets/studio.webp"]')?.scrollIntoView({ behavior: 'instant', block: 'center' })`);
      await devtools.wait(`(() => {
        const img = document.querySelector('img[src="/api/assets/studio.webp"]');
        return Boolean(img && img.complete && img.naturalWidth > 0);
      })()`, 10000);

      const snapshot = await devtools.read(`(() => {
        const services = Array.from(document.querySelectorAll('.service-card h3')).map(el => el.textContent.trim());
        const packages = Array.from(document.querySelectorAll('.home-package-card h3')).map(el => el.textContent.trim());
        const img = document.querySelector('img[src="/api/assets/studio.webp"]');
        const extrasSection = document.querySelector('section[aria-labelledby="home-extras-title"]');
        const extrasText = extrasSection ? extrasSection.textContent : '';
        return {
          services,
          packages,
          photoLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
          naturalWidth: img ? img.naturalWidth : 0,
          naturalHeight: img ? img.naturalHeight : 0,
          extrasText,
        };
      })()`);

      assert.deepEqual(snapshot.services, ['Kỷ yếu lớp', 'Tốt nghiệp', 'Chân dung/CV']);
      assert.equal(snapshot.packages.length, 3);
      for (const expectedPkg of ['Gói Kỷ yếu lớp Cơ bản', 'Gói Tốt nghiệp Premium', 'Gói Chân dung/CV Tiêu chuẩn']) {
        assert.ok(snapshot.packages.includes(expectedPkg), `Missing package: ${expectedPkg}`);
      }
      assert.equal(snapshot.photoLoaded, true, 'studio.webp failed to load');
      assert.ok(snapshot.naturalWidth > 0, 'studio.webp naturalWidth must be > 0');
      assert.ok(snapshot.extrasText.includes('Không tính thêm phí'), 'Extras must say "Không tính thêm phí"');
      assert.equal(snapshot.extrasText.includes('350.000'), false, 'Extras must NOT mention 350.000');
      return {
        serviceCount: snapshot.services.length,
        packageCount: snapshot.packages.length,
        studioPhotoNaturalWidth: snapshot.naturalWidth,
        studioPhotoNaturalHeight: snapshot.naturalHeight,
      };
    });

    // =========================================================================
    // G2 — Đăng nhập & lỗi sai mật khẩu đồng nhất (/login)
    // =========================================================================
    await runCheck('G2', 'Sai mật khẩu trả 401 tiếng Việt, không crash; đăng nhập đúng lưu token', async () => {
      await navigate(`${UI_BASE}/login`);
      await devtools.wait(`Boolean(document.querySelector('#login-email'))`, 10000);

      // Negative check: wrong password
      allowExpectedNegativeErrors = true;
      let wrongPwStatus = null;
      const onResp = (p) => {
        if (p.response.url.includes('/api/auth/login')) wrongPwStatus = p.response.status;
      };
      devtools.on('Network.responseReceived', onResp);

      await setInputValue('#login-email', 'linh@gradstudio.test');
      await setInputValue('#login-password', 'wrong-password-123');
      await devtools.click('form button[type="submit"]');
      await devtools.wait(`Boolean(document.querySelector('.form-alert'))`, 10000);
      await sleep(150);
      allowExpectedNegativeErrors = false;

      const wrongState = await devtools.read(`({
        pathname: location.pathname,
        alert: document.querySelector('.form-alert')?.textContent?.trim() || '',
        token: localStorage.getItem(${JSON.stringify(TOKEN_STORAGE_KEY)}),
      })`);
      assert.equal(wrongPwStatus, 401, `Expected HTTP 401 on wrong password, got ${wrongPwStatus}`);
      const observedWrongPwStatus = wrongPwStatus;
      assert.equal(wrongState.pathname, '/login');
      assert.ok(wrongState.alert.length > 0, 'Expected Vietnamese error message on wrong password');
      assert.equal(wrongState.token, null, 'Token must not be saved on failed login');

      // Positive login
      await setInputValue('#login-password', 'linh-demo');
      await devtools.click('form button[type="submit"]');
      await devtools.wait(`location.pathname !== '/login' && Boolean(localStorage.getItem(${JSON.stringify(TOKEN_STORAGE_KEY)}))`, 10000);
      const okState = await devtools.read(`({
        pathname: location.pathname,
        hasToken: Boolean(localStorage.getItem(${JSON.stringify(TOKEN_STORAGE_KEY)})),
      })`);
      assert.equal(okState.hasToken, true);
      return { wrongPwStatus: observedWrongPwStatus, wrongPwAlert: wrongState.alert, redirectPath: okState.pathname };
    });

    // =========================================================================
    // G3 — Khách gửi yêu cầu đặt lịch (/chat)
    // =========================================================================
    await runCheck('G3', 'CONV-1024 hiển thị ext-makeup & ghi chú miễn phí; CONV-1023 khóa composer', async () => {
      await navigate(`${UI_BASE}/chat`);
      await devtools.wait(`Boolean(document.querySelector('#thread-title-CONV-1024'))`, 10000);
      const chatState = await devtools.read(`(() => {
        const extLabel = document.querySelector('label[for="req-extra-ext-makeup"]')?.textContent?.trim() || '';
        const extInput = Boolean(document.querySelector('#req-extra-ext-makeup'));
        return { extInput, extLabel };
      })()`);
      assert.equal(chatState.extInput, true, 'Missing ext-makeup checkbox');
      assert.ok(chatState.extLabel.includes('(không cộng thêm vào giá gói)'), `Unexpected extras note: ${chatState.extLabel}`);

      await navigate(`${UI_BASE}/chat/CONV-1023`);
      await devtools.wait(`Boolean(document.querySelector('#thread-title-CONV-1023'))`, 10000);
      const completedState = await devtools.read(`(() => ({
        notice: document.querySelector('[data-conversation-completed-notice="true"]')?.textContent?.trim() || '',
        hasComposer: Boolean(document.querySelector('.chat-composer-form')),
      }))()`);
      assert.ok(completedState.notice.length > 0, 'CONV-1023 must display completed notice');
      assert.equal(completedState.hasComposer, false, 'CONV-1023 must not render an active composer');
      return { extLabel: chatState.extLabel, conv1023Notice: completedState.notice };
    });

    // =========================================================================
    // G4 & G5 — Admin Thảo tư vấn & kiểm tra trùng lịch (/advice)
    // =========================================================================
    await runCheck('G4', 'Admin Thảo phản hồi CONV-1024 chuyển trạng thái Đang tư vấn', async () => {
      await loginViaUi('thao@gradstudio.test', 'thao-demo');
      await navigate(`${UI_BASE}/advice/CONV-1024`);
      await devtools.wait(`Boolean(document.querySelector('#thread-title-CONV-1024'))`, 10000);
      await devtools.wait(`Boolean(document.querySelector('#chat-message-input-CONV-1024'))`, 10000);

      await setInputValue('#chat-message-input-CONV-1024', 'Chào Linh, studio đã nhận yêu cầu và đang kiểm tra lịch trống ngày 24/10 cho bạn nhé.');
      await clickButtonByText('Gửi tin nhắn', '.chat-composer-form');
      await devtools.wait(`(() => {
        const panel = document.querySelector('.chat-thread-panel');
        return panel && panel.querySelector('.panel-heading .status')?.textContent?.trim() === 'Đang tư vấn';
      })()`, 10000);
      return { conversationId: 'CONV-1024', statusAfterReply: 'Đang tư vấn' };
    });

    await runCheck('G5', 'Phát hiện trùng lịch Mai (08:00–12:00), chặn Thứ Bảy ngoài giờ (19:00–21:00), đề xuất khung giờ trống 13:00–16:00', async () => {
      const p = 'inbox-clash-CONV-1024';
      await devtools.wait(`Boolean(document.querySelector('#${p}-date'))`, 10000);
      // Wait for resources dropdowns to populate
      await devtools.wait(`Boolean(document.querySelector('#${p}-room option[value="room-b"]'))`, 10000);

      // 1) Clash check: 2026-10-24, makeup 09:00-10:00 Mai, shoot 10:00-12:00 Tuấn, Phòng B
      await setInputValue(`#${p}-date`, '2026-10-24');
      await setInputValue(`#${p}-room`, 'room-b');
      await setCheckbox(`#${p}-include-makeup`, true);
      await devtools.wait(`Boolean(document.querySelector('#${p}-makeup-staff option[value="u-mai"]'))`, 10000);
      await setInputValue(`#${p}-makeup-staff`, 'u-mai');
      await setInputValue(`#${p}-makeup-start`, '09:00');
      await setInputValue(`#${p}-makeup-end`, '10:00');
      await setInputValue(`#${p}-photographer`, 'u-tuan');
      await setInputValue(`#${p}-shoot-start`, '10:00');
      await setInputValue(`#${p}-shoot-end`, '12:00');

      await clickButtonByText('Kiểm tra trùng lịch', '.clash-checker-panel');
      await devtools.wait(`Boolean(document.querySelector('.clash-result-card.is-clash'))`, 10000);
      const clashInfo = await devtools.read(`(() => {
        const card = document.querySelector('.clash-result-card.is-clash');
        return {
          text: card?.textContent || '',
          suggestions: card?.querySelectorAll('.clash-suggestion-item').length || 0,
        };
      })()`);
      assert.ok(clashInfo.text.includes('Mai'), `Clash result must name Mai: ${clashInfo.text}`);
      assert.ok(clashInfo.text.includes('08:00–12:00'), `Clash result must include 08:00–12:00: ${clashInfo.text}`);
      assert.ok(clashInfo.suggestions > 0, 'Clash result must include free slot suggestions');

      // 2) Out-of-opening-hours Saturday 2026-10-24 (19:00–21:00)
      allowExpectedNegativeErrors = true;
      await setCheckbox(`#${p}-include-makeup`, false);
      await setInputValue(`#${p}-shoot-start`, '19:00');
      await setInputValue(`#${p}-shoot-end`, '21:00');
      await clickButtonByText('Kiểm tra trùng lịch', '.clash-checker-panel');
      await devtools.wait(`(() => {
        const els = Array.from(document.querySelectorAll('.clash-checker-panel .clash-result-card.is-clash, .clash-checker-panel .form-alert, .clash-checker-panel .field-error'));
        return els.some(el => el.textContent.includes('Thứ Bảy'));
      })()`, 10000);
      const outOfHoursText = await devtools.read(`(() => {
        const els = Array.from(document.querySelectorAll('.clash-checker-panel .clash-result-card.is-clash, .clash-checker-panel .form-alert, .clash-checker-panel .field-error'));
        return els.map(e => e.textContent.trim()).join(' | ');
      })()`);
      allowExpectedNegativeErrors = false;
      assert.ok(outOfHoursText.includes('Thứ Bảy'), `Expected Thứ Bảy in out-of-hours error: ${outOfHoursText}`);

      // 3) Free slot: 2026-10-24 makeup 13:00-14:00 Mai, shoot 14:00-16:00 Tuấn, Phòng B
      await setCheckbox(`#${p}-include-makeup`, true);
      await devtools.wait(`Boolean(document.querySelector('#${p}-makeup-staff option[value="u-mai"]'))`, 10000);
      await setInputValue(`#${p}-makeup-staff`, 'u-mai');
      await setInputValue(`#${p}-makeup-start`, '13:00');
      await setInputValue(`#${p}-makeup-end`, '14:00');
      await setInputValue(`#${p}-photographer`, 'u-tuan');
      await setInputValue(`#${p}-shoot-start`, '14:00');
      await setInputValue(`#${p}-shoot-end`, '16:00');
      await setInputValue(`#${p}-note`, 'Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.');

      await clickButtonByText('Kiểm tra trùng lịch', '.clash-checker-panel');
      await devtools.wait(`Boolean(document.querySelector('.clash-result-card.is-clear'))`, 10000);

      await clickButtonByText('Gửi đề xuất khung giờ vào hội thoại', '.clash-checker-panel');
      await devtools.wait(`Boolean(document.querySelector('.chat-proposal-card'))`, 10000);

      return {
        clashContainsMai: true,
        clashContains08to12: true,
        suggestionCount: clashInfo.suggestions,
        outOfHoursMessage: outOfHoursText,
        proposalSent: true,
      };
    });

    // =========================================================================
    // G6 — Khách đồng ý & Admin tạo booking kèm editStaffId=u-staff3
    // =========================================================================
    await runCheck('G6', 'Linh đồng ý đề xuất (Đã chốt lịch), Thảo chọn editStaffId=u-staff3 và tạo GS-1024', async () => {
      await loginViaUi('linh@gradstudio.test', 'linh-demo');
      await navigate(`${UI_BASE}/chat/CONV-1024`);
      await devtools.wait(`Boolean(document.querySelector('.chat-proposal-card button[type="submit"]'))`, 10000);
      await clickButtonByText('Xác nhận phản hồi khung giờ', '.chat-proposal-card');
      await devtools.wait(`(() => {
        const st = document.querySelector('.chat-thread-panel .panel-heading .status');
        return st && st.textContent.trim() === 'Đã chốt lịch';
      })()`, 10000);

      await loginViaUi('thao@gradstudio.test', 'thao-demo');
      await navigate(`${UI_BASE}/advice/CONV-1024`);
      await devtools.wait(`Boolean(document.querySelector('#create-booking-edit-staff option[value="u-staff3"]'))`, 10000);
      await setInputValue('#create-booking-edit-staff', 'u-staff3');
      await clickButtonByText('Tạo booking', '.admin-booking-action-card');
      await devtools.wait(`document.querySelector('.admin-booking-action-card')?.textContent?.includes('GS-1024')`, 10000);

      const cardText = await devtools.read(`document.querySelector('.admin-booking-action-card')?.textContent || ''`);
      assert.ok(cardText.includes('GS-1024'), 'Expected GS-1024 in booking card');
      assert.ok(cardText.includes('Chờ cọc 30%'), 'Expected Chờ cọc 30% status');
      assert.ok(cardText.includes('1.800.000'), 'Expected 1.800.000 package price');
      assert.ok(cardText.includes('540.000'), 'Expected 540.000 deposit amount');

      // Double-check editStaffId persisted on booking before deposit (staff_jobs are created after 30% deposit succeeds)
      const thaoToken = await getToken();
      const bookingRes = await apiJson(`${API_BASE}/api/bookings/GS-1024`, {
        headers: { Authorization: `Bearer ${thaoToken}` },
      });
      assert.equal(bookingRes.status, 200);
      assert.equal(
        bookingRes.body?.booking?.editStaffId,
        'u-staff3',
        `Expected GS-1024 editStaffId to be u-staff3, got ${bookingRes.body?.booking?.editStaffId}`,
      );

      return {
        bookingId: 'GS-1024',
        status: bookingRes.body.booking.status,
        price: bookingRes.body.booking.price,
        depositAmount: bookingRes.body.booking.depositAmount,
        editStaffId: bookingRes.body.booking.editStaffId,
      };
    });

    // =========================================================================
    // G7 — Cọc 30% qua Return URL HMAC-SHA512 & Nhắc lịch SMTP (idempotent)
    // =========================================================================
    await runCheck('G7', 'Từ chối return URL không chữ ký, cọc 30% VNPay HMAC-SHA512, gửi SMTP nhắc lịch & chạy lần 2 idempotent', async () => {
      await loginViaUi('linh@gradstudio.test', 'linh-demo');
      const linhToken = await getToken();

      // 1) Unsigned return URL MUST be rejected
      await navigate(`${UI_BASE}/thanh-toan/ket-qua?status=success`);
      await devtools.wait(`Boolean(document.querySelector('[data-payment-outcome="invalid"]'))`, 10000);
      const checkBefore = await apiJson(`${API_BASE}/api/bookings/GS-1024`, {
        headers: { Authorization: `Bearer ${linhToken}` },
      });
      assert.equal(checkBefore.body.booking.status, 'Chờ cọc 30%', 'Unsigned return URL must NOT mark booking paid');

      // 2) Trigger deposit checkout via UI and capture the actual intercepted VNPay redirect URL
      await navigate(`${UI_BASE}/my-bookings`);
      await devtools.wait(`Boolean(document.querySelector('[data-booking-id="GS-1024"] [data-payment-action="deposit"]'))`, 10000);
      const prevInterceptCount = interceptedPaymentUrls.length;
      await devtools.click('[data-booking-id="GS-1024"] [data-payment-action="deposit"]');
      const waitDeadline = Date.now() + 10000;
      while (interceptedPaymentUrls.length <= prevInterceptCount && Date.now() < waitDeadline) {
        await sleep(80);
      }
      assert.ok(interceptedPaymentUrls.length > prevInterceptCount, 'Expected intercepted VNPay redirect URL for deposit');
      const checkoutUrl = new URL(interceptedPaymentUrls[interceptedPaymentUrls.length - 1]);
      assert.equal(checkoutUrl.searchParams.get('vnp_Amount'), '54000000');
      assert.match(checkoutUrl.searchParams.get('vnp_SecureHash') || '', /^[0-9a-f]{128}$/i);
      const txnRef = checkoutUrl.searchParams.get('vnp_TxnRef');
      const tmnCode = checkoutUrl.searchParams.get('vnp_TmnCode');
      assert.ok(txnRef && tmnCode, 'Missing vnp_TxnRef or vnp_TmnCode in checkoutUrl');

      // 3) Navigate Chrome to HMAC-SHA512 signed return URL
      const signedUrl = buildSignedReturnUrl({
        tmnCode,
        txnRef,
        amountSubunits: 54000000,
        orderInfo: 'Thanh toan coc 30% GS-1024',
        hashSecret: vnpHashSecret,
      });
      await navigate(signedUrl);
      await devtools.wait(`Boolean(document.querySelector('[data-payment-outcome="succeeded"]'))`, 10000);
      const outcomeText = await devtools.read(`document.querySelector('[data-payment-outcome="succeeded"]')?.textContent || ''`);
      assert.ok(outcomeText.includes('GS-1024') && outcomeText.includes('Đã đặt lịch'), `Unexpected deposit result text: ${outcomeText}`);

      const checkAfter = await apiJson(`${API_BASE}/api/bookings/GS-1024`, {
        headers: { Authorization: `Bearer ${linhToken}` },
      });
      assert.equal(checkAfter.body.booking.status, 'Đã đặt lịch');
      assert.equal(checkAfter.body.booking.paymentStatus, 'Đã cọc 30%');

      // 4) Run reminders.js first time against local SMTP sink
      const msgCountBefore = smtp.messages.length;
      const run1 = await runRemindersJob();
      assert.equal(run1.code, 0, `reminders.js #1 failed: ${run1.stderr}`);
      const newEmailsRun1 = smtp.messages.slice(msgCountBefore);
      const gs1024Email = newEmailsRun1.find((m) => m.decodedText.includes('GS-1024'));
      assert.ok(gs1024Email, `Expected SMTP email for GS-1024; captured ${newEmailsRun1.length} email(s)`);
      for (const token of ['GS-1024', '24/10/2026', '13:00', 'Phòng B']) {
        assert.ok(gs1024Email.decodedText.includes(token), `SMTP email missing "${token}". Text: ${gs1024Email.decodedText}`);
      }

      const notifRes = await apiJson(`${API_BASE}/api/notifications?bookingId=GS-1024`, {
        headers: { Authorization: `Bearer ${linhToken}` },
      });
      assert.equal(notifRes.status, 200);
      const sentNotif = (notifRes.body?.notifications || []).find((n) => n.bookingId === 'GS-1024' && n.emailStatus === 'sent');
      assert.ok(sentNotif, 'Expected notification for GS-1024 with emailStatus === "sent"');

      // 5) Re-run reminders.js second time (idempotency)
      const msgCountAfterRun1 = smtp.messages.length;
      const run2 = await runRemindersJob();
      assert.equal(run2.code, 0, `reminders.js #2 failed: ${run2.stderr}`);
      const extraEmails = smtp.messages.length - msgCountAfterRun1;
      assert.equal(extraEmails, 0, `Expected 0 extra emails on 2nd run, got ${extraEmails}`);

      return {
        unsignedRejected: true,
        depositTxnRef: txnRef,
        depositVnpAmount: '54000000',
        smtpPort: smtp.port,
        emailsRun1: newEmailsRun1.length,
        emailsRun2: extraEmails,
        notificationEmailStatus: sentNotif.emailStatus,
      };
    });

    // =========================================================================
    // G8 — Nhân viên hoàn tất & Upload ảnh preview bảo vệ
    // =========================================================================
    await runCheck('G8', 'Mai hoàn tất JOB-1024-MAKEUP (dropdown linh hoạt 3 lựa chọn), Tuấn hoàn tất SHOOT & upload PNG preview qua blob:', async () => {
      // Mai completes MAKEUP
      await loginViaUi('mai@gradstudio.test', 'mai-demo');
      await navigate(`${UI_BASE}/staff`);
      await devtools.wait(`Boolean(document.querySelector('[data-job-id="JOB-1024-MAKEUP"]'))`, 10000);
      const optCountBefore = await devtools.read(`document.querySelectorAll('#status-JOB-1024-MAKEUP option').length`);
      assert.equal(optCountBefore, 3, 'Expected 3 status options in MAKEUP dropdown');
      await setInputValue('#status-JOB-1024-MAKEUP', 'Hoàn thành');
      await clickButtonByText('Lưu trạng thái', '[data-job-id="JOB-1024-MAKEUP"]');
      await devtools.wait(`document.querySelector('[data-job-id="JOB-1024-MAKEUP"] [data-job-status]')?.textContent?.trim() === 'Hoàn thành'`, 10000);
      const optCountAfter = await devtools.read(`document.querySelectorAll('#status-JOB-1024-MAKEUP option').length`);
      assert.equal(optCountAfter, 3, 'Flexible 3-option select must stay visible after Hoàn thành');

      // Tuấn completes SHOOT & uploads real PNG preview
      await loginViaUi('tuan@gradstudio.test', 'tuan-demo');
      await navigate(`${UI_BASE}/staff`);
      await devtools.wait(`Boolean(document.querySelector('[data-job-id="JOB-1024-SHOOT"]'))`, 10000);
      await setInputValue('#status-JOB-1024-SHOOT', 'Hoàn thành');
      await clickButtonByText('Lưu trạng thái', '[data-job-id="JOB-1024-SHOOT"]');
      await devtools.wait(`document.querySelector('[data-job-id="JOB-1024-SHOOT"] [data-job-status]')?.textContent?.trim() === 'Hoàn thành'`, 10000);

      // Attach valid PNG using CDP DOM.setFileInputFiles
      const { root } = await devtools.send('DOM.getDocument');
      const { nodeId } = await devtools.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: '#preview-JOB-1024-SHOOT',
      });
      assert.ok(nodeId, 'Missing file input #preview-JOB-1024-SHOOT');
      await devtools.send('DOM.setFileInputFiles', { nodeId, files: [samplePngPath] });
      await sleep(150);
      await clickButtonByText('Gửi ảnh preview', '[data-job-id="JOB-1024-SHOOT"]');
      await devtools.wait(`(() => {
        const img = document.querySelector('[data-job-id="JOB-1024-SHOOT"] figure img[src^="blob:"]');
        return Boolean(img && img.complete && img.naturalWidth > 0);
      })()`, 10000);

      const imgAudit = await devtools.read(`({
        blobImgs: document.querySelectorAll('[data-job-id="JOB-1024-SHOOT"] figure img[src^="blob:"]').length,
        rawApiImgs: document.querySelectorAll('img[src^="/api/bookings/"]').length,
        naturalWidth: document.querySelector('[data-job-id="JOB-1024-SHOOT"] figure img[src^="blob:"]').naturalWidth,
      })`);
      assert.equal(imgAudit.blobImgs, 1);
      assert.equal(imgAudit.rawApiImgs, 0);
      assert.ok(imgAudit.naturalWidth > 0);
      return { makeupOptionsAfter: optCountAfter, ...imgAudit };
    });

    // =========================================================================
    // G9 — Chọn ảnh, thu hồi blob URL & thanh toán 70% còn lại + khóa 409
    // =========================================================================
    await runCheck('G9', 'Linh xem preview blob:, lưu 1 ảnh, thu hồi blob khi rời /gallery, trả 70% HMAC-SHA512 & chặn Tuấn lùi SHOOT (409)', async () => {
      await loginViaUi('linh@gradstudio.test', 'linh-demo');
      await navigate(`${UI_BASE}/bookings/GS-1024/gallery`);
      await devtools.wait(`(() => {
        const img = document.querySelector('ul.home-card-grid img[src^="blob:"]');
        return Boolean(img && img.complete && img.naturalWidth > 0);
      })()`, 10000);

      const galleryImgs = await devtools.read(`({
        blobCount: document.querySelectorAll('ul.home-card-grid img[src^="blob:"]').length,
        rawApiCount: document.querySelectorAll('img[src^="/api/bookings/"]').length,
        createdUrls: window.__blobSpy.created.filter(c => c.path === '/bookings/GS-1024/gallery').map(c => c.url),
      })`);
      assert.ok(galleryImgs.blobCount >= 1);
      assert.equal(galleryImgs.rawApiCount, 0);

      // Check 1 preview and save selection
      await devtools.click('ul.home-card-grid input[type="checkbox"]');
      await sleep(80);
      await clickButtonByText('Lưu danh sách ảnh chọn', 'form');
      await devtools.wait(`document.querySelector('[data-selection-counter]')?.textContent?.includes('Đã chọn 1/') && !document.querySelector('form')?.textContent?.includes('Bạn có thay đổi chưa lưu')`, 10000);

      // Verify blob URL revocation on SPA unmount from /gallery -> /my-bookings BEFORE triggering external VNPay navigation
      await clickButtonByText('Về lịch chụp của tôi');
      await devtools.wait(`location.pathname === '/my-bookings'`, 10000);
      await sleep(200);
      const revokeAudit = await devtools.read(`(() => {
        const created = window.__blobSpy.created.filter(c => c.path === '/bookings/GS-1024/gallery').map(c => c.url);
        const revokedSet = new Set(window.__blobSpy.revoked.map(r => r.url));
        const leaked = created.filter(u => !revokedSet.has(u));
        return { createdCount: created.length, leakedCount: leaked.length };
      })()`);
      assert.ok(revokeAudit.createdCount >= 1, 'Expected at least 1 blob URL created on gallery');
      assert.equal(revokeAudit.leakedCount, 0, `Detected ${revokeAudit.leakedCount} leaked blob URL(s) after leaving /gallery`);

      // Trigger 70% remaining checkout via UI on /my-bookings and capture intercepted VNPay redirect URL
      await devtools.wait(`Boolean(document.querySelector('[data-booking-id="GS-1024"] [data-payment-action="remaining"]:not([disabled])'))`, 10000);
      const prevInterceptCount = interceptedPaymentUrls.length;
      await devtools.click('[data-booking-id="GS-1024"] [data-payment-action="remaining"]');
      const waitDeadline = Date.now() + 10000;
      while (interceptedPaymentUrls.length <= prevInterceptCount && Date.now() < waitDeadline) {
        await sleep(80);
      }
      assert.ok(interceptedPaymentUrls.length > prevInterceptCount, 'Expected intercepted VNPay redirect URL for remaining 70%');
      const checkoutUrl = new URL(interceptedPaymentUrls[interceptedPaymentUrls.length - 1]);
      assert.equal(checkoutUrl.searchParams.get('vnp_Amount'), '126000000');
      assert.match(checkoutUrl.searchParams.get('vnp_SecureHash') || '', /^[0-9a-f]{128}$/i);
      const txnRef = checkoutUrl.searchParams.get('vnp_TxnRef');
      const tmnCode = checkoutUrl.searchParams.get('vnp_TmnCode');

      // Navigate Chrome to signed 70% Return URL
      const signedUrl = buildSignedReturnUrl({
        tmnCode,
        txnRef,
        amountSubunits: 126000000,
        orderInfo: 'Thanh toan 70% GS-1024',
        hashSecret: vnpHashSecret,
        payDate: '20261023140500',
      });
      await navigate(signedUrl);
      await devtools.wait(`Boolean(document.querySelector('[data-payment-outcome="succeeded"]'))`, 10000);
      const remText = await devtools.read(`document.querySelector('[data-payment-outcome="succeeded"]')?.textContent || ''`);
      assert.ok(
        remText.includes('trạng thái thanh toán của booking đã chuyển sang Đã thanh toán đủ'),
        `Unexpected 70% result copy: ${remText}`,
      );

      // Negative check: Tuấn cannot reverse JOB-1024-SHOOT after 70% paid -> 409
      const tuanLogin = await apiJson(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'tuan@gradstudio.test', password: 'tuan-demo' }),
      });
      assert.equal(tuanLogin.status, 200);
      const reverseRes = await apiJson(`${API_BASE}/api/staff/jobs/JOB-1024-SHOOT`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tuanLogin.body.token}`,
        },
        body: JSON.stringify({ status: 'Đang thực hiện' }),
      });
      assert.equal(reverseRes.status, 409, `Expected 409 reversing SHOOT after 70% paid, got ${reverseRes.status}`);

      return {
        blobCreatedOnGallery: revokeAudit.createdCount,
        blobLeakedAfterUnmount: revokeAudit.leakedCount,
        remainingTxnRef: txnRef,
        remainingVnpAmount: '126000000',
        reverseShootAfterPaidStatus: reverseRes.status,
      };
    });

    // =========================================================================
    // G10 — Hoàn tất edit (u-staff3), gắn finalLink, Nhận ảnh & Badge hủy GS-1021
    // =========================================================================
    await runCheck('G10', 'Hùng hoàn tất edit, Thảo gắn finalLink, Linh Nhận ảnh -> Hoàn thành, hủy GS-1021 -> Tuấn thấy badge Booking đã hủy', async () => {
      // Assigned edit staff (u-staff3 / Hùng)
      await loginViaUi('staff3@gradstudio.test', 'staff3-demo');
      await navigate(`${UI_BASE}/staff`);
      await devtools.wait(`Boolean(document.querySelector('[data-job-id="JOB-1024-EDIT"]'))`, 10000);
      await setInputValue('#status-JOB-1024-EDIT', 'Hoàn thành');
      await clickButtonByText('Lưu trạng thái', '[data-job-id="JOB-1024-EDIT"]');
      await devtools.wait(`document.querySelector('[data-job-id="JOB-1024-EDIT"] [data-job-status]')?.textContent?.trim() === 'Hoàn thành'`, 10000);

      // Admin Thảo attaches finalLink
      await loginViaUi('thao@gradstudio.test', 'thao-demo');
      await navigate(`${UI_BASE}/admin/GS-1024`);
      await devtools.wait(`Boolean(document.querySelector('#final-link-input-GS-1024'))`, 10000);
      await setInputValue('#final-link-input-GS-1024', 'https://drive.gradstudio.test/final/GS-1024');
      await clickButtonByText('Lưu link file cuối');
      await devtools.wait(`document.body.textContent.includes('https://drive.gradstudio.test/final/GS-1024')`, 10000);

      // Linh clicks Nhận ảnh -> GS-1024 & CONV-1024 become Hoàn thành
      await loginViaUi('linh@gradstudio.test', 'linh-demo');
      await navigate(`${UI_BASE}/bookings/GS-1024/gallery`);
      await devtools.wait(`(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Nhận ảnh');
        return Boolean(btn && !btn.disabled);
      })()`, 10000);
      await clickButtonByText('Nhận ảnh');
      await devtools.wait(`document.body.textContent.includes('Hoàn thành') && Boolean(document.querySelector('section[aria-labelledby="gallery-delivery-title"] .demo-announcement'))`, 10000);

      await navigate(`${UI_BASE}/chat/CONV-1024`);
      await devtools.wait(`Boolean(document.querySelector('#thread-title-CONV-1024'))`, 10000);
      const conv1024State = await devtools.read(`({
        status: document.querySelector('.chat-thread-panel .panel-heading .status')?.textContent?.trim() || '',
        hasComposer: Boolean(document.querySelector('.chat-composer-form')),
        hasNotice: Boolean(document.querySelector('[data-conversation-completed-notice="true"]')),
      })`);
      assert.equal(conv1024State.status, 'Hoàn thành');
      assert.equal(conv1024State.hasComposer, false);
      assert.equal(conv1024State.hasNotice, true);

      // Admin Thảo cancels GS-1021
      await loginViaUi('thao@gradstudio.test', 'thao-demo');
      await navigate(`${UI_BASE}/admin/GS-1021`);
      await devtools.wait(`Boolean(document.querySelector('#cancel-reason-input-GS-1021'))`, 10000);
      await setInputValue('#cancel-reason-input-GS-1021', 'Khách hàng yêu cầu hủy lịch để đổi kế hoạch cá nhân.');
      await clickButtonByText('Xác nhận hủy booking');
      await devtools.wait(`(() => {
        const card = document.querySelector('.admin-cancel-card');
        return Boolean(card && card.textContent.includes('Đã hủy'));
      })()`, 10000);

      // Tuấn sees Booking đã hủy badge & disabled fieldset on JOB-1021-SHOOT
      await loginViaUi('tuan@gradstudio.test', 'tuan-demo');
      await navigate(`${UI_BASE}/staff`);
      await devtools.wait(`Boolean(document.querySelector('[data-job-id="JOB-1021-SHOOT"]'))`, 10000);
      const cancelledCard = await devtools.read(`(() => {
        const card = document.querySelector('[data-job-id="JOB-1021-SHOOT"]');
        const badge = card?.querySelector('[data-booking-cancelled-badge]')?.textContent?.trim() || '';
        const fieldsets = Array.from(card?.querySelectorAll('fieldset') || []);
        return {
          badge,
          fieldsetCount: fieldsets.length,
          allDisabled: fieldsets.length > 0 && fieldsets.every(f => f.disabled === true),
        };
      })()`);
      assert.equal(cancelledCard.badge, 'Booking đã hủy');
      assert.equal(cancelledCard.allDisabled, true, 'All fieldsets on cancelled job card must be disabled');

      return {
        finalLinkAttached: true,
        conv1024Status: conv1024State.status,
        conv1024ComposerHidden: !conv1024State.hasComposer,
        gs1021CancelledBadge: cancelledCard.badge,
        gs1021FieldsetsDisabled: cancelledCard.fieldsetCount,
      };
    });

    // =========================================================================
    // G11 — Superadmin tạo Admin & đổi giờ mở cửa (/superadmin)
    // =========================================================================
    await runCheck('G11', 'Superadmin hiển thị lưu ý áp dụng về sau, tạo e2e-admin & cập nhật openingHours 07:30–21:00', async () => {
      await loginViaUi('superadmin@gradstudio.test', 'superadmin-demo');
      await navigate(`${UI_BASE}/superadmin`);
      await devtools.wait(`Boolean(document.querySelector('#admin-acc-name')) && Boolean(document.querySelector('#settings-opening-start'))`, 10000);

      const helperText = await devtools.read(`document.querySelector('section[aria-labelledby="superadmin-settings-title"]')?.textContent || ''`);
      assert.ok(
        helperText.includes('tạo mới về sau') && helperText.includes('đã tạo trước đó vẫn giữ nguyên'),
        `Missing future-only helper text on /superadmin: ${helperText}`,
      );

      // Create new admin
      await setInputValue('#admin-acc-name', 'E2E Admin');
      await setInputValue('#admin-acc-email', 'e2e-admin@gradstudio.test');
      await setInputValue('#admin-acc-password', 'e2e-admin-pass');
      await clickButtonByText('Tạo tài khoản Admin', 'section[aria-labelledby="superadmin-accounts-title"]');
      await devtools.wait(`document.body.textContent.includes('e2e-admin@gradstudio.test')`, 10000);

      // Update openingHours
      await setInputValue('#settings-opening-start', '07:30');
      await setInputValue('#settings-opening-end', '21:00');
      await clickButtonByText('Lưu cấu hình hệ thống', 'section[aria-labelledby="superadmin-settings-title"]');
      await devtools.wait(`document.body.textContent.includes('07:30–21:00')`, 10000);

      const catRes = await apiJson(`${UI_BASE}/api/catalogue`);
      assert.equal(catRes.status, 200);
      assert.equal(catRes.body?.studio?.openingHours, '07:30–21:00');

      return {
        newAdminEmail: 'e2e-admin@gradstudio.test',
        openingHours: catRes.body.studio.openingHours,
      };
    });

    // =========================================================================
    // Restart Persistence & JWT_SECRET Rotation (401)
    // =========================================================================
    await runCheck('Persistence', 'Khởi động lại Express không re-seed (cùng JWT_SECRET) giữ nguyên toàn bộ dữ liệu PG17', async () => {
      // Keep Linh logged in inside Chrome so we can also test JWT rotation right after
      await loginViaUi('linh@gradstudio.test', 'linh-demo');
      const linhToken = await getToken();
      assert.ok(linhToken);

      await stopProcessGroup(expressProc.child);
      expressProc = await launchExpress(makeExpressEnv(originalJwtSecret));

      const gs1024 = await apiJson(`${API_BASE}/api/bookings/GS-1024`, {
        headers: { Authorization: `Bearer ${linhToken}` },
      });
      assert.equal(gs1024.status, 200);
      assert.equal(gs1024.body?.booking?.status, 'Hoàn thành');

      const gs1021 = await apiJson(`${API_BASE}/api/bookings/GS-1021`, {
        headers: { Authorization: `Bearer ${linhToken}` },
      });
      assert.equal(gs1021.status, 200);
      assert.equal(gs1021.body?.booking?.status, 'Đã hủy');

      const newAdminLogin = await apiJson(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'e2e-admin@gradstudio.test', password: 'e2e-admin-pass' }),
      });
      assert.equal(newAdminLogin.status, 200);
      assert.equal(newAdminLogin.body?.user?.role, 'admin');

      const catRes = await apiJson(`${API_BASE}/api/catalogue`);
      assert.equal(catRes.status, 200);
      assert.equal(catRes.body?.studio?.openingHours, '07:30–21:00');

      // Verify UI also loads cleanly after restart
      await navigate(`${UI_BASE}/my-bookings`);
      await devtools.wait(`Boolean(document.querySelector('[data-booking-id="GS-1024"]')) && Boolean(document.querySelector('[data-booking-id="GS-1021"]'))`, 10000);

      return {
        gs1024Status: gs1024.body.booking.status,
        gs1021Status: gs1021.body.booking.status,
        e2eAdminLoginStatus: newAdminLogin.status,
        openingHours: catRes.body.studio.openingHours,
      };
    });

    await runCheck('JWT_Rotation', 'Khởi động lại Express với JWT_SECRET mới -> Chrome nhận 401, xóa token, redirect /login & hiện thông báo hết hạn', async () => {
      const tokenBefore = await getToken();
      assert.ok(tokenBefore, 'Expected valid Linh token in localStorage before JWT rotation');

      await stopProcessGroup(expressProc.child);
      expressProc = await launchExpress(makeExpressEnv(rotatedJwtSecret));

      allowExpectedNegativeErrors = true;
      await navigate(`${UI_BASE}/my-bookings`);
      await devtools.wait(`location.pathname === '/login' && localStorage.getItem(${JSON.stringify(TOKEN_STORAGE_KEY)}) === null`, 10000);
      await devtools.wait(`Boolean(document.querySelector('[data-session-notice="expired"]'))`, 10000);
      const noticeText = await devtools.read(`document.querySelector('[data-session-notice="expired"]')?.textContent?.trim() || ''`);
      allowExpectedNegativeErrors = false;

      assert.ok(noticeText.length > 0, 'Expected Vietnamese session-expired notice on /login');
      return {
        redirectedTo: '/login',
        tokenCleared: true,
        notice: noticeText,
      };
    });

    // Final check for unexpected console errors / page errors
    await runCheck('Runtime_Health', 'Không có console.error hoặc pageerror ngoài ý muốn trong toàn bộ phiên E2E', async () => {
      assert.equal(audit.pageErrors.length, 0, `Unexpected page errors: ${audit.pageErrors.join(' | ')}`);
      assert.equal(audit.consoleErrors.length, 0, `Unexpected console/HTTP errors: ${audit.consoleErrors.join(' | ')}`);
      return {
        unexpectedConsoleErrors: audit.consoleErrors.length,
        unexpectedPageErrors: audit.pageErrors.length,
        expectedNegativeEventsCaptured: audit.expectedNegativeLogs.length,
      };
    });
  } catch (err) {
    fatalError = err;
    console.error('\n[FATAL]', err?.stack || err);
  } finally {
    try {
      if (devtools) devtools.close();
      await stopProcessGroup(chromeProc, 'chrome');
      await stopProcessGroup(viteProc?.child, 'vite');
      await stopProcessGroup(expressProc?.child, 'express');
      if (smtp) await smtp.close();
      await fsp.rm(tempRoot, { recursive: true, force: true });
      cleanupStatus = 'clean';
    } catch (cleanErr) {
      cleanupStatus = `error: ${cleanErr?.message || cleanErr}`;
      console.error('[CLEANUP ERROR]', cleanErr);
    }

    const passed = audit.checks.filter((c) => c.status === 'PASS').length;
    const failed = audit.checks.filter((c) => c.status === 'FAIL').length;
    const finishedAt = new Date().toISOString();

    const report = {
      suite: 'P12-E2E-QA',
      branch: 'fix/truong-pa4-e2e-qa',
      startedAt: audit.startedAt,
      finishedAt,
      overallStatus: !fatalError && failed === 0 ? 'PASS' : 'FAIL',
      summary: {
        totalChecks: audit.checks.length,
        passed,
        failed,
        unexpectedConsoleErrors: audit.consoleErrors.length,
        unexpectedPageErrors: audit.pageErrors.length,
        favicon404Count: favicon404s.length,
        expectedNegativeEventsCaptured: audit.expectedNegativeLogs.length,
        smtpMessagesCaptured: smtp ? smtp.messages.length : 0,
        interceptedVnpayRedirects: interceptedPaymentUrls.length,
      },
      environment: {
        uiBase: UI_BASE,
        apiBase: API_BASE,
        databaseName: 'gradstudio_test',
        appNow: APP_NOW_FIXED,
        smtpMode: 'local node:net ephemeral sink',
        vnpayMode: 'HMAC-SHA512 signed sandbox return URL (external redirect intercepted)',
        cleanupStatus,
      },
      checks: audit.checks,
      consoleErrors: audit.consoleErrors,
      pageErrors: audit.pageErrors,
      knownMinorIssues: favicon404s,
      expectedNegativeLogs: audit.expectedNegativeLogs,
      fatalError: fatalError ? fatalError.message : null,
    };

    await fsp.mkdir(AUDIT_DIR, { recursive: true });
    await fsp.writeFile(AUDIT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

    console.log(`\n=== SUMMARY: ${report.overallStatus} (${passed}/${audit.checks.length} passed, ${failed} failed, cleanup=${cleanupStatus}) ===`);
    console.log(`Audit written to ${AUDIT_PATH}`);
    if (report.overallStatus !== 'PASS') {
      process.exitCode = 1;
    }
  }
}

await run();
