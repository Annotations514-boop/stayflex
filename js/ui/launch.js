// Einheiten zusammenstellen und starten: die Einheit des Tages, ein Alltagsprogramm, eine eigene Routine
// oder eine einzelne Übung aus der Bibliothek.

import { composeSession, composeKraft } from '../core/composer.js';
import { KRAFT_PROGRAMS } from '../data/kraft.js';
import { checkinFor } from '../core/state.js';

/** spec: { programId?, routineId?, minutes? }. Leer heißt: automatisch nach Tageszeit und Tagesform. */
export function composeFor(app, spec = {}) {
  if (spec.kraftId) {
    const program = KRAFT_PROGRAMS.find((p) => p.id === spec.kraftId);
    return composeKraft({ exercises: app.exercises(), state: app.state, checkin: checkinFor(app.state, app.today()), date: app.today(), program });
  }
  const routine = spec.routineId ? app.state.routines.find((r) => r.id === spec.routineId) : null;
  return composeSession({
    exercises: app.exercises(), state: app.state, checkin: checkinFor(app.state, app.today()), date: app.today(), slot: app.slot(),
    programId: spec.programId || null, routine: routine || null, minutes: spec.minutes || null,
  });
}

/** Die Einheit des Tages: immer der Vorschlag der App, es gibt keinen festen Plan. */
export function todaysPlan(app) {
  return { spec: {}, plan: composeFor(app, {}) };
}

/** Eine Einheit öffnen. Sie beginnt mit der Vorschau der ersten Übung. */
export function startSession(app, plan, { single = false } = {}) {
  const checkin = checkinFor(app.state, app.today());
  app.ui.session = {
    plan, single, index: 0, phase: 'uebung', state: 'vorschau', startedAt: app.now().toISOString(),
    pre: checkin ? { pain: checkin.pain, areas: checkin.areas || [] } : null,
    post: { pain: null, areas: [], change: null, newComplaints: false, culprits: [], mobility: null },
    stoppedId: null, doneIds: [], doneSeconds: 0, autostart: false,
  };
  app.go('einheit');
}

/**
 * Programm, Routine oder die Einheit des Tages starten.
 * Vor der ersten Einheit des Tages kommt der kurze Check-in, danach geht es von selbst weiter.
 */
export function launch(app, spec = {}) {
  if (!checkinFor(app.state, app.today())) { app.go('checkin', { then: spec }); return; }
  const plan = composeFor(app, spec);
  if (plan.kind === 'session') { startSession(app, plan); return; }
  app.toast(plan.message);
  if (spec.kraftId) { if (app.ui.route.name !== 'kraft') app.go('kraft'); return; }
  if (app.ui.route.name !== 'heute') app.go('heute');
}

/** Eine einzelne Übung öffnen (Bibliothek, Favoriten, Alternativen). */
export function openExercise(app, ex) {
  const plan = {
    kind: 'session', program: { id: 'einzeln', title: ex.name }, items: [{ id: ex.id, seconds: ex.durationSec }],
    totalSec: ex.durationSec, minutes: 1, tags: ex.tags, why: [], gate: app.gate(),
  };
  startSession(app, plan, { single: true });
}
