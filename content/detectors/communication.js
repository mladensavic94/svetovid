/**
 * Detects tracking pixels (1×1 images) and navigator.sendBeacon calls.
 */

function installCommunicationDetectors(report) {
  wrapSendBeacon(report);
  observeTrackingPixels(report);
}

// --- navigator.sendBeacon ---
function wrapSendBeacon(report) {
  if (!navigator.sendBeacon) return;

  const orig = navigator.sendBeacon.bind(navigator);
  navigator.sendBeacon = function (url, data) {
    report({
      type: 'beacon_send',
      details: { size: data ? String(data).length : 0 },
      sourceUrl: url,
    });
    return orig(url, data);
  };
}

// --- 1×1 tracking pixels ---
function observeTrackingPixels(report) {
  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeName === 'IMG') checkPixel(node, report);
        if (node.querySelectorAll) {
          for (const img of node.querySelectorAll('img')) {
            checkPixel(img, report);
          }
        }
      }
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Also check images that load after src is set dynamically
  const origDescriptor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (origDescriptor && origDescriptor.set) {
    const origSet = origDescriptor.set;
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      get: origDescriptor.get,
      set(value) {
        origSet.call(this, value);
        checkPixel(this, report, value);
      },
      configurable: true,
    });
  }
}

function checkPixel(img, report, srcOverride) {
  // Defer check until layout dimensions are known
  requestAnimationFrame(() => {
    const w = img.naturalWidth || img.width || img.getAttribute('width');
    const h = img.naturalHeight || img.height || img.getAttribute('height');
    if ((w == 1 && h == 1) || (w == 0 && h == 0)) {
      const src = srcOverride || img.src || img.getAttribute('src') || '';
      report({
        type: 'tracking_pixel',
        details: { width: w, height: h },
        sourceUrl: src,
      });
    }
  });
}

module.exports = { installCommunicationDetectors };
