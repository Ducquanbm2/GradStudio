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

test(
  'admin inbox G4, clash check G5, and create booking G6 flows + 4 mock modes + a11y',
  { timeout: 45000 },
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
        app.server.listen(3003, '127.0.0.1', resolve);
      });

      previewServer = await preview({
        root: join(projectRoot, 'client'),
        configFile: join(projectRoot, 'client/vite.config.js'),
        logLevel: 'silent',
        preview: {
          host: '127.0.0.1',
          port: 4177,
          strictPort: true,
          proxy: {
            '/api': {
              target: 'http://127.0.0.1:3003',
              changeOrigin: true,
            },
          },
        },
      });

      profile = await mkdtemp(join(tmpdir(), 'gradstudio-admin-inbox-test-'));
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
                error: { code: 'INTERNAL_ERROR', message: 'Lỗi máy chủ điều phối.', fields: {} },
              }),
            ).toString('base64'),
          });
        }

        if (
          simulateEmptyMode &&
          event.request.method === 'GET' &&
          url.pathname === '/api/conversations'
        ) {
          return browser.send('Fetch.fulfillRequest', {
            requestId: event.requestId,
            responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(JSON.stringify({ conversations: [] })).toString('base64'),
          });
        }

        return browser.send('Fetch.continueRequest', { requestId: event.requestId });
      });

      await context.test(
        'direct access to /advice/CONV-1024 redirects to login and lands on CONV-1024',
        async () => {
          await browser.send('Page.navigate', { url: `${baseUrl}/advice/CONV-1024` });
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          await browser.click('#login-email');
          await browser.send('Input.insertText', { text: 'thao@gradstudio.test' });
          await browser.click('#login-password');
          await browser.send('Input.insertText', { text: 'thao-demo' });
          await browser.click('button[type="submit"]');
          await browser.wait('Boolean(document.querySelector("#admin-inbox-title"))');
          await browser.wait('Boolean(document.querySelector("#thread-title-CONV-1024"))');
          assert.equal(await browser.read('window.location.pathname'), '/advice/CONV-1024');
        },
      );

      const initialTimeOrigin = await browser.read('performance.timeOrigin');

      await context.test(
        'responsive 360/768/1280px, 1 h1, 1 main, all controls labeled & >=16px, tap targets >=44px',
        async () => {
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
        },
      );

      await context.test(
        'G6 Admin: Create Booking button is disabled with clear explanation before agreement',
        async () => {
          const state = await browser.read(`(() => {
        const card = document.querySelector('.admin-booking-action-card');
        const btn = card.querySelector('button.button');
        return { disabled: btn.disabled, text: card.textContent };
      })()`);
          assert.equal(state.disabled, true);
          assert.match(state.text, /Chưa thể tạo booking/);
        },
      );

      await context.test(
        'G4 Admin reply moves CONV-1024 from Chưa trả lời to Đang tư vấn in place',
        async () => {
          await browser.read(`(() => {
        const ta = document.querySelector('#chat-message-input-CONV-1024');
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        setter.call(ta, 'Chào Linh, sáng 24/10 Mai bận 08:00–12:00 nên Thảo kiểm tra khung chiều cho mình nhé.');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
          await browser.click('.chat-composer-form button[type="submit"]');
          await browser.wait(
            'document.querySelector(".chat-thread-panel .status")?.textContent === "Đang tư vấn"',
          );
          assert.equal(await browser.read('performance.timeOrigin'), initialTimeOrigin);
        },
      );

      await context.test(
        'G5 Clash check explains Mai 08:00–12:00 clash in words, applies suggested 13:00–16:00 slot, and sends proposal',
        async () => {
          await browser.wait(
            'document.querySelector(".clash-resources-box")?.textContent.includes("Lịch make-up nhóm sáng")',
          );
          await browser.click('.clash-checker-panel button[type="button"]');
          await browser.wait('Boolean(document.querySelector(".clash-result-card.is-clash"))');
          const clashText = await browser.read(
            'document.querySelector(".clash-result-card").textContent',
          );
          assert.match(clashText, /Mai bận 08:00–12:00/);
          assert.match(
            clashText,
            /Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B/,
          );

          // Apply first suggested slot (13:00-14:00 Mai, 14:00-16:00 Tuấn)
          await browser.click('.clash-suggestion-item button');
          await browser.wait(
            'document.querySelector("#inbox-clash-CONV-1024-shoot-start")?.value === "14:00"',
          );

          // Re-run clash check -> clear!
          await browser.click('.clash-checker-panel .chat-form-actions button[type="button"]');
          await browser.wait('Boolean(document.querySelector(".clash-result-card.is-clear"))');

          // Submit proposal to conversation
          await browser.click('.clash-checker-panel button[type="submit"]');
          await browser.wait('document.body.textContent.includes("Đang chờ khách phản hồi")');
          assert.equal(await browser.read('performance.timeOrigin'), initialTimeOrigin);
        },
      );

      await context.test(
        'G6 Admin: after Linh accepts proposal, Create Booking unlocks and creates GS-1024 (Chờ cọc 30%) in place',
        async () => {
          // Simulate Customer Linh accepting the proposal via mock API
          const acceptRes = await fetch(
            'http://127.0.0.1:3003/api/conversations/CONV-1024/proposal/respond',
            {
              method: 'POST',
              headers: {
                Authorization: 'Bearer token-u-linh',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                decision: 'accepted',
                note: 'Mình đồng ý khung giờ chiều 24/10.',
              }),
            },
          );
          assert.equal(acceptRes.status, 200);

          // Filter inbox by "Đã chốt lịch" via link (G4 filter check) -> refreshes CONV-1024 state without full page reload
          await browser.click(
            'nav[aria-label="Lọc trạng thái hội thoại"] a[href*="status=%C4%90%C3%A3%20ch%E1%BB%91t%20l%E1%BB%8Bch"]',
          );
          await browser.wait(
            'document.querySelector(".admin-booking-action-card button.button")?.disabled === false',
          );

          await browser.click('.admin-booking-action-card button.button');
          await browser.wait(
            'document.querySelector(".admin-booking-action-card")?.textContent.includes("GS-1024")',
          );
          const cardText = await browser.read(
            'document.querySelector(".admin-booking-action-card").textContent',
          );
          assert.match(cardText, /Chờ cọc 30%/);
          assert.match(cardText, /540\.000đ/);
          assert.equal(await browser.read('performance.timeOrigin'), initialTimeOrigin);
        },
      );

      await context.test(
        'G4 all four filters match API results and preserve the document',
        async () => {
          const request = async (path, method = 'GET', payload, role = 'thao') => {
            const response = await fetch(`http://127.0.0.1:3003/api${path}`, {
              method,
              headers: {
                Authorization: `Bearer token-u-${role}`,
                'Content-Type': 'application/json',
              },
              ...(payload ? { body: JSON.stringify(payload) } : {}),
            });
            assert.ok(response.ok, `${method} ${path} returned ${response.status}`);
            return response.json();
          };
          const payload = {
            packageId: 'pkg-grad-premium',
            preferredDate: '2026-10-25',
            preferredTime: '14:00',
            extraIds: ['ext-makeup'],
            message: 'Mình cần tư vấn khung giờ chụp tốt nghiệp.',
          };
          await request('/conversations', 'POST', payload, 'linh');
          const consulting = await request('/conversations', 'POST', payload, 'linh');
          await request(`/conversations/${consulting.conversation.id}/messages`, 'POST', {
            content: 'Studio đang tư vấn khung giờ phù hợp cho bạn.',
          });
          for (const status of ['Chưa trả lời', 'Đang tư vấn', 'Đã chốt lịch', 'Hoàn thành']) {
            const { conversations } = await request(
              `/conversations?status=${encodeURIComponent(status)}`,
            );
            const expected = conversations.map((item) => item.id).sort();
            assert.ok(expected.length > 0, `Fixture must exercise a nonempty ${status} filter`);
            const selector = `nav[aria-label="Lọc trạng thái hội thoại"] a[href$="status=${encodeURIComponent(status)}"]`;
            await browser.click(selector);
            await browser.wait(
              `new URLSearchParams(location.search).get('status') === ${JSON.stringify(status)}`,
            );
            await browser.wait(
              `JSON.stringify([...document.querySelectorAll('.chat-conv-list a')].map(a => new URL(a.href).pathname.split('/').pop()).sort()) === ${JSON.stringify(JSON.stringify(expected))}`,
            );
            assert.deepEqual(
              await browser.read(
                `[...document.querySelectorAll('.chat-conv-list a .status')].map(node => node.textContent)`,
              ),
              expected.map(() => status),
            );
            assert.equal(await browser.read('performance.timeOrigin'), initialTimeOrigin);
          }
          await browser.wait('Boolean(document.querySelector(".clash-resources-box"))');
          await browser.send('Runtime.evaluate', {
            expression:
              'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
            awaitPromise: true,
          });
        },
      );

      await context.test(
        'error + in-place Retry and empty mode work cleanly on /advice',
        async () => {
          simulateErrorMode = true;
          await browser.send('Page.navigate', { url: `${baseUrl}/advice` });
          await browser.wait('document.body.textContent.includes("Lỗi máy chủ điều phối.")');
          const errorOrigin = await browser.read('performance.timeOrigin');
          simulateErrorMode = false;
          await browser.click('div[role="alert"] .button');
          await browser.wait('document.body.textContent.includes("CONV-1024")');
          assert.equal(await browser.read('performance.timeOrigin'), errorOrigin);

          simulateEmptyMode = true;
          await browser.send('Page.navigate', { url: `${baseUrl}/advice` });
          await browser.wait(
            'document.body.textContent.includes("Hộp thư tư vấn hiện chưa có hội thoại nào.")',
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
