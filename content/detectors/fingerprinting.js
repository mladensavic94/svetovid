/**
 * Wraps browser APIs that are commonly used for fingerprinting.
 * Wraps only — never replaces. The original API is always called through.
 *
 * All detections are reported as "signals consistent with fingerprinting."
 * Pattern-scoring is deferred to v1.1.
 */

const BURST_WINDOW_MS = 500;
const BURST_THRESHOLD = 5;

function installFingerprintingDetectors(report) {
  wrapCanvas(report);
  wrapAudioContext(report);
  wrapWebGL(report);
  wrapNavigatorBurst(report);
  wrapWebRTC(report);
}

// --- Canvas ---
function wrapCanvas(report) {
  const proto = HTMLCanvasElement.prototype;

  const origToDataURL = proto.toDataURL;
  proto.toDataURL = function (...args) {
    report({ type: 'canvas_read', details: { method: 'toDataURL', args: [] } });
    return origToDataURL.apply(this, args);
  };

  const origGetContext = proto.getContext;
  proto.getContext = function (contextType, ...args) {
    const ctx = origGetContext.apply(this, [contextType, ...args]);
    if ((contextType === '2d') && ctx) {
      const origGetImageData = ctx.getImageData.bind(ctx);
      ctx.getImageData = function (...gdArgs) {
        report({ type: 'canvas_read', details: { method: 'getImageData', args: [] } });
        return origGetImageData(...gdArgs);
      };
    }
    return ctx;
  };
}

// --- AudioContext ---
function wrapAudioContext(report) {
  const OrigAudioContext = window.AudioContext || window.webkitAudioContext;
  if (!OrigAudioContext) return;

  const Wrapper = function (...args) {
    report({ type: 'audio_context', details: {} });
    return new OrigAudioContext(...args);
  };
  Wrapper.prototype = OrigAudioContext.prototype;

  if (window.AudioContext) window.AudioContext = Wrapper;
  if (window.webkitAudioContext) window.webkitAudioContext = Wrapper;
}

// --- WebGL vendor/renderer ---
function wrapWebGL(report) {
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (contextType, ...args) {
    const ctx = origGetContext.apply(this, [contextType, ...args]);
    if ((contextType === 'webgl' || contextType === 'webgl2') && ctx) {
      const origGetParam = ctx.getParameter.bind(ctx);
      ctx.getParameter = function (param) {
        const ext = ctx.getExtension('WEBGL_debug_renderer_info');
        if (ext && (param === ext.UNMASKED_VENDOR_WEBGL || param === ext.UNMASKED_RENDERER_WEBGL)) {
          report({ type: 'webgl_vendor', details: {} });
        }
        return origGetParam(param);
      };
    }
    return ctx;
  };
}

// --- Navigator property burst ---
function wrapNavigatorBurst(report) {
  const TRACKED_PROPS = [
    'userAgent', 'platform', 'languages', 'language', 'hardwareConcurrency',
    'deviceMemory', 'maxTouchPoints', 'doNotTrack', 'cookieEnabled', 'plugins',
  ];

  let accessCount = 0;
  let windowStart = Date.now();
  let reported = false;

  for (const prop of TRACKED_PROPS) {
    const descriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, prop);
    if (!descriptor || !descriptor.get) continue;

    const origGet = descriptor.get;
    Object.defineProperty(Navigator.prototype, prop, {
      get() {
        const now = Date.now();
        if (now - windowStart > BURST_WINDOW_MS) {
          accessCount = 0;
          windowStart = now;
          reported = false;
        }
        accessCount++;
        if (!reported && accessCount >= BURST_THRESHOLD) {
          reported = true;
          report({ type: 'navigator_burst', details: { count: accessCount } });
        }
        return origGet.call(this);
      },
      configurable: true,
    });
  }
}

// --- WebRTC local IP ---
function wrapWebRTC(report) {
  if (!window.RTCPeerConnection) return;

  const OrigRTC = window.RTCPeerConnection;
  window.RTCPeerConnection = function (...args) {
    const pc = new OrigRTC(...args);
    report({ type: 'webrtc_local_ip', details: {} });
    return pc;
  };
  window.RTCPeerConnection.prototype = OrigRTC.prototype;
}

module.exports = { installFingerprintingDetectors };
