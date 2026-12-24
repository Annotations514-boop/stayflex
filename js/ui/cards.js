// Karten für Übungen und Programme. Jede Karte zeigt ein Vorschaubild der Übung; die Bewegung läuft, sobald man sie öffnet.

import { h } from './dom.js';
import { icon } from './icons.js';
import { posterImage } from './figure.js';
import { INTENSITY_NAME } from '../data/exercises.js';
import { exerciseAccess } from '../core/safety.js';

export const minutesText = (sec) => (sec < 90 ? '1 Min' : `${Math.round(sec / 60)} Min`);

/** Karte einer Übung: Vorschau, Name, Dauer und Schwierigkeit. */
export function exerciseCard(app, ex, { id = `ueb-${ex.id}`, onClick, sub = null, wide = false } = {}) {
  const access = exerciseAccess(ex, app.state);
  const paused = access.reasons.some((r) => r.code === 'pausiert');
  const limited = access.reasons.some((r) => r.code === 'einschraenkung');
  const fav = app.state.favorites.includes(ex.id);
  const mark = paused ? 'Pausiert' : limited ? 'Passt nicht zu deinen Einschränkungen' : null;
  return h('button', { type: 'button', class: ['karte', wide && 'karte-breit', (paused || limited) && 'gedimmt'], id, onClick,
    'aria-label': `${ex.name}, ${minutesText(ex.durationSec)}, ${INTENSITY_NAME[ex.intensity]}${mark ? ', ' + mark : ''}` },
    h('span', { class: 'karte-buehne' }, posterImage(ex),
      fav ? h('span', { class: 'karte-herz', 'aria-hidden': 'true' }, icon('herz', 16)) : null,
      paused ? h('span', { class: 'karte-marke' }, 'Pausiert') : limited ? h('span', { class: 'karte-marke' }, 'Eingeschränkt') : null),
    h('span', { class: 'karte-text' },
      h('strong', {}, ex.name),
      h('span', { class: 'klein' }, sub || `${minutesText(ex.durationSec)} · ${ex.level ? `Stufe ${ex.level}` : INTENSITY_NAME[ex.intensity]}`)));
}

/** Karte eines Programms oder einer Routine. */
export function programCard(app, { id, name, text, meta, exercise, onClick }) {
  return h('button', { type: 'button', class: 'karte karte-programm', id, onClick, 'aria-label': `${name}. ${text || ''} ${meta || ''}` },
    h('span', { class: 'karte-buehne' }, exercise ? posterImage(exercise) : null,
      meta ? h('span', { class: 'karte-dauer' }, meta) : null),
    h('span', { class: 'karte-text' }, h('strong', {}, name), text ? h('span', { class: 'klein' }, text) : null));
}
