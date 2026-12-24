// Einstellungen: Stimme, Darstellung, eigene Angaben, Übersicht, Erinnerungen, Daten.

import { h } from '../dom.js';
import { button, backBar, note, section, toggle } from '../components.js';
import { anamneseGroup, ANAMNESE_GROUPS } from '../forms.js';
import { TXT } from '../../data/texts.js';
import { exerciseById } from '../../core/catalog.js';
import { saveAnamnese, updateSettings, migrate, defaultState } from '../../core/state.js';
import { buildReport, reportToText, reportToPdf, remindersToIcs } from '../../core/report.js';
import { saveFile, copyText, canSave } from '../../services/export.js';

const savedMsg = { saved: 'Gespeichert.', declined: 'Nicht gespeichert.', unavailable: 'Speichern geht hier gerade nicht. Nutze bitte „Kopieren“.' };

export function settingsScreen(app) {
  const { state } = app;
  const st = state.settings;
  const set = (patch) => app.set((s) => updateSettings(s, patch));
  const vs = app.voice.status();
  const voiceInfo = !vs.geraet && !vs.claude
    ? 'Auf diesem Gerät ist gerade keine Sprachausgabe verfügbar. Die Schritte stehen immer auch als Text da.'
    : vs.aktiv === 'claude' ? 'Es spricht die Vorlese-Stimme der Claude-App.'
      : vs.geraetDeutsch ? 'Es spricht die deutsche Stimme deines Geräts.' : 'Es spricht die Stimme deines Geräts. Eine deutsche Stimme wurde nicht gefunden.';
  const rem = st.reminders;
  const setRem = (key, patch) => set({ reminders: { ...rem, [key]: { ...rem[key], ...patch } } });
  const remNames = { morgen: 'Morgens', pause: 'Tagsüber', abend: 'Abends' };
  const anyRem = Object.values(rem).some((r) => r.on);
  const backup = app.ui.backup || (app.ui.backup = { text: '', open: false });

  return h('div', { class: 'spalte' },
    backBar('Zurück', () => app.back('ich')),
    h('h1', {}, 'Einstellungen'),
    !app.storage.persistent ? note('warn', 'Speichern nicht möglich', 'Dieser Browser lässt gerade kein Speichern zu. Deine Angaben gehen verloren, wenn du die Seite schließt.') : null,

    section('Audio-Coach',
      h('div', { class: 'schalter-liste' },
        toggle({ id: 'set-stimme', label: 'Übungen ansagen', hint: voiceInfo, checked: st.voice, onChange: (v) => set({ voice: v }) })),
      h('div', { class: 'schalter-liste' },
        toggle({ id: 'set-untertitel', label: 'Text unter dem Film', hint: 'Mit Stimme lässt sich der Text ausblenden. Ohne Stimme bleibt er immer sichtbar.', checked: st.captions !== false, onChange: (v) => set({ captions: v }) }),
        toggle({ id: 'set-signale', label: 'Signaltöne', hint: 'Ein leiser Ton bei jeder neuen Bewegung, zwei Töne am Ende. Hilft, wenn du nicht auf das Handy schaust.', checked: !!st.signals, onChange: (v) => { set({ signals: v }); if (v) { app.signals.unlock(); app.signals.play('ende', true); } } })),
      vs.geraet || vs.claude ? button('Stimme ausprobieren', () => { const ok = app.voice.speak('Wir beginnen ganz langsam. Atme ruhig weiter.', 'hoch', true); if (!ok) app.toast('Die Sprachausgabe ließ sich nicht starten.'); }, { id: 'set-stimme-test', kind: 'leise', ic: 'ton' }) : null),

    section('Darstellung',
      h('div', { class: 'schalter-liste' },
        toggle({ id: 'set-vorschau', label: 'Film läuft von selbst', hint: 'Aus: Die Bewegung startet erst, wenn du auf Abspielen tippst.', checked: st.autoPreview !== false, onChange: (v) => set({ autoPreview: v }) }),
        toggle({ id: 'set-schrift', label: 'Größere Schrift', checked: st.largeText, onChange: (v) => set({ largeText: v }) }),
        toggle({ id: 'set-kontrast', label: 'Hoher Kontrast', checked: st.highContrast, onChange: (v) => set({ highContrast: v }) }))),

    section('Erinnerung im Kalender',
      h('div', { class: 'schalter-liste' }, Object.keys(rem).map((key) => h('div', { class: 'erinnerung' },
        toggle({ id: `rem-${key}`, label: remNames[key], checked: rem[key].on, onChange: (v) => setRem(key, { on: v }) }),
        h('input', { type: 'time', id: `rem-zeit-${key}`, class: 'feld zeit-feld', 'aria-label': `Uhrzeit ${remNames[key]}`, value: rem[key].time, disabled: !rem[key].on, onChange: (e) => setRem(key, { time: e.target.value }) })))),
      canSave()
        ? button('Als Kalendereintrag speichern', async () => {
            const ics = remindersToIcs(app.state.settings.reminders, app.today());
            app.toast(savedMsg[await saveFile('stayflex-erinnerungen.ics', ics.text)] + (ics.count ? ' Öffne die Datei, um die Termine zu übernehmen.' : ''));
          }, { id: 'rem-speichern', kind: 'leise', disabled: !anyRem })
        : h('p', { class: 'klein' }, 'Kalenderdateien lassen sich in dieser Ansicht nicht speichern.')),

    section('Deine Daten',
      h('p', { class: 'klein' }, 'Alles liegt nur auf diesem Gerät. Kein Konto, keine Übertragung. Eine Sicherung hilft, wenn du das Gerät wechselst.'),
      h('div', { class: 'knopf-spalte' },
        canSave() ? button('Sicherung speichern', async () => app.toast(savedMsg[await saveFile(`stayflex-sicherung-${app.today()}.json`, JSON.stringify(app.state, null, 2))]), { id: 'daten-sichern', kind: 'leise' }) : null,
        button('Sicherung kopieren', async () => app.toast((await copyText(JSON.stringify(app.state))) ? 'Kopiert.' : 'Kopieren ging nicht.'), { id: 'daten-kopieren', kind: 'leise' }),
        button(backup.open ? 'Einspielen abbrechen' : 'Sicherung einspielen', () => { backup.open = !backup.open; app.render(); }, { id: 'daten-einspielen', kind: 'leise' })),
      backup.open ? h('div', { class: 'einschub' },
        h('label', { for: 'daten-text' }, 'Text der Sicherung einfügen:'),
        h('textarea', { id: 'daten-text', class: 'feld', rows: 4, value: backup.text, onInput: (e) => { backup.text = e.target.value; } }),
        button('Einspielen', () => {
          let parsed;
          try { parsed = JSON.parse(backup.text); } catch { app.toast('Das ist keine gültige Sicherung.'); return; }
          if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.checkins)) { app.toast('Das ist keine gültige Sicherung.'); return; }
          app.ask({ title: 'Sicherung einspielen?', text: 'Die jetzigen Daten auf diesem Gerät werden ersetzt.', actions: [
            { text: 'Abbrechen', kind: 'leise', onClick: () => app.closeDialog() },
            { text: 'Ersetzen', onClick: () => { app.closeDialog(); app.ui.backup = null; app.set(() => migrate(parsed)); app.toast('Sicherung eingespielt.'); } }] });
        }, { id: 'daten-einspielen-ok' })) : null,
      button('Alle Daten löschen', () => app.ask({ title: 'Alle Daten löschen?', art: 'warn', text: 'Tagesform, Einheiten und Angaben werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', actions: [
        { text: 'Abbrechen', kind: 'leise', onClick: () => app.closeDialog() },
        { text: 'Alles löschen', kind: 'warn', onClick: () => { app.closeDialog(); app.ui = { ...app.emptyUi(), route: { name: 'onboarding', params: {} } }; app.storage.clear(); app.state = defaultState(); app.render({ fresh: true }); } }] }), { id: 'daten-loeschen', kind: 'warn' })),

    h('p', { class: 'klein fuss' }, `Stay Flex 2.3.1. ${TXT.hinweisKeinErsatz} Figuren: Microsoft Rocketbox (MIT-Lizenz). Darstellung: three.js (MIT-Lizenz).`));
}

