// Eigene Einheit: etwas, das außerhalb der App stattfindet, zum Beispiel auf dem Walkingpad.
// Name und Dauer einstellen, dann entweder einen Timer starten oder die Einheit ohne Timer eintragen.
// Eingetragene eigene Einheiten zählen im Verlauf mit (Einheiten, Minuten, Tage).
//
// Die Zeit des Timers kommt aus der Uhr, nicht aus einem Zähler: Sperrt sich der Bildschirm, läuft sie weiter.

import { h } from '../dom.js';
import { praiseMark, praiseWord, showPraise } from '../praise.js';
import { icon } from '../icons.js';
import { backBar, button, chips, field, iconButton, note, section, segmented, toggle } from '../components.js';
import { addDays, dayKey } from '../../core/dates.js';
import { addOwnSession, ownMinutes, ownName, ownNames, updateSettings, setBody } from '../../core/state.js';
import { walkingEnergy, parseSpeed, bodyComplete, BODY_LIMITS, SPEED_MIN, SPEED_MAX } from '../../core/energy.js';
import { keepAwake, releaseAwake, awakeOn } from '../../services/awake.js';

export const OWN_STEP = 1, OWN_FROM = 1, OWN_TO = 240;
const QUICK = [10, 20, 30, 45, 60];
const IDEAS = ['Walkingpad', 'Spaziergang', 'Radfahren'];
const mmss = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const minText = (n) => `${n} ${n === 1 ? 'Minute' : 'Minuten'}`;
const SPEEDS = [3, 4, 5, 6];
const speedText = (v) => (v == null ? '' : String(v).replace('.', ','));
/** "etwa 125 kcal, davon rund 90 zusätzlich zum Ruheverbrauch" */
export const energyText = (e) => `etwa ${e.total} kcal, davon rund ${e.extra} zusätzlich zum Ruheverbrauch`;

// Ein laufender Timer wird auf dem Gerät gemerkt. Lädt die Seite neu (etwa weil das Handy die App im Hintergrund
// beendet hat), läuft er nach der Uhr weiter oder wird, wenn die Zeit schon um ist, eingetragen.
const TIMER_KEY = 'mova.timer';
const keepTimer = (t) => { try { t && !t.done ? localStorage.setItem(TIMER_KEY, JSON.stringify(t)) : localStorage.removeItem(TIMER_KEY); } catch { /* ohne Speicher läuft der Timer nur, solange die Seite offen ist */ } };
/** Einen gemerkten Timer lesen. Unbrauchbares und Timer, die vor mehr als einem Tag begannen, werden verworfen. */
export function loadOwnTimer(nowMs) {
  try {
    const t = JSON.parse(localStorage.getItem(TIMER_KEY) || 'null');
    const ok = t && typeof t.startedAt === 'number' && ownName(t.name) && t.minutes >= 1 && nowMs - t.startedAt < 86400000 && nowMs >= t.startedAt;
    if (!ok) { localStorage.removeItem(TIMER_KEY); return null; }
    return { name: ownName(t.name), minutes: ownMinutes(t.minutes), speed: parseSpeed(t.speed), startedAt: t.startedAt, pausedAt: typeof t.pausedAt === 'number' ? t.pausedAt : null, pausedMs: Number(t.pausedMs) || 0, done: null };
  } catch { return null; }
}

