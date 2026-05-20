/**
 * Detects session replay SDKs by domain and script signature.
 * Detection is based on known script sources and global SDK fingerprints.
 *
 * Covered: FullStory, Hotjar, LogRocket, Mouseflow, Smartlook.
 */

const REPLAY_SIGNATURES = [
  {
    name: 'FullStory',
    domains: ['fullstory.com', 'edge.fullstory.com'],
    globals: ['FS', '_fs_namespace'],
  },
  {
    name: 'Hotjar',
    domains: ['static.hotjar.com', 'script.hotjar.com'],
    globals: ['hj', '_hjSettings'],
  },
  {
    name: 'LogRocket',
    domains: ['cdn.logrocket.com', 'cdn.logrocket.io'],
    globals: ['LogRocket', '__LogRocket__'],
  },
  {
    name: 'Mouseflow',
    domains: ['cdn.mouseflow.com'],
    globals: ['mouseflow', '_mfq'],
  },
  {
    name: 'Smartlook',
    domains: ['web-sdk.smartlook.com', 'rec.smartlook.com'],
    globals: ['smartlook', 'SL'],
  },
];

function installReplayDetectors(report) {
  observeReplayScripts(report);
  pollReplayGlobals(report);
}

function observeReplayScripts(report) {
  const seen = new Set();

  const check = node => {
    if (node.nodeName !== 'SCRIPT') return;
    const src = node.src || node.getAttribute('src') || '';
    if (!src || seen.has(src)) return;

    for (const sdk of REPLAY_SIGNATURES) {
      if (sdk.domains.some(d => src.includes(d))) {
        seen.add(src);
        report({
          type: 'session_replay',
          details: { sdk: sdk.name },
          sourceUrl: src,
        });
        break;
      }
    }
  };

  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        check(node);
        if (node.querySelectorAll) {
          for (const s of node.querySelectorAll('script[src]')) check(s);
        }
      }
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Catch scripts already present at document_start (rare but possible)
  for (const s of document.querySelectorAll('script[src]')) check(s);
}

// Secondary check: some SDKs inline-initialize and only expose globals later
function pollReplayGlobals(report) {
  const seen = new Set();
  const MAX_POLLS = 20;
  let polls = 0;

  const interval = setInterval(() => {
    polls++;
    for (const sdk of REPLAY_SIGNATURES) {
      if (seen.has(sdk.name)) continue;
      if (sdk.globals.some(g => g in window)) {
        seen.add(sdk.name);
        report({ type: 'session_replay', details: { sdk: sdk.name, detected_via: 'global' }, sourceUrl: '' });
      }
    }
    if (polls >= MAX_POLLS || seen.size === REPLAY_SIGNATURES.length) clearInterval(interval);
  }, 500);
}

module.exports = { installReplayDetectors };
