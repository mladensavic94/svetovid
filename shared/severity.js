/**
 * Central severity config — the only place that maps event type → severity level.
 * Detectors must never hardcode severity; they look it up here.
 */
const SEVERITY_MAP = {
  // Fingerprinting signals
  canvas_read:         'medium',
  canvas_write:        'low',
  audio_context:       'medium',
  webgl_vendor:        'high',
  navigator_burst:     'medium',
  webrtc_local_ip:     'high',
  font_enumeration:    'medium',

  // Third-party tracking
  tracker_request:     'medium',

  // Storage
  cookie_set:          'low',
  cookie_third_party:  'medium',
  localstorage_write:  'low',
  sessionstorage_write:'low',

  // Session replay
  session_replay:      'high',

  // Communication
  tracking_pixel:      'low',
  beacon_send:         'low',
};

function getSeverity(type) {
  return SEVERITY_MAP[type] || 'info';
}

module.exports = { SEVERITY_MAP, getSeverity };
