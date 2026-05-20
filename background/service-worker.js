/**
 * MV3 service worker — the central event hub.
 *
 * Responsibilities:
 *  - Receive detection messages from content scripts
 *  - Classify third-party requests via webRequest + Tracker Radar
 *  - Upsert events into chrome.storage.session keyed by tab
 *  - Update the badge count on the extension icon
 */

import { createEvent, mergeEvent } from '../shared/schema.js';
import { sanitize } from '../shared/sanitize.js';
import { loadTrackerData, classifyRequest } from '../content/detectors/tracking.js';

const BASE_URL = chrome.runtime.getURL('');

// Load tracker data once at startup
loadTrackerData(BASE_URL).catch(() => {
  // Non-fatal: tracker classification will return null for all requests
});

// --- Message handler (detections from content scripts) ---
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action !== 'detection') return;
  const tabId = sender.tab?.id;
  if (!tabId) return;

  handleDetection(message.payload, tabId);
  sendResponse({ ok: true });
});

async function handleDetection({ type, details, source_url, page_domain }, tabId) {
  const sourceDomain = sanitize(source_url);
  const firstParty = sourceDomain === page_domain || sourceDomain === '';

  const CATEGORY_MAP = {
    canvas_read: 'fingerprinting',
    canvas_write: 'fingerprinting',
    audio_context: 'fingerprinting',
    webgl_vendor: 'fingerprinting',
    navigator_burst: 'fingerprinting',
    webrtc_local_ip: 'fingerprinting',
    font_enumeration: 'fingerprinting',
    cookie_set: 'storage',
    cookie_third_party: 'storage',
    localstorage_write: 'storage',
    sessionstorage_write: 'storage',
    session_replay: 'session_replay',
    tracking_pixel: 'communication',
    beacon_send: 'communication',
    tracker_request: 'tracking',
  };

  const event = createEvent({
    type,
    category: CATEGORY_MAP[type] || 'tracking',
    sourceDomain,
    sourceOwner: null,
    pageDomain: page_domain,
    tabId,
    firstParty,
    details,
  });

  await upsertEvent(tabId, event);
  await refreshBadge(tabId);
}

// --- webRequest: third-party tracker detection ---
chrome.webRequest.onBeforeRequest.addListener(
  async details => {
    const tabId = details.tabId;
    if (tabId < 0) return;

    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (!tab?.url) return;

    const pageHostname = sanitize(tab.url);
    const requestHostname = sanitize(details.url);
    const match = classifyRequest(requestHostname, pageHostname);
    if (!match) return;

    const event = createEvent({
      type: 'tracker_request',
      category: 'tracking',
      sourceDomain: requestHostname,
      sourceOwner: match.owner,
      pageDomain: pageHostname,
      tabId,
      firstParty: false,
      details: { tracker_category: match.category },
    });

    await upsertEvent(tabId, event);
    await refreshBadge(tabId);
  },
  { urls: ['<all_urls>'] }
);

// --- Storage helpers ---
async function upsertEvent(tabId, event) {
  const key = `tab:${tabId}`;
  const result = await chrome.storage.session.get(key);
  const events = result[key] || {};

  if (events[event.id]) {
    events[event.id] = mergeEvent(events[event.id]);
  } else {
    events[event.id] = event;
  }

  await chrome.storage.session.set({ [key]: events });
}

// --- Badge ---
async function refreshBadge(tabId) {
  const key = `tab:${tabId}`;
  const result = await chrome.storage.session.get(key);
  const events = result[key] || {};
  const count = Object.keys(events).length;

  await chrome.action.setBadgeText({ text: count > 0 ? String(count) : '', tabId });
  await chrome.action.setBadgeBackgroundColor({ color: '#5B5EA6', tabId });
}

// Clear session data when a tab is closed
chrome.tabs.onRemoved.addListener(tabId => {
  chrome.storage.session.remove(`tab:${tabId}`);
});

// Reset badge when navigating to a new page
chrome.webNavigation.onCommitted.addListener(({ tabId, frameId }) => {
  if (frameId !== 0) return;
  chrome.storage.session.remove(`tab:${tabId}`);
  chrome.action.setBadgeText({ text: '', tabId });
});
