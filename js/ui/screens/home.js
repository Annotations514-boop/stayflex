// Start: die Übungen zuerst.
//   1. Begrüßung mit Tagesform   2. Übungen nach Körperbereich, darunter "Alle Übungen"
//   3. die Einheit des Tages mit „Jetzt bewegen“ und den kurzen Einheiten   4. diese Woche
// An einem Ruhetag (starke Schmerzen im Check-in) steht der Hinweis dazu ganz oben.

import { h } from '../dom.js';
import { icon } from '../icons.js';
import { button } from '../components.js';
import { todaysPlan, launch, startSession } from '../launch.js';
import { areaRows } from './focus.js';
import { MOODS } from '../../data/texts.js';
import { checkinFor } from '../../core/state.js';
import { formatDay } from '../../core/dates.js';
import { weekOverview } from '../../core/progress.js';

const GREETING = { morgen: 'Guten Morgen', tag: 'Hallo', abend: 'Guten Abend' };
const SHORT = [2, 5, 10];

export function homeScreen(app) {
  const { state } = app;
  const today = app.today();
  const checkin = checkinFor(state, today);
  const { spec, plan } = todaysPlan(app);
  const name = state.profile.name.trim();
  const week = weekOverview(state, today);
  const kids = [];

  // 1. Begrüßung, darunter leise die Tagesform
  const mood = checkin ? [`Schmerz ${checkin.pain} von 10`, ...(checkin.moods || []).map((m) => MOODS.find((x) => x.id === m)?.kurz).filter(Boolean)].join(' · ') : null;
  kids.push(h('div', { class: 'gruss' },
    h('p', { class: 'ueber' }, formatDay(today)),
    h('h1', {}, name ? `${GREETING[app.slot()]}, ${name}` : GREETING[app.slot()]),
    h('button', { type: 'button', class: 'befinden-karte', id: 'befinden', onClick: () => app.go('checkin') },
      icon('koerper', 30),
      h('span', { class: 'befinden-text' },
        h('strong', {}, mood ? 'Deine Tagesform' : 'Wie geht es dir heute?'),
        h('span', {}, mood || 'Schmerzen eintragen und am Körper zeigen')),
      icon('pfeil', 22))));

  // Ruhetag: steht über allem anderen
  if (plan.kind === 'skip') {
    kids.push(h('section', { class: 'held held-ruhe', id: 'ruhetag' },
      h('p', { class: 'ueber' }, plan.title),
      h('h2', {}, plan.message),
      plan.why.map((w) => h('p', { class: 'klein' }, w)),
      plan.optional ? button(`${plan.optional.program.title} · ${plan.optional.minutes} Min`, () => startSession(app, plan.optional), { id: 'einheit-optional', kind: 'leise', ic: 'play' }) : null));
  }

  // 2. Übungen nach Körperbereich
  kids.push(h('section', { class: 'band', id: 'uebungen', 'aria-label': 'Übungen nach Körperbereich' },
    h('div', { class: 'band-kopf' }, h('h2', {}, 'Wo möchtest du ansetzen?')),
    h('p', { class: 'klein' }, 'Tippe einen Bereich an. Du bekommst Übungen zur Lockerung und zur Stärkung.'),
    areaRows(app)));

  // 3. Die Einheit des Tages
  if (plan.kind !== 'skip') {
    const items = plan.items.map((i) => app.ex(i.id));
    const where = plan.tags.onChair ? 'im Sitzen' : items.every((e) => e.position === 'liegen') ? 'im Liegen' : 'im Sitzen und Stehen';
    kids.push(h('section', { class: 'tages', id: 'tages', 'aria-label': 'Einheit des Tages' },
      h('p', { class: 'ueber akzent', id: 'einheit-art' }, 'Heute für dich'),
      h('h2', { id: 'einheit-titel' }, plan.program.title),
      h('p', { class: 'held-meta', id: 'einheit-meta' }, `${plan.minutes} Minuten · ${items.length} ${items.length === 1 ? 'Übung' : 'Übungen'} · ${where}`),
      button('Jetzt bewegen', () => launch(app, spec), { id: 'start', big: true, ic: 'play' }),
      h('div', { class: 'kurz-reihe', id: 'kurz', role: 'group', 'aria-label': 'Andere Dauer' },
        h('span', { class: 'klein' }, 'Oder:'),
        SHORT.map((m) => h('button', { type: 'button', class: 'chip', id: `kurz-${m}`, 'aria-label': `${m} Minuten`, onClick: () => launch(app, { minutes: m }) }, `${m} Min`))),
      plan.why.length ? h('button', { type: 'button', class: 'link leise', id: 'warum', onClick: () => app.ask({ title: 'Warum diese Einheit?', body: h('ul', { class: 'liste' }, plan.why.map((w) => h('li', {}, w))), actions: [{ text: 'Verstanden', onClick: () => app.closeDialog() }] }) }, 'Warum diese Einheit?') : null));
  }

  // 4. Diese Woche
  kids.push(h('section', { class: 'woche', id: 'woche', 'aria-label': 'Diese Woche' },
    h('div', { class: 'band-kopf' }, h('h2', {}, 'Diese Woche'), h('button', { type: 'button', class: 'link leise', id: 'zum-verlauf', onClick: () => app.go('verlauf') }, 'Verlauf')),
    h('div', { class: 'woche-tage' }, week.days.map((d) => h('div', { class: ['woche-tag', d.sessions && 'gemacht', d.today && 'heute', d.future && 'zukunft'], 'aria-label': `${d.label}: ${d.sessions ? `${d.minutes} Minuten` : 'nichts'}` },
      h('span', { class: 'woche-punkt' }, d.sessions ? icon('haken', 14) : null), h('span', { class: 'woche-name' }, d.label)))),
    h('p', { class: 'klein', id: 'woche-zahlen' }, week.sessions ? `${week.sessions} ${week.sessions === 1 ? 'Einheit' : 'Einheiten'} · ${week.minutes} Minuten` : 'Jede kleine Einheit zählt.')));

  return h('div', { class: 'spalte start' }, kids);
}
