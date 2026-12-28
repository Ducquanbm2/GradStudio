import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { createMockServer } from '../../../mock/server.mjs';
import { DevTools } from './devtools.mjs';
import { closeTestResources } from './lifecycle.mjs';

const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
const baseUrl = 'http://127.0.0.1:4175';
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

test(
  'staff job forms recover from validation, network and session failures',
  { timeout: 30000 },
  async (context) => {
    const app = createMockServer({ mode: 'normal', log: () => {} });
    let previewServer;
    let chrome;
    let browser;
    let profile;
    const exceptions = [];
    let jobRequests = 0;
    let previewPosts = 0;
    try {
      await new Promise((resolve, reject) => {
        app.server.once('error', reject);
        app.server.listen(3001, '127.0.0.1', resolve);
      });
      previewServer = await preview({
        root: join(projectRoot, 'client'),
        configFile: join(projectRoot, 'client/vite.config.js'),
        logLevel: 'silent',
        preview: { host: '127.0.0.1', port: 4175, strictPort: true },
      });
      profile = await mkdtemp(join(tmpdir(), 'gradstudio-staff-test-'));
      chrome = spawn(
        process.env.CHROME_BIN || '/usr/bin/google-chrome',
        [
          '--headless=new',
          '--remote-debugging-port=0',
          '--remote-debugging-address=127.0.0.1',
          `--user-data-dir=${profile}`,
          '--lang=en-US',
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
      chrome.once('error', (error) => {
        launchError = error;
      });
      let debugPort;
      for (let attempt = 0; attempt < 100; attempt++) {
        if (launchError) throw launchError;
        if (chrome.exitCode !== null) throw new Error('Chrome exited before the test started.');
        try {
          debugPort = Number(
            (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0],
          );
          break;
        } catch {
          await pause(50);
        }
      }
      assert.ok(debugPort, 'Chrome must expose its isolated debugging port');
      const tab = await (
        await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: 'PUT' })
      ).json();
      browser = await DevTools.connect(tab.webSocketDebuggerUrl);
      for (const method of ['Page.enable', 'Runtime.enable', 'Network.enable'])
        await browser.send(method);
      browser.on('Runtime.exceptionThrown', (event) =>
        exceptions.push(event.exceptionDetails.text),
      );
      browser.on('Network.requestWillBeSent', (event) => {
        const path = new URL(event.request.url).pathname;
        if (event.request.method === 'GET' && path === '/api/staff/jobs') jobRequests++;
        if (event.request.method === 'POST' && path.endsWith('/previews')) previewPosts++;
      });
      let rejectDate = false;
      let serverStatus = 400;
      let disconnectJobs = false;
      let disconnectStatus = false;
      let statusResponse = null;
      let disconnectUpload = false;
      let holdUpload = false;
      let waitingUpload = null;
      await browser.send('Fetch.enable', {
        patterns: [{ urlPattern: '*', requestStage: 'Request' }],
      });
      browser.on('Fetch.requestPaused', (event) => {
        const url = new URL(event.request.url);
        if (event.request.method === 'POST' && url.pathname === '/api/bookings/GS-1023/previews') {
          if (disconnectUpload)
            return browser.send('Fetch.failRequest', {
              requestId: event.requestId,
              errorReason: 'ConnectionFailed',
            });
          if (holdUpload) {
            waitingUpload = event.requestId;
            return;
          }
        }
        if (
          statusResponse &&
          event.request.method === 'PATCH' &&
          url.pathname === '/api/staff/jobs/JOB-1021-SHOOT'
        ) {
          return browser.send('Fetch.fulfillRequest', {
            requestId: event.requestId,
            responseCode: statusResponse.status,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(
              JSON.stringify({
                error: {
                  code: statusResponse.code,
                  message: statusResponse.message,
                  fields: {},
                },
              }),
            ).toString('base64'),
          });
        }
        if (
          (disconnectJobs && url.pathname === '/api/staff/jobs') ||
          (disconnectStatus &&
            event.request.method === 'PATCH' &&
            url.pathname === '/api/staff/jobs/JOB-1021-SHOOT')
        ) {
          return browser.send('Fetch.failRequest', {
            requestId: event.requestId,
            errorReason: 'ConnectionFailed',
          });
        }
        if (rejectDate && event.request.method === 'GET' && url.pathname === '/api/staff/jobs') {
          return browser.send('Fetch.fulfillRequest', {
            requestId: event.requestId,
            responseCode: serverStatus,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(
              JSON.stringify({
                error: {
                  code:
                    serverStatus === 400
                      ? 'VALIDATION_ERROR'
                      : serverStatus === 401
                        ? 'UNAUTHORIZED'
                        : 'INTERNAL_ERROR',
                  message:
                    serverStatus === 400
                      ? 'Bộ lọc công việc không hợp lệ.'
                      : 'Lỗi kiểm tra máy chủ.',
                  fields: serverStatus === 400 ? { date: 'Lỗi ngày từ API kiểm tra.' } : {},
                },
              }),
            ).toString('base64'),
          });
        }
        return event.request.url.startsWith(`${baseUrl}/`) || event.request.url === 'about:blank'
          ? browser.send('Fetch.continueRequest', { requestId: event.requestId })
          : browser.send('Fetch.failRequest', {
              requestId: event.requestId,
              errorReason: 'BlockedByClient',
            });
      });
      await browser.send('Page.navigate', { url: `${baseUrl}/staff` });
      await browser.wait('Boolean(document.querySelector("#login-email"))');
      await browser.click('#login-email');
      await browser.send('Input.insertText', { text: 'tuan@gradstudio.test' });
      await browser.click('#login-password');
      await browser.send('Input.insertText', { text: 'tuan-demo' });
      await browser.click('button[type="submit"]');
      await browser.wait('Boolean(document.querySelector("[data-job-id]"))');
      const timeOrigin = await browser.read('performance.timeOrigin');
      await context.test('HTTP400 keeps the date and links the field message', async () => {
        await browser.enterDate('2026-10-18');
        rejectDate = true;
        await browser.click('main form button[type="submit"]');
        await browser.wait('document.body.innerText.includes("Không thể tải công việc")');
        await browser.wait('Boolean(document.querySelector("#staff-date-error"))');
        const result = await browser.read(`({
        date: document.querySelector('#staff-date').value,
        invalid: document.querySelector('#staff-date').getAttribute('aria-invalid'),
        description: document.querySelector('#staff-date').getAttribute('aria-describedby'),
        error: document.querySelector('#staff-date-error')?.textContent || null,
        focus: document.activeElement.id
      })`);
        assert.equal(result.date, '2026-10-18');
        assert.equal(result.error, 'Lỗi ngày từ API kiểm tra.');
        assert.equal(result.invalid, 'true');
        assert.ok(result.description.includes('staff-date-error'));
        assert.equal(result.focus, 'staff-date');
      });
      await context.test(
        'Retry clears stale field errors without reloading or signing in again',
        async () => {
          rejectDate = false;
          await browser.click('main section[role="alert"] button');
          await browser.wait('Boolean(document.querySelector("[data-job-id]"))');
          assert.equal(await browser.read('performance.timeOrigin'), timeOrigin);
          assert.equal(
            await browser.read('document.querySelector("#staff-date").value'),
            '2026-10-18',
          );
          assert.equal(
            await browser.read(
              'document.querySelector("#staff-date").getAttribute("aria-invalid")',
            ),
            'false',
          );
          assert.equal(
            await browser.read('Boolean(document.querySelector("#staff-date-error"))'),
            false,
          );
        },
      );
      await context.test('native impossible dates are rejected before a list request', async () => {
        await browser.enterDate('2026-02-30');
        const nativeState = await browser.read(`({
        value: document.querySelector('#staff-date').value,
        badInput: document.querySelector('#staff-date').validity.badInput
      })`);
        assert.equal(nativeState.badInput, true, 'fixture must leave an invalid native date');
        console.log('Native date fixture:', JSON.stringify(nativeState));
        const beforeRequests = jobRequests;
        await browser.click('main form button[type="submit"]');
        await browser.wait('Boolean(document.querySelector("#staff-date-error"))', 1500);
        assert.equal(jobRequests, beforeRequests, 'an invalid native date must not send a GET');
        assert.equal(
          await browser.read('document.querySelector("#staff-date").getAttribute("aria-invalid")'),
          'true',
        );
      });
      await context.test('View all clears native and server validation errors', async () => {
        await browser.click('main form button[type="button"]');
        await browser.wait('document.querySelectorAll("[data-job-id]").length > 1');
        assert.equal(await browser.read('document.querySelector("#staff-date").value'), '');
        assert.equal(
          await browser.read('document.querySelector("#staff-date").validity.badInput'),
          false,
        );
        assert.equal(
          await browser.read('Boolean(document.querySelector("#staff-date-error"))'),
          false,
        );
      });
      await context.test(
        'network failures have a Vietnamese message and no automatic retry',
        async () => {
          disconnectJobs = true;
          const beforeRequests = jobRequests;
          await browser.click('main form button[type="button"]');
          await browser.wait('document.body.innerText.includes("Không thể tải công việc")');
          const message = await browser.read(
            'document.querySelector("main section[role=alert] p").textContent',
          );
          assert.match(message, /Không thể kết nối/);
          assert.equal(jobRequests, beforeRequests + 1);
        },
      );
      await context.test('Retry recovers the same session from a network failure', async () => {
        disconnectJobs = false;
        await browser.click('main section[role="alert"] button');
        await browser.wait('Boolean(document.querySelector("[data-job-id]"))');
        assert.equal(await browser.read('performance.timeOrigin'), timeOrigin);
        assert.equal(await browser.read('location.pathname'), '/staff');
      });
      await context.test(
        'HTTP500 stays a general error and does not mark the date invalid',
        async () => {
          serverStatus = 500;
          rejectDate = true;
          await browser.click('main form button[type="button"]');
          await browser.wait('document.body.innerText.includes("Lỗi kiểm tra máy chủ.")');
          assert.equal(
            await browser.read(
              'document.querySelector("#staff-date").getAttribute("aria-invalid")',
            ),
            'false',
          );
          assert.equal(
            await browser.read('Boolean(document.querySelector("#staff-date-error"))'),
            false,
          );
          rejectDate = false;
          serverStatus = 400;
          await browser.click('main section[role="alert"] button');
          await browser.wait('Boolean(document.querySelector("[data-job-id]"))');
        },
      );
      await context.test(
        'failed status requests keep the selection and use a Vietnamese error',
        async () => {
          disconnectStatus = true;
          const form = '[data-job-id="JOB-1021-SHOOT"] form:has(select)';
          await browser.click(`${form} button[type="submit"]`);
          await browser.wait(`Boolean(document.querySelector('${form} [role=alert]'))`);
          const message = await browser.read(
            `document.querySelector('${form} [role=alert]').textContent`,
          );
          assert.match(message, /Không thể kết nối/);
          assert.equal(
            await browser.read(`document.querySelector('${form} select').value`),
            'Đang thực hiện',
          );
        },
      );
      for (const [status, code] of [
        [403, 'FORBIDDEN'],
        [404, 'NOT_FOUND'],
        [409, 'CONFLICT'],
      ]) {
        await context.test(
          `status HTTP${status} keeps values and displays the server explanation`,
          async () => {
            disconnectStatus = false;
            statusResponse = { status, code, message: `Thông báo kiểm tra trạng thái ${status}.` };
            const form = '[data-job-id="JOB-1021-SHOOT"] form:has(select)';
            await browser.click(`${form} button[type="submit"]`);
            await browser.wait(
              `document.querySelector('${form} [role=alert]')?.textContent === ${JSON.stringify(statusResponse.message)}`,
            );
            assert.equal(
              await browser.read(`document.querySelector('${form} select').value`),
              'Đang thực hiện',
            );
            assert.equal(await browser.read('location.pathname'), '/staff');
            assert.equal(
              app.state.jobs.find((job) => job.id === 'JOB-1021-SHOOT').status,
              'Chưa thực hiện',
            );
            statusResponse = null;
          },
        );
      }
      const uploadForm = '[data-job-id="JOB-1023-SHOOT"] form:has(input[type=file])';
      await context.test(
        'network upload failures retain the file and never retry automatically',
        async () => {
          const fixture = join(profile, 'test-preview.png');
          await writeFile(fixture, Buffer.alloc(12));
          const { root } = await browser.send('DOM.getDocument');
          const { nodeId } = await browser.send('DOM.querySelector', {
            nodeId: root.nodeId,
            selector: `${uploadForm} input`,
          });
          await browser.send('DOM.setFileInputFiles', { nodeId, files: [fixture] });
          disconnectUpload = true;
          const beforePosts = previewPosts;
          await browser.click(`${uploadForm} button[type="submit"]`);
          await browser.wait(`Boolean(document.querySelector('${uploadForm} [role=alert]'))`);
          assert.match(
            await browser.read(`document.querySelector('${uploadForm} [role=alert]').textContent`),
            /tránh trùng ảnh/,
          );
          assert.equal(
            await browser.read(`document.querySelector('${uploadForm} input').files[0].name`),
            'test-preview.png',
          );
          assert.equal(previewPosts, beforePosts + 1);
        },
      );
      await context.test(
        'pending uploads block double submit and update from the successful response',
        async () => {
          disconnectUpload = false;
          holdUpload = true;
          const beforePosts = previewPosts;
          const beforePhotos = app.state.galleries['GS-1023'].length;
          await browser.click(`${uploadForm} button[type="submit"]`);
          await browser.wait(`document.querySelector('${uploadForm} button').matches(':disabled')`);
          await browser.click(`${uploadForm} button[type="submit"]`);
          const deadline = Date.now() + 2000;
          while (!waitingUpload && Date.now() < deadline) await pause(20);
          assert.ok(waitingUpload, 'the one upload request must be paused');
          assert.equal(previewPosts, beforePosts + 1);
          holdUpload = false;
          await browser.send('Fetch.continueRequest', { requestId: waitingUpload });
          waitingUpload = null;
          await browser.wait('document.body.innerText.includes("Đã thêm ảnh vào booking GS-1023")');
          assert.equal(
            await browser.read(`document.querySelector('${uploadForm} input').files.length`),
            0,
          );
          assert.equal(app.state.galleries['GS-1023'].length, beforePhotos + 1);
          assert.equal(await browser.read('performance.timeOrigin'), timeOrigin);
        },
      );
      await context.test(
        'HTTP401 clears the protected session and remains signed out after F5',
        async () => {
          disconnectStatus = false;
          serverStatus = 401;
          rejectDate = true;
          await browser.click('main form button[type="button"]');
          await browser.wait(
            'location.pathname === "/login" && Boolean(document.querySelector("#login-email"))',
          );
          await browser.send('Page.reload');
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          assert.equal(await browser.read('location.pathname'), '/login');
        },
      );
      assert.deepEqual(exceptions, []);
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
