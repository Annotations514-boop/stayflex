// Bibliothek: alle Übungen als Karten mit Vorschaubild. Suche, Kategorien und Filter.
// Sie liegt hinter der Startseite von "Übungen" (Auswahl nach Körperbereich, screens/focus.js).

import { h } from '../dom.js';
import { icon } from '../icons.js';
import { chips, backBar } from '../components.js';
import { exerciseCard } from '../cards.js';
import { openExercise } from '../launch.js';
import { categoriesOf } from '../../core/catalog.js';

const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Übungen nach Suche und Filtern. Reine Funktion, damit sie sich testen lässt. */
export function filterExercises(list, f, state) {
  const q = norm(f.q || '').trim();
  return list.filter((ex) => {
    if (f.cat && f.cat !== 'alle' && ex.category !== f.cat && !(ex.also || []).includes(f.cat)) return false;
    if (f.pos && f.pos !== 'alle' && ex.position !== f.pos) return false;
    if (f.level && f.level !== 'alle' && String(ex.intensity) !== String(f.level)) return false;
    if (f.fav && !state.favorites.includes(ex.id)) return false;
    if (q && !norm([ex.name, ex.description, ex.goal, ...(ex.regions || [])].join(' ')).includes(q)) return false;
    return true;
  });
}

export function libraryScreen(app, { embedded = false } = {}) {
  // Die Liste im Reiter Übungen und die Favoriten aus dem Menü haben getrennte Filter, sonst bleibt „nur Favoriten“ im Reiter hängen.
  const key = embedded ? 'lib' : 'libEigen';
  const f = app.ui[key] || (app.ui[key] = { q: '', cat: 'alle', pos: 'alle', level: 'alle', fav: false, open: false });
  if (!embedded && app.ui.route.params.fav) { f.fav = true; app.ui.route.params = {}; }
  // Beweglichkeit, Atmung und Entspannung. Kraft & Stabilität hat einen eigenen Bereich.
  const all = app.exercises().filter((e) => e.group !== 'kraft');
  const hidden = app.hiddenByLimits('mobil');
  const cats = categoriesOf(app.state).filter((c) => all.some((e) => e.category === c.id || (e.also || []).includes(c.id)));
  const grid = h('div', { class: 'kacheln', id: 'kacheln' });
  const count = h('p', { class: 'klein', id: 'treffer', 'aria-live': 'polite' });
  const set = (patch) => { Object.assign(f, patch); app.render(); };
  const active = (f.pos !== 'alle') + (f.level !== 'alle') + f.fav;

  // Bei der Suche werden nur die Karten neu gezeichnet, damit das Suchfeld den Fokus behält.
  const paint = () => {
    const list = filterExercises(all, f, app.state);
    count.textContent = list.length === all.length ? `${all.length} Übungen` : `${list.length} von ${all.length} Übungen`;
    grid.replaceChildren(...(list.length
      ? list.map((ex) => exerciseCard(app, ex, { onClick: () => openExercise(app, ex) }))
      : [h('p', { class: 'leer' }, 'Dazu gibt es keine Übung. Nimm einen Filter heraus oder suche nach etwas anderem.')]));
  };
  paint();

  return h('div', { class: embedded ? 'spalte eingebettet' : 'spalte' },
    embedded ? null : backBar('Zurück', () => app.back('menue')),
    embedded ? null : h('h1', {}, f.fav ? 'Favoriten' : 'Alle Übungen') ,
    h('div', { class: 'suche' },
      h('span', { class: 'suche-symbol', 'aria-hidden': 'true' }, icon('suche', 22)),
      h('input', { type: 'search', id: 'suche', class: 'feld', placeholder: 'Suchen, zum Beispiel Nacken', 'aria-label': 'Übungen durchsuchen', value: f.q, autocomplete: 'off',
        onInput: (e) => { f.q = e.target.value; paint(); } }),
      h('button', { type: 'button', class: ['rund filter-knopf', active && 'an'], id: 'filter-auf', 'aria-expanded': String(f.open), 'aria-label': active ? `Filter, ${active} aktiv` : 'Filter', onClick: () => set({ open: !f.open }) },
        icon('einstellungen', 22), active ? h('span', { class: 'filter-zahl' }, String(active)) : null)),
    f.open ? h('div', { class: 'filter', id: 'filter' },
      h('h2', { class: 'frage-titel' }, 'Position'),
      chips({ id: 'f-pos', label: 'Position', value: f.pos, options: [['alle', 'Alle'], ['sitzen', 'Sitzen'], ['stehen', 'Stehen'], ['liegen', 'Liegen']], onChange: (v) => set({ pos: v }) }),
      h('h2', { class: 'frage-titel' }, 'Schwierigkeit'),
      chips({ id: 'f-level', label: 'Schwierigkeit', value: f.level, options: [['alle', 'Alle'], ['1', 'Sehr sanft'], ['2', 'Sanft aktiv']], onChange: (v) => set({ level: v }) }),
      h('h2', { class: 'frage-titel' }, 'Anzeigen'),
      h('div', { class: 'plaettchen' },
        h('button', { type: 'button', class: ['chip', f.fav && 'gewaehlt'], id: 'f-fav', 'aria-pressed': String(f.fav), onClick: () => set({ fav: !f.fav }) }, 'Nur Favoriten'))) : null,
    h('div', { class: 'reihe-scroll kategorien', role: 'group', 'aria-label': 'Kategorie' },
      [{ id: 'alle', name: 'Alle' }, ...cats].map((c) => h('button', { type: 'button', class: ['chip', f.cat === c.id && 'gewaehlt'], id: `kat-${c.id}`, 'aria-pressed': String(f.cat === c.id), onClick: () => set({ cat: c.id }) }, c.name))),
    count, grid,
    hidden ? h('p', { class: 'klein ausgeblendet', id: 'ausgeblendet' }, `${hidden === 1 ? 'Eine Übung ist' : `${hidden} Übungen sind`} ausgeblendet, weil sie nicht zu deinen Einschränkungen ${hidden === 1 ? 'passt' : 'passen'}. `,
      h('button', { type: 'button', class: 'link', id: 'zu-grenzen', onClick: () => app.go('grenzen') }, 'Einschränkungen ansehen')) : null);
}
