// Inhalte verwalten: Übungen ändern, anlegen, freigeben oder deaktivieren, Kategorien pflegen.
// Alles wird als Daten gespeichert (state.content, siehe core/catalog.js). Der Programmcode bleibt unberührt.
//
// Grenzen, offen ausgewiesen: Eine neue Übung übernimmt die Bewegung einer vorhandenen Übung.
// Neue Bewegungen und Videos lassen sich in dieser Fassung nicht hochladen.

import { h } from '../dom.js';
import { button, field, segmented, toggle, section, backBar, note, linkRow, tag } from '../components.js';
import { createPlayer } from '../player.js';
import { allExercises, exerciseById, templates, categoriesOf, categoryName, slug } from '../../core/catalog.js';
import { setOverride, resetOverride, saveCustomExercise, deleteCustomExercise, saveCategory, deleteCategory } from '../../core/state.js';
import { INTENSITY_NAME } from '../../data/exercises.js';
import { minutesText } from '../cards.js';
import { auditExercise, CHECKS } from '../../core/audit.js';

export function adminScreen(app) {
  const { state } = app;
  const v = app.ui.admin || (app.ui.admin = { tab: 'uebungen', cat: '', tpl: templates()[0].id, name: '' });
  const all = allExercises(state);
  const own = state.content.categories;
  const active = all.filter((e) => e.status !== 'deaktiviert' && auditExercise(e).ok).length;
  const create = () => {
    const name = v.name.trim();
    if (!name) { app.toast('Gib der neuen Übung einen Namen.'); return; }
    let id = `eigen-${slug(name)}`;
    while (exerciseById(state)[id]) id += '-2';
    const tpl = exerciseById(state)[v.tpl];
    app.set((s) => saveCustomExercise(s, { id, template: v.tpl, name, category: tpl.category, intensity: tpl.intensity, status: 'aktiv' }), { silent: true });
    v.name = '';
    v.tab = 'uebungen';
    app.ui.edit = null;
    app.go('verwaltung-uebung', { id });
  };
  return h('div', { class: 'spalte' },
    backBar('Zurück', () => app.back('ich')),
    h('h1', {}, 'Inhalte verwalten'),
    h('p', {}, 'Änderungen gelten sofort und liegen nur auf diesem Gerät. Sie stecken in der Sicherung unter Einstellungen.'),
    segmented({ id: 'vw-reiter', label: 'Bereich', value: v.tab, options: [['uebungen', 'Übungen'], ['neu', 'Neue Übung'], ['kategorien', 'Kategorien']], onChange: (x) => { v.tab = x; app.render(); } }),
    v.tab === 'uebungen' ? section(`${all.length} Übungen, ${active} in der App`,
      h('p', { class: 'klein' }, 'In der App erscheint eine Übung nur, wenn sie eingeschaltet und vollständig aufbereitet ist: Film der Bewegung, Ausgangsposition, Ablauf, Hinweise, Dauer, Atmung und Abschluss.'),
      h('div', { class: 'reihen', id: 'vw-liste' }, all.map((ex) => linkRow(`vw-${ex.id}`, ex.name,
        `${categoryName(state, ex.category)} · ${INTENSITY_NAME[ex.intensity]} · ${minutesText(ex.durationSec)}`,
        () => { app.ui.edit = null; app.go('verwaltung-uebung', { id: ex.id }); },
        { end: h('span', { class: 'reihe-marken' }, ex.custom ? tag('Eigene') : ex.changed ? tag('Geändert') : null, !auditExercise(ex).ok ? tag('Unvollständig', 'marke-warn') : null, ex.status === 'deaktiviert' ? tag('Aus', 'marke-warn') : null) })))) : null,
    v.tab === 'neu' ? section('Neue Übung anlegen',
      field({ id: 'vw-neu-name', label: 'Name', value: v.name, max: 60, onInput: (x) => { v.name = x; } }),
      h('div', { class: 'feld-block' }, h('label', { for: 'vw-neu-vorlage' }, 'Bewegung übernehmen von'),
        h('select', { id: 'vw-neu-vorlage', class: 'feld', onChange: (e) => { v.tpl = e.target.value; } }, templates().map((t) => h('option', { value: t.id, selected: t.id === v.tpl }, t.name)))),
      button('Anlegen und bearbeiten', create, { id: 'vw-neu-anlegen', ic: 'plus' }),
      note('info', 'Was hier noch nicht geht', 'Eine neue Übung zeigt die Bewegung der gewählten Vorlage. Eigene Bewegungen aufnehmen und Videos hochladen sind in dieser Fassung nicht umgesetzt.')) : null,
    v.tab === 'kategorien' ? section('Kategorien',
      h('ul', { class: 'bereich-liste', id: 'vw-kategorien' }, categoriesOf(state).map((c) => {
        const n = all.filter((e) => e.category === c.id).length;
        const mine = own.some((o) => o.id === c.id);
        return h('li', {}, h('span', {}, c.name, mine ? h('span', { class: 'klein' }, ' · eigene') : null),
          h('span', { class: 'zeile-ende' }, h('strong', {}, `${n} ${n === 1 ? 'Übung' : 'Übungen'}`),
            mine && !n ? h('button', { type: 'button', class: 'link', id: `vw-kat-weg-${c.id}`, onClick: () => app.set((s) => deleteCategory(s, c.id)) }, 'Löschen') : null));
      })),
      field({ id: 'vw-kat-name', label: 'Neue Kategorie', value: v.cat, max: 30, onInput: (x) => { v.cat = x; } }),
      button('Kategorie anlegen', () => {
        const name = v.cat.trim();
        if (!name) return;
        const id = `eigen-${slug(name)}`;
        if (categoriesOf(state).some((c) => c.id === id || c.name.toLowerCase() === name.toLowerCase())) { app.toast('Diese Kategorie gibt es schon.'); return; }
        v.cat = '';
        app.set((s) => saveCategory(s, { id, name }));
      }, { id: 'vw-kat-anlegen', kind: 'leise', ic: 'plus' }),
      h('p', { class: 'klein' }, 'Eine eigene Kategorie erscheint in der Bibliothek, sobald ihr eine Übung zugeordnet ist. Trainingsprogramme stellst du unter Plan als eigene Routinen zusammen.')) : null);
}