export function ownScreen(app) {
  const st = app.state;
  const d = app.ui.own || (app.ui.own = { name: st.own?.name || 'Walkingpad', minutes: ownMinutes(st.own?.minutes || 20), day: 'heute', speed: speedText(st.own?.speed) });
  const gate = app.gate();
  const back = () => { app.ui.own = null; app.render(); };   // Reiter: nach dem Eintragen bleibt man hier, das Formular ist wieder frisch
  const setMin = (v) => { d.minutes = Math.max(OWN_FROM, Math.min(OWN_TO, v)); app.render(); };
  const names = [...new Set([...ownNames(st), ...IDEAS])].slice(0, 4);
  const named = () => { const n = ownName(d.name); if (!n) app.toast('Trag ein, was du machst, zum Beispiel Walkingpad.'); return n; };
  // Tempo: leer heißt "nichts schätzen". Eine Eingabe außerhalb von 1 bis 8 km/h wird nicht stillschweigend übergangen.
  const speedOk = () => { if (String(d.speed || '').trim() && parseSpeed(d.speed) == null) { app.toast(`Das Tempo muss zwischen ${SPEED_MIN} und ${SPEED_MAX} km/h liegen. Oder lass das Feld leer.`); return false; } return true; };
  const hasBody = bodyComplete(st.body);
  const estimate = h('div', { class: 'schaetzung', id: 'eigene-kcal', 'aria-live': 'polite' });
  const paintEstimate = () => {
    const speed = parseSpeed(d.speed);
    const e = walkingEnergy({ kmh: speed, minutes: d.minutes, body: st.body });
    estimate.replaceChildren(...(e ? [h('strong', {}, `Etwa ${e.total} kcal`), h('span', { class: 'klein' }, `Davon rund ${e.extra} zusätzlich zum Ruheverbrauch. Grobe Schätzung fürs Gehen in der Ebene.`)]
      : speed != null ? [h('span', {}, 'Für die Kalorien fehlen noch Größe, Gewicht, Alter und Geschlecht.')]
      : [h('span', { class: 'klein' }, 'Mit Tempo schätzt Stay Flex den Kalorienverbrauch. Ohne Tempo wird nichts geschätzt.')]));
  };
  paintEstimate();

  const start = () => {
    const name = named();
    if (!name || !speedOk()) return;
    app.signals?.unlock();   // aus dem Tipp heraus, damit der Ton am Ende klingen darf
    if (st.settings.keepAwake) keepAwake().then((ok) => { if (!ok) app.toast('Der Bildschirm lässt sich hier nicht anlassen. Die Zeit läuft trotzdem.'); });
    app.ui.ownTimer = { name, minutes: d.minutes, speed: parseSpeed(d.speed), startedAt: app.now().getTime(), pausedAt: null, pausedMs: 0, done: null };
    keepTimer(app.ui.ownTimer);
    app.ui.own = null;
    // Der Timer ersetzt das Formular im Verlauf der Bildschirme: Danach geht es dorthin zurück, wo man herkam.
    app.ui.route = { name: 'eigene-zeit', params: {} };
    app.render({ fresh: true });
  };
  const log = () => {
    const name = named();
    if (!name) return;
    if (!speedOk()) return;
    const date = d.day === 'gestern' ? addDays(app.today(), -1) : app.today();
    const speed = parseSpeed(d.speed);
    const e = walkingEnergy({ kmh: speed, minutes: d.minutes, body: st.body });
    app.set((s) => addOwnSession(s, { name, minutes: d.minutes, date, time: app.now().toISOString(), speed }), { silent: true });
    showPraise(praiseWord(app.state.sessions.length), `${name}, ${minText(d.minutes)}${e ? `, etwa ${e.total} kcal` : ''}: eingetragen.`);
    back();
  };

  return h('div', { class: 'spalte' },
    h('h1', {}, 'Walkingpad'),
    h('p', { class: 'vorspann' }, 'Zeit einstellen und Timer starten, oder eine Einheit nachtragen. Geht auch für Spaziergang, Rad und anderes.'),
    hasBody ? null : h('div', { class: 'schaetzung', id: 'eigene-angaben-oben' },
      h('strong', {}, 'Kalorien schätzen?'),
      h('span', { class: 'klein' }, 'Dafür braucht Stay Flex einmal Größe, Gewicht, Alter und Geschlecht.'),
      button('Körperangaben eintragen', () => { app.ui.bodyForm = null; app.go('koerperdaten'); }, { id: 'eigene-angaben-knopf', kind: 'leise' })),
    field({ id: 'eigene-name', label: 'Was machst du?', value: d.name, max: 30, placeholder: 'Zum Beispiel Walkingpad', onInput: (v) => { d.name = v; } }),
    chips({ id: 'eigene-idee', label: 'Vorschläge', value: ownName(d.name), options: names.map((n) => [n, n]), onChange: (v) => { d.name = v; app.render(); } }),
    section('Dauer',
      h('div', { class: 'stell', id: 'eigene-dauer', role: 'group', 'aria-label': 'Dauer in Minuten' },
        h('button', { type: 'button', class: 'rund rund-rand', id: 'eigene-minus', 'aria-label': 'Eine Minute weniger', disabled: d.minutes <= OWN_FROM, onClick: () => setMin(d.minutes - OWN_STEP) }, h('span', { 'aria-hidden': 'true', class: 'stell-zeichen' }, '−')),
        h('label', { class: 'stell-wert', for: 'eigene-minuten' },
          // Frei eintippbar: Die Zahl selbst ist das Eingabefeld. Beim Tippen wird nicht neu gezeichnet, damit die Tastatur offen bleibt.
          h('input', { id: 'eigene-minuten', class: 'stell-feld', type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 3, autocomplete: 'off', value: String(d.minutes), 'aria-label': 'Dauer in Minuten, frei eintippbar',
            onFocus: (e) => e.target.select(),
            onInput: (e) => {
              const clean = e.target.value.replace(/[^0-9]/g, '');
              if (clean !== e.target.value) e.target.value = clean;
              const n = parseInt(clean, 10);
              if (n >= OWN_FROM) { d.minutes = Math.min(OWN_TO, n); paintEstimate(); }
            },
            onChange: () => app.render(),
            onKeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } }),
          h('span', {}, 'Minuten'), h('span', { class: 'stell-tipp' }, 'Zahl antippen und eintippen')),
        h('button', { type: 'button', class: 'rund rund-rand', id: 'eigene-plus', 'aria-label': 'Eine Minute mehr', disabled: d.minutes >= OWN_TO, onClick: () => setMin(d.minutes + OWN_STEP) }, icon('plus', 22))),
      chips({ id: 'eigene-schnell', label: 'Dauer schnell wählen', value: d.minutes, options: QUICK.map((n) => [n, `${n} Min`]), onChange: setMin })),
    section('Tempo',
      h('div', { class: 'feld-block' }, h('label', { for: 'eigene-tempo' }, 'Tempo in km/h (nur beim Gehen)'),
        h('input', { id: 'eigene-tempo', class: 'feld feld-kurz', type: 'text', inputmode: 'decimal', placeholder: 'z. B. 4,5', value: d.speed || '', maxlength: 4, autocomplete: 'off',
          onInput: (e) => { d.speed = e.target.value; paintEstimate(); } })),
      chips({ id: 'eigene-tempo-wahl', label: 'Tempo schnell wählen', value: parseSpeed(d.speed) ?? (String(d.speed || '').trim() ? -1 : 0), options: [[0, 'Ohne'], ...SPEEDS.map((n) => [n, `${n} km/h`])], onChange: (v) => { d.speed = v ? String(v) : ''; app.render(); } }),
      estimate,
      button(hasBody ? `Körperangaben ändern (${st.body.height} cm, ${st.body.weight} kg, ${st.body.age} Jahre)` : 'Körperangaben eintragen', () => { app.ui.bodyForm = null; app.go('koerperdaten'); }, { id: 'eigene-angaben', kind: 'leise' })),
    gate.mode === 'ruhe'
      ? note('ruhe', 'Heute lieber Ruhe', `${gate.why[0] || 'Deine Tagesform spricht heute für Ruhe.'} Einen Timer gibt es deshalb heute nicht. Nachtragen kannst du trotzdem.`)
      : h('div', { class: 'knopf-spalte' },
          button('Timer starten', start, { id: 'eigene-start', big: true, ic: 'play' }),
          h('p', { class: 'klein' }, 'Die Zeit läuft nach der Uhr weiter, auch wenn sich der Bildschirm sperrt. Ist sie um, wird die Einheit eingetragen, sobald du die App wieder öffnest.'),
          toggle({ id: 'eigene-wach', label: 'Bildschirm anlassen', hint: 'Hält das Display während des Timers wach. Kann laufende Musik anhalten. Klappt es nicht: am iPhone unter Einstellungen, Anzeige & Helligkeit die Automatische Sperre auf Nie stellen.',
            checked: !!st.settings.keepAwake, onChange: (v) => app.set((s) => updateSettings(s, { keepAwake: v })) })),
    section('Schon gemacht?',
      segmented({ id: 'eigene-tag', label: 'An welchem Tag?', value: d.day, options: [['heute', 'Heute'], ['gestern', 'Gestern']], onChange: (v) => { d.day = v; app.render(); } }),
      button('Ohne Timer eintragen', log, { id: 'eigene-eintragen', kind: 'leise' })));
}

