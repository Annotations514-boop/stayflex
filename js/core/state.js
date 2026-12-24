// Datenmodell und alle Zustandsänderungen als reine Funktionen (kein DOM, kein Speicherzugriff).
// Jede Funktion gibt einen neuen Zustand zurück. So lassen sich die Sicherheitsregeln automatisch testen.

import { walkingEnergy, parseSpeed, BODY_LIMITS } from './energy.js';

export const STATE_VERSION = 2;

export function defaultState() {
  return {
    v: STATE_VERSION,
    onboarded: false,
    profile: { name: '', model: 'mann' },   // model: welche 3D-Figur die Übungen zeigt
    // Einschränkungen, die du selbst hinterlegst. Die automatische Auswahl hält sich immer daran.
    limits: { arms: 'unter-schulter', noLying: false, noStanding: false, avoidAreas: [], maxIntensity: 2,
      sens: {}, noKneel: false, noSupport: false, noFree: false },   // Kraft: Belastbarkeit je Bereich (safety.SENS), nicht knien, nicht stützen, nicht frei stehen
    kraft: { level: {}, ready: false },   // gewählte Stufe je Übungsfamilie (1 bis 3); ready: Eignung wurde einmal angesehen
    bodymap: [],            // { date, region, intensity, kind }
    routines: [],           // { id, name, items: [exerciseId] }
    content: { overrides: {}, custom: [], categories: [] },   // Inhaltsverwaltung, siehe core/catalog.js
    anamnese: {},
    anamneseDate: null,
    checkins: [],           // { date, time, moods, pain, areas, note }
    sessions: [],           // { id, date, time, program, items, seconds, pre, post, completed, tolerated, stoppedAt }
                            // eigene Einheit (Walkingpad, Spaziergang ...): zusätzlich own: true, items ist leer
    own: { name: 'Walkingpad', minutes: 20, speed: null },   // zuletzt eingetragene eigene Einheit, als Vorschlag für die nächste; speed in km/h oder null
    body: { height: null, weight: null, age: null, sex: null },   // nur für die Schätzung des Kalorienverbrauchs: cm, kg, Jahre, 'mann' | 'frau'
    paused: {},             // exerciseId -> { date, reason }
    favorites: [],
    settings: {
      voice: false,
      autoPreview: true,    // Vorschau der Übung läuft von selbst
      voiceSource: 'auto',  // 'auto' | 'geraet' | 'claude'
      captions: true,
      signals: false,       // leise Töne bei Phasenwechsel und am Ende
      keepAwake: false,     // Versuch: beim Timer einer eigenen Einheit den Bildschirm anlassen (services/awake.js)
      speed: 1,
      largeText: false,
      highContrast: false,
      minutes: 5,
      reminders: {
        morgen: { on: false, time: '07:30' },
        pause: { on: false, time: '11:00' },
        abend: { on: false, time: '20:00' },
      },
    },
    seenMilestones: [],
  };
}

/** Übernimmt gespeicherte Daten und füllt fehlende Felder auf. Unbekanntes wird verworfen. */
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export function migrate(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const s = { ...base, ...raw, v: STATE_VERSION };
  s.profile = { ...base.profile, ...(raw.profile || {}) };
  if (s.profile.model !== 'frau') s.profile.model = 'mann';
  s.limits = { ...base.limits, ...(raw.limits && typeof raw.limits === 'object' ? raw.limits : {}) };
  if (!Array.isArray(s.limits.avoidAreas)) s.limits.avoidAreas = [];
  if (!['keine', 'unter-schulter', 'frei'].includes(s.limits.arms)) s.limits.arms = 'unter-schulter';
  s.limits.maxIntensity = s.limits.maxIntensity === 1 ? 1 : 2;
  if (!s.limits.sens || typeof s.limits.sens !== 'object' || Array.isArray(s.limits.sens)) s.limits.sens = {};
  const k = raw.kraft && typeof raw.kraft === 'object' ? raw.kraft : {};
  s.kraft = { level: k.level && typeof k.level === 'object' ? k.level : {}, ready: !!k.ready };
  for (const k of ['bodymap', 'routines']) if (!Array.isArray(s[k])) s[k] = [];
  delete s.weekPlan; // den festen Wochenplan gibt es seit 2.1 nicht mehr
  const c = raw.content && typeof raw.content === 'object' ? raw.content : {};
  s.content = {
    overrides: c.overrides && typeof c.overrides === 'object' ? c.overrides : {},
    custom: Array.isArray(c.custom) ? c.custom.filter(isObj) : [],
    categories: Array.isArray(c.categories) ? c.categories : [],
  };
  delete s.clearance; // frühere Versionen kannten Freigaben und Warnsignale; beides gibt es nicht mehr
  delete s.redFlag;
  s.settings = { ...base.settings, ...(raw.settings || {}),
    reminders: { ...base.settings.reminders, ...(raw.settings?.reminders || {}) } };
  for (const k of ['checkins', 'sessions', 'favorites', 'seenMilestones']) if (!Array.isArray(s[k])) s[k] = [];
  // Einträge, die keine sind (von Hand veränderte Sicherung), würden jede Seite abbrechen lassen.
  for (const k of ['checkins', 'sessions', 'routines', 'bodymap']) s[k] = s[k].filter(isObj);
  s.favorites = s.favorites.filter((x) => typeof x === 'string');
  if (!s.paused || typeof s.paused !== 'object') s.paused = {};
  if (!s.anamnese || typeof s.anamnese !== 'object') s.anamnese = {};
  const o = raw.own && typeof raw.own === 'object' ? raw.own : {};
  s.own = { name: ownName(o.name) || base.own.name, minutes: ownMinutes(o.minutes ?? base.own.minutes), speed: parseSpeed(o.speed) };
  s.body = cleanBody(raw.body);
  return s;
}

