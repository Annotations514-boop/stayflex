// Kraft & Stabilität: der Hauptbereich für Übungen ohne Gewichte und Geräte.
//
// Oben die sechs Programme, darunter die fünf Unterkategorien mit ihren Übungsfamilien.
// Gezeigt wird nur, was zu den hinterlegten Einschränkungen und zur Belastbarkeit passt (app.exercises()).
// Jede Familie öffnet sich in der Stufe, die zuletzt gewählt wurde, oder in der leichtesten passenden.

import { h } from '../dom.js';
import { libraryScreen } from './library.js';
import { icon } from '../icons.js';
import { button, note, scroller, section, linkRow } from '../components.js';
import { programCard } from '../cards.js';
import { posterImage } from '../figure.js';
import { launch, openExercise } from '../launch.js';
import { KRAFT_SUBS, KRAFT_FAMILIES, KRAFT_PROGRAMS, LEVEL_NAME } from '../../data/kraft.js';
import { setKraftReady } from '../../core/state.js';
import { allowedToday } from '../../core/safety.js';
import { familyChoice } from '../../core/focus.js';

/** Die Stufen einer Familie, die angeboten werden, und die Stufe, mit der sie sich öffnet. */
export function familyState(app, fam) {
  return familyChoice(app.exercises(), fam, app.state.kraft?.level?.[fam.id] || 1);
}

/** Reiter "Übungen": oben die Wahl zwischen Beweglichkeit und Kraft, darunter der gewählte Teil. */
export function kraftScreen(app) {
  const kind = app.ui.exKind === 'kraft' ? 'kraft' : 'mobil';
  const mobil = app.exercises().filter((e) => e.group !== 'kraft').length;
  const kraftN = KRAFT_FAMILIES.filter((fam) => familyState(app, fam).open).length;
  const pick = (id, title, sub, n, ic) => h('button', { type: 'button', class: ['art-karte', kind === id && 'an'], id: `art-${id}`, 'aria-pressed': String(kind === id), onClick: () => { if (kind !== id) { app.ui.exKind = id; app.render(); } } },
    h('span', { class: 'art-zeichen', 'aria-hidden': 'true' }, icon(ic, 24)),
    h('strong', {}, title), h('span', { class: 'klein' }, sub), h('span', { class: 'art-zahl' }, `${n} ${n === 1 ? 'Übung' : 'Übungen'}`));
  return h('div', { class: 'spalte' },
    h('h1', {}, 'Übungen'),
    h('div', { class: 'art-wahl', id: 'art-wahl', role: 'group', 'aria-label': 'Art der Übungen' },
      pick('mobil', 'Beweglichkeit', 'Lockern, mobilisieren, entspannen', mobil, 'uebungen'),
      pick('kraft', 'Kraft', 'Stärken ohne Geräte', kraftN, 'kraft')),
    kind === 'kraft' ? kraftPart(app) : libraryScreen(app, { embedded: true }));
}

function kraftPart(app) {
  const gate = app.gate();
  const today = (ex) => allowedToday(ex, app.state, gate).allowed;
  const blockedToday = gate.mode === 'ruhe' || gate.mode === 'entspannung' || gate.maxIntensity < 2;
  const hidden = app.hiddenByLimits('kraft');
  const families = KRAFT_FAMILIES.map((fam) => ({ fam, ...familyState(app, fam) }));

  const programs = KRAFT_PROGRAMS.map((p) => {
    const first = p.families.map((f) => families.find((x) => x.fam.id === f)?.open).find(Boolean);
    const n = p.families.filter((f) => families.find((x) => x.fam.id === f)?.open).length;
    return programCard(app, { id: `kprog-${p.id}`, name: p.name, text: n < p.families.length ? `${p.text} ${n} von ${p.families.length} Übungen passen zu dir.` : p.text, meta: `${p.minutes} Min`, exercise: first || null,
      onClick: () => launch(app, { kraftId: p.id }) });
  });

  const subs = KRAFT_SUBS.map((sub) => {
    const rows = families.filter((x) => x.fam.sub === sub.id && x.open).map(({ fam, offered, open, total }) => {
      const levels = h('span', { class: 'stufen-punkte', 'aria-label': `${offered.size} von ${total} Stufen passen zu dir` },
        fam.levels.map((_, i) => h('span', { class: ['stufen-punkt', offered.has(i + 1) && 'da', open.level === i + 1 && 'gewaehlt'] }, String(i + 1))));
      return h('button', { type: 'button', class: ['reihe reihe-bild', !today(open) && 'gedimmt'], id: `kfam-${fam.id}`, onClick: () => openExercise(app, open) },
        h('span', { class: 'reihe-poster' }, posterImage(open, { variant: '-ende' })),
        h('span', { class: 'reihe-text' }, h('strong', {}, fam.name), h('span', { class: 'klein' }, `Stufe ${open.level} · ${LEVEL_NAME[open.level]}${today(open) ? '' : ' · heute nicht'}`)),
        levels);
    });
    return rows.length ? section(sub.name, h('p', { class: 'klein' }, sub.text), h('div', { class: 'reihen', id: `ksub-${sub.id}` }, rows)) : null;
  });

  return h('div', { class: 'spalte eingebettet', id: 'kraft-teil' },
    h('p', { class: 'vorspann' }, 'Kräftigen ohne Gewichte und ohne Geräte. Eine Matte, ein stabiler Stuhl oder eine Wand genügen.'),
    !app.state.kraft?.ready ? note('info', 'Erst die Eignung, dann die Übung',
      'Keine Kraftübung passt von sich aus zu jedem. Stay Flex bietet dir nur an, was zu deinen Angaben für Rücken, Hüfte und Leiste, Schultern, Nacken, Knie und Handgelenke passt. Solange du nichts einstellst, gilt überall „vorsichtig“: Die Übungen mit der höchsten Belastung bleiben ausgeblendet.',
      h('div', { class: 'knopf-zeile' },
        button('Belastbarkeit einstellen', () => { app.set((s) => setKraftReady(s), { silent: true }); app.go('grenzen'); }, { id: 'kraft-eignung' }),
        button('Passt so', () => app.set((s) => setKraftReady(s)), { id: 'kraft-passt', kind: 'leise' }))) : null,
    blockedToday ? note('ruhe', 'Heute keine Kraftübungen', gate.why[0] || 'Deine Tagesform spricht heute für etwas Sanftes. Ansehen kannst du alles, starten lassen sich die Programme heute nicht.') : null,
    scroller('Programme', programs, { id: 'kraft-programme' }),
    subs,
    h('p', { class: 'klein ausgeblendet', id: 'kraft-ausgeblendet' },
      hidden ? `${hidden === 1 ? 'Eine Übungsstufe ist' : `${hidden} Übungsstufen sind`} ausgeblendet, weil ${hidden === 1 ? 'sie' : 'sie'} nicht zu deinen Einschränkungen ${hidden === 1 ? 'passt' : 'passen'}. ` : 'Im Moment passen alle Stufen zu deinen Einstellungen. ',
      h('button', { type: 'button', class: 'link', id: 'kraft-grenzen', onClick: () => app.go('grenzen') }, 'Einschränkungen und Belastbarkeit')));
}
