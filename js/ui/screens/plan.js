// Plan: die Woche, die Alltagsprogramme und eigene Routinen.

import { h } from '../dom.js';
import { icon } from '../icons.js';
import { button, chips, field, backBar, linkRow, iconButton, section } from '../components.js';
import { programCard, exerciseCard, minutesText } from '../cards.js';
import { launch, openExercise } from '../launch.js';
import { PROGRAMS, PROGRAM_BY_ID, WEEKDAYS } from '../../data/programs.js';
import { saveRoutine, deleteRoutine } from '../../core/state.js';
import { MINUTE_CHOICES, exerciseAccess } from '../../core/safety.js';
import { categoriesOf } from '../../core/catalog.js';

export function planScreen(app) {
  const { state } = app;
  return h('div', { class: 'spalte' },
    backBar('Zurück', () => app.back('menue')),
    h('h1', {}, 'Programme und Routinen'),
    section('Alltagsprogramme',
      h('div', { class: 'kacheln', id: 'plan-programme' }, PROGRAMS.map((p) => programCard(app, {
        id: `plan-prog-${p.id}`, name: p.name, text: p.text, meta: `${p.minutes} Min`, exercise: app.ex(p.preview), onClick: () => launch(app, { programId: p.id }) })))),
    section('Eigene Routinen',
      state.routines.length
        ? h('div', { class: 'reihen', id: 'routinen-liste' }, state.routines.map((r) => h('div', { class: 'reihe reihe-doppelt' },
            h('button', { type: 'button', class: 'reihe-haupt', id: `routine-start-${r.id}`, onClick: () => launch(app, { routineId: r.id }) },
              h('span', { class: 'reihe-symbol', 'aria-hidden': 'true' }, icon('play', 20)),
              h('span', { class: 'reihe-text' }, h('strong', {}, r.name), h('span', { class: 'klein' }, `${r.items.length} ${r.items.length === 1 ? 'Übung' : 'Übungen'} · ${minutesText(r.items.reduce((n, id) => n + (app.ex(id)?.durationSec || 0), 0))}`))),
            iconButton('stift', `${r.name} bearbeiten`, () => { app.ui.routine = null; app.go('routine', { id: r.id }); }, { id: `routine-edit-${r.id}`, size: 20 }))))
        : h('p', { class: 'leer' }, 'Stell dir aus den Übungen eine eigene feste Abfolge zusammen.'),
      button('Neue Routine', () => { app.ui.routine = null; app.go('routine'); }, { id: 'routine-neu', kind: 'leise', ic: 'plus' })));
}

/** Routine anlegen oder ändern. */
export function routineScreen(app) {
  const id = app.ui.route.params.id || null;
  const old = id ? app.state.routines.find((r) => r.id === id) : null;
  const d = app.ui.routine || (app.ui.routine = { name: old?.name || '', items: [...(old?.items || [])], pick: false, cat: 'alle' });
  const back = () => { app.ui.routine = null; app.back('plan'); };
  const total = d.items.reduce((n, x) => n + (app.ex(x)?.durationSec || 0), 0);
  const move = (i, by) => { const j = i + by; if (j < 0 || j >= d.items.length) return; [d.items[i], d.items[j]] = [d.items[j], d.items[i]]; app.render(); };
  const all = app.exercises();
  const cats = categoriesOf(app.state).filter((c) => all.some((e) => e.category === c.id));
  const pool = all.filter((e) => !d.items.includes(e.id) && (d.cat === 'alle' || e.category === d.cat || (e.also || []).includes(d.cat)));

  return h('div', { class: 'spalte' },
    backBar('Zurück', back),
    h('h1', {}, old ? 'Routine ändern' : 'Neue Routine'),
    field({ id: 'routine-name', label: 'Name', value: d.name, max: 40, placeholder: 'Zum Beispiel: Vor dem Frühstück', onInput: (v) => { d.name = v; } }),
    section(`Übungen (${d.items.length}${total ? ` · ${minutesText(total)}` : ''})`,
      d.items.length ? h('ol', { class: 'routine-liste', id: 'routine-uebungen' }, d.items.map((x, i) => {
        const ex = app.ex(x);
        const fits = ex ? exerciseAccess(ex, app.state).allowed : false;
        return h('li', { class: 'routine-teil' },
          h('span', { class: 'routine-nr' }, String(i + 1)),
          h('span', { class: 'reihe-text' }, h('strong', {}, ex ? ex.name : 'Nicht mehr vorhanden'), h('span', { class: 'klein' }, ex ? `${minutesText(ex.durationSec)}${fits ? '' : ' · wird ausgelassen, passt gerade nicht zu dir'}` : '')),
          iconButton('hoch', 'Nach oben', () => move(i, -1), { id: `r-hoch-${i}`, size: 20 }),
          iconButton('runter', 'Nach unten', () => move(i, 1), { id: `r-runter-${i}`, size: 20 }),
          iconButton('kreuz', 'Entfernen', () => { d.items.splice(i, 1); app.render(); }, { id: `r-weg-${i}`, size: 20 }));
      })) : h('p', { class: 'leer' }, 'Noch keine Übung gewählt.'),
      button(d.pick ? 'Auswahl schließen' : 'Übung hinzufügen', () => { d.pick = !d.pick; app.render(); }, { id: 'routine-plus', kind: 'leise', ic: d.pick ? 'hoch' : 'plus' })),
    d.pick ? h('div', { class: 'einschub', id: 'routine-auswahl' },
      h('div', { class: 'reihe-scroll kategorien', role: 'group', 'aria-label': 'Kategorie' },
        [{ id: 'alle', name: 'Alle' }, ...cats].map((c) => h('button', { type: 'button', class: ['chip', d.cat === c.id && 'gewaehlt'], id: `r-kat-${c.id}`, 'aria-pressed': String(d.cat === c.id), onClick: () => { d.cat = c.id; app.render(); } }, c.name))),
      h('div', { class: 'kacheln' }, pool.map((ex) => exerciseCard(app, ex, { id: `r-add-${ex.id}`, onClick: () => { if (d.items.length < 12) d.items.push(ex.id); else app.toast('Mehr als zwölf Übungen passen nicht in eine Routine.'); app.render(); } })))) : null,
    h('div', { class: 'knopf-spalte' },
      button('Speichern', () => {
        if (!d.name.trim()) { app.toast('Gib der Routine einen Namen.'); return; }
        if (!d.items.length) { app.toast('Wähle mindestens eine Übung.'); return; }
        app.set((s) => saveRoutine(s, { id, name: d.name, items: d.items }), { silent: true });
        app.toast('Routine gespeichert.');
        back();
      }, { id: 'routine-speichern', big: true }),
      old ? button('Routine löschen', () => app.ask({ title: 'Routine löschen?', text: `„${old.name}“ wird entfernt.`, art: 'warn', actions: [
        { text: 'Abbrechen', kind: 'leise', onClick: () => app.closeDialog() },
        { text: 'Löschen', kind: 'warn', onClick: () => { app.closeDialog(); app.set((s) => deleteRoutine(s, id), { silent: true }); back(); } }] }), { id: 'routine-loeschen', kind: 'warn' }) : null));
}

export { openExercise };
