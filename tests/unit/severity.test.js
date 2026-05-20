const { getSeverity, SEVERITY_MAP } = require('../../shared/severity');

describe('getSeverity', () => {
  it('returns correct severity for known types', () => {
    expect(getSeverity('webgl_vendor')).toBe('high');
    expect(getSeverity('session_replay')).toBe('high');
    expect(getSeverity('webrtc_local_ip')).toBe('high');
    expect(getSeverity('canvas_read')).toBe('medium');
    expect(getSeverity('cookie_set')).toBe('low');
    expect(getSeverity('tracking_pixel')).toBe('low');
  });

  it('returns info for unknown types', () => {
    expect(getSeverity('unknown_type')).toBe('info');
    expect(getSeverity('')).toBe('info');
  });

  it('every value in SEVERITY_MAP is a valid level', () => {
    const valid = new Set(['info', 'low', 'medium', 'high']);
    for (const [type, level] of Object.entries(SEVERITY_MAP)) {
      expect(valid.has(level)).toBe(true, `${type} has invalid severity: ${level}`);
    }
  });
});
