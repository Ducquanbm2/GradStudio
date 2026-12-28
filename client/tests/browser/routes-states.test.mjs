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
const base = 'http://127.0.0.1:4180';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const roles = [
  {
    name: 'customer',
    row: 1,
    path: '/chat',
    ready: '#thread-title-CONV-1024',
    empty: 'Bạn chưa có hội thoại nào',
    routes: [
      '/chat',
      '/chat/CONV-1024',
      '/my-bookings',
      '/review',
      '/bookings/GS-1023',
      '/bookings/GS-1023/gallery',
      '/test-payment',
      '/test-payment/PAY-1023-DEP',
    ],
  },
  {
    name: 'admin',
    row: 2,
    path: '/advice',
    ready: '#thread-title-CONV-1024',
    empty: 'Hộp thư tư vấn hiện chưa có hội thoại',
    routes: ['/advice', '/advice/CONV-1024', '/admin', '/admin/GS-1022'],
  },
  {
    name: 'staff',
    row: 4,
    path: '/staff',
    ready: '[data-job-id]',
    empty: 'Chưa có công việc',
    routes: ['/staff'],
  },
  {
    name: 'superadmin',
    row: 5,
    path: '/superadmin',
    ready: '.clash-resource-list li',
    empty: 'Hiện chưa có tài khoản Admin',
    routes: ['/superadmin'],
  },
];
const bookings = {
  ...roles[1],
  path: '/admin',
  ready: '#booking-detail-title-GS-1023',
  empty: 'Hệ thống hiện chưa có booking',
};
const canonicalPath = (path) => {
  const pathname = path.split(/[?#]/)[0];
  if (pathname === '/review') return '/my-bookings';
  if (/^\/bookings\/[^/]+$/.test(pathname)) return `${pathname}/gallery`;
  return pathname;
};

// Real mock modes are restarted on one isolated port. No response substitution is used.
test(
  'T14 integrated routes, F5, roles, viewports, and real mock modes',
  { timeout: 180000 },
  async (context) => {
    let app, previewServer, chrome, browser, profile;
    const report = {
      source: process.env.QA_SOURCE_COMMIT || 'QA source recorded by git manifest',
      cases: [],
      exceptions: [],
      console: [],
      requests: [],
      blocked: [],
    };
    const output = process.env.QA_ARTIFACT_DIR;
    const stopMock = async () => {
      if (!app?.server.listening) return;
      app.server.closeAllConnections();
      await new Promise((resolve) => app.server.close(resolve));
    };
    const startMock = async (mode) => {
      await stopMock();
      app = createMockServer({ mode, log: () => {} });
      await new Promise((resolve, reject) => {
        app.server.once('error', reject);
        app.server.listen(3010, '127.0.0.1', resolve);
      });
    };
    const navigate = async (path) => {
      const before = await browser.read('performance.timeOrigin');
      await browser.send('Page.navigate', { url: `${base}${path}` });
      await browser.wait(
        `performance.timeOrigin !== ${before} && document.readyState === 'complete' && location.pathname === ${JSON.stringify(canonicalPath(path))}`,
        10000,
      );
    };
    const reload = async (path) => {
      const before = await browser.read('performance.timeOrigin');
      await browser.send('Page.reload');
      await browser.wait(
        `performance.timeOrigin !== ${before} && document.readyState === 'complete'`,
        10000,
      );
      await ready(path);
    };
    const login = async (role) => {
      await navigate('/');
      await browser.wait(
        '!document.querySelector("header")?.textContent.includes("Đang xác minh phiên")',
      );
      if (await browser.read('Boolean(document.querySelector("header button"))')) {
        await browser.click('header button');
        await browser.wait('Boolean(document.querySelector("#login-email"))');
      }
      await navigate('/login?qa=fresh');
      await browser.wait('Boolean(document.querySelector("#login-email"))', 10000);
      await browser.click(`.demo-account-item:nth-child(${role.row}) button`);
      await browser.click('button[type="submit"]');
      await browser.wait('Boolean(document.querySelector("header .role-label"))');
    };
    const ready = async (path) => {
      path = canonicalPath(path);
      await browser.wait(`location.pathname === ${JSON.stringify(path)}`, 10000);
      const id = path.split('/')[2];
      const selector = path.startsWith('/admin')
        ? `#booking-detail-title-${id || 'GS-1023'}`
        : path.startsWith('/advice') || path.startsWith('/chat')
          ? `#thread-title-${id || 'CONV-1024'}`
          : null;
      if (selector)
        await browser.wait(`Boolean(document.querySelector(${JSON.stringify(selector)}))`, 10000);
      else if (path === '/my-bookings')
        await browser.wait('Boolean(document.querySelector("[data-booking-id]"))', 10000);
      else if (path.startsWith('/bookings/'))
        await browser.wait('Boolean(document.querySelector("#gallery-selection-title"))', 10000);
      else if (path === '/test-payment')
        await browser.wait('Boolean(document.querySelector("#missing-payment-title"))', 10000);
      else if (path.startsWith('/test-payment/'))
        await browser.wait('Boolean(document.querySelector("#payment-summary-title"))', 10000);
      else if (path === '/staff')
        await browser.wait('Boolean(document.querySelector("[data-job-id]"))', 10000);
      else if (path === '/superadmin')
        await browser.wait('Boolean(document.querySelector(".clash-resource-list li"))', 10000);
      else
        await browser.wait(
          `Boolean(document.querySelector(${JSON.stringify(path === '/' ? '#home-title' : '#login-title')}))`,
        );
      await browser.wait(
        '![...document.querySelectorAll("main [role=status]")].some(node => node.textContent.includes("Đang tải"))',
        10000,
      );
    };
    const capture = async (name, screenshot = false) => {
      if (!output) return;
      const html = await browser.read(
        '"<!DOCTYPE html>" + String.fromCharCode(10) + document.documentElement.outerHTML',
      );
      await writeFile(join(output, `${name}.html`), html);
      if (screenshot) {
        const { data } = await browser.send('Page.captureScreenshot', {
          format: 'png',
          captureBeyondViewport: true,
        });
        await writeFile(join(output, `${name}.png`), Buffer.from(data, 'base64'));
      }
    };
    const audit = async (route, role, mode = 'normal', checkNavigation = false) => {
      for (const width of [360, 768, 1280]) {
        await browser.send('Emulation.setDeviceMetricsOverride', {
          width,
          height: 1000,
          deviceScaleFactor: 1,
          mobile: width === 360,
        });
        if (checkNavigation) {
          await navigate(route);
          await ready(route);
          await reload(route);
          report.cases.push({
            kind: 'reload',
            role,
            route,
            width,
            path: canonicalPath(route),
            pass: true,
          });
        }
        const data = await browser.read(`(() => {
        const visible = node => node.getClientRects().length > 0;
        const rgb = value => {
          const values = value.match(/[0-9.]+/g)?.map(Number);
          return values?.length >= 3 ? [...values.slice(0, 3), values[3] ?? 1] : null;
        };
        const over = (front, back) => front.slice(0, 3).map((channel, i) => channel * front[3] + back[i] * (1 - front[3]));
        const luminance = color => color.map(channel => {
          const n = channel / 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
        }).reduce((total, channel, i) => total + channel * [0.2126, 0.7152, 0.0722][i], 0);
        const contrastLow = [], contrastSkipped = [];
        for (const node of document.querySelectorAll('main *')) {
          if (!visible(node) || node.closest(':disabled') || ![...node.childNodes].some(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim())) continue;
          const text = node.textContent.trim().slice(0, 80);
          const ancestors = [];
          for (let parent = node; parent; parent = parent.parentElement) ancestors.unshift(parent);
          if (ancestors.some(parent => getComputedStyle(parent).backgroundImage !== 'none' || Number(getComputedStyle(parent).opacity) !== 1)) { contrastSkipped.push(text); continue; }
          let background = [255, 255, 255];
          for (const parent of ancestors) background = over(rgb(getComputedStyle(parent).backgroundColor) || [0, 0, 0, 0], background);
          const foreground = rgb(getComputedStyle(node).color);
          if (!foreground) { contrastSkipped.push(text); continue; }
          const a = luminance(over(foreground, background)), b = luminance(background);
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          if (ratio < 4.5) contrastLow.push({ text, ratio: Number(ratio.toFixed(2)) });
        }
        return {
          contrastLow, contrastSkipped,
          headingGaps: [...document.querySelectorAll('main h1, main h2, main h3, main h4, main h5, main h6')].map(node => Number(node.tagName[1])).filter((level, index, levels) => index > 0 && level > levels[index - 1] + 1),
          missingAlt: [...document.querySelectorAll('main img')].filter(node => !node.hasAttribute('alt')).map(node => node.getAttribute('src')),
          header: Boolean(document.querySelector('header.site-header')), footer: Boolean(document.querySelector('footer.site-footer')),
          path: location.pathname, overflow: document.documentElement.scrollWidth - innerWidth,
          h1: document.querySelectorAll('h1').length, main: document.querySelectorAll('main').length,
          unlabeled: [...document.querySelectorAll('main input, main select, main textarea')].filter(node => visible(node) && !node.labels?.length).map(node => node.id),
          smallControls: [...document.querySelectorAll('main input, main select, main textarea')].filter(node => visible(node) && parseFloat(getComputedStyle(node).fontSize) < 16).map(node => node.id),
          smallTargets: [...document.querySelectorAll('main button, main a[href]')].filter(node => visible(node) && node.getBoundingClientRect().height < 43.5).map(node => node.textContent.trim()),
          smallText: [...document.querySelectorAll('main *')].filter(node => visible(node) && [...node.childNodes].some(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim()) && parseFloat(getComputedStyle(node).fontSize) < 16).map(node => ({ text: node.textContent.trim().slice(0, 80), size: getComputedStyle(node).fontSize })),
        };
      })()`);
        report.cases.push({ kind: 'geometry', role, route, mode, width, ...data });
        assert.equal(data.path, canonicalPath(route));
        assert.ok(data.overflow <= 0, `${route} overflows at ${width}px`);
        assert.equal(data.h1, 1);
        assert.equal(data.main, 1);
        assert.equal(data.header, true);
        assert.equal(data.footer, true);
        assert.deepEqual(data.headingGaps, []);
        assert.deepEqual(data.missingAlt, []);
        assert.deepEqual(data.unlabeled, []);
        assert.deepEqual(data.smallControls, []);
        assert.deepEqual(data.smallText, []);
        assert.deepEqual(data.contrastLow, []);
        assert.deepEqual(
          data.contrastSkipped,
          [],
          `${route}: contrast measurement must cover all enabled text`,
        );
        if (width === 360) assert.deepEqual(data.smallTargets, [], `${route}: targets below 44px`);
        await capture(
          `${role}-${route.replaceAll('/', '_') || 'home'}-${mode}-${width}`,
          width === 360,
        );
      }
    };
    try {
      if (output) await mkdir(output, { recursive: true });
      await startMock('normal');
      previewServer = await preview({
        root: join(root, 'client'),
        configFile: join(root, 'client/vite.config.js'),
        logLevel: 'silent',
        preview: {
          host: '127.0.0.1',
          port: 4180,
          strictPort: true,
          proxy: { '/api': { target: 'http://127.0.0.1:3010' } },
        },
      });
      profile = await mkdtemp(join(tmpdir(), 'gradstudio-routes-'));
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
      let launchError, port;
      chrome.once('error', (error) => {
        launchError = error;
      });
      for (let attempt = 0; attempt < 100; attempt++) {
        if (launchError) throw launchError;
        try {
          port = Number(
            (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0],
          );
          break;
        } catch {
          await pause(50);
        }
      }
      assert.ok(port, 'Chrome debugging port must exist');
      const tab = await (
        await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })
      ).json();
      browser = await DevTools.connect(tab.webSocketDebuggerUrl);
      for (const method of ['Page.enable', 'Runtime.enable', 'Network.enable'])
        await browser.send(method);
      browser.on('Runtime.exceptionThrown', (event) =>
        report.exceptions.push(event.exceptionDetails.text),
      );
      browser.on('Runtime.consoleAPICalled', (event) => {
        if (['error', 'warning'].includes(event.type)) report.console.push(event.type);
      });
      browser.on('Network.requestWillBeSent', (event) => {
        const url = new URL(event.request.url);
        if (['http:', 'https:'].includes(url.protocol) && url.origin !== base)
          report.blocked.push(url.origin);
        if (url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/mock-assets/'))
          report.requests.push({ method: event.request.method, path: url.pathname });
      });
      await allowOnlyOrigin(browser, base);
      await context.test(
        'public Home and Login: direct URL, reload, three widths; unknown URL is 404',
        async () => {
          for (const path of ['/', '/login']) {
            await audit(path, 'guest', 'normal', true);
          }
          await navigate('/qa-not-a-route');
          await browser.wait('document.querySelector("main")?.textContent.includes("404")');
          report.cases.push({ kind: 'not-found', route: '/qa-not-a-route', pass: true });
        },
      );
      for (const role of roles) {
        await context.test(
          `${role.name}: direct routes, F5, three widths and forbidden role`,
          async () => {
            await startMock('normal');
            await navigate('/login?qa=signout');
            if (await browser.read('Boolean(document.querySelector("header button"))'))
              await browser.click('header button');
            // A new document removes the previous account's return location before this role's login.
            await login(role);
            for (const route of role.routes) {
              await audit(route, role.name, 'normal', true);
            }
            const forbidden = role.name === 'superadmin' ? '/staff' : '/superadmin';
            await navigate(forbidden);
            await browser.wait('document.querySelector("main")?.textContent.includes("403")');
            report.cases.push({ kind: 'forbidden', role: role.name, route: forbidden, pass: true });
            await browser.click('header button');
            await browser.wait('Boolean(document.querySelector("#login-email"))');
          },
        );
      }
      await context.test(
        'customer aliases preserve query and hash after direct open and reload',
        async () => {
          await startMock('normal');
          await login(roles[0]);
          for (const route of ['/review', '/bookings/GS-1023']) {
            await navigate(`${route}?bookingId=GS-1023#photos`);
            await ready(route);
            await reload(route);
            assert.equal(await browser.read('location.search'), '?bookingId=GS-1023');
            assert.equal(await browser.read('location.hash'), '#photos');
            report.cases.push({
              kind: 'alias',
              route,
              path: canonicalPath(route),
              query: '?bookingId=GS-1023',
              hash: '#photos',
              pass: true,
            });
          }
        },
      );
      for (const screen of [
        ...roles,
        bookings,
        { ...roles[0], path: '/my-bookings', empty: 'Bạn chưa có lịch chụp nào' },
        {
          ...roles[0],
          path: '/bookings/GS-1023/gallery',
          empty: 'Booking này chưa có ảnh preview nào',
          viaBookings: true,
        },
      ]) {
        await context.test(
          `${screen.name} ${screen.path}: real slow/error/empty and Retry with the same token after mock restart`,
          async () => {
            await startMock('normal');
            await login(screen);
            for (const mode of ['slow', 'error', 'empty']) {
              // The public logo unmounts the feature before its next real request.
              await browser.click('header .wordmark');
              await ready('/');
              if (screen.viaBookings) {
                await browser.click('header nav a[href="/my-bookings"]');
                await ready('/my-bookings');
              }
              await startMock(mode);
              const before = report.requests.length;
              await browser.click(
                screen.viaBookings
                  ? `main a[href="${screen.path}"]`
                  : `header nav a[href="${screen.path}"]`,
              );
              const origin = await browser.read('performance.timeOrigin');
              if (mode === 'slow') {
                await browser.wait(
                  '[...document.querySelectorAll("main [role=status]")].some(node => node.textContent.includes("Đang tải"))',
                );
                await ready(screen.path);
                const calls = report.requests.slice(before).filter((item) => item.method === 'GET');
                const keys = calls.map((item) => item.path);
                assert.equal(new Set(keys).size, keys.length, 'No duplicate GET while loading');
              } else if (mode === 'empty') {
                await browser.wait(
                  `document.querySelector('main')?.textContent.includes(${JSON.stringify(screen.empty)})`,
                  10000,
                );
              } else {
                await browser.wait(
                  'document.querySelector("main [role=alert]")?.textContent.includes("Mock đang mô phỏng lỗi hệ thống.")',
                );
                await audit(screen.path, screen.name, 'error');
                await startMock('normal');
                for (let attempt = 0; attempt < 4; attempt++) {
                  const canRetry = await browser.read(
                    'Boolean(document.querySelector("main [role=alert] button"))',
                  );
                  if (!canRetry) break;
                  await browser.click('main [role=alert] button');
                  await browser.wait(
                    '!document.querySelector("main [role=alert] button:disabled")',
                    10000,
                  );
                }
                await ready(screen.path);
              }
              if (mode !== 'error') await audit(screen.path, screen.name, mode);
              assert.equal(
                await browser.read('performance.timeOrigin'),
                origin,
                'Mode/retry must not reload the document',
              );
              report.cases.push({
                kind: 'mode',
                role: screen.name,
                route: screen.path,
                mode,
                pass: true,
              });
              await startMock('normal');
            }
            await browser.click('header button');
            await browser.wait('Boolean(document.querySelector("#login-email"))');
          },
        );
      }
      await context.test('G10/G11 main forms are reachable by Tab with visible focus', async () => {
        for (const sample of [
          { role: roles[1], route: '/admin/GS-1022', target: 'final-link-input-GS-1022' },
          { role: roles[3], route: '/superadmin', target: 'admin-acc-name' },
        ]) {
          await startMock('normal');
          await login(sample.role);
          await navigate(sample.route);
          await ready(sample.route);
          await browser.send('Emulation.setDeviceMetricsOverride', {
            width: 360,
            height: 1000,
            deviceScaleFactor: 1,
            mobile: true,
          });
          let focus;
          for (let step = 0; step < 45; step++) {
            await browser.key('Tab');
            focus = await browser.read(
              `({ id: document.activeElement?.id, tag: document.activeElement?.tagName, outline: getComputedStyle(document.activeElement).outlineStyle, width: getComputedStyle(document.activeElement).outlineWidth })`,
            );
            if (focus.id === sample.target) break;
          }
          report.cases.push({
            kind: 'keyboard',
            role: sample.role.name,
            route: sample.route,
            focus,
          });
          assert.equal(focus.id, sample.target, 'Tab must reach the main form');
          assert.notEqual(focus.outline, 'none');
          assert.ok(parseFloat(focus.width) >= 2, 'Keyboard focus must have a visible outline');
        }
      });
      await context.test(
        'G10 cancellation removes the booking from its previous status filter in place',
        async () => {
          await startMock('normal');
          await login(roles[1]);
          await navigate('/admin/GS-1021?status=' + encodeURIComponent('Đã đặt lịch'));
          await ready('/admin/GS-1021');
          const origin = await browser.read('performance.timeOrigin');
          await browser.click('#cancel-reason-input-GS-1021');
          await browser.send('Input.insertText', {
            text: 'Khách hàng yêu cầu hủy buổi chụp dự phòng.',
          });
          await browser.click('.admin-cancel-card button[type="submit"]');
          await browser.wait('document.body.textContent.includes("Đã hủy booking GS-1021.")');
          const visibleIds = await browser.read(
            `[...document.querySelectorAll('.chat-conv-list a')].map(a => new URL(a.href).pathname.split('/').pop())`,
          );
          const response = await fetch(
            'http://127.0.0.1:3010/api/bookings?status=' + encodeURIComponent('Đã đặt lịch'),
            { headers: { Authorization: 'Bearer token-u-thao' } },
          );
          assert.equal(response.status, 200);
          const expectedIds = (await response.json()).bookings.map((item) => item.id).sort();
          report.cases.push({
            kind: 'cancel-filter',
            role: 'admin',
            route: '/admin/GS-1021',
            filter: 'Đã đặt lịch',
            visibleIds,
            expectedIds,
            pass: !visibleIds.includes('GS-1021'),
          });
          await capture('admin-cancel-filter', true);
          assert.equal(await browser.read('performance.timeOrigin'), origin);
          assert.deepEqual(
            visibleIds.sort(),
            expectedIds,
            'Cancelled booking must disappear from the previous status filter without F5',
          );
        },
      );
      assert.deepEqual(report.exceptions, []);
      assert.deepEqual(report.console, []);
      assert.deepEqual(browser.eventErrors, []);
    } finally {
      if (output)
        await writeFile(join(output, 'routes-states.json'), JSON.stringify(report, null, 2));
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