export function anamneseScreen(app) {
  const a = app.ui.ana || (app.ui.ana = { answers: { ...app.state.anamnese } });
  return h('div', { class: 'spalte' },
    backBar('Zurück', () => { app.ui.ana = null; app.back('ich'); }),
    h('h1', {}, 'Vorgeschichte'),
    h('p', {}, 'Freiwillig. Die Angaben stehen in deiner Übersicht.'),
    ANAMNESE_GROUPS.map((group) => section(group.titel, anamneseGroup({ group, answers: a.answers, rerender: () => app.render() }))),
    h('div', { class: 'knopf-zeile' }, button('Speichern', () => {
      app.set((s) => saveAnamnese(s, a.answers, app.today()), { silent: true });
      app.ui.ana = null;
      app.back('ich');
      app.toast('Angaben gespeichert.');
    }, { id: 'ana-speichern', big: true })));
}

export function reportScreen(app) {
  const report = buildReport(app.state, app.today(), exerciseById(app.state));
  return h('div', { class: 'spalte' },
    backBar('Zurück', () => app.back('ich')),
    h('h1', {}, 'Deine Übersicht'),
    h('div', { class: 'knopf-spalte' },
      canSave() ? button('Als PDF speichern', async () => app.toast(savedMsg[await saveFile(`stayflex-uebersicht-${app.today()}.pdf`, reportToPdf(report))]), { id: 'bericht-pdf', ic: 'blatt' })
        : note('info', null, 'In dieser Ansicht lässt sich keine Datei speichern. Kopiere den Text und füge ihn zum Beispiel in eine Notiz oder E-Mail an dich selbst ein.'),
      button('Als Text kopieren', async () => app.toast((await copyText(reportToText(report))) ? 'Kopiert.' : 'Kopieren ging nicht.'), { id: 'bericht-kopieren', kind: 'leise' })),
    h('article', { class: 'bericht' },
      h('p', { class: 'klein' }, report.date),
      report.sections.map((sec) => h('section', {}, h('h2', {}, sec.heading), h('ul', {}, sec.lines.map((l) => h('li', {}, l)))))));
}
