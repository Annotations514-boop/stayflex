// Einstieg: ein Bildschirm. Name (freiwillig), Figur wählen, los.

import { h } from '../dom.js';
import { logo, wordmark } from '../icons.js';
import { button, field, segmented } from '../components.js';
import { createPlayer } from '../player.js';
import { completeOnboarding, setProfile } from '../../core/state.js';

export function onboardingScreen(app) {
  const ex = app.ex('ruecken-rund-lang-sitz');
  const player = createPlayer({ exercise: ex, settings: app.state.settings, controls: false });
  app.onCleanup(() => player.destroy());
  const d = app.ui.onb || (app.ui.onb = { name: app.state.profile.name });
  return h('div', { class: 'vollseite einstieg' },
    h('div', { class: 'einstieg-marke' }, logo(36), wordmark()),
    h('div', { class: 'einstieg-buehne' }, player.el),
    h('div', { class: 'vollseite-inhalt' },
      h('h1', {}, 'Jeden Tag ein paar Minuten Bewegung'),
      h('p', {}, 'Kurze, ruhige Einheiten. Eine Figur zeigt dir jede Bewegung.'),
      field({ id: 'onb-name', label: 'Wie sollen wir dich nennen? (freiwillig)', value: d.name, max: 24, onInput: (v) => { d.name = v; } }),
      h('div', { class: 'feld-block' }, h('span', { class: 'feld-label' }, 'Wer zeigt dir die Übungen?'),
        segmented({ id: 'onb-figur', label: 'Figur', value: app.state.profile.model, options: [['mann', 'Mann'], ['frau', 'Frau']], onChange: (v) => app.set((s) => setProfile(s, { model: v })) }))),
    h('div', { class: 'vollseite-fuss' },
      button('Los geht es', () => { const name = d.name.trim(); app.ui.onb = null; app.set((s) => completeOnboarding(setProfile(s, { name })), { silent: true }); app.ui.route = { name: 'heute', params: {} }; app.render({ fresh: true }); }, { id: 'onb-weiter', big: true, ic: 'pfeil', icEnd: true })));
}
