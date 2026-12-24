// Nach Körperbereich: erst den Bereich wählen (Nacken, Schultern, Arme, Rücken, Hüfte und Leiste, Knie und Beine),
// dann zeigt die Seite Übungen zur Lockerung und zur Stärkung. Ein Umschalter zeigt nur das eine oder das andere.
//
// Die Seite gibt nichts frei: Sie listet nur, was zu Einschränkungen und Belastbarkeit passt (app.exercises()).
// Was heute wegen der Tagesform nicht passt, ist gedimmt und trägt "heute nicht".

import { h } from '../dom.js';
import { icon } from '../icons.js';
import { backBar, button, note, section, segmented } from '../components.js';
import { minutesText } from '../cards.js';
import { posterImage } from '../figure.js';
import { launch, openExercise } from '../launch.js';
import { PROGRAMS } from '../../data/programs.js';
import { FOCUS_AREAS, FOCUS_KINDS } from '../../data/focus.js';
import { LEVEL_NAME } from '../../data/kraft.js';
import { focusLists, focusOverview, kindsShown } from '../../core/focus.js';
import { activeExercises } from '../../core/catalog.js';
import { allowedToday } from '../../core/safety.js';

const WHERE = { sitzen: 'im Sitzen', stehen: 'im Stehen', liegen: 'im Liegen', boden: 'am Boden' };
const KIND_TEXT = {
  lockern: ['Lockerung', 'Sanft bewegen und lösen.'],
  staerken: ['Stärkung', 'Kräftigen und stabilisieren, ohne Gewichte und Geräte.'],
};
const count = (n) => `${n} ${n === 1 ? 'Übung' : 'Übungen'}`;

const context = (app) => ({ offered: app.exercises(), active: activeExercises(app.state), levels: app.state.kraft?.level || {} });

/** Die sechs Körperbereiche als Kacheln (drei nebeneinander). Baustein der Startseite, bewusst anders als die Listen unter "Kraft". */
export function areaRows(app) {
  const ui = app.ui.focus || (app.ui.focus = { kind: 'beides', area: null });
  return h('div', { class: 'kachel-raster', id: 'bereiche' }, focusOverview(context(app)).map(({ area, lockern, staerken, preview }) =>
    h('button', { type: 'button', class: 'bereich-kachel', id: `bereich-${area.id}`, 'aria-label': `${area.name}: ${lockern} zur Lockerung, ${staerken} zur Stärkung`, onClick: () => { ui.area = area.id; app.go('bereich', { area: area.id }); } },
      h('span', { class: 'kachel-bild' }, preview ? posterImage(preview, preview.group === 'kraft' ? { variant: '-ende' } : {}) : null),
      h('strong', {}, area.name),
      h('span', { class: 'klein' }, `${lockern} Lockerung`), h('span', { class: 'klein' }, `${staerken} Stärkung`))));
}

