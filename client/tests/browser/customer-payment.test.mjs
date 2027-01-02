import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { createMockServer } from '../../../mock/server.mjs';
import { DevTools } from './devtools.mjs';
import { closeTestResources } from './lifecycle.mjs';

const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
const baseUrl = 'http://127.0.0.1:4177';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 1x1 valid PNG (68 bytes) for preparing real previews on GS-1023 via API
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

async function closeHttpServer(server) {
  if (!server) return;
  server.closeAllConnections?.();
  if (!server.listening) return;
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 2000);
    timer.unref();
    server.close(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function launchBrowserContext(mode, port = 4177) {
  const app = createMockServer({ mode, log: () => {} });
  let previewServer;
  let chrome;
  let browser;
  let profile;

  const cleanup = async () => {
    await closeTestResources({
      browser,
      chrome,
      profile,
      previewServer,
      mockServer: ctxRef.app?.server,
    });
  };

  const ctxRef = { app, browser: null, cleanup };

  try {
    await new Promise((resolve, reject) => {
      app.server.once('error', reject);
      app.server.listen(3001, '127.0.0.1', resolve);
    });

    previewServer = await preview({
      root: join(projectRoot, 'client'),
      configFile: join(projectRoot, 'client/vite.config.js'),
      logLevel: 'silent',
      preview: { host: '127.0.0.1', port, strictPort: true },
    });

    profile = await mkdtemp(join(tmpdir(), 'gradstudio-t09-test-'));
    chrome = spawn(
      process.env.CHROME_BIN || '/usr/bin/google-chrome',
      [
        '--headless=new',
        '--remote-debugging-port=0',
        '--remote-debugging-address=127.0.0.1',
        `--user-data-dir=${profile}`,
        '--lang=vi-VN',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-networking',
        '--disable-component-update',
        '--disable-extensions',
        '--disable-sync',
        'about:blank',
      ],
      { stdio: 'ignore', detached: true },
    );

    let launchError;
    chrome.once('error', (err) => {
      launchError = err;
    });

    let debugPort;
    for (let i = 0; i < 100; i++) {
      if (launchError) throw launchError;
      if (chrome.exitCode !== null) throw new Error('Chrome exited before test started.');
      try {
        debugPort = Number(
          (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0],
        );
        if (debugPort) break;
      } catch {
        await pause(50);
      }
    }
    assert.ok(debugPort, 'Chrome DevTools port must open');

    const tab = await (
      await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: 'PUT' })
    ).json();
    browser = await DevTools.connect(tab.webSocketDebuggerUrl);
    ctxRef.browser = browser;
    for (const method of ['Page.enable', 'Runtime.enable', 'Network.enable', 'DOM.enable']) {
      await browser.send(method);
    }

    return ctxRef;
  } catch (err) {
    await cleanup();
    throw err;
  }
}

async function signInDemo(browser, demoEmailSelectorLabel) {
  await browser.wait(
    `Boolean(document.querySelector('#login-email')) && document.querySelectorAll('.demo-account-item button').length === 5`,
  );
  await browser.read(`(() => {
    const buttons = [...document.querySelectorAll('.demo-account-item button')];
    const target = buttons.find(b => b.textContent.includes(${JSON.stringify(demoEmailSelectorLabel)}));
    if (!target) throw new Error('Missing demo fill button');
    target.click();
    return true;
  })()`);
  await browser.wait(`document.querySelector('#login-email')?.value.includes('@gradstudio.test')`);
  await browser.click('button[type="submit"]');
}

async function prepareBookingGs1024And31Previews() {
  const jsonHeaders = (token) => ({
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  });

  // 1. Admin proposes schedule on CONV-1024
  let res = await fetch('http://127.0.0.1:3001/api/conversations/CONV-1024/proposal', {
    method: 'POST',
    headers: jsonHeaders('token-u-thao'),
    body: JSON.stringify({
      date: '2026-10-24',
      makeupStart: '13:00',
      makeupEnd: '14:00',
      makeupStaffId: 'u-mai',
      shootStart: '14:00',
      shootEnd: '16:00',
      photographerId: 'u-tuan',
      roomId: 'room-b',
    }),
  });
  assert.equal(res.status, 200);

  // 2. Linh accepts proposal
  res = await fetch('http://127.0.0.1:3001/api/conversations/CONV-1024/proposal/respond', {
    method: 'POST',
    headers: jsonHeaders('token-u-linh'),
    body: JSON.stringify({ decision: 'accepted' }),
  });
  assert.equal(res.status, 200);

  // 3. Admin creates GS-1024
  res = await fetch('http://127.0.0.1:3001/api/bookings', {
    method: 'POST',
    headers: jsonHeaders('token-u-thao'),
    body: JSON.stringify({ conversationId: 'CONV-1024' }),
  });
  assert.equal(res.status, 201);

  // 4. Tuấn uploads 29 valid PNG previews to GS-1023 (total 2 + 29 = 31)
  for (let i = 1; i <= 29; i++) {
    const form = new FormData();
    form.append(
      'file',
      new Blob([TINY_PNG], { type: 'image/png' }),
      `extra-${String(i).padStart(2, '0')}.png`,
    );
    const uploadRes = await fetch('http://127.0.0.1:3001/api/bookings/GS-1023/previews', {
      method: 'POST',
      headers: { Authorization: 'Bearer token-u-tuan' },
      body: form,
    });
    assert.equal(uploadRes.status, 201);
  }
}

