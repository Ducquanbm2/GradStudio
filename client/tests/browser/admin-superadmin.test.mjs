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
const baseUrl = 'http://127.0.0.1:4178';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test(
  'G10 AdminBookings and G11 SuperadminPanel flows, validation, role guards, 4 mock modes, and a11y',
  { timeout: 50000 },
  async (context) => {
    const app = createMockServer({ mode: 'normal', log: () => {} });
    let previewServer;
    let chrome;
    let browser;
    let profile;
    const exceptions = [];

    try {
      await new Promise((resolve, reject) => {
        app.server.once('error', reject);
        app.server.listen(3004, '127.0.0.1', resolve);
      });

      previewServer = await preview({
        root: join(projectRoot, 'client'),
        configFile: join(projectRoot, 'client/vite.config.js'),
        logLevel: 'silent',
        preview: {
          host: '127.0.0.1',
          port: 4178,
          strictPort: true,
          proxy: {
            '/api': {
              target: 'http://127.0.0.1:3004',
              changeOrigin: true,
            },
          },
        },
      });

      profile = await mkdtemp(join(tmpdir(), 'gradstudio-g10-g11-test-'));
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

      let debugPort;
      for (let attempt = 0; attempt < 100; attempt++) {
        try {
          debugPort = Number(
            (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0],
          );
          break;
        } catch {
          await pause(50);
        }
      }
      assert.ok(debugPort, 'Browser debugging port must be available');

      const tab = await (
        await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: 'PUT' })
      ).json();
      browser = await DevTools.connect(tab.webSocketDebuggerUrl);
      for (const method of ['Page.enable', 'Runtime.enable', 'Network.enable']) {
        await browser.send(method);
      }
      browser.on('Runtime.exceptionThrown', (event) =>
        exceptions.push(event.exceptionDetails.text),
      );

      let simulateErrorMode = false;
      let simulateEmptyMode = false;

      await browser.send('Fetch.enable', {
        patterns: [{ urlPattern: '*', requestStage: 'Request' }],
      });
      browser.on('Fetch.requestPaused', (event) => {
        const url = new URL(event.request.url);
        if (!event.request.url.startsWith(`${baseUrl}/`) && event.request.url !== 'about:blank') {
          return browser.send('Fetch.failRequest', {
            requestId: event.requestId,
            errorReason: 'BlockedByClient',
          });
        }

        if (
          simulateErrorMode &&
          url.pathname.startsWith('/api/') &&
          url.pathname !== '/api/auth/login' &&
          url.pathname !== '/api/auth/me'
        ) {
          return browser.send('Fetch.fulfillRequest', {
            requestId: event.requestId,
            responseCode: 500,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(
              JSON.stringify({
                error: {
                  code: 'INTERNAL_ERROR',
                  message: 'Lỗi kết nối máy chủ tạm thời.',
                  fields: {},
                },
              }),
            ).toString('base64'),
          });
        }

        if (
          simulateEmptyMode &&
          event.request.method === 'GET' &&
          url.pathname === '/api/bookings'
        ) {
          return browser.send('Fetch.fulfillRequest', {
            requestId: event.requestId,
            responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(JSON.stringify({ bookings: [] })).toString('base64'),
          });
        }

        if (
          simulateEmptyMode &&
          event.request.method === 'GET' &&
          url.pathname === '/api/admin/accounts'
        ) {
          return browser.send('Fetch.fulfillRequest', {
            requestId: event.requestId,
            responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(JSON.stringify({ accounts: [] })).toString('base64'),
          });
        }

        return browser.send('Fetch.continueRequest', { requestId: event.requestId });
      });

      const auditResponsiveAndA11y = async () => {
        for (const width of [360, 768, 1280]) {
          await browser.send('Emulation.setDeviceMetricsOverride', {
            width,
            height: 900,
            deviceScaleFactor: 1,
            mobile: width === 360,
          });
          await pause(80);
          const audit = await browser.read(`(() => {
          const overflow = document.documentElement.scrollWidth - window.innerWidth;
          const h1Count = document.querySelectorAll('h1').length;
          const mainCount = document.querySelectorAll('main').length;
          const controls = Array.from(document.querySelectorAll('input, select, textarea'));
          const unlabeled = controls.filter((el) => !el.labels || el.labels.length === 0).map((el) => el.id || el.name);
          const smallFonts = controls
            .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
            .map((el) => el.id || el.tagName);
          const tapTargets = Array.from(document.querySelectorAll('.button, .chat-conv-link'));
          const undersized = tapTargets
            .filter((el) => el.offsetParent !== null && el.getBoundingClientRect().height < 43.5)
            .map((el) => ({ text: el.textContent.trim().slice(0, 30), h: el.getBoundingClientRect().height }));
          return { overflow, h1Count, mainCount, unlabeled, smallFonts, undersized };
        })()`);
          assert.ok(audit.overflow <= 0, `Horizontal overflow at ${width}px: ${audit.overflow}`);
          assert.equal(audit.h1Count, 1);
          assert.equal(audit.mainCount, 1);
          assert.deepEqual(audit.unlabeled, []);
          assert.deepEqual(audit.smallFonts, []);
          if (width === 360) {
            assert.deepEqual(audit.undersized, []);
          }
        }
        await browser.send('Emulation.setDeviceMetricsOverride', {
          width: 1280,
          height: 900,
          deviceScaleFactor: 1,
          mobile: false,
        });
      };

      await context.test(
        'G10: direct open /admin/GS-1022 logs in as Admin Thảo and shows booking + payment status',
        async () => {
          await browser.send('Page.navigate', { url: `${baseUrl}/admin/GS-1022` });
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          await browser.click('#login-email');
          await browser.send('Input.insertText', { text: 'thao@gradstudio.test' });
          await browser.click('#login-password');
          await browser.send('Input.insertText', { text: 'thao-demo' });
          await browser.click('button[type="submit"]');
          await browser.wait('Boolean(document.querySelector("#admin-bookings-title"))');
          await browser.wait('Boolean(document.querySelector("#booking-detail-title-GS-1022"))');
          assert.equal(await browser.read('window.location.pathname'), '/admin/GS-1022');
          await auditResponsiveAndA11y();
        },
      );

      const adminOrigin = await browser.read('performance.timeOrigin');

      await context.test(
        'G10: attach final delivery link on GS-1022 in place, reschedule & cancel GS-1021 in place',
        async () => {
          await browser.read(`(() => {
        const inp = document.querySelector('#final-link-input-GS-1022');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(inp, 'https://drive.gradstudio.test/final/GS-1022');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
          await browser.click(
            'section[aria-labelledby="final-link-heading-GS-1022"] button[type="submit"]',
          );
          await browser.wait('document.body.textContent.includes("Đã gắn link giao ảnh")');
          assert.equal(await browser.read('performance.timeOrigin'), adminOrigin);

          // Navigate to GS-1021 via real Link
          await browser.click('a[href="/admin/GS-1021"]');
          await browser.wait('Boolean(document.querySelector("#booking-detail-title-GS-1021"))');

          // Reschedule GS-1021 to 2026-10-29 10:00–12:00
          await browser.read(`(() => {
        const setVal = (sel, val) => {
          const el = document.querySelector(sel);
          const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        };
        setVal('#reschedule-GS-1021-date', '2026-10-29');
      })()`);
          await browser.click('.clash-checker-panel button[type="submit"]');
          await browser.wait('document.body.textContent.includes("29/10/2026")');

          // Cancel GS-1021 with reason -> status Đã hủy in place
          await browser.read(`(() => {
        const ta = document.querySelector('#cancel-reason-input-GS-1021');
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        setter.call(ta, 'Khách yêu cầu hủy buổi chụp dự phòng.');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
          await browser.click('.admin-cancel-card button[type="submit"]');
          await browser.wait('document.body.textContent.includes("Đã hủy booking GS-1021.")');
          assert.equal(await browser.read('performance.timeOrigin'), adminOrigin);
        },
      );

      await context.test(
        'G10: error + Retry and empty mode work cleanly; Admin accessing /superadmin is denied',
        async () => {
          simulateErrorMode = true;
          await browser.send('Page.navigate', { url: `${baseUrl}/admin` });
          await browser.wait('document.body.textContent.includes("Lỗi kết nối máy chủ tạm thời.")');
          const errOrigin = await browser.read('performance.timeOrigin');
          simulateErrorMode = false;
          await browser.click('div[role="alert"] .button');
          await browser.wait('document.body.textContent.includes("GS-1023")');
          assert.equal(await browser.read('performance.timeOrigin'), errOrigin);

          simulateEmptyMode = true;
          await browser.send('Page.navigate', { url: `${baseUrl}/admin` });
          await browser.wait(
            'document.body.textContent.includes("Hệ thống hiện chưa có booking nào.")',
          );
          simulateEmptyMode = false;

          // Admin trying to open /superadmin is blocked by ProtectedRoute
          await browser.send('Page.navigate', { url: `${baseUrl}/superadmin` });
          await browser.wait('document.querySelector("#superadmin-title") === null');
        },
      );

      await context.test(
        'G11: sign out Admin, sign in Superadmin, create Admin account (+409 duplicate check) and update settings',
        async () => {
          // Sign out via Layout button
          await browser.send('Page.navigate', { url: `${baseUrl}/admin` });
          await browser.wait('Boolean(document.querySelector("header nav button.button"))');
          await browser.read(`(() => {
        const btns = Array.from(document.querySelectorAll('header nav button.button'));
        const logoutBtn = btns.find((b) => b.textContent.includes('Đăng xuất'));
        logoutBtn.click();
      })()`);
          await browser.wait(
            'Boolean(document.querySelector("#login-email")) || location.pathname === "/" || location.pathname === "/login"',
          );

          await browser.send('Page.navigate', { url: `${baseUrl}/superadmin` });
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          await browser.click('#login-email');
          await browser.send('Input.insertText', { text: 'superadmin@gradstudio.test' });
          await browser.click('#login-password');
          await browser.send('Input.insertText', { text: 'superadmin-demo' });
          await browser.click('button[type="submit"]');
          await browser.wait('Boolean(document.querySelector("#superadmin-title"))');
          await browser.wait('document.body.textContent.includes("thao@gradstudio.test")');

          await auditResponsiveAndA11y();
          const saOrigin = await browser.read('performance.timeOrigin');

          // Test 409 duplicate email retains input
          await browser.read(`(() => {
        const setVal = (sel, val) => {
          const el = document.querySelector(sel);
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        };
        setVal('#admin-acc-name', 'Thảo Trùng');
        setVal('#admin-acc-email', 'thao@gradstudio.test');
        setVal('#admin-acc-password', 'thao-demo-2');
      })()`);
          await browser.click(
            'section[aria-labelledby="superadmin-accounts-title"] button[type="submit"]',
          );
          await browser.wait('document.body.textContent.includes("đã tồn tại trong hệ thống")');
          assert.equal(
            await browser.read('document.querySelector("#admin-acc-name").value'),
            'Thảo Trùng',
          );

          // Create valid new Admin Minh -> updates list in place
          await browser.read(`(() => {
        const setVal = (sel, val) => {
          const el = document.querySelector(sel);
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        };
        setVal('#admin-acc-name', 'Minh');
        setVal('#admin-acc-email', 'minh@gradstudio.test');
        setVal('#admin-acc-password', 'minh-admin-demo');
      })()`);
          await browser.click(
            'section[aria-labelledby="superadmin-accounts-title"] button[type="submit"]',
          );
          await browser.wait('document.body.textContent.includes("minh@gradstudio.test")');
          assert.equal(await browser.read('performance.timeOrigin'), saOrigin);

          // Update system settings (08:00-21:00, 12h reminder) -> updates in place
          await browser.read(`(() => {
        const setVal = (sel, val) => {
          const el = document.querySelector(sel);
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        };
        setVal('#settings-opening-end', '21:00');
        setVal('#settings-reminder-hours', '12');
      })()`);
          await browser.click(
            'section[aria-labelledby="superadmin-settings-title"] button[type="submit"]',
          );
          await browser.wait('document.body.textContent.includes("08:00–21:00")');
          await browser.wait('document.body.textContent.includes("12 giờ")');
          assert.equal(await browser.read('performance.timeOrigin'), saOrigin);

          // Empty mode on /superadmin accounts
          simulateEmptyMode = true;
          await browser.send('Page.navigate', { url: `${baseUrl}/superadmin` });
          await browser.wait(
            'document.body.textContent.includes("Hiện chưa có tài khoản Admin nào trong hệ thống")',
          );
          simulateEmptyMode = false;
        },
      );

      assert.deepEqual(exceptions, [], 'Expected 0 uncaught runtime exceptions');
      assert.deepEqual(browser.eventErrors, []);
    } finally {
      await closeTestResources({
        browser,
        chrome,
        profile,
        previewServer,
        mockServer: app?.server,
      });
    }
  },
);