/** Vergangene Zeit des Timers in Sekunden. */
export function ownElapsed(t, nowMs) {
  return Math.max(0, ((t.pausedAt ?? nowMs) - t.startedAt - t.pausedMs) / 1000);
}

export function ownTimerScreen(app) {
  const t = app.ui.ownTimer;
  if (!t) { queueMicrotask(() => app.go('plan')); return h('div', {}); }
  const total = t.minutes * 60;
  const leave = () => { app.ui.ownTimer = null; keepTimer(null); releaseAwake(); app.back('plan'); };

  // ---- Abschluss
  if (t.done) {
    return h('div', { class: 'eigene-zeit' },
      h('div', { class: 'eigene-mitte', id: 'eigene-fertig' },
        praiseMark(44),
        h('h1', { id: 'eigene-lob' }, praiseWord(app.state.sessions.length)),
        h('p', { class: 'vorspann' }, `${t.name}, ${minText(t.done)}. Das steht jetzt in deinem Verlauf.`),
        t.energy ? h('p', { id: 'eigene-fertig-kcal' }, `Verbrauch: ${energyText(t.energy)}.`) : null),
      h('div', { class: 'knopf-spalte' },
        button('Fertig', leave, { id: 'eigene-zurueck', big: true }),
        button('Zum Verlauf', () => { app.ui.ownTimer = null; keepTimer(null); releaseAwake(); app.go('verlauf'); }, { id: 'eigene-verlauf', kind: 'leise' })));
  }

  const save = (minutes) => {
    // Eingetragen wird am Tag, an dem der Timer gestartet wurde.
    app.set((s) => addOwnSession(s, { name: t.name, minutes, date: dayKey(new Date(t.startedAt)), time: new Date(t.startedAt).toISOString(), speed: t.speed }), { silent: true });
    t.done = ownMinutes(minutes);
    t.energy = walkingEnergy({ kmh: t.speed, minutes: t.done, body: app.state.body });
    keepTimer(null);
    releaseAwake();   // die Zeit ist um: Der Bildschirm darf sich wieder sperren
    app.render({ fresh: true });
  };

  const clock = h('strong', { class: 'timer eigene-uhr', id: 'eigene-uhr', role: 'timer', 'aria-label': 'Verbleibende Zeit' }, mmss(total));
  const fill = h('div', { class: 'balken-fuellung' });
  const walked = h('span', { class: 'klein', id: 'eigene-stand' }, '');
  let last = '';
  const paint = () => {
    const el = ownElapsed(t, app.now().getTime());
    if (el >= total) { clearInterval(tick); app.signals?.play('ende'); save(t.minutes); return; }
    const left = mmss(Math.ceil(total - el));
    if (left !== last) {
      last = left;
      clock.textContent = left;
      fill.style.width = `${Math.min(100, (el / total) * 100).toFixed(2)}%`;
      walked.textContent = `${Math.floor(el / 60)} von ${minText(t.minutes)}`;
    }
  };
  const tick = setInterval(paint, 250);
  app.onCleanup(() => clearInterval(tick));
  const wake = () => { if (document.visibilityState === 'visible') paint(); };
  document.addEventListener('visibilitychange', wake);
  app.onCleanup(() => document.removeEventListener('visibilitychange', wake));
  queueMicrotask(paint);

  const paused = t.pausedAt != null;
  const toggle = () => {
    const now = app.now().getTime();
    if (t.pausedAt != null) { t.pausedMs += now - t.pausedAt; t.pausedAt = null; } else t.pausedAt = now;
    keepTimer(t);
    app.render();
  };
  const finishEarly = () => {
    const el = ownElapsed(t, app.now().getTime());
    const minutes = Math.round(el / 60);
    if (minutes < 1) { app.toast('Unter einer Minute: nichts eingetragen.'); leave(); return; }
    save(minutes);
  };
  const cancel = () => app.ask({ title: 'Timer abbrechen?', text: 'Die bisherige Zeit wird nicht eingetragen.', art: 'warn', actions: [
    { text: 'Weiterlaufen lassen', kind: 'leise', onClick: () => app.closeDialog() },
    { text: 'Timer abbrechen', kind: 'warn', id: 'eigene-abbruch-ja', onClick: () => { app.closeDialog(); leave(); } }] });

  return h('div', { class: 'eigene-zeit', 'data-zustand': paused ? 'pause' : 'laeuft' },
    h('div', { class: 'uebung-kopf' },
      iconButton('kreuz', 'Timer abbrechen', cancel, { id: 'eigene-abbrechen' }),
      h('div', { class: 'uebung-kopf-mitte' }, h('span', { class: 'ueber' }, 'Eigene Einheit')),
      h('span', { class: 'rund', 'aria-hidden': 'true' })),
    h('div', { class: 'eigene-mitte' },
      h('h1', { id: 'eigene-titel' }, t.name),
      t.speed ? h('span', { class: 'klein', id: 'eigene-tempo-an' }, `${speedText(t.speed)} km/h`) : null,
      clock,
      h('div', { class: 'balken eigene-balken' }, fill),
      walked,
      paused ? h('span', { class: 'ueber akzent', id: 'eigene-pause-text' }, 'Pause') : null,
      awakeOn() ? h('span', { class: 'klein', id: 'eigene-wach-an' }, 'Bildschirm bleibt an') : null),
    h('div', { class: 'knopf-spalte' },
      h('div', { class: 'training-knoepfe' },
        h('button', { type: 'button', class: 'spiel-knopf', id: 'eigene-pause', 'aria-label': paused ? 'Weiter' : 'Pause', onClick: toggle }, icon(paused ? 'play' : 'pause', 30))),
      button('Jetzt beenden und eintragen', finishEarly, { id: 'eigene-beenden', kind: 'leise' })));
}

