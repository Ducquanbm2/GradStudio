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

const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
const baseUrl = 'http://127.0.0.1:4175';
const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

test('staff date filter handles server errors, retry and native invalid dates', { timeout: 30000 }, async context => {
  const app = createMockServer({ mode: 'normal', log: () => {} });
  let previewServer;
  let chrome;
  let browser;
  const exceptions = [];
  let jobRequests = 0;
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
    const profile = await mkdtemp(join(tmpdir(), 'gradstudio-staff-test-'));
    chrome = spawn(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
      `--user-data-dir=${profile}`, '--lang=en-US', '--no-first-run',
      '--no-default-browser-check', '--disable-background-networking',
      '--disable-component-update', '--disable-extensions', '--disable-sync', 'about:blank',
    ], { stdio: 'ignore' });
    let launchError;
    chrome.once('error', error => { launchError = error; });
    let debugPort;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (launchError) throw launchError;
      if (chrome.exitCode !== null) throw new Error('Chrome exited before the test started.');
      try {
        debugPort = Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]);
        break;
      } catch {
        await pause(50);
      }
    }
    assert.ok(debugPort, 'Chrome must expose its isolated debugging port');
    const tab = await (await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: 'PUT' })).json();
    browser = await DevTools.connect(tab.webSocketDebuggerUrl);
    for (const method of ['Page.enable', 'Runtime.enable', 'Network.enable']) await browser.send(method);
    browser.on('Runtime.exceptionThrown', event => exceptions.push(event.exceptionDetails.text));
    browser.on('Network.requestWillBeSent', event => {
      if (event.request.method === 'GET' && new URL(event.request.url).pathname === '/api/staff/jobs') jobRequests++;
    });
    let rejectDate = false;
    await browser.send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });
    browser.on('Fetch.requestPaused', event => {
      const url = new URL(event.request.url);
      if (rejectDate && event.request.method === 'GET' && url.pathname === '/api/staff/jobs') {
        return browser.send('Fetch.fulfillRequest', {
          requestId: event.requestId, responseCode: 400,
          responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
          body: Buffer.from(JSON.stringify({ error: {
            code: 'VALIDATION_ERROR', message: 'Bộ lọc công việc không hợp lệ.',
            fields: { date: 'Lỗi ngày từ API kiểm tra.' },
          } })).toString('base64'),
        });
      }
      return event.request.url.startsWith(`${baseUrl}/`) || event.request.url === 'about:blank'
        ? browser.send('Fetch.continueRequest', { requestId: event.requestId })
        : browser.send('Fetch.failRequest', { requestId: event.requestId, errorReason: 'BlockedByClient' });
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
    await context.test('Retry clears stale field errors without reloading or signing in again', async () => {
      rejectDate = false;
      await browser.click('main section[role="alert"] button');
      await browser.wait('Boolean(document.querySelector("[data-job-id]"))');
      assert.equal(await browser.read('performance.timeOrigin'), timeOrigin);
      assert.equal(await browser.read('document.querySelector("#staff-date").value'), '2026-10-18');
      assert.equal(await browser.read('document.querySelector("#staff-date").getAttribute("aria-invalid")'), 'false');
      assert.equal(await browser.read('Boolean(document.querySelector("#staff-date-error"))'), false);
    });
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
      assert.equal(await browser.read('document.querySelector("#staff-date").getAttribute("aria-invalid")'), 'true');
    });
    assert.deepEqual(exceptions, []);
    assert.deepEqual(browser.eventErrors, []);
  } finally {
    browser?.close();
    if (chrome?.pid && chrome.exitCode === null) {
      chrome.kill('SIGTERM');
      await new Promise(resolve => {
        chrome.once('exit', resolve);
        setTimeout(resolve, 2000).unref();
      });
    }
    if (previewServer) await new Promise(resolve => previewServer.httpServer.close(resolve));
    if (app.server.listening) await new Promise(resolve => app.server.close(resolve));
  }
});