/** Eine Übung bearbeiten. */
export function adminExerciseScreen(app) {
  const id = app.ui.route.params.id;
  const ex = exerciseById(app.state)[id];
  if (!ex) { queueMicrotask(() => app.go('verwaltung')); return h('div', {}); }
  const d = app.ui.edit && app.ui.edit.id === id ? app.ui.edit : (app.ui.edit = {
    id, name: ex.name, description: ex.description, goal: ex.goal, startPosition: ex.startPosition, steps: ex.steps.join('\n'),
    category: ex.category, intensity: ex.intensity, reps: ex.animation.reps, status: ex.status, template: ex.template || null,
  });
  const back = () => { app.ui.edit = null; app.back('verwaltung'); };
  const audit = auditExercise(ex);
  const shown = d.template && d.template !== ex.template ? exerciseById(app.state)[d.template] : ex;
  const player = createPlayer({ exercise: shown, settings: app.state.settings, controls: false, maxFps: 30 });
  app.onCleanup(() => player.destroy());
  const save = () => {
    if (!d.name.trim()) { app.toast('Der Name darf nicht leer sein.'); return; }
    const patch = {
      name: d.name.trim(), description: d.description.trim(), goal: d.goal.trim(), startPosition: d.startPosition.trim(),
      steps: d.steps.split('\n').map((t) => t.trim()).filter(Boolean), category: d.category, intensity: Number(d.intensity),
      reps: Math.max(1, Math.min(20, Math.round(Number(d.reps)) || ex.animation.reps)), status: d.status,
    };
    if (ex.custom) app.set((s) => saveCustomExercise(s, { id, template: d.template || ex.template, ...patch }), { silent: true });
    else app.set((s) => setOverride(s, id, patch), { silent: true });
    app.toast('Gespeichert.');
    back();
  };
  return h('div', { class: 'spalte' },
    backBar('Inhalte', back),
    h('h1', {}, ex.custom ? 'Eigene Übung' : 'Übung bearbeiten'),
    h('div', { class: 'vw-vorschau' }, player.el),
    h('div', { class: 'pruefung', id: 'vw-pruefung' },
      h('h2', { class: 'frage-titel' }, audit.ok ? 'Qualitätsprüfung: vollständig' : 'Qualitätsprüfung: unvollständig'),
      h('ul', { class: 'pruef-liste' }, CHECKS.map(([key, name]) => h('li', { class: audit.checks[key] ? 'ok' : 'fehlt' }, h('span', { class: 'pruef-wert' }, audit.checks[key] ? 'Ja' : 'Fehlt'), h('span', {}, name)))),
      audit.ok ? null : h('p', { class: 'klein' }, 'Die Übung erscheint nicht in der App, solange ein Punkt fehlt.')),
    h('div', { class: 'schalter-liste' }, toggle({ id: 'vw-aktiv', label: 'Freigegeben', hint: 'Aus: Die Übung erscheint nirgends und wird nie vorgeschlagen.', checked: d.status !== 'deaktiviert', onChange: (on) => { d.status = on ? 'aktiv' : 'deaktiviert'; } })),
    field({ id: 'vw-name', label: 'Name', value: d.name, max: 60, onInput: (x) => { d.name = x; } }),
    field({ id: 'vw-ziel', label: 'Ziel (ein Satz)', value: d.goal, max: 120, onInput: (x) => { d.goal = x; } }),
    field({ id: 'vw-beschreibung', label: 'Beschreibung', value: d.description, rows: 3, onInput: (x) => { d.description = x; } }),
    field({ id: 'vw-start', label: 'Ausgangsposition', value: d.startPosition, rows: 2, onInput: (x) => { d.startPosition = x; } }),
    field({ id: 'vw-schritte', label: 'Schritte (einer je Zeile)', value: d.steps, rows: 5, onInput: (x) => { d.steps = x; } }),
    h('div', { class: 'feld-block' }, h('label', { for: 'vw-kategorie' }, 'Kategorie'),
      h('select', { id: 'vw-kategorie', class: 'feld', onChange: (e) => { d.category = e.target.value; } }, categoriesOf(app.state).map((c) => h('option', { value: c.id, selected: c.id === d.category }, c.name)))),
    h('div', { class: 'feld-block' }, h('span', { class: 'feld-label' }, 'Schwierigkeit'),
      segmented({ id: 'vw-stufe', label: 'Schwierigkeit', value: Number(d.intensity), options: [[1, 'Sehr sanft'], [2, 'Sanft aktiv']], onChange: (x) => { d.intensity = x; app.render(); } })),
    field({ id: 'vw-wdh', label: `Wiederholungen des Ablaufs (jetzt ${ex.animation.reps}, Dauer ${minutesText(ex.durationSec)})`, type: 'number', value: String(d.reps), max: 2, onInput: (x) => { d.reps = x; } }),
    ex.custom ? h('div', { class: 'feld-block' }, h('label', { for: 'vw-vorlage' }, 'Bewegung übernehmen von'),
      h('select', { id: 'vw-vorlage', class: 'feld', onChange: (e) => { d.template = e.target.value; app.render(); } }, templates().map((t) => h('option', { value: t.id, selected: t.id === (d.template || ex.template) }, t.name)))) : null,
    h('div', { class: 'knopf-spalte' },
      button('Speichern', save, { id: 'vw-speichern', big: true }),
      ex.custom
        ? button('Übung löschen', () => app.ask({ title: 'Übung löschen?', text: `„${ex.name}“ wird entfernt, auch aus Favoriten und Routinen.`, art: 'warn', actions: [
            { text: 'Abbrechen', kind: 'leise', onClick: () => app.closeDialog() },
            { text: 'Löschen', kind: 'warn', onClick: () => { app.closeDialog(); app.set((s) => deleteCustomExercise(s, id), { silent: true }); back(); } }] }), { id: 'vw-loeschen', kind: 'warn' })
        : ex.changed ? button('Auf Original zurücksetzen', () => { app.set((s) => resetOverride(s, id), { silent: true }); app.toast('Zurückgesetzt.'); back(); }, { id: 'vw-zuruecksetzen', kind: 'leise' }) : null));
}