export function saveAnamnese(state, answers, date) {
  return { ...state, anamnese: { ...answers }, anamneseDate: date };
}

export function completeOnboarding(state) {
  return { ...state, onboarded: true };
}

/** Speichert den Check-in des Tages. Ein zweiter Check-in am selben Tag ersetzt den ersten. */
export function saveCheckin(state, checkin) {
  const rest = state.checkins.filter((c) => c.date !== checkin.date);
  return { ...state, checkins: [...rest, checkin].sort((a, b) => a.date.localeCompare(b.date)) };
}

export function checkinFor(state, date) {
  return state.checkins.find((c) => c.date === date) || null;
}

export function pauseExercise(state, id, date, reason) {
  return { ...state, paused: { ...state.paused, [id]: { date, reason } }, favorites: state.favorites };
}

export function resumeExercise(state, id) {
  const paused = { ...state.paused };
  delete paused[id];
  return { ...state, paused };
}

export function toggleFavorite(state, id) {
  const has = state.favorites.includes(id);
  return { ...state, favorites: has ? state.favorites.filter((f) => f !== id) : [...state.favorites, id] };
}

export function recordSession(state, session) {
  return { ...state, sessions: [...state.sessions, session] };
}

export function updateSettings(state, patch) {
  return { ...state, settings: { ...state.settings, ...patch } };
}

export function markMilestonesSeen(state, ids) {
  const set = new Set([...state.seenMilestones, ...ids]);
  return { ...state, seenMilestones: [...set] };
}

/** Die letzte Einheit aus der App. Eigene Einheiten zählen hier nicht: Über sie gibt es keine Rückmeldung, wie sie bekommen sind. */
export function lastSession(state) {
  for (let i = state.sessions.length - 1; i >= 0; i--) if (!state.sessions[i].own) return state.sessions[i];
  return null;
}

// ---- Eigene Einheit (Walkingpad, Spaziergang, Radfahren ...)

export const OWN_MIN = 1, OWN_MAX = 240;
export const ownName = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 30);
export const ownMinutes = (v) => Math.max(OWN_MIN, Math.min(OWN_MAX, Math.round(Number(v)) || OWN_MIN));

/**
 * Eine eigene Einheit eintragen. Sie zählt im Verlauf wie jede andere abgeschlossene Einheit (Einheiten, Minuten, Tage),
 * enthält aber keine Übungen der App und ändert nichts an Tagesform, Pausen oder Schonung.
 * entry: { name, minutes, date, time, speed }. Ohne Namen wird nichts gespeichert.
 * Mit Tempo (km/h, nur fürs Gehen) und vollständigen Körperangaben kommt eine grobe Schätzung des Verbrauchs dazu (core/energy.js).
 * Die Liste bleibt nach Tagen geordnet, auch wenn ein früherer Tag nachgetragen wird.
 */
export function addOwnSession(state, entry) {
  const name = ownName(entry.name);
  if (!name || !entry.date) return state;
  const minutes = ownMinutes(entry.minutes);
  const speed = parseSpeed(entry.speed);
  const energy = walkingEnergy({ kmh: speed, minutes, body: state.body });
  const session = { id: entry.id || `o${Date.now().toString(36)}`, own: true, date: entry.date, time: entry.time || null, program: name, items: [],
    seconds: minutes * 60, pre: null, post: null, completed: true, tolerated: true, stoppedAt: null,
    speed, kcal: energy ? energy.total : null, kcalExtra: energy ? energy.extra : null };
  let at = state.sessions.length;
  while (at > 0 && state.sessions[at - 1].date > session.date) at--;
  const sessions = [...state.sessions.slice(0, at), session, ...state.sessions.slice(at)];
  return { ...state, sessions, own: { name, minutes, speed } };
}

