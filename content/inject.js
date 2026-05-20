/**
 * Isolated-world content script — the bridge.
 *
 * 1. Injects main-world.js into the page's JS context so detectors can
 *    actually wrap native APIs (isolated world wraps are invisible to page code).
 * 2. Listens for postMessage events from the main-world detectors and
 *    forwards them to the service worker via chrome.runtime.sendMessage.
 */

const script = document.createElement('script');
script.src = chrome.runtime.getURL('content/main-world.js');
script.onload = () => script.remove();
(document.head || document.documentElement).appendChild(script);

window.addEventListener('message', event => {
  if (event.source !== window) return;
  if (!event.data || event.data.source !== 'dcv-detector') return;

  const { type, details, sourceUrl } = event.data;
  chrome.runtime.sendMessage({
    action: 'detection',
    payload: {
      type,
      details,
      source_url: sourceUrl,
      page_domain: location.hostname,
    },
  });
});
