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

const root = fileURLToPath(new URL('../../../', import.meta.url));
const base = 'http://127.0.0.1:4186';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test(
  'G10 keeps booking filters and active details consistent after mutations',
  { timeout: 60000 },
  async (context) => {
    let app, previewServer, chrome, browser, profile;
    let rejectStatus = null,
      holdCancel = false,
      heldRequest;
    const errors = [];
    const restartMock = async () => {
      if (app?.server.listening) {
        app.server.closeAllConnections();
        await new Promise((resolve) => app.server.close(resolve));
      }
      app = createMockServer({ mode: 'normal', log: () => {} });
      await new Promise((resolve, reject) => {
        app.server.once('error', reject);
        app.server.listen(3006, '127.0.0.1', resolve);
      });
    };
    const api = async (id, payload) => {
      const response = await fetch(`http://127.0.0.1:3006/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer token-u-thao', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(response.status, 200);
    };
    const open = async (filter) => {
      await restartMock();
      const query = filter ? '?status=' + encodeURIComponent(filter) : '';
      await browser.send('Page.navigate', { url: `${base}/admin/GS-1021${query}` });
      await browser.wait(
        'Boolean(document.querySelector("#login-email")) || Boolean(document.querySelector("#booking-detail-title-GS-1021"))',
      );
      if (await browser.read('Boolean(document.querySelector("#login-email"))')) {
        await browser.click('#login-email');
        await browser.send('Input.insertText', { text: 'thao@gradstudio.test' });
        await browser.click('#login-password');
        await browser.send('Input.insertText', { text: 'thao-demo' });
        await browser.click('button[type="submit"]');
      }
      await browser.wait('Boolean(document.querySelector("#booking-detail-title-GS-1021"))');
      await browser.wait('document.querySelectorAll(".chat-conv-list a").length === 3');
    };
    const typeReason = async () => {
      await browser.click('#cancel-reason-input-GS-1021');
      await browser.send('Input.insertText', { text: 'Khách yêu cầu hủy buổi chụp dự phòng.' });
    };
    const cancel = async () => {
      await typeReason();
      await browser.click('.admin-cancel-card button[type="submit"]');
      await browser.wait('document.body.textContent.includes("Đã hủy booking GS-1021.")');
    };
    const ids = () =>
      browser.read(
        `[...document.querySelectorAll('.chat-conv-list a')].map(a => new URL(a.href).pathname.split('/').pop()).sort()`,
      );
    const releaseCancel = async () => {
      holdCancel = false;
      if (heldRequest) {
        const requestId = heldRequest;
        heldRequest = undefined;
        await browser.send('Fetch.continueRequest', { requestId });
      }
    };
    try {
      await restartMock();
      previewServer = await preview({
        root: join(root, 'client'),
        configFile: join(root, 'client/vite.config.js'),
        logLevel: 'silent',
        preview: {
          host: '127.0.0.1',
          port: 4186,
          strictPort: true,
          proxy: { '/api': { target: 'http://127.0.0.1:3006' } },
        },
      });
      profile = await mkdtemp(join(tmpdir(), 'gradstudio-filter-'));
      chrome = spawn(
        process.env.CHROME_BIN || '/usr/bin/google-chrome',
        [
          '--headless=new',
          '--remote-debugging-port=0',
          '--remote-debugging-address=127.0.0.1',
          `--user-data-dir=${profile}`,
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
      let port;
      for (let n = 0; n < 100; n++) {
        try {
          port = Number(
            (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0],
          );
          break;
        } catch {
          await pause(50);
        }
      }
      assert.ok(port);
      const tab = await (
        await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })
      ).json();
      browser = await DevTools.connect(tab.webSocketDebuggerUrl);
      for (const method of ['Page.enable', 'Runtime.enable', 'Network.enable'])
        await browser.send(method);
      browser.on('Runtime.exceptionThrown', (event) => errors.push(event.exceptionDetails.text));
      await browser.send('Fetch.enable', {
        patterns: [{ urlPattern: '*', requestStage: 'Request' }],
      });
      browser.on('Fetch.requestPaused', (event) => {
        if (!event.request.url.startsWith(`${base}/`) && event.request.url !== 'about:blank')
          return browser.send('Fetch.failRequest', {
            requestId: event.requestId,
            errorReason: 'BlockedByClient',
          });
        const path = new URL(event.request.url).pathname;
        if (event.request.method === 'PATCH' && path === '/api/bookings/GS-1021') {
          if (holdCancel) {
            heldRequest = event.requestId;
            return;
          }
          if (rejectStatus === 'network')
            return browser.send('Fetch.failRequest', {
              requestId: event.requestId,
              errorReason: 'ConnectionFailed',
            });
          if (rejectStatus)
            return browser.send('Fetch.fulfillRequest', {
              requestId: event.requestId,
              responseCode: rejectStatus,
              responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
              body: Buffer.from(
                JSON.stringify({
                  error: {
                    code:
                      rejectStatus === 400
                        ? 'VALIDATION_ERROR'
                        : rejectStatus === 409
                          ? 'CONFLICT'
                          : 'INTERNAL_ERROR',
                    message: 'Không thể hủy trong ca kiểm tra.',
                    fields:
                      rejectStatus === 400 ? { cancelReason: 'Lý do cần được kiểm tra lại.' } : {},
                  },
                }),
              ).toString('base64'),
            });
        }
        return browser.send('Fetch.continueRequest', { requestId: event.requestId });
      });
      await context.test(
        'cancel removes the booking from the active scheduled filter without reloading',
        async () => {
          await open('Đã đặt lịch');
          const origin = await browser.read('performance.timeOrigin');
          await cancel();
          assert.deepEqual(await ids(), ['GS-1022', 'GS-1023']);
          assert.match(
            await browser.read('document.querySelector(".chat-sidebar .record-code").textContent'),
            /2 đơn/,
          );
          assert.equal(await browser.read('performance.timeOrigin'), origin);
          assert.ok(
            await browser.read('Boolean(document.querySelector("#booking-detail-title-GS-1021"))'),
          );
        },
      );
      await context.test(
        'all filter retains the cancelled booking and cancelled filter shows it once',
        async () => {
          await open('');
          await cancel();
          assert.deepEqual(await ids(), ['GS-1021', 'GS-1022', 'GS-1023']);
          await browser.click(
            `nav[aria-label="Lọc trạng thái booking"] a[href$="status=${encodeURIComponent('Đã hủy')}"]`,
          );
          await browser.wait('document.querySelectorAll(".chat-conv-list a").length === 1');
          assert.deepEqual(await ids(), ['GS-1021']);
        },
      );
      await context.test(
        'cancelling the last scheduled item shows an empty list and preserves its detail',
        async () => {
          await open('Đã đặt lịch');
          for (const id of ['GS-1022', 'GS-1023'])
            await api(id, { action: 'cancel', cancelReason: 'Khách yêu cầu hủy buổi chụp phụ.' });
          await browser.send('Page.reload');
          await browser.wait(
            'document.querySelectorAll(".chat-conv-list a").length === 1 && Boolean(document.querySelector("#cancel-reason-input-GS-1021"))',
          );
          await cancel();
          assert.deepEqual(await ids(), []);
          assert.match(
            await browser.read('document.querySelector(".chat-sidebar").textContent'),
            /Hiện không có booking/,
          );
          assert.ok(
            await browser.read('Boolean(document.querySelector("#booking-detail-title-GS-1021"))'),
          );
        },
      );
      for (const status of [400, 409, 500, 'network'])
        await context.test(
          `failed cancellation ${status} retains the booking and input`,
          async () => {
            await open('Đã đặt lịch');
            rejectStatus = status;
            try {
              await typeReason();
              await browser.click('.admin-cancel-card button[type="submit"]');
              await browser.wait(
                'Boolean(document.querySelector(".admin-cancel-card [role=alert]"))',
              );
              assert.deepEqual(await ids(), ['GS-1021', 'GS-1022', 'GS-1023']);
              assert.equal(
                await browser.read('document.querySelector("#cancel-reason-input-GS-1021").value'),
                'Khách yêu cầu hủy buổi chụp dự phòng.',
              );
            } finally {
              rejectStatus = null;
            }
          },
        );
      await context.test(
        'a pending cancellation uses the latest filter and inserts its matching result',
        async () => {
          await open('Đã đặt lịch');
          holdCancel = true;
          try {
            await typeReason();
            await browser.click('.admin-cancel-card button[type="submit"]');
            await browser.wait(
              'document.querySelector(".admin-cancel-card button[type=submit]").disabled',
            );
            assert.ok(heldRequest);
            await browser.click(
              `nav[aria-label="Lọc trạng thái booking"] a[href$="status=${encodeURIComponent('Đã hủy')}"]`,
            );
            await browser.wait(
              'document.querySelector(".chat-sidebar")?.textContent.includes("Hiện không có booking")',
            );
            await releaseCancel();
            await browser.wait('document.body.textContent.includes("Đã hủy booking GS-1021.")');
            assert.deepEqual(await ids(), ['GS-1021']);
          } finally {
            await releaseCancel();
          }
        },
      );
      await context.test(
        'a late cancellation does not replace another selected booking',
        async () => {
          await open('');
          holdCancel = true;
          try {
            await typeReason();
            await browser.click('.admin-cancel-card button[type="submit"]');
            await browser.wait(
              'document.querySelector(".admin-cancel-card button[type=submit]").disabled',
            );
            assert.ok(heldRequest);
            await browser.click('a[href="/admin/GS-1022"]');
            await browser.wait('Boolean(document.querySelector("#booking-detail-title-GS-1022"))');
            await releaseCancel();
            await browser.wait(
              `document.querySelector(${JSON.stringify('.chat-conv-list a[href="/admin/GS-1021"] .status')})?.textContent === "Đã hủy"`,
            );
            assert.ok(
              await browser.read(
                'Boolean(document.querySelector("#booking-detail-title-GS-1022"))',
              ),
            );
            assert.equal(await browser.read('location.pathname'), '/admin/GS-1022');
          } finally {
            await releaseCancel();
          }
        },
      );
      assert.deepEqual(errors, []);
      assert.deepEqual(browser.eventErrors, []);
    } finally {
      await releaseCancel();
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
