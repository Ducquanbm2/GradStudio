import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { createMockServer } from '../../../mock/server.mjs';
import { DevTools } from './devtools.mjs';
import { closeTestResources } from './lifecycle.mjs';
import { allowOnlyOrigin } from './network-boundary.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const base = 'http://127.0.0.1:4188';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test(
  'G1–G11 customer, admin, staff and superadmin journey on one fresh mock',
  { timeout: 120000 },
  async (context) => {
    const app = createMockServer({ mode: 'normal', log: () => {} });
    let previewServer, chrome, browser, profile;
    const exceptions = [],
      consoleErrors = [],
      steps = [];
    const output = process.env.QA_ARTIFACT_DIR
      ? join(process.env.QA_ARTIFACT_DIR, 'journey')
      : null;
    const readApi = async (path, user) => {
      const response = await fetch(`http://127.0.0.1:3008/api${path}`, {
        headers: { Authorization: `Bearer token-u-${user}` },
      });
      assert.equal(response.status, 200);
      return response.json();
    };
    const navigate = async (path) => {
      const origin = await browser.read('performance.timeOrigin');
      await browser.send('Page.navigate', { url: `${base}${path}` });
      await browser.wait(
        `performance.timeOrigin !== ${origin} && document.readyState === 'complete'`,
      );
    };
    const login = async (row) => {
      if (await browser.read('Boolean(document.querySelector("header button"))')) {
        await browser.click('header button');
        await browser.wait('Boolean(document.querySelector("#login-email"))');
      }
      await navigate('/login?qa=journey');
      await browser.wait('Boolean(document.querySelector("#login-email"))');
      await browser.click(`.demo-account-item:nth-child(${row}) button`);
      await browser.click('button[type="submit"]');
      await browser.wait('Boolean(document.querySelector("header .role-label"))');
    };
    const fill = async (selector, value) =>
      browser.read(`(() => {
    const node = document.querySelector(${JSON.stringify(selector)});
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node), 'value').set.call(node, ${JSON.stringify(value)});
    node.dispatchEvent(new Event('input', { bubbles: true }));
    node.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
    const clickText = async (selector, text) => {
      const clicked = await browser.read(`(() => {
      const node = [...document.querySelectorAll(${JSON.stringify(selector)})].find(node => node.textContent.trim() === ${JSON.stringify(text)});
      if (!node || node.disabled) return false;
      node.click(); return true;
    })()`);
      assert.equal(clicked, true, `Expected enabled control: ${text}`);
    };
    const snapshot = async (name, role) => {
      const path = await browser.read('location.pathname');
      steps.push({ name, role, path });
      if (!output) return;
      const html = await browser.read(
        '"<!DOCTYPE html>" + String.fromCharCode(10) + document.documentElement.outerHTML',
      );
      await writeFile(join(output, `${name}.html`), html);
      const { data } = await browser.send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: false,
      });
      await writeFile(join(output, `${name}.png`), Buffer.from(data, 'base64'));
    };
    try {
      if (output) await mkdir(output, { recursive: true });
      await new Promise((resolve, reject) => {
        app.server.once('error', reject);
        app.server.listen(3008, '127.0.0.1', resolve);
      });
      previewServer = await preview({
        root: join(root, 'client'),
        configFile: join(root, 'client/vite.config.js'),
        logLevel: 'silent',
        preview: {
          host: '127.0.0.1',
          port: 4188,
          strictPort: true,
          proxy: { '/api': { target: 'http://127.0.0.1:3008' } },
        },
      });
      profile = await mkdtemp(join(tmpdir(), 'gradstudio-journey-'));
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
      browser.on('Runtime.exceptionThrown', (event) =>
        exceptions.push(event.exceptionDetails.text),
      );
      browser.on('Runtime.consoleAPICalled', (event) => {
        if (event.type === 'error') consoleErrors.push(event.type);
      });
      await allowOnlyOrigin(browser, base);
      await browser.send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await context.test(
        'G1/G2/G3: public catalogue, customer login and real booking request',
        async () => {
          await navigate('/');
          await browser.wait('Boolean(document.querySelector(".service-card"))');
          assert.match(
            await browser.read('document.querySelector("main").textContent'),
            /Gói Tốt nghiệp Premium/,
          );
          await snapshot('01-home', 'guest');
          await login(1);
          await navigate('/chat?packageId=pkg-grad-premium');
          await browser.wait(
            'document.querySelector("#req-package")?.value === "pkg-grad-premium"',
          );
          await fill('#req-date', '2026-10-24');
          await fill('#req-time', '09:00');
          await fill('#req-message', 'Mình muốn chụp tốt nghiệp ngày 24/10, kèm make-up.');
          const extra = await browser.read(
            'Boolean(document.querySelector("input[value=ext-makeup]:checked"))',
          );
          if (!extra) await browser.click('input[value="ext-makeup"]');
          await browser.click('form button[type="submit"]');
          await browser.wait('Boolean(document.querySelector("#thread-title-CONV-1025"))');
          await snapshot('02-booking-request', 'customer');
        },
      );
      await context.test(
        'G4/G5: admin reply, clash explanation and available-slot proposal',
        async () => {
          await login(2);
          await navigate('/advice/CONV-1025');
          await browser.wait('Boolean(document.querySelector("#thread-title-CONV-1025"))');
          assert.equal(
            await browser.read(
              'document.querySelector(".admin-booking-action-card button").disabled',
            ),
            true,
          );
          await fill(
            '#chat-message-input-CONV-1025',
            'Thảo sẽ kiểm tra lịch make-up và phòng để đề xuất khung giờ phù hợp.',
          );
          await browser.click('.chat-composer-form button[type="submit"]');
          await browser.wait(
            'document.querySelector(".chat-thread-panel .status")?.textContent === "Đang tư vấn"',
          );
          await browser.wait('Boolean(document.querySelector(".clash-resources-box"))');
          await browser.click('.clash-checker-panel button[type="button"]');
          await browser.wait('Boolean(document.querySelector(".clash-result-card.is-clash"))');
          assert.match(
            await browser.read('document.querySelector(".clash-result-card").textContent'),
            /Mai bận 08:00–12:00/,
          );
          await snapshot('03-clash', 'admin');
          await browser.click('.clash-suggestion-item button');
          await browser.click('.clash-checker-panel .chat-form-actions button[type="button"]');
          await browser.wait('Boolean(document.querySelector(".clash-result-card.is-clear"))');
          await browser.click('.clash-checker-panel button[type="submit"]');
          await browser.wait(
            'document.querySelector(".chat-proposal-card")?.textContent.includes("Đang chờ khách phản hồi")',
          );
        },
      );
      await context.test(
        'G6: customer accepts and admin creates GS-1024 without holding staff before deposit',
        async () => {
          await login(1);
          await navigate('/chat/CONV-1025');
          await browser.wait(
            'Boolean(document.querySelector(".chat-proposal-card button[type=submit]"))',
          );
          await browser.click('.chat-proposal-card input[value="accepted"]');
          await browser.click('.chat-proposal-card button[type="submit"]');
          await browser.wait(
            'document.querySelector(".chat-thread-panel .status")?.textContent === "Đã chốt lịch"',
          );
          await login(2);
          await navigate('/advice/CONV-1025');
          await browser.wait(
            'document.querySelector(".admin-booking-action-card button")?.disabled === false',
          );
          await browser.click('.admin-booking-action-card button');
          await browser.wait(
            'document.querySelector(".admin-booking-action-card")?.textContent.includes("GS-1024")',
          );
          assert.match(
            await browser.read('document.querySelector(".admin-booking-action-card").textContent'),
            /Chờ cọc 30%/,
          );
          const jobs = await readApi('/staff/jobs', 'tuan');
          assert.equal(jobs.jobs.filter((job) => job.bookingId === 'GS-1024').length, 0);
          await snapshot('04-waiting-deposit', 'admin');
        },
      );
      await context.test(
        'G7: failed deposit followed by successful 540000 payment and correct reminder',
        async () => {
          await login(1);
          await navigate('/my-bookings');
          await browser.wait('Boolean(document.querySelector("[data-booking-id=GS-1024]"))');
          await browser.click('[data-booking-id="GS-1024"] button');
          await browser.wait('Boolean(document.querySelector("#outcome-failed"))');
          await snapshot('05-payment-pending', 'customer');
          await browser.click('#outcome-failed');
          await fill('#payment-failure-reason', 'Thẻ mô phỏng bị từ chối.');
          await browser.click('main form button[type="submit"]');
          await browser.wait(
            'document.querySelector("#payment-action-title")?.textContent === "Trạng thái phiên giao dịch"',
          );
          await browser.click('main a[href^="/my-bookings"]');
          await browser.wait('Boolean(document.querySelector("[data-booking-id=GS-1024] button"))');
          await browser.click('[data-booking-id="GS-1024"] button');
          await browser.wait('Boolean(document.querySelector("#outcome-success"))');
          await browser.click('#outcome-success');
          await browser.click('main form button[type="submit"]');
          await browser.wait(
            'document.querySelector("#payment-action-title")?.textContent === "Trạng thái phiên giao dịch"',
          );
          await browser.click('main a[href^="/my-bookings"]');
          await browser.wait(
            'document.querySelector("[data-booking-id=GS-1024]")?.textContent.includes("Đã cọc 30%")',
          );
          const { booking } = await readApi('/bookings/GS-1024', 'linh');
          assert.equal(booking.depositAmount, 540000);
          assert.equal(booking.status, 'Đã đặt lịch');
          const { notifications } = await readApi('/notifications?bookingId=GS-1024', 'linh');
          assert.equal(notifications.length, 1);
          assert.match(notifications[0].milestoneAt, /T13:00:00/);
          assert.match(notifications[0].remindAt, /2026-10-23T13:00:00/);
          await snapshot('06-booked', 'customer');
        },
      );
      await context.test(
        'G8: both staff complete their assigned jobs and Tuan uploads a real preview',
        async () => {
          for (const item of [
            { row: 3, id: 'JOB-1024-MAKEUP' },
            { row: 4, id: 'JOB-1024-SHOOT' },
          ]) {
            await login(item.row);
            await navigate('/staff');
            await browser.wait(`Boolean(document.querySelector('[data-job-id="${item.id}"]'))`);
            for (const status of ['Đang thực hiện', 'Hoàn thành']) {
              await browser.click(`[data-job-id="${item.id}"] form button[type="submit"]`);
              await browser.wait(
                `document.querySelector('[data-job-id="${item.id}"] [data-job-status]')?.textContent === ${JSON.stringify(status)}`,
              );
            }
          }
          const file = join(profile, 'journey-preview.png');
          await writeFile(
            file,
            Buffer.from(
              'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
              'base64',
            ),
          );
          const { root: dom } = await browser.send('DOM.getDocument');
          const { nodeId } = await browser.send('DOM.querySelector', {
            nodeId: dom.nodeId,
            selector: '[data-job-id="JOB-1024-SHOOT"] input[type=file]',
          });
          await browser.send('DOM.setFileInputFiles', { nodeId, files: [file] });
          await browser.click('[data-job-id="JOB-1024-SHOOT"] form button[type=submit]');
          await browser.wait(
            'document.querySelector("[data-job-id=JOB-1024-SHOOT]")?.textContent.includes("Đã thêm ảnh vào booking GS-1024")',
          );
          await snapshot('07-preview-upload', 'staff');
        },
      );
      await context.test(
        'G9/G10: selection, remaining payment, admin delivery and receipt completion',
        async () => {
          await login(1);
          await navigate('/bookings/GS-1024/gallery');
          await browser.wait('document.querySelectorAll("main input[type=checkbox]").length === 1');
          await browser.click('main input[type=checkbox]');
          await browser.click('main form button[type=submit]');
          await browser.wait('document.body.textContent.includes("Đã lưu 1 ảnh chọn chỉnh sửa.")');
          await browser.click('section[aria-labelledby="gallery-booking-detail-title"] button');
          await browser.wait('Boolean(document.querySelector("#outcome-success"))');
          assert.match(
            await browser.read('document.querySelector("main").textContent'),
            /1\.260\.000đ/,
          );
          await browser.click('#outcome-success');
          await browser.click('main form button[type=submit]');
          await browser.wait(
            'document.querySelector("#payment-action-title")?.textContent === "Trạng thái phiên giao dịch"',
          );
          await browser.click('main a[href^="/bookings/GS-1024/gallery"]');
          await browser.wait('Boolean(document.querySelector("#gallery-selection-title"))');
          assert.equal(
            await browser.read(
              '[...document.querySelectorAll("main button")].find(node => node.textContent.trim() === "Nhận ảnh")?.disabled',
            ),
            true,
          );
          await snapshot('08-gallery-paid', 'customer');
          await login(2);
          await navigate('/admin/GS-1024');
          await browser.wait('Boolean(document.querySelector("#final-link-input-GS-1024"))');
          await fill('#final-link-input-GS-1024', 'https://drive.gradstudio.test/final/GS-1024');
          await browser.click(
            'section[aria-labelledby="final-link-heading-GS-1024"] button[type=submit]',
          );
          await browser.wait(
            'document.body.textContent.includes("Đã lưu link bộ ảnh hoàn chỉnh cho booking GS-1024.")',
          );
          await snapshot('09-admin-delivery', 'admin');
          await login(1);
          await navigate('/bookings/GS-1024/gallery');
          await browser.wait(
            'document.querySelector("main")?.textContent.includes("https://drive.gradstudio.test/final/GS-1024")',
          );
          await clickText('main button', 'Nhận ảnh');
          await browser.wait(
            'document.body.textContent.includes("Booking đã chuyển sang Hoàn thành")',
          );
          const { booking } = await readApi('/bookings/GS-1024', 'linh');
          assert.equal(booking.status, 'Hoàn thành');
          assert.equal(booking.paymentStatus, 'Đã thanh toán đủ');
          await snapshot('10-completed', 'customer');
        },
      );
      await context.test(
        'G11: superadmin creates an Admin and updates studio hours and reminder lead time',
        async () => {
          await login(5);
          await navigate('/superadmin');
          await browser.wait('Boolean(document.querySelector("#admin-acc-name"))');
          await fill('#admin-acc-name', 'Điều phối QA');
          await fill('#admin-acc-email', 'qa-journey@gradstudio.test');
          await fill('#admin-acc-password', 'qa-demo-123');
          await browser.click(
            'section[aria-labelledby="superadmin-accounts-title"] button[type=submit]',
          );
          await browser.wait(
            'document.querySelector(".clash-resource-list")?.textContent.includes("qa-journey@gradstudio.test")',
          );
          await fill('#settings-opening-start', '08:00');
          await fill('#settings-opening-end', '21:00');
          await fill('#settings-reminder-hours', '12');
          await browser.click(
            'section[aria-labelledby="superadmin-settings-title"] button[type=submit]',
          );
          await browser.wait(
            'document.body.textContent.includes("08:00–21:00") && document.body.textContent.includes("12 giờ")',
          );
          const { settings } = await readApi('/admin/settings', 'superadmin');
          assert.equal(settings.reminderHoursBefore, 12);
          await snapshot('11-superadmin', 'superadmin');
        },
      );
      assert.deepEqual(exceptions, []);
      assert.deepEqual(consoleErrors, []);
      assert.deepEqual(browser.eventErrors, []);
    } finally {
      if (output)
        await writeFile(
          join(output, 'steps.json'),
          JSON.stringify({ steps, exceptions, consoleErrors }, null, 2),
        );
      await closeTestResources({ browser, chrome, profile, previewServer, mockServer: app.server });
    }
  },
);
