// Regeln, nach denen Stay Flex Übungen auswählt oder weglässt. Reine Funktionen, abgedeckt durch tests/safety.test.js.
//
// Es gibt keine Sperre nach ärztlicher Freigabe: Alle Übungen stehen grundsätzlich offen.
// Was bleibt, richtet sich allein nach den eigenen Angaben:
//   - Tagesform und Schmerzstärke bestimmen, was heute vorgeschlagen wird.
//   - Einträge auf der Körperkarte schonen die betroffenen Bereiche.
//   - Selbst hinterlegte Einschränkungen (state.limits) gelten immer.
//   - Eine Übung, die nicht gutgetan hat, wird pausiert und nicht mehr automatisch vorgeschlagen.
//   - Deaktivierte Übungen (Inhaltsverwaltung) werden nie vorgeschlagen.

import { BEREICH_NAME, MOODS } from '../data/texts.js';
import { lastSession } from './state.js';
import { gateAreas } from './bodymap.js';

/** Ab dieser Schmerzstärke gibt es heute keine Bewegung. */
export const PAIN_REST = 7;
/** Ab dieser Schmerzstärke nur sehr sanft und nichts an den schmerzenden Bereichen. */
export const PAIN_GENTLE = 4;
/** Höchste Intensität, die es in der App gibt (1 = sehr sanft, 2 = sanft aktiv). */
export const MAX_INTENSITY = 2;

const ARM_RANK = { 'keine': 0, 'unter-schulter': 1, 'ueber-schulter': 2, 'frei': 2 };
const isCalm = (ex) => ex.category === 'atmung' || ex.category === 'entspannung';
const isKraft = (ex) => ex.group === 'kraft';

/**
 * Kraft & Stabilität: Jede Übung gibt an, wie stark sie einen Bereich belastet (stress 0 bis 3).
 * Du legst je Bereich fest, wie viel du ihm zutraust. Ohne Angabe gilt "vorsichtig":
 * Die höchste Belastungsstufe wird dann nicht angeboten. Keine Übung gilt von sich aus als für alle geeignet.
 */
export const STRESS_AREAS = [['ruecken', 'Rücken'], ['huefte', 'Hüfte und Leiste'], ['schultern', 'Schultern'], ['nacken', 'Nacken'], ['knie', 'Knie'], ['handgelenke', 'Handgelenke']];
export const SENS = [['belastbar', 'Belastbar', 3], ['vorsichtig', 'Vorsichtig', 2], ['empfindlich', 'Empfindlich', 1], ['beschwerden', 'Beschwerden', 0]];
const TOL = Object.fromEntries(SENS.map(([id, , tol]) => [id, tol]));
/** Wie viel Belastung (0 bis 3) ein Bereich laut deinen Angaben verträgt. */
export const tolerance = (limits, area) => TOL[limits?.sens?.[area]] ?? 2;

/** Passt die Übung zu den selbst hinterlegten Einschränkungen? Liefert die Gründe, die dagegen sprechen. */
export function limitReasons(ex, state) {
  const l = state.limits || {};
  const out = [];
  if (l.noLying && (ex.position === 'liegen' || ex.position === 'boden')) out.push('Du möchtest keine Übungen im Liegen oder am Boden.');
  if (l.noStanding && ex.position === 'stehen') out.push('Du möchtest keine Übungen im Stehen.');
  if ((ARM_RANK[ex.armElevation] ?? 0) > (ARM_RANK[l.arms] ?? 1)) out.push('Die Arme gehen höher, als du es eingestellt hast.');
  if (isKraft(ex)) {
    if ((l.maxIntensity || MAX_INTENSITY) < MAX_INTENSITY) out.push('Du hast „nur sehr sanft“ eingestellt. Kraftübungen gehören nicht dazu.');
    for (const [area, name] of STRESS_AREAS) {
      if ((ex.stress?.[area] || 0) > tolerance(l, area)) out.push(`Belastet ${name} stärker, als du es eingestellt hast.`);
    }
    const needs = ex.needs || [];
    if (l.noKneel && needs.includes('knien')) out.push('Du möchtest nicht knien.');
    if (l.noSupport && needs.includes('stuetz')) out.push('Du möchtest dich nicht auf die Hände stützen.');
    if (l.noFree && needs.includes('frei')) out.push('Du möchtest nicht ohne Festhalten stehen.');
  } else if (!isCalm(ex) && ex.intensity > (l.maxIntensity || MAX_INTENSITY)) out.push('Anstrengender, als du es eingestellt hast.');
  for (const a of ex.areas || []) if ((l.avoidAreas || []).includes(a)) out.push(`${BEREICH_NAME[a] || a} möchtest du auslassen.`);
  return out;
}

