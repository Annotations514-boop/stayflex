// Tagescheck-in: eine Zahl, ein paar Plättchen, fertig.
// Wird auch direkt vor der ersten Einheit des Tages gezeigt (params.then = was danach starten soll).

import { h } from '../dom.js';
import { button, chips, painScale, iconButton } from '../components.js';
import { MOODS } from '../../data/texts.js';
import { saveCheckin, checkinFor } from '../../core/state.js';
import { entriesOn } from '../../core/bodymap.js';
import { launch } from '../launch.js';

export function checkinScreen(app) {
  const today = app.today();
  const old = checkinFor(app.state, today);
  const then = app.ui.route.params.then || null;
  if (app.ui.ci && app.ui.ci.date !== today) app.ui.ci = null;
  const d = app.ui.ci || (app.ui.ci = { date: today, moods: old?.moods || [], pain: old?.pain ?? null });
  const marked = entriesOn(app.state, today).length;
  const leave = () => { app.ui.ci = null; app.back('heute'); };
  const store = () => app.set((s) => saveCheckin(s, { date: today, time: app.now().toISOString(), moods: d.moods, pain: d.pain, areas: [], note: old?.note || '' }), { silent: true });
  const save = () => {
    store();
    app.ui.ci = null;
    if (then) { launch(app, then); return; }
    app.back('heute');
  };
  return h('div', { class: 'vollseite' },
    h('div', { class: 'vollseite-kopf' }, iconButton('kreuz', 'Schließen', leave, { id: 'checkin-schliessen' })),
    h('div', { class: 'vollseite-inhalt' },
      h('h1', {}, 'Wie geht es dir?'),
      painScale({ id: 'ci-pain', value: d.pain, onChange: (v) => { d.pain = v; app.render(); } }),
      h('h2', { class: 'frage-titel' }, 'Und sonst?'),
      chips({ id: 'ci-mood', multi: true, value: d.moods, label: 'Tagesform', options: MOODS.map((m) => [m.id, m.kurz]), onChange: (v) => { d.moods = v; app.render(); } }),
      then ? null : h('button', { type: 'button', class: 'link', id: 'ci-koerperkarte', onClick: () => { if (d.pain != null) store(); app.ui.ci = null; app.go('koerperkarte'); } },
        marked ? `Körperkarte: ${marked} ${marked === 1 ? 'Bereich' : 'Bereiche'} markiert` : 'Genauer zeigen, wo: zur Körperkarte')),
    h('div', { class: 'vollseite-fuss' },
      button(then ? 'Weiter zur Einheit' : 'Fertig', save, { id: 'ci-speichern', big: true, disabled: d.pain == null, ic: then ? 'pfeil' : null, icEnd: true })));
}
