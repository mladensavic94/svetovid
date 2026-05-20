# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

A Chrome MV3 browser extension that passively detects and explains data-collection techniques to non-technical users. **Detection only — no blocking, no spoofing.** All data stays local; no remote calls of any kind.

The full product spec lives in `DESCRIPTION.md`. Read it before touching detection logic, copy, or schema.

---

## Development commands

Once scaffolded, the typical workflow will be:

```bash
npm install          # install deps
npm run build        # production build (webpack/esbuild)
npm run dev          # watch mode
npm test             # unit + integration tests
npm run lint         # eslint
```

Load the unpacked extension in Chrome: `chrome://extensions` → "Load unpacked" → point at the `dist/` folder.

> These commands don't exist yet — update this section as the build system is wired up.

---

## Architecture

### Component layout (planned)

```
manifest.json              # MV3 manifest
background/
  service-worker.js        # MV3 service worker; receives events from content scripts
content/
  inject.js                # Injected at document_start; wraps browser APIs
  detectors/               # One file per detection domain
    fingerprinting.js      # Canvas, AudioContext, WebGL, navigator bursts, WebRTC
    tracking.js            # Third-party requests via Tracker Radar lookup
    storage.js             # Cookies, localStorage, sessionStorage
    replay.js              # Session replay SDK detection (FullStory, Hotjar, etc.)
    communication.js       # Tracking pixels, sendBeacon
popup/
  popup.html / popup.js    # Icon-click UI; reads from chrome.storage.session
explainers/
  en.json                  # All user-facing copy; never inline copy in source code
data/
  tracker-radar/           # Bundled DuckDuckGo Tracker Radar snapshot (lookup by eTLD+1)
```

### Detection event schema

Every detector emits **exactly this shape** — no exceptions:

```js
{
  id: string,              // deterministic hash; used for upsert/dedup
  type: string,            // e.g. "canvas_read", "cookie_set", "session_replay"
  category: string,        // "fingerprinting"|"tracking"|"storage"|"session_replay"|"communication"
  severity: string,        // from central config map keyed by type — never hardcoded in detectors
  source_domain: string,
  source_owner: string|null,
  page_domain: string,
  tab_id: number,
  first_party: boolean,
  first_seen: number,
  last_seen: number,
  count: number,           // aggregate; never log per-occurrence
  details: object,         // type-specific, must be PII-free
  samples: object[]        // capped at 5
}
```

### Sanitization rules (non-negotiable)

- Every detector calls a shared `sanitize(url)` helper — extracts host only, strips paths/query/fragments.
- **Never** store: cookie values, storage values, URLs beyond host, form field values, request/response bodies, referrers.
- The `severity` for each `type` lives in a single central config map, not in detector code.

### Storage

- **v1**: `chrome.storage.session` only — ephemeral, per-tab, cleared on browser close.
- **v1.1**: `chrome.storage.local` for opt-in per-site history.

### Fingerprinting language rule

All fingerprinting detections **must** read "signals consistent with fingerprinting" — never "this site fingerprinted you." This applies in UI copy, explainers, and code comments visible to users.

---

## Key constraints to keep in mind

- **MV3 only**: no persistent background pages, limited `webRequest`. Content scripts injected at `document_start`.
- **API wrapping**: instrumentation must *wrap* native APIs, never *replace* them. A replaced API breaks the page.
- **Performance budget**: < 5% CPU overhead, < 20 MB memory on typical pages.
- **No remote calls in v1** — not for tracker list updates, not for telemetry, not for anything.
- **Category list is locked**: `fingerprinting`, `tracking`, `storage`, `session_replay`, `communication`. The `category` field is on every record; don't add new values without updating the schema and explainers.

---

## Explainer copy

- All copy lives in `explainers/en.json` — one object per category.
- Locked template per category: one-liner → what it is → why it matters → how sites do it → what you can do → **what this extension can't tell you** (the credibility section; never omit it).
- External link destinations: EFF, Mozilla, PrivacyGuides, Wikipedia only. Do not add new domains without deliberate curation.
