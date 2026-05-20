const { getEtld1, classifyRequest } = require('../../content/detectors/tracking');

describe('getEtld1', () => {
  it('returns the domain as-is for a two-part hostname', () => {
    expect(getEtld1('example.com')).toBe('example.com');
  });

  it('extracts the last two parts from a subdomain', () => {
    expect(getEtld1('cdn.doubleclick.net')).toBe('doubleclick.net');
    expect(getEtld1('a.b.c.tracker.io')).toBe('tracker.io');
  });

  it('handles empty string', () => {
    expect(getEtld1('')).toBe('');
  });
});

describe('classifyRequest (without loaded data)', () => {
  it('returns null when tracker data is not loaded', () => {
    expect(classifyRequest('doubleclick.net', 'news.example.com')).toBeNull();
  });
});
