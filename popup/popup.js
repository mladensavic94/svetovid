const CATEGORY_LABELS = {
  fingerprinting: 'Fingerprinting signals',
  tracking: 'Third-party trackers',
  storage: 'Cookies & storage',
  session_replay: 'Session recording',
  communication: 'Tracking pixels & beacons',
};

const TYPE_LABELS = {
  canvas_read: 'Canvas read',
  audio_context: 'AudioContext created',
  webgl_vendor: 'WebGL hardware info read',
  navigator_burst: 'Browser properties burst',
  webrtc_local_ip: 'Local IP via WebRTC',
  font_enumeration: 'Font enumeration',
  tracker_request: 'Tracker request',
  cookie_set: 'Cookie written',
  cookie_third_party: 'Third-party cookie',
  localstorage_write: 'localStorage write',
  sessionstorage_write: 'sessionStorage write',
  session_replay: 'Session replay SDK',
  tracking_pixel: 'Tracking pixel',
  beacon_send: 'Beacon sent',
};

const DETAIL_LABELS = {
  sdk: 'SDK',
  key: 'Key',
  size: 'Size (chars)',
  name: 'Name',
  secure: 'Secure',
  sameSite: 'SameSite',
  expires: 'Expires',
  method: 'Method',
  count: 'Properties read',
  tracker_category: 'Category',
  width: 'Width',
  height: 'Height',
};

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  document.getElementById('page-domain').textContent = new URL(tab.url).hostname;

  const key = `tab:${tab.id}`;
  const result = await chrome.storage.session.get(key);
  const events = Object.values(result[key] || {});

  const explainers = await loadExplainers();

  if (events.length === 0) {
    document.getElementById('empty-state').classList.remove('hidden');
    return;
  }

  const byCategory = groupBy(events, e => e.category);
  const container = document.getElementById('categories');

  for (const [category, label] of Object.entries(CATEGORY_LABELS)) {
    const categoryEvents = byCategory[category];
    if (!categoryEvents || categoryEvents.length === 0) continue;
    container.appendChild(buildCategorySection(category, label, categoryEvents, explainers[category]));
  }
}

function buildCategorySection(category, label, events, explainer) {
  const section = document.createElement('div');
  section.className = 'category-section';

  const header = document.createElement('button');
  header.className = 'category-header';
  header.setAttribute('aria-expanded', 'false');
  header.innerHTML = `
    <span class="chevron" aria-hidden="true">▶</span>
    <span>${label}</span>
    <span class="category-count">${events.length}</span>
  `;

  const body = document.createElement('div');
  body.className = 'category-body';

  if (explainer) {
    const exp = document.createElement('div');
    exp.className = 'explainer';
    exp.textContent = explainer.summary;
    if (explainer.link) {
      const a = document.createElement('a');
      a.href = explainer.link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = ' Learn more';
      exp.appendChild(a);
    }
    body.appendChild(exp);
  }

  const list = document.createElement('ul');
  list.className = 'event-list';
  for (const event of events) list.appendChild(buildEventItem(event));
  body.appendChild(list);

  header.addEventListener('click', () => {
    const expanded = header.getAttribute('aria-expanded') === 'true';
    header.setAttribute('aria-expanded', String(!expanded));
    body.classList.toggle('open', !expanded);
  });

  section.appendChild(header);
  section.appendChild(body);
  return section;
}

function buildEventItem(event) {
  const li = document.createElement('li');
  li.className = 'event-item';

  const details = buildDetailsRows(event);
  const hasDetails = details.length > 0;

  const summaryRow = document.createElement('div');
  summaryRow.className = 'event-summary' + (hasDetails ? ' expandable' : '');
  summaryRow.setAttribute('role', hasDetails ? 'button' : 'presentation');
  if (hasDetails) summaryRow.setAttribute('aria-expanded', 'false');

  summaryRow.innerHTML = `
    <span class="severity-dot ${event.severity}" aria-hidden="true"></span>
    <span class="event-label">${TYPE_LABELS[event.type] || event.type}${event.source_domain ? `<div class="event-domain">${event.source_domain}</div>` : ''}</span>
    <span class="event-meta">
      <span class="event-count">×${event.count}</span>
      ${hasDetails ? '<span class="item-chevron" aria-hidden="true">▶</span>' : ''}
    </span>
  `;

  li.appendChild(summaryRow);

  if (hasDetails) {
    const detailPanel = document.createElement('dl');
    detailPanel.className = 'event-details';
    for (const [k, v] of details) {
      detailPanel.innerHTML += `<dt>${k}</dt><dd>${v}</dd>`;
    }
    li.appendChild(detailPanel);

    summaryRow.addEventListener('click', () => {
      const expanded = summaryRow.getAttribute('aria-expanded') === 'true';
      summaryRow.setAttribute('aria-expanded', String(!expanded));
      detailPanel.classList.toggle('open', !expanded);
    });
  }

  return li;
}

function buildDetailsRows(event) {
  const rows = [];
  const d = event.details || {};

  for (const [k, v] of Object.entries(d)) {
    if (v === null || v === undefined || v === '') continue;
    const label = DETAIL_LABELS[k] || k;
    rows.push([label, String(v)]);
  }

  if (event.source_owner) rows.push(['Owner', event.source_owner]);
  if (event.first_seen) rows.push(['First seen', new Date(event.first_seen).toLocaleTimeString()]);

  return rows;
}

function groupBy(arr, fn) {
  return arr.reduce((acc, item) => {
    const key = fn(item);
    (acc[key] = acc[key] || []).push(item);
    return acc;
  }, {});
}

async function loadExplainers() {
  try {
    const resp = await fetch(chrome.runtime.getURL('explainers/en.json'));
    return await resp.json();
  } catch {
    return {};
  }
}

init();
