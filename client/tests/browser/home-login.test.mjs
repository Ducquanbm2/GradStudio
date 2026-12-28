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
import { getDefaultRouteForRole } from '../../src/utils/authRouting.js';

const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
const baseUrl = 'http://127.0.0.1:4176';
const customerHome = getDefaultRouteForRole('customer');
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

test(
  'G1 Home catalogue and G2 Login work across available modes and roles',
  { timeout: 60000 },
  async (context) => {
    let app;
    let previewServer;
    let chrome;
    let browser;
    let profile;
    const exceptions = [];
    let catalogueRequests = 0;
    let loginRequests = 0;

    const stopMock = async () => {
      if (!app?.server.listening) return;
      const server = app.server;
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      app = null;
    };

    const startMock = async (mode) => {
      await stopMock();
      app = createMockServer({ mode, log: () => {} });
      await new Promise((resolve, reject) => {
        app.server.once('error', reject);
        app.server.listen(3001, '127.0.0.1', resolve);
      });
    };

    const setViewport = async (width) => {
      await browser.send('Emulation.setDeviceMetricsOverride', {
        width,
        height: 1000,
        deviceScaleFactor: 1,
        mobile: width < 600,
      });
      await pause(40);
    };

    const geometry = () =>
      browser.read(`(() => ({
    path: location.pathname,
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    h1: document.querySelectorAll('main h1').length,
    main: document.querySelectorAll('main').length,
    title: document.querySelector('main h1')?.textContent || null,
    controls: [...document.querySelectorAll('main button, main a[href]')].map(node => ({
      text: node.textContent.trim() || node.getAttribute('aria-label') || node.title || node.tagName,
      height: Math.round(node.getBoundingClientRect().height),
    })),
  }))()`);

    try {
      await startMock('normal');
      previewServer = await preview({
        root: join(projectRoot, 'client'),
        configFile: join(projectRoot, 'client/vite.config.js'),
        logLevel: 'silent',
        preview: { host: '127.0.0.1', port: 4176, strictPort: true },
      });
      profile = await mkdtemp(join(tmpdir(), 'gradstudio-home-login-'));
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
        const url = new URL(event.request.url);
        if (url.pathname === '/api/catalogue' && event.request.method === 'GET')
          catalogueRequests++;
        if (url.pathname === '/api/auth/login' && event.request.method === 'POST') loginRequests++;
      });
      await browser.send('Fetch.enable', {
        patterns: [{ urlPattern: '*', requestStage: 'Request' }],
      });
      browser.on('Fetch.requestPaused', (event) =>
        event.request.url.startsWith(`${baseUrl}/`) || event.request.url === 'about:blank'
          ? browser.send('Fetch.continueRequest', { requestId: event.requestId })
          : browser.send('Fetch.failRequest', {
              requestId: event.requestId,
              errorReason: 'BlockedByClient',
            }),
      );

      await browser.send('Page.navigate', { url: `${baseUrl}/` });
      await browser.wait('Boolean(document.querySelector(".service-card"))');
      await browser.read(
        'document.querySelectorAll(".home-photo-card img").forEach(image => { image.loading = "eager"; image.scrollIntoView({ block: "center" }); })',
      );
      await browser.wait(
        '[...document.querySelectorAll(".home-photo-card img")].every(image => image.complete && image.naturalWidth > 0)',
      );
      await context.test('G1 is public and renders catalogue data from the API', async () => {
        const result = await browser.read(`({
        services: document.querySelectorAll('.service-card').length,
        packages: document.querySelectorAll('.home-package-card').length,
        extras: document.querySelectorAll('.home-extra-card').length,
        reviews: document.querySelectorAll('.home-review-card').length,
        photos: document.querySelectorAll('.home-photo-card img').length,
        loadedPhotos: [...document.querySelectorAll('.home-photo-card img')].filter(image => image.complete && image.naturalWidth > 0).length,
        authenticated: Boolean(document.querySelector('.role-label')),
      })`);
        assert.ok(result.services > 0);
        assert.ok(result.packages > 0);
        assert.ok(result.extras > 0);
        assert.ok(result.reviews > 0);
        assert.ok(result.photos > 0);
        assert.equal(result.loadedPhotos, result.photos);
        assert.equal(result.authenticated, false);
        assert.equal(catalogueRequests, 1, 'Home should issue one catalogue request');
      });

      await context.test(
        'G1 keeps one main and one h1 with no horizontal overflow at 360/768/1280px',
        async () => {
          for (const width of [360, 768, 1280]) {
            await setViewport(width);
            const result = await geometry();
            assert.equal(result.width, width);
            assert.ok(
              result.scrollWidth <= width,
              `Home overflow at ${width}px: ${result.scrollWidth}`,
            );
            assert.equal(result.h1, 1, `Home h1 count at ${width}px`);
            assert.equal(result.main, 1, `Home main count at ${width}px`);
            for (const control of result.controls)
              assert.ok(control.height >= 44, `${control.text} is under 44px at ${width}px`);
          }
        },
      );

      await context.test(
        'G1 empty mode shows explicit empty states for API collections',
        async () => {
          await startMock('empty');
          await browser.send('Page.reload');
          await browser.wait(
            'document.body.innerText.includes("Hiện chưa có nhóm dịch vụ nào được mở.")',
          );
          const text = await browser.read('document.querySelector("main").innerText');
          assert.match(text, /Hiện chưa có nhóm dịch vụ nào được mở/);
          assert.match(text, /Hiện chưa có gói chụp nào được công bố/);
          assert.match(text, /Hiện chưa có dịch vụ bổ sung nào/);
          assert.match(text, /Hiện chưa có ảnh mẫu để hiển thị/);
          assert.match(text, /Chưa có đánh giá nào từ khách hàng/);
        },
      );

      await context.test(
        'G1 error mode offers Retry and recovers in place after the mock returns to normal',
        async () => {
          await startMock('error');
          await browser.send('Page.reload');
          await browser.wait(
            'document.body.innerText.includes("Mock đang mô phỏng lỗi hệ thống.")',
          );
          const timeOrigin = await browser.read('performance.timeOrigin');
          const beforeRetry = catalogueRequests;
          await startMock('normal');
          await browser.click('main [role="alert"] button');
          await browser.wait('Boolean(document.querySelector(".service-card"))');
          assert.equal(
            await browser.read('performance.timeOrigin'),
            timeOrigin,
            'Retry must not reload the document',
          );
          assert.equal(catalogueRequests, beforeRetry + 1, 'Retry should issue one request');
        },
      );

      await context.test('G1 slow mode shows loading and sends one catalogue request', async () => {
        await startMock('slow');
        const before = catalogueRequests;
        await browser.send('Page.reload');
        await browser.wait('document.body.innerText.includes("Đang tải danh mục dịch vụ")');
        assert.equal(catalogueRequests, before + 1);
        await browser.wait('Boolean(document.querySelector(".service-card"))', 10000);
        assert.equal(catalogueRequests, before + 1, 'Slow loading must not duplicate the request');
      });

      await context.test(
        'G2 protected direct URL returns to the requested route after login',
        async () => {
          await startMock('normal');
          await browser.send('Page.navigate', { url: `${baseUrl}/staff?source=home#jobs` });
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          await browser.click('#login-email');
          await browser.send('Input.insertText', { text: 'linh@gradstudio.test' });
          await browser.click('#login-password');
          await browser.send('Input.insertText', { text: 'wrong-password' });
          await browser.click('button[type="submit"]');
          await browser.wait('Boolean(document.querySelector("[role=alert]"))');
          assert.equal(await browser.read('location.pathname'), '/login');
          assert.ok(
            await browser.read(
              'document.querySelector("[role=alert]").textContent.trim().length > 0',
            ),
          );

          await browser.click('.demo-account-item:nth-child(4) button');
          await browser.click('button[type="submit"]');
          await browser.wait('Boolean(document.querySelector("[data-job-id]"))');
          assert.equal(
            await browser.read('location.pathname + location.search + location.hash'),
            '/staff?source=home#jobs',
          );
        },
      );

      await context.test(
        'G2 next account after logout uses its own home, not the previous protected route',
        async () => {
          await browser.click('header button');
          await browser.wait(
            'location.pathname === "/login" && Boolean(document.querySelector("#login-email"))',
          );
          await browser.click('.demo-account-item:nth-child(1) button');
          await browser.click('button[type="submit"]');
          await browser.wait(
            'location.pathname !== "/login" || Boolean(document.querySelector("[role=alert]"))',
          );
          const afterLogoutLogin = await browser.read(`({
        path: location.pathname,
        role: document.querySelector('header .role-label')?.textContent.trim() || null,
        alert: document.querySelector('main [role=alert]')?.textContent.trim() || null,
      })`);
          await browser.click('header button');
          await browser.wait(
            'location.pathname === "/login" && Boolean(document.querySelector("#login-email"))',
          );
          assert.ok(
            ['/review', '/my-bookings'].includes(customerHome),
            'Customer home must remain in the customer area',
          );
          assert.equal(afterLogoutLogin.alert, null);
          assert.equal(
            afterLogoutLogin.path,
            customerHome,
            `Customer login after logout should open its own home: ${JSON.stringify(afterLogoutLogin)}`,
          );
        },
      );

      await context.test(
        'G2 successful demo login routes each role to its default home',
        async () => {
          const cases = [
            { row: 1, path: customerHome },
            { row: 2, path: '/advice' },
            { row: 3, path: '/staff' },
            { row: 5, path: '/superadmin' },
          ];
          // Start each role check from a fresh login page so one session cannot leak into another.
          await browser.send('Page.navigate', { url: `${baseUrl}/login?qa=role-matrix` });
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          for (const { row, path } of cases) {
            await browser.click(`.demo-account-item:nth-child(${row}) button`);
            await browser.click('button[type="submit"]');
            await browser.wait(
              'location.pathname !== "/login" || Boolean(document.querySelector("[role=alert]"))',
            );
            const result = await browser.read(
              `({ path: location.pathname, role: document.querySelector("header .role-label")?.textContent.trim() || null, alert: document.querySelector("[role=alert]")?.textContent.trim() || null })`,
            );
            assert.equal(
              result.path,
              path,
              `Default route for account row ${row}: ${JSON.stringify(result)}`,
            );
            assert.equal(
              await browser.read(
                'document.querySelector("header .role-label")?.textContent.trim().length > 0',
              ),
              true,
            );
            await browser.click('header button');
            await browser.wait(
              'location.pathname === "/login" && Boolean(document.querySelector("#login-email"))',
            );
            await browser.send('Page.navigate', { url: `${baseUrl}/login?qa=role-${row}` });
            await browser.wait('Boolean(document.querySelector("#login-email"))');
          }
        },
      );

      await context.test(
        'G2 slow login disables submit and sends only one login request',
        async () => {
          await startMock('slow');
          await browser.send('Page.navigate', { url: `${baseUrl}/login?qa=slow-login` });
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          await browser.click('.demo-account-item:nth-child(1) button');
          const before = loginRequests;
          await browser.click('button[type="submit"]');
          await browser.wait('document.querySelector("button[type=submit]").disabled');
          await browser.click('button[type="submit"]');
          assert.equal(loginRequests, before + 1);
          await browser.wait(`location.pathname === ${JSON.stringify(customerHome)}`, 10000);
          assert.equal(loginRequests, before + 1);
        },
      );

      await context.test(
        'G2 Login has one main/h1 and no horizontal overflow at 360/768/1280px',
        async () => {
          await browser.click('header button');
          await browser.wait(
            'location.pathname === "/login" && Boolean(document.querySelector("#login-email"))',
          );
          await browser.send('Page.navigate', { url: `${baseUrl}/login?qa=layout` });
          await browser.wait('Boolean(document.querySelector("#login-email"))');
          for (const width of [360, 768, 1280]) {
            await setViewport(width);
            const result = await geometry();
            assert.equal(result.width, width);
            assert.ok(
              result.scrollWidth <= width,
              `Login overflow at ${width}px: ${result.scrollWidth}`,
            );
            assert.equal(result.h1, 1, `Login h1 count at ${width}px`);
            assert.equal(result.main, 1, `Login main count at ${width}px`);
            for (const control of result.controls)
              assert.ok(control.height >= 44, `${control.text} is under 44px at ${width}px`);
          }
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
