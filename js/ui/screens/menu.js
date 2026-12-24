// Menü: alles, was man nicht täglich braucht, an einem Ort. Verlauf, Profil, Favoriten, Programme, Einstellungen.

import { h } from '../dom.js';
import { linkRow } from '../components.js';
import { weekOverview } from '../../core/progress.js';

export function menuScreen(app) {
  const { state } = app;
  const week = weekOverview(state, app.today());
  const name = state.profile.name.trim();
  return h('div', { class: 'spalte' },
    h('h1', {}, 'Menü'),
    h('div', { class: 'reihen', id: 'menue' },
      linkRow('menue-verlauf', 'Verlauf', week.sessions ? `Diese Woche ${week.sessions} ${week.sessions === 1 ? 'Einheit' : 'Einheiten'} · ${week.minutes} Minuten` : 'Was du gemacht hast, Schmerz und Tagesform', () => app.go('verlauf'), { ic: 'verlauf' }),
      linkRow('menue-ich', 'Profil', [name || null, 'Figur, Körperangaben, Einschränkungen'].filter(Boolean).join(' · '), () => app.go('ich'), { ic: 'ich' }),
      linkRow('menue-favoriten', 'Favoriten', `${state.favorites.length} ${state.favorites.length === 1 ? 'Übung' : 'Übungen'}`, () => { app.ui.libEigen = null; app.go('bibliothek', { fav: true }); }, { ic: 'herz' }),
      linkRow('menue-programme', 'Programme und Routinen', 'Fertige Alltagsprogramme und eigene Abfolgen', () => app.go('plan'), { ic: 'play' }),
      linkRow('menue-einstellungen', 'Einstellungen', 'Stimme, Signale, Darstellung, Daten', () => app.go('einstellungen'), { ic: 'einstellungen' })));
}