/**
 * Darf die App diese Übung von sich aus vorschlagen? Nicht, wenn sie pausiert oder deaktiviert ist
 * oder nicht zu den hinterlegten Einschränkungen passt. Von Hand öffnen lässt sie sich trotzdem.
 * @returns {{allowed:boolean, reasons:{code:string,text:string}[]}}
 */
export function exerciseAccess(ex, state) {
  const reasons = [];
  if (ex.status === 'deaktiviert') reasons.push({ code: 'deaktiviert', text: 'Diese Übung ist deaktiviert.' });
  if (state.paused && state.paused[ex.id]) {
    reasons.push({ code: 'pausiert', text: 'Pausiert, weil sie dir zuletzt nicht gutgetan hat.' });
  }
  for (const text of limitReasons(ex, state)) reasons.push({ code: 'einschraenkung', text });
  return { allowed: reasons.length === 0, reasons };
}

/** Schmerzende Bereiche aus dem Check-in (Auswahl der Tagesform plus ausdrücklich genannte Orte). */
export function painAreas(checkin) {
  if (!checkin) return [];
  const set = new Set(checkin.areas || []);
  for (const m of checkin.moods || []) {
    const mood = MOODS.find((x) => x.id === m);
    if (mood && mood.bereich) set.add(mood.bereich);
  }
  set.delete('woanders');
  return [...set];
}

/**
 * Was passt heute?
 * mode:
 *  'ruhe'        starke Schmerzen, keine Bewegung
 *  'entspannung' nur Atmung und Entspannung
 *  'sanft'       eingeschränkt: siehe blockedAreas und gentleAreas
 *  'normal'      alles
 */
export function dayGate(state, checkin, date = checkin?.date) {
  const gate = { mode: 'normal', maxIntensity: Math.min(MAX_INTENSITY, state.limits?.maxIntensity || MAX_INTENSITY), blockedAreas: [], gentleAreas: [], why: [], schon: false };
  const body = date ? gateAreas(state, date, PAIN_GENTLE) : { blocked: [], gentle: [], strongest: 0 };
  // Körperkarte: markierte Bereiche werden geschont, auch ohne Check-in.
  const merge = (g) => {
    if (g.mode === 'ruhe') return g;
    const blocked = new Set([...g.blockedAreas, ...body.blocked]);
    const gentle = new Set([...g.gentleAreas, ...body.gentle].filter((a) => !blocked.has(a)));
    if (blocked.size + gentle.size > g.blockedAreas.length + g.gentleAreas.length) {
      if (g.mode === 'normal') g.mode = 'sanft';
      g.why.push('Die Bereiche, die du auf der Körperkarte markiert hast, schonen wir heute.');
    }
    g.blockedAreas = [...blocked]; g.gentleAreas = [...gentle];
    return g;
  };

  const last = lastSession(state);
  if (last && last.tolerated === false) {
    gate.schon = true;
    gate.maxIntensity = 1;
    gate.why.push('Die letzte Einheit hat dir nicht gutgetan. Deshalb bleibt es heute besonders sanft und kurz.');
  }

  if (!checkin) return merge(gate);
  const pain = Number(checkin.pain) || 0;
  const areas = painAreas(checkin);
  const moods = checkin.moods || [];

  if (pain >= PAIN_REST) {
    return { ...gate, mode: 'ruhe', maxIntensity: 0, blockedAreas: areas,
      why: [`Du hast heute starke Schmerzen angegeben (${pain} von 10). Dann gibt es keine Bewegungsübungen.`] };
  }
  if (moods.includes('entspannen') || moods.includes('muede')) {
    gate.mode = 'entspannung';
    gate.maxIntensity = Math.min(gate.maxIntensity, 1);
    gate.why.push(moods.includes('entspannen') ? 'Du möchtest heute nur entspannen.' : 'Du bist heute müde. Deshalb gibt es nur Ruhiges.');
  }
  if (pain >= PAIN_GENTLE) {
    if (gate.mode === 'normal') gate.mode = 'sanft';
    gate.maxIntensity = Math.min(gate.maxIntensity, 1);
    gate.blockedAreas = areas;
    gate.why.push(`Du hast heute mittlere Schmerzen angegeben (${pain} von 10). Deshalb nur sehr sanft, und die schmerzenden Bereiche lassen wir aus.`);
  } else if (areas.length) {
    // Leichte Beschwerden (bis 3): der Bereich wird nur sehr sanft bewegt.
    gate.gentleAreas = areas;
    if (gate.mode === 'normal') gate.mode = 'sanft';
    gate.why.push('Die Bereiche, die du heute spürst, bewegen wir nur sehr sanft.');
  }
  return merge(gate);
}

