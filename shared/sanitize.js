/**
 * Extracts only the hostname from a URL string.
 * Used by every detector — never store paths, query strings, fragments, or full URLs.
 */
function sanitize(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

module.exports = { sanitize };