export function focusScreen(app) {
  const ui = app.ui.focus || (app.ui.focus = { kind: 'beides', area: null });
  const ctx = context(app);
  const lists = focusLists(app.ui.route.params.area, ctx);
  // Ohne gültigen Bereich gibt es hier nichts zu zeigen: zurück zur Übersicht.
  if (!lists) { queueMicrotask(() => { app.ui.route = { name: 'heute', params: {} }; app.render({ fresh: true }); }); return h('div', {}); }
  const back = backBar('Start', () => app.back('heute'));

  // ---- Ein Bereich
  const { area, hidden } = lists;
  ui.area = area.id;
  const gate = app.gate();
  const today = (ex) => allowedToday(ex, app.state, gate).allowed;
  const kraftOff = gate.mode === 'ruhe' || gate.mode === 'entspannung' || gate.maxIntensity < 2;
  const shown = kindsShown(ui.kind);
  const pick = (id) => { ui.area = id; app.ui.route.params = { area: id }; app.render(); };

  const row = (e) => {
    const ex = e.type === 'familie' ? e.open : e.ex;
    const ok = today(ex);
    const sub = e.type === 'familie'
      ? `Stufe ${ex.level} · ${LEVEL_NAME[ex.level]}`
      : `${minutesText(ex.durationSec)} · ${WHERE[ex.position] || ''}`;
    const end = e.type === 'familie'
      ? h('span', { class: 'stufen-punkte', 'aria-label': `${e.offered.size} von ${e.total} Stufen passen zu dir` },
          e.fam.levels.map((_, i) => h('span', { class: ['stufen-punkt', e.offered.has(i + 1) && 'da', ex.level === i + 1 && 'gewaehlt'] }, String(i + 1))))
      : h('span', { class: 'reihe-pfeil', 'aria-hidden': 'true' }, icon('weiter', 20));
    return h('button', { type: 'button', class: ['reihe reihe-bild', !ok && 'gedimmt'], id: `bz-${e.id}`, onClick: () => openExercise(app, ex) },
      h('span', { class: 'reihe-poster' }, posterImage(ex, ex.group === 'kraft' ? { variant: '-ende' } : {})),
      h('span', { class: 'reihe-text' }, h('strong', {}, e.type === 'familie' ? e.fam.name : ex.name), h('span', { class: 'klein' }, `${sub}${ok ? '' : ' · heute nicht'}`)),
      end);
  };

  const block = (kind) => {
    const items = lists[kind];
    const [title, text] = KIND_TEXT[kind];
    const out = hidden[kind];
    return section(title,
      h('p', { class: 'klein', id: `zahl-${kind}` }, items.length ? `${text} ${count(items.length)}.` : text),
      items.length ? h('div', { class: 'reihen', id: `liste-${kind}` }, items.map(row))
        : h('p', { class: 'leer', id: `leer-${kind}` }, 'Hier passt gerade nichts zu deinen Einschränkungen. Ändern kannst du sie im Menü unter Profil.'),
      out ? h('p', { class: 'klein ausgeblendet', id: `aus-${kind}` }, `${out === 1 ? 'Eine weitere Übung ist' : `${out} weitere Übungen sind`} ausgeblendet, weil ${out === 1 ? 'sie' : 'sie'} nicht zu deinen Einschränkungen ${out === 1 ? 'passt' : 'passen'}. `,
        h('button', { type: 'button', class: 'link', id: `grenzen-${kind}`, onClick: () => app.go('grenzen') }, 'Einschränkungen ansehen')) : null);
  };

  const chipRow = h('div', { class: 'reihe-scroll kategorien', id: 'bereich-wahl', role: 'group', 'aria-label': 'Körperbereich' },
    FOCUS_AREAS.map((a) => h('button', { type: 'button', class: ['chip', a.id === area.id && 'gewaehlt'], id: `bw-${a.id}`, 'aria-pressed': String(a.id === area.id), onClick: () => pick(a.id) }, a.name)));
  // Der gewählte Bereich soll in der Reihe zu sehen sein, auch wenn er rechts außerhalb liegt.
  requestAnimationFrame(() => {
    const chip = chipRow.querySelector('.gewaehlt');
    if (chip) chipRow.scrollLeft = Math.max(0, chip.offsetLeft - chipRow.offsetLeft - (chipRow.clientWidth - chip.offsetWidth) / 2);
  });

  return h('div', { class: 'spalte' }, back,
    h('h1', {}, area.name),
    h('p', { class: 'vorspann' }, area.text),
    chipRow,
    PROGRAMS.filter((p) => p.areas?.includes(area.id)).map((p) => h('div', { class: 'bereich-programm' },
      h('h2', {}, p.name), h('p', {}, `${p.text} · ${p.minutes} Minuten`),
      button('Programm starten', () => launch(app, { programId: p.id }), { id: `bereich-prog-${p.id}`, ic: 'play' }))),
    segmented({ id: 'art', label: 'Was möchtest du?', value: ui.kind, options: FOCUS_KINDS, onChange: (v) => { ui.kind = v; app.render(); } }),
    shown.includes('staerken') && kraftOff ? note('ruhe', 'Heute keine Kraftübungen', gate.why[0] || 'Deine Tagesform spricht heute für etwas Sanftes. Ansehen kannst du alles.') : null,
    shown.map(block));
}
