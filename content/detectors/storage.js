/**
 * Detects cookie access and localStorage/sessionStorage writes.
 * Records keys and sizes only — never values.
 */

function installStorageDetectors(report) {
  wrapDocumentCookie(report);
  wrapWebStorage('localStorage', report);
  wrapWebStorage('sessionStorage', report);
}

// --- document.cookie ---
function wrapDocumentCookie(report) {
  const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
  if (!descriptor) return;

  const origSet = descriptor.set;
  Object.defineProperty(document, 'cookie', {
    get: descriptor.get,
    set(value) {
      const parsed = parseCookieString(String(value));
      report({
        type: 'cookie_set',
        details: {
          name: parsed.name,
          size: value.length,
          secure: parsed.secure,
          httpOnly: false,       // not observable from JS
          sameSite: parsed.sameSite,
          expires: parsed.expires,
        },
      });
      return origSet.call(document, value);
    },
    configurable: true,
  });
}

function parseCookieString(raw) {
  const parts = raw.split(';').map(p => p.trim());
  const [nameVal, ...attrs] = parts;
  const name = nameVal.split('=')[0].trim();
  const attrMap = {};
  for (const attr of attrs) {
    const [k, v] = attr.split('=').map(s => s.trim().toLowerCase());
    attrMap[k] = v || true;
  }
  return {
    name,
    secure: !!attrMap['secure'],
    sameSite: attrMap['samesite'] || null,
    expires: attrMap['expires'] || attrMap['max-age'] || null,
  };
}

// --- localStorage / sessionStorage ---
function wrapWebStorage(storeName, report) {
  const store = window[storeName];
  if (!store) return;

  const origSetItem = store.setItem.bind(store);
  store.setItem = function (key, value) {
    report({
      type: storeName === 'localStorage' ? 'localstorage_write' : 'sessionstorage_write',
      details: {
        key: String(key),
        size: String(value).length,
      },
    });
    return origSetItem(key, value);
  };
}

module.exports = { installStorageDetectors };
