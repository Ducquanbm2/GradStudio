import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DevTools } from './devtools.mjs';
import { closeTestResources } from './lifecycle.mjs';
import { allowOnlyOrigin } from './network-boundary.mjs';

test(
  'QA network boundary allows the app origin and blocks another origin before delivery',
  { timeout: 15000 },
  async () => {
    let allowedRequests = 0,
      deniedRequests = 0,
      chrome,
      profile,
      browser,
      deniedOrigin;
    const allowed = createServer((_request, response) => {
      allowedRequests++;
      response.end(
        `<!doctype html><title>QA</title><h1>Allowed</h1><img src="${deniedOrigin}/image.png" alt="Blocked probe">`,
      );
    });
    const denied = createServer((_request, response) => {
      deniedRequests++;
      response.end('Must not be reached');
    });
    try {
      for (const server of [allowed, denied])
        await new Promise((resolve, reject) => {
          server.once('error', reject);
          server.listen(0, '127.0.0.1', resolve);
        });
      const origin = `http://127.0.0.1:${allowed.address().port}`;
      deniedOrigin = `http://127.0.0.1:${denied.address().port}`;
      profile = await mkdtemp(join(tmpdir(), 'gradstudio-boundary-'));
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
      for (let attempt = 0; attempt < 100; attempt++) {
        try {
          port = Number(
            (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0],
          );
          break;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }
      assert.ok(port);
      const tab = await (
        await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })
      ).json();
      browser = await DevTools.connect(tab.webSocketDebuggerUrl);
      for (const method of ['Page.enable', 'Runtime.enable', 'Network.enable'])
        await browser.send(method);
      await allowOnlyOrigin(browser, origin);
      const blocked = [];
      browser.on('Network.loadingFailed', (event) => blocked.push(event.blockedReason));
      await browser.send('Page.navigate', { url: `${origin}/allowed` });
      await browser.wait('document.querySelector("h1")?.textContent === "Allowed"');
      assert.ok(allowedRequests >= 1);
      for (let step = 0; step < 100 && !blocked.includes('inspector'); step++)
        await new Promise((resolve) => setTimeout(resolve, 25));
      assert.ok(blocked.includes('inspector'), 'Native filtering must block the image subresource');
      assert.equal(deniedRequests, 0);
      const result = await browser.send('Page.navigate', { url: `${deniedOrigin}/blocked` });
      assert.match(result.errorText, /ERR_BLOCKED_BY_CLIENT/);
      assert.ok(blocked.includes('inspector'));
      assert.equal(deniedRequests, 0, 'The denied server must not receive the request');
      assert.deepEqual(browser.eventErrors, []);
    } finally {
      try {
        await closeTestResources({ browser, chrome, profile, mockServer: allowed });
      } finally {
        denied.closeAllConnections();
        await new Promise((resolve) => denied.close(resolve));
      }
    }
  },
);
