/**
 * Remembers small choices between visits on this computer (last DISCOM, vendors typed before,
 * recently used items) so people don't pick the same thing every day.
 *
 * Only conveniences live here. Nothing that must be correct is stored in the browser; if
 * storage is blocked or cleared, the forms simply fall back to their defaults.
 */

const PREFIX = 'tm.form.';

export function recall(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function remember(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // storage blocked or full: forget silently
  }
}

/** Keep a short most-recent-first list of distinct strings (vendor names, item ids…). */
export function rememberInList(key, value, max = 12) {
  const v = String(value ?? '').trim();
  if (!v) return;
  const list = recall(key, []).filter(x => String(x).toLowerCase() !== v.toLowerCase());
  remember(key, [v, ...list].slice(0, max));
}

/** Merge remembered values with ones found in data; de-duplicated, remembered first. */
export function suggestionsFor(key, fromData = []) {
  const seen = new Set();
  const out = [];
  [...recall(key, []), ...fromData].forEach(v => {
    const s = String(v ?? '').trim();
    if (s && !seen.has(s.toLowerCase())) { seen.add(s.toLowerCase()); out.push(s); }
  });
  return out;
}