/** Körperangaben prüfen: Zahlen im zulässigen Bereich, sonst null. */
export function cleanBody(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  const num = (k) => { const n = Math.round(Number(String(b[k] ?? '').replace(',', '.')) * 10) / 10; const [lo, hi] = BODY_LIMITS[k]; return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
  return { height: num('height'), weight: num('weight'), age: num('age') == null ? null : Math.round(num('age')), sex: b.sex === 'mann' || b.sex === 'frau' ? b.sex : null };
}
/** Größe, Gewicht, Alter und Geschlecht für die Schätzung des Kalorienverbrauchs speichern. */
export function setBody(state, body) { return { ...state, body: cleanBody({ ...state.body, ...body }) }; }

/** Eine eigene Einheit wieder entfernen. Einheiten aus der App lassen sich so nicht löschen. */
export function removeOwnSession(state, id) {
  return { ...state, sessions: state.sessions.filter((s) => !(s.own && s.id === id)) };
}

/** Namen früherer eigener Einheiten, die neuesten zuerst, jeder nur einmal. */
export function ownNames(state, n = 4) {
  const out = [];
  for (let i = state.sessions.length - 1; i >= 0 && out.length < n; i--) {
    const s = state.sessions[i];
    if (s.own && s.program && !out.includes(s.program)) out.push(s.program);
  }
  return out;
}

export function setProfile(state, patch) {
  return { ...state, profile: { ...state.profile, ...patch } };
}
/** Stufe (1 bis 3) für eine Übungsfamilie im Bereich Kraft wählen. */
export function setKraftLevel(state, family, level) {
  const n = Math.max(1, Math.min(3, Math.round(Number(level)) || 1));
  return { ...state, kraft: { ...state.kraft, level: { ...state.kraft.level, [family]: n } } };
}
/** Die Eignung für Kraftübungen wurde angesehen und bestätigt. */
export function setKraftReady(state) { return { ...state, kraft: { ...state.kraft, ready: true } }; }

export function setLimits(state, patch) {
  return { ...state, limits: { ...state.limits, ...patch } };
}

/** Eigene Routine speichern (neu oder geändert). Leere Routinen werden nicht gespeichert. */
export function saveRoutine(state, routine) {
  const items = (routine.items || []).filter(Boolean).slice(0, 12);
  const name = String(routine.name || '').trim().slice(0, 40);
  if (!name || !items.length) return state;
  const id = routine.id || `r${Date.now().toString(36)}`;
  const rest = state.routines.filter((r) => r.id !== id);
  return { ...state, routines: [...rest, { id, name, items }] };
}
export function deleteRoutine(state, id) {
  return { ...state, routines: state.routines.filter((r) => r.id !== id) };
}


// ---- Inhaltsverwaltung

/** Änderungen an einer eingebauten Übung speichern. Leere Änderung entfernt den Eintrag. */
export function setOverride(state, id, patch) {
  const overrides = { ...state.content.overrides };
  const next = { ...(overrides[id] || {}), ...patch };
  for (const k of Object.keys(next)) if (next[k] == null || next[k] === '') delete next[k];
  if (Object.keys(next).length) overrides[id] = next; else delete overrides[id];
  return { ...state, content: { ...state.content, overrides } };
}
export function resetOverride(state, id) {
  const overrides = { ...state.content.overrides };
  delete overrides[id];
  return { ...state, content: { ...state.content, overrides } };
}
/** Eigene Übung speichern. Sie braucht eine Bewegungsvorlage (template) und einen Namen. */
export function saveCustomExercise(state, ex) {
  if (!ex.id || !ex.template || !String(ex.name || '').trim()) return state;
  const rest = state.content.custom.filter((c) => c.id !== ex.id);
  return { ...state, content: { ...state.content, custom: [...rest, ex] } };
}
export function deleteCustomExercise(state, id) {
  return {
    ...state,
    content: { ...state.content, custom: state.content.custom.filter((c) => c.id !== id) },
    favorites: state.favorites.filter((f) => f !== id),
    routines: state.routines.map((r) => ({ ...r, items: r.items.filter((i) => i !== id) })).filter((r) => r.items.length),
  };
}
export function saveCategory(state, cat) {
  const name = String(cat.name || '').trim().slice(0, 30);
  if (!cat.id || !name) return state;
  const rest = state.content.categories.filter((c) => c.id !== cat.id);
  return { ...state, content: { ...state.content, categories: [...rest, { id: cat.id, name }] } };
}
export function deleteCategory(state, id) {
  return { ...state, content: { ...state.content, categories: state.content.categories.filter((c) => c.id !== id) } };
}
