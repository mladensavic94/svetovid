#!/usr/bin/env node
/**
 * Reads DuckDuckGo Tracker Radar domain JSON files and emits a flat summary map:
 *   { [eTLD+1]: { owner: string|null, category: string } }
 *
 * Usage:
 *   node scripts/build-tracker-summary.js /path/to/tracker-radar/domains/US/ > data/tracker-radar/summary.json
 */

const fs = require('fs');
const path = require('path');

const [,, domainsDir] = process.argv;

if (!domainsDir) {
  console.error('Usage: node build-tracker-summary.js <domains-dir>');
  process.exit(1);
}

const summary = {};

for (const file of fs.readdirSync(domainsDir)) {
  if (!file.endsWith('.json')) continue;
  try {
    const data = JSON.parse(fs.readFileSync(path.join(domainsDir, file), 'utf8'));
    const domain = data.domain;
    const owner = data.owner?.displayName || data.owner?.name || null;
    const category = data.categories?.[0] || 'unknown';
    summary[domain] = { owner, category };
  } catch {
    // Skip malformed files
  }
}

process.stdout.write(JSON.stringify(summary, null, 2));
