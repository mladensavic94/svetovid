const { getSeverity } = require('./severity');
const { sanitize } = require('./sanitize');

/**
 * Creates a new detection event with all required fields.
 * Use this factory in every detector to guarantee schema compliance.
 */
function createEvent({ type, category, sourceDomain, sourceOwner = null, pageDomain, tabId, firstParty, details = {}, samples = [] }) {
  const now = Date.now();
  const id = buildId(type, sanitize(sourceDomain), sanitize(pageDomain), tabId);

  return {
    id,
    type,
    category,
    severity: getSeverity(type),
    source_domain: sanitize(sourceDomain),
    source_owner: sourceOwner,
    page_domain: sanitize(pageDomain),
    tab_id: tabId,
    first_party: firstParty,
    first_seen: now,
    last_seen: now,
    count: 1,
    details,
    samples: samples.slice(0, 5),
  };
}

/**
 * Merges a new observation into an existing event (upsert path).
 * Updates last_seen, increments count, appends sample up to cap.
 */
function mergeEvent(existing, sample = null) {
  return {
    ...existing,
    last_seen: Date.now(),
    count: existing.count + 1,
    samples: sample
      ? [...existing.samples, sample].slice(-5)
      : existing.samples,
  };
}

/**
 * Deterministic ID so repeated detections of the same signal on the same
 * tab upsert rather than create duplicate records.
 */
function buildId(type, sourceDomain, pageDomain, tabId) {
  return `${tabId}:${pageDomain}:${sourceDomain}:${type}`;
}

module.exports = { createEvent, mergeEvent, buildId };
