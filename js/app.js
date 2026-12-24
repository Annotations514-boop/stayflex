// Einstieg: Zustand laden, Bildschirme zeichnen, Navigation.
// Die App kommt ohne Framework und ohne Build-Schritt aus. Jeder Bildschirm ist eine Funktion,
// die aus dem aktuellen Zustand ein DOM-Element baut.

import { h } from './ui/dom.js';
import { icon, logo, wordmark } from './ui/icons.js';
import { dialog } from './ui/components.js';
import { createStorage } from './services/storage.js';
import { createVoice } from './services/voice.js';
import { initDownloads } from './services/export.js';
import { dayKey, daySlot } from './core/dates.js';
import { defaultState } from './core/state.js';

import { createSignals } from './services/signals.js';
import { activeExercises, exerciseById } from './core/catalog.js';
import { dayGate, limitReasons } from './core/safety.js';
import { checkinFor } from './core/state.js';
import { setModel } from './ui/figure.js';
import { onboardingScreen } from './ui/screens/onboarding.js';
import { homeScreen } from './ui/screens/home.js';
import { checkinScreen } from './ui/screens/checkin.js';
import { sessionScreen, canSwipeAway } from './ui/screens/session.js';
import { libraryScreen } from './ui/screens/library.js';
import { planScreen, routineScreen } from './ui/screens/plan.js';
import { progressScreen } from './ui/screens/progress.js';
import { meScreen, limitsScreen } from './ui/screens/me.js';
import { knowledgeScreen } from './ui/screens/knowledge.js';
import { menuScreen } from './ui/screens/menu.js';
import { bodymapScreen } from './ui/screens/bodymap.js';
import { adminScreen, adminExerciseScreen } from './ui/screens/admin.js';
import { settingsScreen, anamneseScreen, reportScreen } from './ui/screens/settings.js';
import { kraftScreen } from './ui/screens/kraft.js';
import { focusScreen } from './ui/screens/focus.js';
import { ownScreen, ownTimerScreen, bodyScreen, loadOwnTimer } from './ui/screens/own.js';

const storage = createStorage();
const TABS = [
  { name: 'heute', text: 'Start', ic: 'heute' },
  { name: 'kraft', text: 'Übungen', ic: 'uebungen' },
  { name: 'eigene', text: 'Walkingpad', ic: 'gehen' },
  { name: 'wissen', text: 'Wissen', ic: 'wissen' },
  { name: 'menue', text: 'Menü', ic: 'menue' },
];
const SCREENS = {
  kraft: kraftScreen, bereich: focusScreen, eigene: ownScreen, 'eigene-zeit': ownTimerScreen, onboarding: onboardingScreen, heute: homeScreen, checkin: checkinScreen, einheit: sessionScreen, bibliothek: libraryScreen, koerperdaten: bodyScreen,
  plan: planScreen, routine: routineScreen, verlauf: progressScreen, ich: meScreen, wissen: knowledgeScreen, menue: menuScreen, grenzen: limitsScreen, koerperkarte: bodymapScreen,
  verwaltung: adminScreen, 'verwaltung-uebung': adminExerciseScreen,
  einstellungen: settingsScreen, angaben: anamneseScreen, bericht: reportScreen,
};
// Bildschirme ohne Kopfzeile und Navigation: Sie füllen die ganze Fläche.
const BARE = new Set(['onboarding', 'einheit', 'checkin', 'eigene-zeit']);
// Unterseiten: Kopfzeile ja, aber keine Navigation unten.
const SUB = new Set(['bereich', 'bibliothek', 'verlauf', 'ich', 'plan', 'koerperdaten', 'einstellungen', 'angaben', 'bericht', 'routine', 'grenzen', 'koerperkarte', 'verwaltung', 'verwaltung-uebung']);
// Diese Bildschirme kommen nicht in den Verlauf (man kehrt nicht per "Zurück" in sie hinein).
const TRANSIENT = new Set(['onboarding', 'einheit', 'checkin', 'eigene-zeit']);

let cleanups = [];
const emptyUi = () => ({ route: { name: 'heute', params: {} }, history: [], forward: [], dialog: null, toast: null });