/** Größe, Gewicht, Alter und Geschlecht. Nur für die Schätzung des Kalorienverbrauchs; die Angaben bleiben auf dem Gerät. */
export function bodyScreen(app) {
  const st = app.state;
  const b = st.body || {};
  const d = app.ui.bodyForm || (app.ui.bodyForm = { height: b.height ?? '', weight: speedText(b.weight), age: b.age ?? '', sex: b.sex || st.profile.model || 'mann' });
  const back = () => { app.ui.bodyForm = null; app.back('ich'); };
  const num = (v) => Number(String(v ?? '').trim().replace(',', '.'));
  const NAMES = { height: ['Größe', 'cm'], weight: ['Gewicht', 'kg'], age: ['Alter', 'Jahren'] };
  const save = () => {
    for (const [k, [lo, hi]] of Object.entries(BODY_LIMITS)) {
      const n = num(d[k]);
      if (!String(d[k] ?? '').trim() || !Number.isFinite(n) || n < lo || n > hi) { app.toast(`${NAMES[k][0]}: bitte eine Zahl zwischen ${lo} und ${hi} ${NAMES[k][1]}.`); return; }
    }
    app.set((s) => setBody(s, { height: num(d.height), weight: num(d.weight), age: num(d.age), sex: d.sex }), { silent: true });
    app.toast('Körperangaben gespeichert.');
    back();
  };
  const clear = () => { app.set((s) => setBody(s, { height: null, weight: null, age: null, sex: null }), { silent: true }); app.toast('Körperangaben gelöscht.'); back(); };
  const input = (k, id, ph, mode) => h('div', { class: 'feld-block' }, h('label', { for: id }, `${NAMES[k][0]} in ${NAMES[k][1]}`),
    h('input', { id, class: 'feld feld-kurz', type: 'text', inputmode: mode, placeholder: ph, value: String(d[k] ?? ''), maxlength: 5, autocomplete: 'off', onInput: (e) => { d[k] = e.target.value; } }));
  return h('div', { class: 'spalte' },
    backBar('Zurück', back),
    h('h1', {}, 'Deine Angaben'),
    h('p', { class: 'vorspann' }, 'Damit schätzt Stay Flex den Kalorienverbrauch einer eigenen Einheit. Die Angaben bleiben auf diesem Gerät.'),
    input('height', 'koerper-groesse', 'z. B. 172', 'numeric'),
    input('weight', 'koerper-gewicht', 'z. B. 74,5', 'decimal'),
    input('age', 'koerper-alter', 'z. B. 52', 'numeric'),
    h('div', { class: 'feld-block' }, h('span', { class: 'feld-label' }, 'Geschlecht (für die Berechnung)'),
      segmented({ id: 'koerper-geschlecht', label: 'Geschlecht', value: d.sex, options: [['mann', 'Mann'], ['frau', 'Frau']], onChange: (v) => { d.sex = v; app.render(); } })),
    h('div', { class: 'knopf-spalte' },
      button('Speichern', save, { id: 'koerper-speichern', big: true }),
      bodyComplete(st.body) ? button('Angaben löschen', clear, { id: 'koerper-loeschen', kind: 'leise' }) : null));
}
