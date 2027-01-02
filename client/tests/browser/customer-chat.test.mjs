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
const baseUrl = 'http://127.0.0.1:4176';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test(
  'customer chat G3 & G6 flows, 4 mock modes, validation, and responsive/a11y gates',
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
        app.server.listen(3002, '127.0.0.1', resolve);
      });

      previewServer = await preview({
        root: join(projectRoot, 'client'),
        configFile: join(projectRoot, 'client/vite.config.js'),
        logLevel: 'silent',
        preview: {
          host: '127.0.0.1',
          port: 4176,
          strictPort: true,
          proxy: {
            '/api': {
              target: 'http://127.0.0.1:3002',
              changeOrigin: true,
            },
          },
        },
      });

      profile = await mkdtemp(join(tmpdir(), 'gradstudio-chat-test-'));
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
      for (const method of [
        'Page.enable',
        'Runtime.enable',
        'Network.enable',
        'Emulation.clearDeviceMetricsOverride',
      ]) {
        await browser.send(method).catch(() => {});
      }
      browser.on('Runtime.exceptionThrown', (event) =>
        exceptions.push(event.exceptionDetails.text),
      );

      let simulateErrorMode = false;
      let simulateEmptyMode = false;
      let forceField400 = false;
      let holdCreate = false;
      let heldCreateRequest;
      let createRequests = 0;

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
                error: { code: 'INTERNAL_ERROR', message: 'Máy chủ bận tạm thời.', fields: {} },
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

        if (
          simulateEmptyMode &&
          event.request.method === 'GET' &&
          url.pathname === '/api/catalogue'
        ) {
          return browser.send('Fetch.fulfillRequest', {
            requestId: event.requestId,
            responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(
              JSON.stringify({
                studio: {
                  name: 'GradStudio',
                  tagline: 'Studio',
                  address: 'Phòng B',
                  openingHours: '08:00–20:00',
                  holdPolicy: 'Giữ lịch sau cọc 30%.',
                },
                services: [],
                packages: [],
                extras: [],
                samplePhotos: [],
                reviews: [],
              }),
            ).toString('base64'),
          });
        }

        if (event.request.method === 'POST' && url.pathname === '/api/conversations') {
          createRequests++;
          if (holdCreate) {
            heldCreateRequest = event.requestId;
            return;
          }
        }

        if (
          forceField400 &&
          event.request.method === 'POST' &&
          url.pathname === '/api/conversations'
        ) {
          return browser.send('Fetch.fulfillRequest', {
            requestId: event.requestId,
            responseCode: 400,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(
              JSON.stringify({
                error: {
                  code: 'VALIDATION_ERROR',
                  message: 'Thông tin yêu cầu đặt lịch chưa hợp lệ.',
                  fields: { message: 'Lỗi nội dung từ máy chủ kiểm tra.' },
                },
              }),
            ).toString('base64'),
          });
        }

        return browser.send('Fetch.continueRequest', { requestId: event.requestId });
      });

      await context.test(
        'unauthenticated direct access to /chat/CONV-1024 redirects to login and back',
        async () => {
          await browser.send('Page.navigate', {
            url: `${baseUrl}/chat/CONV-1024?packageId=pkg-grad-premium`,
          });
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          await browser.click('#login-email');
          await browser.send('Input.insertText', { text: 'linh@gradstudio.test' });
          await browser.click('#login-password');
          await browser.send('Input.insertText', { text: 'linh-demo' });
          await browser.click('button[type="submit"]');
          await browser.wait('Boolean(document.querySelector("#customer-chat-title"))');
          await browser.wait('Boolean(document.querySelector("#thread-title-CONV-1024"))');
          const pathname = await browser.read('window.location.pathname');
          assert.equal(pathname, '/chat/CONV-1024');
        },
      );

      const initialTimeOrigin = await browser.read('performance.timeOrigin');

      await context.test(
        'responsive 360/768/1280px, landmarks, 1 h1, labels, font >=16px, tap targets >=44px',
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
            assert.equal(audit.h1Count, 1, `Expected 1 h1 at ${width}px`);
            assert.equal(audit.mainCount, 1, `Expected 1 main at ${width}px`);
            assert.deepEqual(audit.unlabeled, [], `Unlabeled controls at ${width}px`);
            assert.deepEqual(audit.smallFonts, [], `Font < 16px at ${width}px`);
            if (width === 360) {
              assert.deepEqual(audit.undersized, [], `Tap target < 44px at 360px`);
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
        'HTTP 400 maps field error, focuses field, and retains entered input',
        async () => {
          await browser.read(`(() => {
        const setNativeValue = (el, val) => {
          const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        };
        setNativeValue(document.querySelector('#req-date'), '2026-10-25');
        setNativeValue(document.querySelector('#req-time'), '14:00');
        setNativeValue(document.querySelector('#req-message'), 'Mình muốn hỏi thêm lịch chụp chiều 25/10.');
      })()`);
          forceField400 = true;
          await browser.click('form button[type="submit"]');
          await browser.wait('Boolean(document.querySelector("#req-message-error"))');
          const errText = await browser.read(
            'document.querySelector("#req-message-error").textContent',
          );
          const retained = await browser.read('document.querySelector("#req-message").value');
          assert.match(errText, /Lỗi nội dung từ máy chủ kiểm tra/);
          assert.equal(retained, 'Mình muốn hỏi thêm lịch chụp chiều 25/10.');
          forceField400 = false;
        },
      );

      await context.test(
        'G3 duplicate Booking Request is blocked while pending and creates one conversation in place',
        async () => {
          const before = createRequests;
          holdCreate = true;
          try {
            await browser.click('form button[type="submit"]');
            await browser.wait('document.querySelector("form button[type=submit]").disabled');
            assert.ok(heldCreateRequest, 'The first POST must reach the network interception');
            await browser.click('form button[type="submit"]');
            assert.equal(createRequests, before + 1, 'A second click must not send a second POST');
          } finally {
            holdCreate = false;
            if (heldCreateRequest) {
              await browser.send('Fetch.continueRequest', { requestId: heldCreateRequest });
              heldCreateRequest = undefined;
            }
          }
          await browser.wait('Boolean(document.querySelector("#thread-title-CONV-1025"))');
          assert.equal(await browser.read('window.location.pathname'), '/chat/CONV-1025');
          assert.equal(createRequests, before + 1);
          const list = await fetch('http://127.0.0.1:3002/api/conversations', {
            headers: { Authorization: 'Bearer token-u-linh' },
          });
          assert.equal(list.status, 200);
          assert.equal(
            (await list.json()).conversations.length,
            3,
            'Exactly one new conversation must exist',
          );
          assert.equal(await browser.read('performance.timeOrigin'), initialTimeOrigin);
        },
      );

      await context.test(
        'sending chat message appends message in place without page reload',
        async () => {
          await browser.read(`(() => {
        const ta = document.querySelector('#chat-message-input-CONV-1025');
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        setter.call(ta, 'Cho mình hỏi thêm về gói make-up đi kèm nhé.');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
          await browser.click('.chat-composer-form button[type="submit"]');
          await browser.wait(
            'document.body.textContent.includes("Cho mình hỏi thêm về gói make-up đi kèm nhé.")',
          );
          assert.equal(await browser.read('performance.timeOrigin'), initialTimeOrigin);
        },
      );

      await context.test(
        'G6 customer rejection updates in place and keeps Admin booking creation locked',
        async () => {
          const proposalResponse = await fetch(
            'http://127.0.0.1:3002/api/conversations/CONV-1024/proposal',
            {
              method: 'POST',
              headers: { Authorization: 'Bearer token-u-thao', 'Content-Type': 'application/json' },
              body: JSON.stringify({
                date: '2026-10-24',
                makeupStart: '13:00',
                makeupEnd: '14:00',
                makeupStaffId: 'u-mai',
                shootStart: '14:00',
                shootEnd: '16:00',
                photographerId: 'u-tuan',
                roomId: 'room-b',
                note: 'Lịch chỉ được giữ sau khi cọc 30% thành công.',
              }),
            },
          );
          assert.equal(proposalResponse.status, 200);
          await browser.click('a[href="/chat/CONV-1024"]');
          await browser.wait('Boolean(document.querySelector("#decision-reject-PROP-1024-01"))');
          await browser.click('#decision-reject-PROP-1024-01');
          await browser.click('.chat-proposal-card button[type="submit"]');
          await browser.wait(
            'document.querySelector(".chat-proposal-card .status")?.textContent.includes("Đã từ chối")',
          );
          assert.equal(
            await browser.read('document.querySelector(".chat-thread-panel .status").textContent'),
            'Đang tư vấn',
          );
          assert.equal(await browser.read('performance.timeOrigin'), initialTimeOrigin);
          const denied = await fetch('http://127.0.0.1:3002/api/bookings', {
            method: 'POST',
            headers: { Authorization: 'Bearer token-u-thao', 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversationId: 'CONV-1024' }),
          });
          assert.equal(denied.status, 409, 'Rejected proposal must not create a booking');
          const detail = await fetch('http://127.0.0.1:3002/api/conversations/CONV-1024', {
            headers: { Authorization: 'Bearer token-u-linh' },
          });
          assert.equal(detail.status, 200);
          const { conversation } = await detail.json();
          assert.equal(conversation.proposal.status, 'rejected');
          assert.equal(conversation.bookingId, null);
        },
      );

      await context.test(
        'G6 customer accepts studio proposal on CONV-1024 in place -> Đã chốt lịch',
        async () => {
          // Seed Admin proposal on CONV-1024 via mock server directly
          const propRes = await fetch(
            'http://127.0.0.1:3002/api/conversations/CONV-1024/proposal',
            {
              method: 'POST',
              headers: {
                Authorization: 'Bearer token-u-thao',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                date: '2026-10-24',
                makeupStart: '13:00',
                makeupEnd: '14:00',
                makeupStaffId: 'u-mai',
                shootStart: '14:00',
                shootEnd: '16:00',
                photographerId: 'u-tuan',
                roomId: 'room-b',
                note: 'Đề xuất chiều 24/10, lịch giữ sau cọc 30%.',
              }),
            },
          );
          assert.equal(propRes.status, 200);

          await browser.click('a[href="/chat/CONV-1025"]');
          await browser.wait('Boolean(document.querySelector("#thread-title-CONV-1025"))');
          await browser.click('a[href="/chat/CONV-1024"]');
          await browser.wait('Boolean(document.querySelector("#decision-accept-PROP-1024-02"))');
          await browser.read(`(() => {
        const ta = document.querySelector('#proposal-note-PROP-1024-02');
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        setter.call(ta, 'Mình đồng ý khung giờ chiều 24/10 nhé!');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
          await browser.click('.chat-proposal-card button[type="submit"]');
          await browser.wait(
            'document.querySelector(".chat-thread-panel .status.agreed")?.textContent === "Đã chốt lịch"',
          );
          assert.equal(await browser.read('performance.timeOrigin'), initialTimeOrigin);
        },
      );

      await context.test(
        'error mode shows Retry and recovers in place; unknown ID shows clear 404; empty mode shows empty & disabled reason',
        async () => {
          simulateErrorMode = true;
          await browser.send('Page.navigate', { url: `${baseUrl}/chat` });
          await browser.wait('document.body.textContent.includes("Máy chủ bận tạm thời.")');
          const errorOrigin = await browser.read('performance.timeOrigin');
          simulateErrorMode = false;
          await browser.click('.surface[role="alert"] .button, div[role="alert"] .button');
          await browser.wait('document.body.textContent.includes("CONV-1024")');
          assert.equal(await browser.read('performance.timeOrigin'), errorOrigin);

          await browser.send('Page.navigate', { url: `${baseUrl}/chat/CONV-KHONG-TON-TAI` });
          await browser.wait('Boolean(document.querySelector("#conv-not-found-title"))');

          simulateEmptyMode = true;
          await browser.send('Page.navigate', { url: `${baseUrl}/chat` });
          await browser.wait(
            'document.body.textContent.includes("Bạn chưa có hội thoại nào với Studio")',
          );
          await browser.wait('document.body.textContent.includes("tạm thời không khả dụng")');
          const submitDisabled = await browser.read(
            'document.querySelector("#req-package").disabled',
          );
          assert.equal(submitDisabled, true);
          simulateEmptyMode = false;
        },
      );

      assert.deepEqual(exceptions, [], 'Expected 0 uncaught runtime exceptions in browser');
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
