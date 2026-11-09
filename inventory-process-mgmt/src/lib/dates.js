/**
 * Date helpers for entry forms.
 *
 * Forms used `new Date().toISOString().split('T')[0]`, which is the UTC date. In India that is
 * still "yesterday" until 5:30 am, so an early-shift entry defaulted to the wrong day. These
 * helpers always use the computer's local calendar day.
 */

const pad = n => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' for a Date, in local time. */
export function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today's local date as 'YYYY-MM-DD'. */
export function todayISO() {
  return toISODate(new Date());
}

/** Local date `days` away from today (negative = past). */
export function daysFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Parse 'YYYY-MM-DD' as a local date (not UTC midnight). */
export function parseISODate(iso) {
  if (!iso) return null;
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

/** 'Mon, 9 Nov 2026' — the way people say a date out loud. */
export function friendlyDate(iso) {
  const d = parseISODate(iso);
  if (!d) return '';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/** 'Today' / 'Yesterday' / 'Mon, 9 Nov 2026'. */
export function relativeDayLabel(iso) {
  if (iso === todayISO()) return 'Today';
  if (iso === daysFromToday(-1)) return 'Yesterday';
  return friendlyDate(iso);
}
