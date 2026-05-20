/**
 * Content script — injected at document_start on all pages.
 *
 * Installs all detectors and forwards events to the service worker
 * via chrome.runtime.sendMessage. Each detector calls report(partial),
 * which resolves source/page domains and routes the message.
 */

import { installFingerprintingDetectors } from './detectors/fingerprinting.js';
import { installStorageDetectors } from './detectors/storage.js';
import { installCommunicationDetectors } from './detectors/communication.js';
import { installReplayDetectors } from './detectors/replay.js';

const pageDomain = location.hostname;

function report({ type, details = {}, sourceUrl = location.href }) {
  chrome.runtime.sendMessage({
    action: 'detection',
    payload: {
      type,
      details,
      source_url: sourceUrl,
      page_domain: pageDomain,
    },
  });
}

installFingerprintingDetectors(report);
installStorageDetectors(report);
installCommunicationDetectors(report);
installReplayDetectors(report);