test(
  'T09 customer G7, TestPayment, and G9 full flows in normal mode',
  { timeout: 60000 },
  async () => {
    const ctx = await launchBrowserContext('normal', 4177);
    const { browser } = ctx;
    const exceptions = [];
    const requests = [];

    try {
      browser.on('Runtime.exceptionThrown', (e) => exceptions.push(e.exceptionDetails.text));
      browser.on('Network.requestWillBeSent', (e) => {
        if (e.request.url.includes('/api/')) {
          requests.push({ method: e.request.method, url: e.request.url });
        }
      });

      await prepareBookingGs1024And31Previews();

      // 1. Deep link while anonymous -> login -> returns to exact path+query+hash
      await browser.send('Page.navigate', {
        url: `${baseUrl}/bookings/GS-1023/gallery?tab=previews#top`,
      });
      await browser.wait(`location.pathname === '/login'`);
      await signInDemo(browser, 'Linh');
      await browser.wait(
        `location.pathname === '/bookings/GS-1023/gallery' && location.search === '?tab=previews' && location.hash === '#top'`,
      );
      await browser.wait(`document.querySelectorAll('input[type="checkbox"]').length === 31`);

      // 2. Gallery G9 selection validation: 0 -> error without PUT; 31st blocked; 30 saved & persisted after F5
      await browser.click('button[type="submit"]');
      await browser.wait(
        `document.body.innerText.includes('Vui lòng chọn ít nhất 1 ảnh preview.')`,
      );
      assert.equal(
        requests.some((r) => r.method === 'PUT' && r.url.includes('/gallery/selection')),
        false,
        'Empty selection must not send PUT',
      );

      await browser.read(`(() => {
      const boxes = [...document.querySelectorAll('input[type="checkbox"]')];
      for (let i = 0; i < 30; i++) boxes[i].click();
      return true;
    })()`);
      await browser.wait(
        `document.querySelector('[data-selection-counter]').textContent.includes('30/30')`,
      );

      // Try checking the 31st checkbox
      await browser.read(`(() => {
      const boxes = [...document.querySelectorAll('input[type="checkbox"]')];
      boxes[30].click();
      return true;
    })()`);
      await browser.wait(`document.body.innerText.includes('Chỉ được chọn tối đa 30 ảnh.')`);
      assert.equal(
        await browser.read(`document.querySelectorAll('input[type="checkbox"]:checked').length`),
        30,
      );

      await browser.click('button[type="submit"]');
      await browser.wait(`document.body.innerText.includes('Đã lưu 30 ảnh chọn chỉnh sửa.')`);

      await browser.send('Page.reload', {});
      await browser.wait(
        `document.querySelectorAll('input[type="checkbox"]:checked').length === 30`,
      );

      // 3. TestPayment missing/404/seeded-succeeded guards
      const beforeDirectCount = requests.length;
      await browser.send('Page.navigate', { url: `${baseUrl}/test-payment` });
      await browser.wait(
        `document.body.innerText.includes('Chưa có phiên thanh toán. Vui lòng chọn lịch cần thanh toán.')`,
      );
      assert.equal(
        requests.slice(beforeDirectCount).some((r) => r.method === 'POST'),
        false,
        'Missing paymentId route must not POST',
      );
      assert.equal(await browser.read(`document.querySelectorAll('h1').length`), 1);
      assert.equal(await browser.read(`document.querySelectorAll('main').length`), 1);

      await browser.send('Page.navigate', { url: `${baseUrl}/test-payment/PAY-KHONG-TON-TAI` });
      await browser.wait(`document.body.innerText.includes('Không tìm thấy phiên thanh toán')`);

      await browser.send('Page.navigate', { url: `${baseUrl}/test-payment/PAY-1023-DEP` });
      await browser.wait(
        `document.body.innerText.includes('Thanh toán thành công!') && document.body.innerText.includes('đã được ghi nhận')`,
      );
      assert.equal(
        await browser.read(`document.querySelectorAll('input[name="outcome"]').length`),
        0,
      );

      // 4. Legacy /review?bookingId=GS-1024 alias -> /my-bookings?bookingId=GS-1024 with highlight & nullable make-up
      await browser.send('Page.navigate', { url: `${baseUrl}/review?bookingId=GS-1024` });
      await browser.wait(
        `location.pathname === '/my-bookings' && location.search === '?bookingId=GS-1024'`,
      );
      await browser.wait(`document.querySelectorAll('[data-booking-id]').length === 4`);
      await browser.wait(
        `document.querySelector('[data-booking-id="GS-1024"]')?.textContent.includes('Chưa có nhắc lịch cho lịch chụp này.')`,
      );
      const g7Text = await browser.read(`document.body.innerText`);
      assert.ok(g7Text.includes('Đang xem từ liên kết'));
      assert.ok(g7Text.includes('Không có make-up'));
      assert.ok(!g7Text.includes('null–null'));
      assert.ok(g7Text.includes('Chưa có nhắc lịch cho lịch chụp này.'));

      // 5. GS-1024 deposit: failed then new session success -> updates G7 & generates reminder
      await browser.read(`(() => {
      const card = document.querySelector('[data-booking-id="GS-1024"]');
      const btn = [...card.querySelectorAll('button')].find(b => b.textContent.includes('Thanh toán cọc 30%'));
      btn.click();
      return true;
    })()`);
      await browser.wait(`location.pathname === '/test-payment/PAY-1024-DEP'`);

      // F5 on TestPayment preserves session via GET
      await browser.send('Page.reload', {});
      await browser.wait(
        `Boolean(document.querySelector('#outcome-failed')) && document.body.innerText.includes('540.000đ')`,
      );

      await browser.click('#outcome-failed');
      await browser.click('button[type="submit"]');
      await browser.wait(`document.body.innerText.includes('Giao dịch trước đó đã thất bại')`);
      assert.ok((await browser.read(`document.body.innerText`)).includes('Chờ cọc 30%'));

      // Back to G7, create second deposit payment and confirm success
      await browser.send('Page.navigate', { url: `${baseUrl}/my-bookings?bookingId=GS-1024` });
      await browser.wait(`document.querySelector('[data-booking-id="GS-1024"]') !== null`);
      await browser.read(`(() => {
      const card = document.querySelector('[data-booking-id="GS-1024"]');
      const btn = [...card.querySelectorAll('button')].find(b => b.textContent.includes('Thanh toán cọc 30%'));
      btn.click();
      return true;
    })()`);
      await browser.wait(
        `location.pathname === '/test-payment/PAY-1024-DEP-2' && Boolean(document.querySelector('#outcome-success'))`,
      );
      await browser.click('#outcome-success');
      await browser.click('button[type="submit"]');
      await browser.wait(`document.body.innerText.includes('Thanh toán thành công!')`);

      await browser.read(`(() => {
      const link = [...document.querySelectorAll('a')].find(a => a.textContent.includes('Về lịch chụp của tôi'));
      link.click();
      return true;
    })()`);
      await browser.wait(`location.pathname === '/my-bookings'`);
      await browser.wait(
        `Boolean(document.querySelector('[data-booking-id="GS-1024"]')) && document.querySelector('[data-booking-id="GS-1024"]').innerText.includes('Nhắc lịch chụp GS-1024')`,
      );

      // 6. GS-1023 remaining 70% + finalLink + Nhận ảnh -> Hoàn thành
      await browser.send('Page.navigate', { url: `${baseUrl}/bookings/GS-1023/gallery` });
      await browser.wait(`document.body.innerText.includes('Thanh toán 70% còn lại')`);
      await browser.read(`(() => {
      const btn = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Thanh toán 70% còn lại'));
      btn.click();
      return true;
    })()`);
      await browser.wait(
        `location.pathname === '/test-payment/PAY-1023-REM' && Boolean(document.querySelector('#outcome-success'))`,
      );
      await browser.click('#outcome-success');
      await browser.click('button[type="submit"]');
      await browser.wait(`document.body.innerText.includes('Thanh toán thành công!')`);

      await browser.read(`(() => {
      const link = [...document.querySelectorAll('a')].find(a => a.textContent.includes('Về thư viện ảnh'));
      link.click();
      return true;
    })()`);
      await browser.wait(`location.pathname === '/bookings/GS-1023/gallery'`);
      await browser.wait(`document.body.innerText.includes('Đã thanh toán đủ')`);

      // Receive still disabled before finalLink
      const receiveDisabledBeforeLink = await browser.read(`(() => {
      const btn = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Nhận ảnh');
      return btn ? btn.disabled : null;
    })()`);
      assert.equal(receiveDisabledBeforeLink, true);

      // Admin sets finalLink via API, customer refreshes in-place and clicks Nhận ảnh
      const linkRes = await fetch('http://127.0.0.1:3001/api/bookings/GS-1023/final-link', {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer token-u-thao',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ finalLink: 'https://drive.gradstudio.test/final/GS-1023' }),
      });
      assert.equal(linkRes.status, 200);

      await browser.read(`(() => {
      const btn = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Tải lại trạng thái mới nhất'));
      btn.click();
      return true;
    })()`);
      await browser.wait(
        `document.body.innerText.includes('https://drive.gradstudio.test/final/GS-1023')`,
      );

      await browser.read(`(() => {
      const btn = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Nhận ảnh');
      if (!btn || btn.disabled) throw new Error('Receive button should be enabled');
      btn.click();
      return true;
    })()`);
      await browser.wait(`document.body.innerText.includes('Booking đã chuyển sang Hoàn thành')`);

      // 7. Responsive & semantics check across 360, 768, 1280
      for (const width of [360, 768, 1280]) {
        await browser.send('Emulation.setDeviceMetricsOverride', {
          width,
          height: 800,
          deviceScaleFactor: 1,
          mobile: width < 600,
        });
        await pause(40);
        const layoutMetrics = await browser.read(`(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        h1Count: document.querySelectorAll('h1').length,
        mainCount: document.querySelectorAll('main').length,
      }))()`);
        assert.equal(layoutMetrics.overflow, false, `Overflow at width ${width}`);
        assert.equal(layoutMetrics.h1Count, 1);
        assert.equal(layoutMetrics.mainCount, 1);
      }

      // 8. Non-customer role (Admin Thảo) sees 403 on customer routes
      await browser.read(`(() => {
      const btn = [...document.querySelectorAll('header button')].find(b => b.textContent.includes('Đăng xuất'));
      btn.click();
      return true;
    })()`);
      await browser.wait(`location.pathname === '/login'`);
      await signInDemo(browser, 'Thảo');
      await browser.wait(`location.pathname === '/advice'`);
      await browser.send('Page.navigate', { url: `${baseUrl}/my-bookings` });
      await browser.wait(`document.body.innerText.includes('Không có quyền truy cập')`);

      assert.equal(exceptions.length, 0, `Runtime exceptions: ${exceptions.join('; ')}`);
    } finally {
      await ctx.cleanup();
    }
  },
);

