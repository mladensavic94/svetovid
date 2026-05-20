import { installFingerprintingDetectors } from './detectors/fingerprinting.js';
import { installStorageDetectors } from './detectors/storage.js';
import { installCommunicationDetectors } from './detectors/communication.js';
import { installReplayDetectors } from './detectors/replay.js';
import { sanitize } from '../shared/sanitize.js';

function report({ type, details = {}, sourceUrl = location.href }) {
  window.postMessage({
    source: 'dcv-detector',
    type,
    details,
    // Sanitize before posting — never send full URLs through postMessage
    sourceUrl: sanitize(sourceUrl) || location.hostname,
  }, '*');
}

installFingerprintingDetectors(report);
installStorageDetectors(report);
installCommunicationDetectors(report);
installReplayDetectors(report);
