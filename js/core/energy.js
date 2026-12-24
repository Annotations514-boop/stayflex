// Grobe Schätzung des Energieverbrauchs beim Gehen (Walkingpad, Spaziergang). Reine Funktionen.
//
// Grundlage:
//   1. Belastung beim Gehen nach Tempo als MET-Wert aus dem 2024 Adult Compendium of Physical Activities
//      (Abschnitt Gehen, ebene, feste Fläche). Das Compendium nennt Werte für Tempobereiche. Hier ist jeder Wert
//      der Mitte seines Bereichs zugeordnet, dazwischen wird gerade verbunden. Das Verbinden ist eine eigene
//      Vereinfachung, damit es zwischen zwei Bereichen keinen Sprung gibt.
//   2. Ein MET entspricht 3,5 ml Sauerstoff je kg Körpergewicht und Minute, ein Liter Sauerstoff rund 5 kcal:
//      kcal je Minute = MET × 3,5 × Gewicht in kg ÷ 200.
//   3. Der Ruheverbrauch in derselben Zeit nach Harris-Benedict aus Größe, Gewicht, Alter und Geschlecht.
//      Verbrauch abzüglich Ruheverbrauch ist das, was die Bewegung zusätzlich gekostet hat.
//
// Das ist eine Schätzung für Erwachsene, kein Messwert. Abweichungen von 20 Prozent und mehr sind normal.

/** [km/h, MET]: unter 2,0 mph 2,3 · 2,0 bis 2,4 mph 2,8 · 2,5 mph 3,0 · 2,8 bis 3,4 mph 3,8 · 3,5 bis 3,9 mph 4,8 · 4,0 bis 4,4 mph 5,5 · 4,5 bis 4,9 mph 7,0 · 5,0 bis 5,5 mph 8,5 */
export const WALK_MET = [[2.4, 2.3], [3.5, 2.8], [4.0, 3.0], [5.0, 3.8], [6.0, 4.8], [6.8, 5.5], [7.6, 7.0], [8.4, 8.5]];
export const SPEED_MIN = 1, SPEED_MAX = 8;
export const BODY_LIMITS = { height: [120, 220], weight: [35, 250], age: [18, 99] };

/** Tempo aus einer Eingabe ("4,5", 4.5). Außerhalb von 1 bis 8 km/h oder leer: null. */
export function parseSpeed(v) {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.'));
  if (!Number.isFinite(n) || n < SPEED_MIN || n > SPEED_MAX) return null;
  return Math.round(n * 10) / 10;
}

/** MET-Wert für das Gehen in der Ebene bei diesem Tempo. */
export function walkingMet(kmh) {
  const t = WALK_MET;
  if (kmh <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (kmh <= t[i][0]) {
      const [x0, y0] = t[i - 1], [x1, y1] = t[i];
      return y0 + ((kmh - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return t[t.length - 1][1];
}

/** Sind Größe, Gewicht, Alter und Geschlecht vollständig und im zulässigen Bereich? */
export function bodyComplete(body) {
  if (!body || (body.sex !== 'mann' && body.sex !== 'frau')) return false;
  return Object.entries(BODY_LIMITS).every(([k, [lo, hi]]) => Number.isFinite(body[k]) && body[k] >= lo && body[k] <= hi);
}

/** Ruheverbrauch in kcal je Tag nach Harris-Benedict (Größe in cm, Gewicht in kg, Alter in Jahren). */
export function restingKcalPerDay(body) {
  return body.sex === 'frau'
    ? 655.0955 + 1.8496 * body.height + 9.5634 * body.weight - 4.6756 * body.age
    : 66.4730 + 5.0033 * body.height + 13.7516 * body.weight - 6.7550 * body.age;
}

const round5 = (n) => Math.max(0, Math.round(n / 5) * 5);

/**
 * Verbrauch beim Gehen. Ohne gültiges Tempo, ohne Dauer oder ohne vollständige Angaben: null.
 * Ergebnis: { total, extra, met }, total und extra in kcal, auf 5 gerundet.
 *   total  Verbrauch in dieser Zeit insgesamt
 *   extra  davon zusätzlich zum Ruheverbrauch
 */
export function walkingEnergy({ kmh, minutes, body }) {
  const speed = parseSpeed(kmh);
  const min = Number(minutes);
  if (speed == null || !(min > 0) || !bodyComplete(body)) return null;
  const met = walkingMet(speed);
  const total = met * 3.5 * body.weight / 200 * min;
  const rest = restingKcalPerDay(body) / 1440 * min;
  return { total: round5(total), extra: round5(total - rest), met: Math.round(met * 10) / 10 };
}