export const app = {
  state: defaultState(),
  ui: emptyUi(),
  voice: null,
  signals: null,
  storage,
  emptyUi,

  /** Aktuelle Zeit. Für Tests überschreibbar (window.__movaNow = ISO-Zeit). */
  now() { return window.__movaNow ? new Date(window.__movaNow) : new Date(); },
  today() { return dayKey(this.now()); },
  slot() { return daySlot(this.now()); },
  /**
   * Übungen, die die App anbietet: aktiv, vollständig aufbereitet und passend zu den hinterlegten Einschränkungen.
   * Was nicht passt, erscheint weder in der Bibliothek noch in Vorschlägen, Programmen oder Alternativen.
   */
  exercises() {
    const st = this.state;
    if (this._exFor !== st) { this._exFor = st; this._ex = activeExercises(st).filter((e) => !limitReasons(e, st).length); }
    return this._ex;
  },
  /** Wie viele Übungen wegen der Einschränkungen ausgeblendet sind. */
  hiddenByLimits(group = null) {
    const of = (list) => (group === 'kraft' ? list.filter((e) => e.group === 'kraft') : group === 'mobil' ? list.filter((e) => e.group !== 'kraft') : list).length;
    return of(activeExercises(this.state)) - of(this.exercises());
  },
  /** Übung nach id, auch deaktivierte oder gelöschte (dann undefined). */
  ex(id) { return exerciseById(this.state)[id]; },
  /** Was passt heute? Tagesform, Körperkarte, Einschränkungen. */
  gate() { return dayGate(this.state, checkinFor(this.state, this.today()), this.today()); },

  /** Zustand ändern und speichern. fn bekommt den alten Zustand und gibt den neuen zurück. */
  set(fn, { silent = false } = {}) {
    this.state = fn(this.state);
    storage.saveNow(this.state); // sofort speichern: Gesundheitsangaben sollen nicht an einem Timer hängen
    if (!silent) this.render();
  },

  /** Zu einem Bildschirm wechseln. Der bisherige kommt in den Verlauf, damit "Zurück" und Wischen funktionieren. */
  go(name, params = {}) {
    if (name === 'uebungen') name = 'heute';   // die Übungen sind die Startseite
    const cur = this.ui.route;
    const same = cur.name === name && JSON.stringify(cur.params || {}) === JSON.stringify(params);
    // Richtung des Übergangs: zwischen zwei Punkten der Leiste nach ihrer Reihenfolge, sonst "eine Ebene tiefer".
    const from = TABS.findIndex((t) => t.name === cur.name), to = TABS.findIndex((t) => t.name === name);
    this.ui.motion = same ? null : from >= 0 && to >= 0 ? (to > from ? 'rechts' : 'links') : 'vor';
    if (!same && !TRANSIENT.has(cur.name)) {
      this.ui.history.push(cur);
      if (this.ui.history.length > 40) this.ui.history.shift();
      this.ui.forward = [];
    }
    this.ui.route = { name, params };
    this.render({ fresh: true });
  },

  /** Einen Bildschirm zurück. Ohne Verlauf geht es zum angegebenen Ausweichziel. */
  back(fallback = null) {
    const cur = this.ui.route;
    const prev = this.ui.history.pop();
    if (prev && !TRANSIENT.has(cur.name)) this.ui.forward.push(cur);
    else if (!prev && (!fallback || fallback === cur.name)) return false;
    this.ui.route = prev || { name: fallback, params: {} };
    this.ui.motion = 'zurueck';
    this.render({ fresh: true });
    return true;
  },

  /** Wieder vor, nachdem man zurückgegangen ist. */
  forwardNav() {
    const next = this.ui.forward.pop();
    if (!next) return false;
    this.ui.history.push(this.ui.route);
    this.ui.route = next;
    this.ui.motion = 'vor';
    this.render({ fresh: true });
    return true;
  },

  /** Beim nächsten Zeichnen aufräumen (z. B. laufende Animation stoppen). */
  onCleanup(fn) { cleanups.push(fn); },

  /**
   * Rückfrage über der Seite. Die Seite darunter wird dabei nicht neu gezeichnet,
   * damit eine laufende Animation bestehen bleibt.
   */
  ask(opts) {
    this.closeDialog();
    this.ui.dialog = opts;
    const node = dialog(opts);
    document.getElementById('app').append(node);
    node.querySelector('#dialog-titel')?.focus();
  },
  closeDialog() {
    this.ui.dialog = null;
    document.querySelector('.dialog-hintergrund')?.remove();
  },
  toast(text) {
    document.querySelector('.toast')?.remove();
    clearTimeout(this._toastTimer);
    const node = h('div', { class: 'toast', role: 'status' }, text);
    document.getElementById('app').append(node);
    this._toastTimer = setTimeout(() => node.remove(), 4200);
  },

  render({ fresh = false, focus = true } = {}) {
    const root = document.getElementById('app');
    const activeId = document.activeElement && document.activeElement.id;
    const main0 = root.querySelector('main');
    const scroll = main0 ? main0.scrollTop : 0;
    const toast = root.querySelector('.toast');

    for (const fn of cleanups) { try { fn(); } catch { /* weiter */ } }
    cleanups = [];
    this.ui.dialog = null;

    if (!this.state.onboarded && this.ui.route.name !== 'onboarding') this.ui.route = { name: 'onboarding', params: {} };
    const route = this.ui.route;
    const html = document.documentElement;
    html.dataset.kontrast = this.state.settings.highContrast ? 'hoch' : 'normal';
    html.dataset.schrift = this.state.settings.largeText ? 'gross' : 'normal';
    setModel(this.state.profile.model);

    const screen = (SCREENS[route.name] || homeScreen)(this);
    const bare = BARE.has(route.name);
    const sub = SUB.has(route.name);

    const kids = [];
    if (!bare) {
      kids.push(h('header', { class: 'kopfzeile' }, h('div', { class: 'kopf-marke' }, logo(28), wordmark())));
    }
    // Übergang beim Wechsel des Bildschirms: Der neue Inhalt blendet ein und gleitet ein kurzes Stück aus der Richtung,
    // in die man gegangen ist. Nur bei einem echten Wechsel, nie beim bloßen Neuzeichnen. Im Training nur Einblenden.
    const motion = fresh ? this.ui.motion : null;
    this.ui.motion = null;
    kids.push(h('main', { id: 'inhalt', class: `bild-${route.name}`, tabindex: '-1', 'data-wechsel': motion ? (bare ? 'ein' : motion) : null }, screen));
    if (!bare && !sub) {
      kids.push(h('nav', { class: 'leiste', 'aria-label': 'Hauptnavigation' }, h('div', { class: 'leiste-innen' }, TABS.map((t) =>
        h('button', { type: 'button', id: `nav-${t.name}`, class: ['leiste-knopf', route.name === t.name && 'aktiv'], 'aria-current': route.name === t.name ? 'page' : null, onClick: () => this.go(t.name) },
          icon(t.ic, 22), h('span', {}, t.text))))));
    }
    if (toast) kids.push(toast);
    root.replaceChildren(...kids);

    const main = root.querySelector('main');
    if (fresh) {
      main.scrollTop = 0;
      const head = main.querySelector('h1');
      if (head && focus) { head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
    } else {
      main.scrollTop = scroll;
      if (activeId) document.getElementById(activeId)?.focus({ preventScroll: true });
    }
  },
};

// Wischen wie auf dem iPhone: nach rechts wischen geht einen Bildschirm zurück, nach links wieder vor.
// Während einer laufenden Übung ist das Wischen aus, damit man sie nicht versehentlich verlässt.
function initSwipe() {
  let t0 = null;
  const root = document.getElementById('app');
  root.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    const blocked = e.touches.length !== 1 || (e.target.closest && e.target.closest('input, textarea, select, .skala, .reihe-scroll, .dialog'));
    t0 = blocked ? null : { x: t.clientX, y: t.clientY, time: Date.now() };
  }, { passive: true });
  root.addEventListener('touchend', (e) => {
    if (!t0) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - t0.x, dy = t.clientY - t0.y, dt = Date.now() - t0.time;
    t0 = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 50 || Math.abs(dx) < Math.abs(dy) * 2 || dt > 800) return;
    if (app.ui.dialog) return;
    const name = app.ui.route.name;
    if (name === 'onboarding' || name === 'eigene-zeit') return;   // ein laufender Timer wird nicht weggewischt
    if (name === 'einheit') {
      if (dx > 0 && canSwipeAway(app)) { app.ui.session = null; app.back('heute'); }
      return;
    }
    if (dx > 0) app.back(name === 'heute' ? null : 'heute'); else app.forwardNav();
  }, { passive: true });
}

