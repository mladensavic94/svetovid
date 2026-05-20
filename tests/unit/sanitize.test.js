const { sanitize } = require('../../shared/sanitize');

describe('sanitize', () => {
  it('extracts hostname from a full URL', () => {
    expect(sanitize('https://example.com/path?q=1#frag')).toBe('example.com');
  });

  it('handles subdomains', () => {
    expect(sanitize('https://cdn.tracker.net/script.js')).toBe('cdn.tracker.net');
  });

  it('returns empty string for an invalid URL', () => {
    expect(sanitize('not-a-url')).toBe('');
  });

  it('returns empty string for null', () => {
    expect(sanitize(null)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(sanitize('')).toBe('');
  });

  it('strips path and query', () => {
    expect(sanitize('https://track.example.com/pixel?uid=abc&ref=xyz')).toBe('track.example.com');
  });
});
