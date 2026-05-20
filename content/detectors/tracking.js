/**
 * Detects third-party tracker requests by matching against a bundled
 * DuckDuckGo Tracker Radar snapshot (loaded from data/tracker-radar/).
 *
 * This detector runs in the background service worker via webRequest,
 * not in the content script — see background/service-worker.js.
 * This file exports the lookup helpers used by the service worker.
 */

let trackerData = null;

/**
 * Load the bundled tracker-radar summary into memory.
 * Call once at service worker startup.
 */
async function loadTrackerData(baseUrl) {
  const url = `${baseUrl}data/tracker-radar/summary.json`;
  const resp = await fetch(url);
  trackerData = await resp.json();
}

/**
 * Returns tracker info for a given request hostname, or null if not a known tracker.
 * Uses eTLD+1 matching against the DuckDuckGo Tracker Radar dataset.
 */
function classifyRequest(requestHostname, pageHostname) {
  if (!trackerData) return null;

  const requestEtld1 = getEtld1(requestHostname);
  const pageEtld1 = getEtld1(pageHostname);

  // First-party — not a third-party tracker
  if (requestEtld1 === pageEtld1) return null;

  const entry = trackerData[requestEtld1];
  if (!entry) return null;

  return {
    domain: requestEtld1,
    owner: entry.owner || null,
    category: entry.category || 'unknown',
  };
}

/**
 * Naive eTLD+1 extractor for the common case.
 * Handles foo.bar.example.com → example.com but not public suffix edge cases.
 * Good enough for tracker matching; does not need to be RFC-perfect.
 */
function getEtld1(hostname) {
  if (!hostname) return '';
  const parts = hostname.split('.');
  if (parts.length <= 2) return hostname;
  return parts.slice(-2).join('.');
}

module.exports = { loadTrackerData, classifyRequest, getEtld1 };