/** Darf diese Übung heute in eine Einheit? Kombiniert Pausen und Tagesform. */
export function allowedToday(ex, state, gate) {
  const access = exerciseAccess(ex, state);
  if (!access.allowed) return access;
  const reasons = [];
  const calm = isCalm(ex);

  if (gate.mode === 'ruhe' && !calm) reasons.push({ code: 'ruhe', text: 'Heute keine Bewegungsübungen.' });
  if (gate.mode === 'entspannung' && !calm) reasons.push({ code: 'entspannung', text: 'Heute nur Atmung und Entspannung.' });
  if (isKraft(ex)) {
    // Kraft nur an Tagen ohne Schonung: nicht bei mittleren Schmerzen und nicht, wenn die letzte Einheit nicht gutgetan hat.
    if (gate.mode !== 'ruhe' && gate.mode !== 'entspannung' && gate.maxIntensity < MAX_INTENSITY) reasons.push({ code: 'intensitaet', text: 'Heute keine Kraftübungen, nur sehr Sanftes.' });
  } else if (!calm && ex.intensity > gate.maxIntensity) reasons.push({ code: 'intensitaet', text: 'Heute nur sehr sanfte Übungen.' });

  for (const a of ex.areas || []) {
    if (gate.blockedAreas.includes(a)) reasons.push({ code: 'schmerz-bereich', text: `${BEREICH_NAME[a] || a} lassen wir heute aus.` });
    if (gate.gentleAreas.includes(a) && ex.intensity > 1) reasons.push({ code: 'schmerz-bereich', text: `${BEREICH_NAME[a] || a} heute nur sehr sanft.` });
  }
  return { allowed: reasons.length === 0, reasons };
}

/**
 * Bewertet die Rückmeldung nach einer Einheit.
 * Nicht vertragen heißt: Schmerz gestiegen, "schlechter" angegeben, neue Beschwerden oder Übung abgebrochen.
 */
export function evaluatePost(pre, post, stopped = false) {
  const reasons = [];
  if (stopped) reasons.push('Du hast eine Übung abgebrochen.');
  if (post) {
    if (Number(post.pain) > Number(pre?.pain ?? 0)) reasons.push('Die Schmerzen sind stärker als vorher.');
    if (post.change === 'schlechter') reasons.push('Es hat sich während der Übungen verschlechtert.');
    if (post.newComplaints) reasons.push('Es sind neue Beschwerden aufgetreten.');
  }
  return { tolerated: reasons.length === 0, reasons };
}

/**
 * Wie viele Minuten darf eine Einheit haben? So viele, wie selbst eingestellt.
 * Nach einer schlecht vertragenen Einheit höchstens 3 Minuten. Die App erhöht nie von sich aus.
 */
export function effectiveMinutes(state, gate, wanted = null) {
  let m = Number(wanted) || Number(state.settings.minutes) || 5;
  if (gate && gate.schon) m = Math.min(m, 3);
  return Math.max(2, Math.min(10, m));
}

export const MINUTE_CHOICES = [2, 5, 10];
