const { createEvent, mergeEvent, buildId } = require('../../shared/schema');

describe('createEvent', () => {
  const base = {
    type: 'canvas_read',
    category: 'fingerprinting',
    sourceDomain: 'https://tracker.example.com/script.js',
    pageDomain: 'https://news.example.org/',
    tabId: 42,
    firstParty: false,
  };

  it('produces a complete event with all required fields', () => {
    const evt = createEvent(base);
    expect(evt.id).toBeDefined();
    expect(evt.type).toBe('canvas_read');
    expect(evt.category).toBe('fingerprinting');
    expect(evt.severity).toBe('medium');
    expect(evt.source_domain).toBe('tracker.example.com');
    expect(evt.page_domain).toBe('news.example.org');
    expect(evt.tab_id).toBe(42);
    expect(evt.first_party).toBe(false);
    expect(evt.count).toBe(1);
    expect(Array.isArray(evt.samples)).toBe(true);
  });

  it('caps samples at 5', () => {
    const evt = createEvent({ ...base, samples: [1, 2, 3, 4, 5, 6, 7] });
    expect(evt.samples).toHaveLength(5);
  });

  it('sanitizes source and page domains', () => {
    const evt = createEvent({ ...base, sourceDomain: 'https://a.com/path?x=1', pageDomain: 'https://b.org/' });
    expect(evt.source_domain).toBe('a.com');
    expect(evt.page_domain).toBe('b.org');
  });
});

describe('mergeEvent', () => {
  it('increments count and updates last_seen', () => {
    const evt = createEvent({
      type: 'canvas_read', category: 'fingerprinting',
      sourceDomain: 'https://a.com', pageDomain: 'https://b.com',
      tabId: 1, firstParty: false,
    });
    const before = evt.last_seen;
    const merged = mergeEvent(evt);
    expect(merged.count).toBe(2);
    expect(merged.last_seen).toBeGreaterThanOrEqual(before);
  });

  it('appends a sample and caps at 5', () => {
    let evt = createEvent({
      type: 'canvas_read', category: 'fingerprinting',
      sourceDomain: 'https://a.com', pageDomain: 'https://b.com',
      tabId: 1, firstParty: false, samples: [1, 2, 3, 4, 5],
    });
    evt = mergeEvent(evt, 6);
    expect(evt.samples).toHaveLength(5);
    expect(evt.samples[evt.samples.length - 1]).toBe(6);
  });
});

describe('buildId', () => {
  it('produces a deterministic string', () => {
    expect(buildId('canvas_read', 'a.com', 'b.org', 1)).toBe('1:b.org:a.com:canvas_read');
  });
});
