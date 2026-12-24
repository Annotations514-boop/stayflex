// Lob nach jeder Übung, jeder Einheit und jeder eigenen Einheit: ein kurzes, wechselndes Wort mit einem
// kleinen Aufleuchten. Bewusst ohne Punkte, Serien oder Vergleiche: Es lobt, was getan wurde, und fordert nichts.

import { h } from './dom.js';
import { icon } from './icons.js';

export const PRAISE = ['Gut gemacht!', 'Klasse!', 'Stark!', 'Super gemacht!', 'Sehr gut!', 'Toll gemacht!', 'Prima!', 'Bravo!'];

/** Wechselt mit jeder erledigten Einheit, damit nicht immer dasselbe dasteht. */
export const praiseWord = (n = 0) => PRAISE[((n % PRAISE.length) + PRAISE.length) % PRAISE.length];

/** Das Zeichen: Haken, der aufspringt, mit acht kleinen Funken. Ohne Bewegung (Geräteeinstellung) steht nur der Haken. */
export function praiseMark(size = 44) {
  return h('div', { class: 'lob-zeichen', 'aria-hidden': 'true' },
    Array.from({ length: 8 }, (_, i) => h('i', { class: 'lob-funke', style: `--w:${i * 45}deg` })),
    h('span', { class: 'lob-haken' }, icon('haken', size)));
}

/** Kurze Meldung über dem Inhalt, die von selbst verschwindet. Für Stellen ohne eigenen Abschluss-Bildschirm. */
export function showPraise(word, text = '') {
  document.querySelector('.lob-meldung')?.remove();
  const box = h('div', { class: 'lob-meldung', role: 'status', 'aria-live': 'polite' },
    praiseMark(30), h('div', {}, h('strong', {}, word), text ? h('span', { class: 'klein' }, text) : null));
  document.body.append(box);
  setTimeout(() => box.classList.add('weg'), 2600);
  setTimeout(() => box.remove(), 3000);
  return box;
}
