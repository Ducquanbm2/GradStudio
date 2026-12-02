import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(process.env.QA_PROJECT_ROOT || fileURLToPath(new URL('../', import.meta.url)));
const { preview } = await import(pathToFileURL(join(root, 'client/node_modules/vite/dist/node/index.js')));
const { createMockServer } = await import(pathToFileURL(join(root, 'mock/server.mjs')));
const { DevTools } = await import(pathToFileURL(join(root, 'client/tests/browser/devtools.mjs')));
const { closeTestResources } = await import(pathToFileURL(join(root, 'client/tests/browser/lifecycle.mjs')));
const { allowOnlyOrigin } = await import(pathToFileURL(join(root, 'client/tests/browser/network-boundary.mjs')));
const output = resolve(process.env.QA_KEYBOARD_OUTPUT || join(root, 'checks/t14-final/keyboard'));
const base = 'http://127.0.0.1:4189';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const app = createMockServer({ mode: 'normal', log: () => {} });
let previewServer, chrome, browser, profile;
const results = [];
const exceptions = [], consoleErrors = [];
const press = async key => {
  const codes = { Tab: ['Tab', 9], Enter: ['Enter', 13], ArrowDown: ['ArrowDown', 40], ArrowUp: ['ArrowUp', 38], ' ': ['Space', 32] };
  const [code, virtualKeyCode] = codes[key];
  await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: virtualKeyCode, nativeVirtualKeyCode: virtualKeyCode, ...(key === ' ' ? { text: ' ' } : key === 'Enter' ? { text: '\r' } : {}) });
  await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: virtualKeyCode, nativeVirtualKeyCode: virtualKeyCode });
};
const tabUntil = async (expression, label) => {
  for (let step = 0; step < 80; step++) {
    await press('Tab');
    if (await browser.read(expression)) {
      const focus = await browser.read('({tag:document.activeElement.tagName,id:document.activeElement.id,outline:getComputedStyle(document.activeElement).outlineStyle,width:getComputedStyle(document.activeElement).outlineWidth})');
      assert.notEqual(focus.outline, 'none'); assert.ok(parseFloat(focus.width) >= 2);
      results.push({ label, focus }); return;
    }
  }
  throw new Error(`Tab did not reach ${label}`);
};
const capture = async name => {
  await writeFile(join(output, `${name}.html`), await browser.read('"<!DOCTYPE html>" + String.fromCharCode(10) + document.documentElement.outerHTML'));
  const { data } = await browser.send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(output, `${name}.png`), Buffer.from(data, 'base64'));
};
try {
  await mkdir(output, { recursive: true });
  await new Promise((resolve, reject) => { app.server.once('error', reject); app.server.listen(3009, '127.0.0.1', resolve); });
  previewServer = await preview({ root: join(root, 'client'), configFile: join(root, 'client/vite.config.js'), logLevel: 'silent', preview: { host: '127.0.0.1', port: 4189, strictPort: true, proxy: { '/api': { target: 'http://127.0.0.1:3009' } } } });
  profile = await mkdtemp(join(tmpdir(), 'gradstudio-keyboard-'));
  chrome = spawn(process.env.CHROME_BIN || '/usr/bin/google-chrome', ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-extensions', '--disable-sync', 'about:blank'], { stdio: 'ignore', detached: true });
  let port;
  for (let n = 0; n < 100; n++) { try { port = Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); break; } catch { await pause(50); } }
  assert.ok(port);
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  browser = await DevTools.connect(tab.webSocketDebuggerUrl);
  for (const method of ['Page.enable', 'Runtime.enable', 'Network.enable']) await browser.send(method);
  browser.on('Runtime.exceptionThrown', event => exceptions.push(event.exceptionDetails.text));
  browser.on('Runtime.consoleAPICalled', event => { if (event.type === 'error') consoleErrors.push(event.type); });
  await allowOnlyOrigin(browser, base);
  await browser.send('Emulation.setDeviceMetricsOverride', { width: 360, height: 1000, deviceScaleFactor: 1, mobile: true });
  await browser.send('Page.navigate', { url: `${base}/login` });
  await browser.wait('Boolean(document.querySelector("#login-email"))');
  await browser.click('.demo-account-item:nth-child(1) button'); await browser.click('button[type=submit]');
  await browser.wait('document.querySelectorAll("[data-booking-id]").length === 3');
  await tabUntil('document.activeElement.tagName === "BUTTON" && document.activeElement.closest("[data-booking-id]")?.dataset.bookingId === "GS-1021"', 'G7 payment action');
  await press('Enter'); await browser.wait('Boolean(document.querySelector("#outcome-success"))');
  await tabUntil('document.activeElement.id === "outcome-success"', 'Payment outcome radio');
  await press('ArrowDown'); await browser.wait('document.querySelector("#outcome-failed").checked');
  await press('ArrowUp'); await browser.wait('document.querySelector("#outcome-success").checked');
  await tabUntil('document.activeElement.tagName === "BUTTON" && document.activeElement.type === "submit"', 'Payment confirmation');
  await capture('payment-focus'); await press('Enter');
  await browser.wait('document.querySelector("#payment-action-title")?.textContent === "Trạng thái phiên giao dịch"');
  await tabUntil('document.activeElement.tagName === "A" && document.activeElement.getAttribute("href").startsWith("/bookings/GS-1021/gallery")', 'Return to paid booking gallery');
  await press('Enter'); await browser.wait('Boolean(document.querySelector("#gallery-selection-title"))');
  await tabUntil('document.activeElement.tagName === "A" && document.activeElement.getAttribute("href") === "/my-bookings"', 'Return to booking list');
  await press('Enter'); await browser.wait('document.querySelectorAll("[data-booking-id]").length === 3');
  await tabUntil('document.activeElement.tagName === "A" && document.activeElement.getAttribute("href") === "/bookings/GS-1023/gallery"', 'Open seeded photo gallery');
  await press('Enter'); await browser.wait('document.querySelectorAll("main input[type=checkbox]").length === 2');
  await tabUntil('document.activeElement.matches("main input[type=checkbox]")', 'Gallery selection checkbox');
  await press(' '); await browser.wait('document.querySelectorAll("main input[type=checkbox]:checked").length === 1');
  await tabUntil('document.activeElement.tagName === "BUTTON" && document.activeElement.type === "submit"', 'Save selected previews');
  await press('Enter'); await browser.wait('document.body.textContent.includes("Đã lưu 1 ảnh chọn chỉnh sửa.")');
  await capture('gallery-keyboard');
  assert.deepEqual(browser.eventErrors, []);
  assert.deepEqual(exceptions, []); assert.deepEqual(consoleErrors, []);
  console.log(`PASS ${results.length} Tab/focus targets; Enter, Space and Arrow keys completed payment and photo selection.`);
} finally {
  await writeFile(join(output, 'results.json'), JSON.stringify({ results, exceptions, consoleErrors }, null, 2));
  await closeTestResources({ browser, chrome, profile, previewServer, mockServer: app.server });
}
