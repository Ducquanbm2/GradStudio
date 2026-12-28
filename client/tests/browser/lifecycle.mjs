import { rm } from 'node:fs/promises';

const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Chrome can leave child processes writing to its profile after its launcher exits.
// Every test starts Chrome in its own process group so cleanup cannot affect a user's browser.
export async function closeTestResources({ browser, chrome, profile, previewServer, mockServer }) {
  const errors = [];
  try {
    browser?.close();
  } catch (error) {
    errors.push(error);
  }
  const signalChrome = (signal) => {
    if (!chrome?.pid) return;
    try {
      if (process.platform === 'win32') chrome.kill(signal);
      else process.kill(-chrome.pid, signal);
    } catch (error) {
      if (error.code !== 'ESRCH') errors.push(error);
    }
  };
  signalChrome('SIGTERM');
  for (
    let attempt = 0;
    attempt < 40 && chrome?.pid && chrome.exitCode === null && chrome.signalCode === null;
    attempt++
  ) {
    await pause(50);
  }
  signalChrome('SIGKILL');
  try {
    if (profile)
      await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch (error) {
    errors.push(error);
  }
  // Close servers even if profile cleanup fails, otherwise Node's test runner hangs.
  for (const server of [previewServer?.httpServer, mockServer]) {
    try {
      if (server?.listening) {
        server.closeAllConnections?.();
        await new Promise((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        );
      }
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length) throw new AggregateError(errors, 'Browser test cleanup failed');
}