test(
  'T09 handles slow, error+Retry without reload, and empty MOCK_MODE',
  { timeout: 45000 },
  async () => {
    // 1. Empty mode
    {
      const ctx = await launchBrowserContext('empty', 4178);
      try {
        await ctx.browser.send('Page.navigate', { url: `http://127.0.0.1:4178/login` });
        await signInDemo(ctx.browser, 'Linh');
        await ctx.browser.wait(`location.pathname === '/my-bookings'`);
        await ctx.browser.wait(`document.body.innerText.includes('Bạn chưa có lịch chụp nào')`);
        await ctx.browser.wait(`document.body.innerText.includes('Chưa có nhắc lịch nào')`);

        await ctx.browser.send('Page.navigate', {
          url: `http://127.0.0.1:4178/bookings/GS-1023/gallery`,
        });
        await ctx.browser.wait(
          `document.body.innerText.includes('Booking này chưa có ảnh preview nào')`,
        );
        assert.equal(await ctx.browser.read(`document.querySelectorAll('h1').length`), 1);
      } finally {
        await ctx.cleanup();
      }
    }

    // 2. Error mode -> switch mock to normal -> Retry in place without document reload
    {
      const ctx = await launchBrowserContext('error', 4179);
      try {
        await ctx.browser.send('Page.navigate', { url: `http://127.0.0.1:4179/login` });
        await signInDemo(ctx.browser, 'Linh');
        await ctx.browser.wait(`location.pathname === '/my-bookings'`);
        await ctx.browser.wait(
          `document.body.innerText.includes('Mock đang mô phỏng lỗi hệ thống.')`,
        );
        const originBefore = await ctx.browser.read(`performance.timeOrigin`);

        // Switch server on port 3001 from error to normal while keeping browser tab open
        await closeHttpServer(ctx.app.server);
        const normalApp = createMockServer({ mode: 'normal', log: () => {} });
        await new Promise((resolve, reject) => {
          normalApp.server.once('error', reject);
          normalApp.server.listen(3001, '127.0.0.1', resolve);
        });
        ctx.app = normalApp;

        await ctx.browser.read(`(() => {
        const buttons = [...document.querySelectorAll('main button')].filter(b => b.textContent.includes('Thử lại'));
        buttons.forEach(b => b.click());
        return true;
      })()`);
        await ctx.browser.wait(`document.querySelectorAll('[data-booking-id]').length === 3`);
        const originAfter = await ctx.browser.read(`performance.timeOrigin`);
        assert.equal(originAfter, originBefore, 'Retry must not reload document');
      } finally {
        await ctx.cleanup();
      }
    }
  },
);