function start(saved) {
  app.state = storage.load();
  app.voice = createVoice(() => app.state.settings);
  app.signals = createSignals(() => app.state.settings);
  if (saved && saved.route && SCREENS[saved.route.name] && !TRANSIENT.has(saved.route.name)) app.ui.route = saved.route;
  // Lief beim letzten Mal ein Timer für eine eigene Einheit, geht es dort weiter.
  const timer = app.state.onboarded ? loadOwnTimer(app.now().getTime()) : null;
  if (timer) { app.ui.ownTimer = timer; app.ui.route = { name: 'eigene-zeit', params: {} }; }
  initSwipe();
  initDownloads(() => { if (['bericht', 'einstellungen', 'verwaltung'].includes(app.ui.route.name)) app.render(); });
  app.render({ fresh: true, focus: false }); // beim ersten Zeichnen keinen Fokus setzen: eingebettete Seiten dürfen das erst nach einer Eingabe
  // Tageswechsel bemerken, wenn die App offen bleibt.
  let day = app.today();
  setInterval(() => { if (app.today() !== day) { day = app.today(); if (app.ui.route.name === 'heute') app.render(); } }, 60000);
}

// In der Claude-Umgebung wird die Seite bei einer neuen Version neu geladen. Der aktuelle Bildschirm bleibt erhalten.
const hot = window.claude?.hot;
try { hot?.snapshot(() => ({ route: app.ui.route })); } catch { /* nicht verfügbar */ }
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});

window.__mova = app; // für Tests und Fehlersuche
