// Native blocking avoids resuming intercepted requests after navigation cancels them.
// The legacy wildcard makes older Chrome versions fail closed if urlPatterns is unsupported.
export async function allowOnlyOrigin(browser, origin) {
  await browser.send('Network.setBlockedURLs', {
    urls: ['*'],
    urlPatterns: [
      { urlPattern: `${origin}/*`, block: false },
      { urlPattern: '*://*:*/*', block: true },
    ],
  });
  // Chrome's native URL blocking covers subresources, while documents need a guard.
  await browser.send('Fetch.enable', {
    patterns: [{ urlPattern: '*', resourceType: 'Document', requestStage: 'Request' }],
  });
  browser.on('Fetch.requestPaused', (event) =>
    event.request.url.startsWith(`${origin}/`) || event.request.url === 'about:blank'
      ? browser.send('Fetch.continueRequest', { requestId: event.requestId })
      : browser.send('Fetch.failRequest', {
          requestId: event.requestId,
          errorReason: 'BlockedByClient',
        }),
  );
}
