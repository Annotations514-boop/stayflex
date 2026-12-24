// Ich: der persönliche Bereich. Name, Figur, Körperkarte, Einschränkungen, Favoriten, Routinen,
// Einstellungen, Übersicht und die Inhaltsverwaltung.

import { bodyComplete } from '../../core/energy.js';
import { h } from '../dom.js';
import { button, chips, field, segmented, toggle, section, linkRow, backBar, note } from '../components.js';
import { setProfile, setLimits } from '../../core/state.js';
import { entriesOn } from '../../core/bodymap.js';
import { STRESS_AREAS, SENS } from '../../core/safety.js';
import { BEREICH_NAME } from '../../data/texts.js';
import { formatDay } from '../../core/dates.js';

export function limitSummary(state) {
  const l = state.limits;
  const parts = [];
  parts.push(l.arms === 'keine' ? 'Arme nicht heben' : l.arms === 'frei' ? 'Arme frei' : 'Arme unter Schulterhöhe');
  if (l.noLying) parts.push('nicht im Liegen');
  if (l.noStanding) parts.push('nicht im Stehen');
  if (l.avoidAreas.length) parts.push(`ohne ${l.avoidAreas.map((a) => BEREICH_NAME[a]).join(', ')}`);
  if (l.maxIntensity === 1) parts.push('nur sehr sanft');
  return parts.join(' · ');
}

export function meScreen(app) {
  const { state } = app;
  const body = entriesOn(state, app.today()).length;
  const changed = Object.keys(state.content.overrides).length + state.content.custom.length;
  return h('div', { class: 'spalte' },
    backBar('Zurück', () => app.back('menue')),
    h('h1', {}, 'Profil'),
    section('Über mich',
      field({ id: 'ich-name', label: 'Name (freiwillig)', value: state.profile.name, max: 24, onInput: (v) => app.set((s) => setProfile(s, { name: v }), { silent: true }) }),
      h('div', { class: 'feld-block' }, h('span', { class: 'feld-label' }, 'Figur, die die Übungen zeigt'),
        segmented({ id: 'ich-figur', label: 'Figur', value: state.profile.model, options: [['mann', 'Mann'], ['frau', 'Frau']], onChange: (v) => app.set((s) => setProfile(s, { model: v })) }))),
    section('Mein Körper',
      h('div', { class: 'reihen' },
        linkRow('ich-koerperkarte', 'Körperkarte', body ? `Heute ${body} ${body === 1 ? 'Bereich' : 'Bereiche'} markiert` : 'Beschwerden markieren, Verlauf ansehen', () => app.go('koerperkarte'), { ic: 'koerper' }),
        linkRow('ich-koerperdaten', 'Größe, Gewicht, Alter', bodyComplete(state.body) ? `${state.body.height} cm · ${state.body.weight} kg · ${state.body.age} Jahre` : 'Für die Schätzung des Kalorienverbrauchs', () => { app.ui.bodyForm = null; app.go('koerperdaten'); }, { ic: 'ich' }),
        linkRow('ich-grenzen', 'Einschränkungen', limitSummary(state), () => app.go('grenzen'), { ic: 'schild' }),
        linkRow('ich-angaben', 'Vorgeschichte', state.anamneseDate ? `Zuletzt geändert am ${formatDay(state.anamneseDate)}` : 'Freiwillig. Für deine Übersicht.', () => { app.ui.ana = null; app.go('angaben'); }, { ic: 'blatt' }))),
    section('Mehr',
      h('div', { class: 'reihen' },
        linkRow('ich-bericht', 'Übersicht als PDF', 'Speichern oder kopieren', () => app.go('bericht'), { ic: 'blatt' }),
        linkRow('ich-verwaltung', 'Inhalte verwalten', changed ? `${changed} ${changed === 1 ? 'Änderung' : 'Änderungen'}` : 'Übungen ändern, anlegen, deaktivieren', () => app.go('verwaltung'), { ic: 'ordner' }))));
}

/** Einschränkungen, die die automatische Auswahl immer einhält. */
export function limitsScreen(app) {
  const l = app.state.limits;
  const set = (patch) => app.set((s) => setLimits(s, patch));
  const out = app.hiddenByLimits();
  return h('div', { class: 'spalte' },
    backBar('Zurück', () => app.back('ich')),
    h('h1', {}, 'Einschränkungen'),
    h('p', {}, 'Was du hier einstellst, gilt immer: für die Einheit des Tages, für Programme und für Alternativen. Die App steigert nichts von sich aus.'),
    section('Arme',
      segmented({ id: 'grenze-arme', label: 'Wie hoch dürfen die Arme?', value: l.arms, options: [['keine', 'Nicht heben'], ['unter-schulter', 'Unter Schulter'], ['frei', 'Frei']], onChange: (v) => set({ arms: v }) })),
    section('Position',
      h('div', { class: 'schalter-liste' },
        toggle({ id: 'grenze-liegen', label: 'Keine Übungen im Liegen oder am Boden', checked: l.noLying, onChange: (v) => set({ noLying: v }) }),
        toggle({ id: 'grenze-stehen', label: 'Keine Übungen im Stehen', checked: l.noStanding, onChange: (v) => set({ noStanding: v }) }))),
    section('Bereiche auslassen',
      chips({ id: 'grenze-bereich', multi: true, label: 'Bereiche, die nicht bewegt werden sollen', value: l.avoidAreas, options: Object.entries(BEREICH_NAME), onChange: (v) => set({ avoidAreas: v }) })),
    section('Kraft & Stabilität: Belastbarkeit',
      h('p', { class: 'klein' }, 'Wie viel traust du diesen Bereichen bei Kraftübungen zu? Danach richtet sich, welche Übungen und Stufen dir angeboten werden. „Vorsichtig“ blendet die Übungen mit der höchsten Belastung aus, „Beschwerden“ alle, die den Bereich belasten.'),
      STRESS_AREAS.map(([area, name]) => h('div', { class: 'feld-block' }, h('span', { class: 'feld-label' }, name),
        chips({ id: `sens-${area}`, label: `Belastbarkeit ${name}`, value: l.sens?.[area] || 'vorsichtig', options: SENS.map(([id, text]) => [id, text]), onChange: (v) => set({ sens: { ...(l.sens || {}), [area]: v } }) }))),
      h('div', { class: 'schalter-liste' },
        toggle({ id: 'grenze-knien', label: 'Nicht knien', checked: !!l.noKneel, onChange: (v) => set({ noKneel: v }) }),
        toggle({ id: 'grenze-stuetz', label: 'Nicht auf die Hände stützen', checked: !!l.noSupport, onChange: (v) => set({ noSupport: v }) }),
        toggle({ id: 'grenze-frei', label: 'Nicht ohne Festhalten stehen', checked: !!l.noFree, onChange: (v) => set({ noFree: v }) }))),
    section('Schwierigkeit',
      segmented({ id: 'grenze-stufe', label: 'Höchste Schwierigkeit', value: l.maxIntensity, options: [[1, 'Nur sehr sanft, keine Kraft'], [2, 'Alles, was passt']], onChange: (v) => set({ maxIntensity: v }) })),
    note('info', null, out ? `${out} ${out === 1 ? 'Übung wird' : 'Übungen werden'} dir deshalb nicht angeboten: Sie sind in der Bibliothek ausgeblendet und kommen in keiner Einheit vor. Änderst du die Einstellung, sind sie wieder da.` : 'Im Moment passt jede Übung zu deinen Einstellungen.'));
}
