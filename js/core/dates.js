// Datums-Helfer. Alle Tagesschlüssel sind lokale Kalendertage im Format JJJJ-MM-TT.

const pad = (n) => String(n).padStart(2, '0');

/** @param {Date} d */
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** @param {string} key */
export function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function addDays(key, n) {
  const d = keyToDate(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

export function daysBetween(a, b) {
  return Math.round((keyToDate(b) - keyToDate(a)) / 86400000);
}

/** Tagesabschnitt für die Programmauswahl. */
export function daySlot(d = new Date()) {
  const h = d.getHours();
  if (h < 11) return 'morgen';
  if (h < 17) return 'tag';
  return 'abend';
}

const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export function formatDay(key) {
  const d = keyToDate(key);
  return `${WOCHENTAGE[d.getDay()]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`;
}

export function formatShort(key) {
  const d = keyToDate(key);
  return `${d.getDate()}.${d.getMonth() + 1}.`;
}

export function monthName(m) {
  return MONATE[m];
}
