// Linien-Symbole (24 x 24) und das Markenzeichen. Symbole sind dekorativ: Sie stehen neben einem Text oder einem aria-label.
import { s, h } from './dom.js';

const PATHS = {
  heute: 'M4.5 11.2L12 5l7.5 6.2V19a1 1 0 0 1-1 1h-4.2v-5.2h-4.6V20H5.5a1 1 0 0 1-1-1z',
  uebungen: 'M4.5 5.5h6v6h-6zM13.5 5.5h6v6h-6zM4.5 14.5h6v4h-6zM13.5 14.5h6v4h-6z',
  kraft: 'M5 18.5h14M7.5 14.5h9M10 10.5h4M12 6.5v0M12 4.5v2',
  verlauf: 'M5 19V11M12 19V5M19 19v-6',
  einstellungen: 'M5 7.5h9M18 7.5h1M5 16.5h1M10 16.5h9M16 5.5v4M8 14.5v4',
  play: 'M8.5 5.8v12.4l10-6.2z',
  pause: 'M8.5 6v12M15.5 6v12',
  neustart: 'M5.5 5v4.8h4.8M6 9.8a7 7 0 1 1-.9 5.4',
  zurueck: 'M14 6l-6 6l6 6',
  weiter: 'M10 6l6 6l-6 6',
  pfeil: 'M5 12h14M13 6l6 6l-6 6',
  herz: 'M12 19.2C6.3 15.4 4.3 12.6 4.3 9.7A3.9 3.9 0 0 1 12 8.2a3.9 3.9 0 0 1 7.7 1.5c0 2.9-2 5.7-7.7 9.5z',
  schloss: 'M7.5 11V8.3a4.5 4.5 0 0 1 9 0V11M6.5 11h11v8.5h-11z',
  haken: 'M5 12.5l4.5 4.5L19 7.5',
  ton: 'M5 10v4h3l4 3.5v-11L8 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  tonAus: 'M5 10v4h3l4 3.5v-11L8 10zM16 9.5l4 5M20 9.5l-4 5',
  ansicht: 'M12 4.5l6.5 3.7v7.6L12 19.5l-6.5-3.7V8.2zM12 12l6.3-3.6M12 12v7.3M12 12L5.7 8.4',
  vollbild: 'M5 9.5V5h4.5M19 9.5V5h-4.5M5 14.5V19h4.5M19 14.5V19h-4.5',
  vollbildAus: 'M9.5 5v4.5H5M14.5 5v4.5H19M9.5 19v-4.5H5M14.5 19v-4.5H19',
  kreuz: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  uhr: 'M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 0 0 0-15zM12 8v4.3l2.8 1.9',
  blatt: 'M6.5 3.5h7.5l3.5 3.5v13.5h-11zM14 3.5V7h3.5M9 12h6M9 15.5h6',
  info: 'M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 0 0 0-15zM12 11v5M12 8h.01',
  stift: 'M5 19l.8-3.6L15.6 5.6a1.6 1.6 0 0 1 2.3 0l.5.5a1.6 1.6 0 0 1 0 2.3L8.6 18.2z',
  plan: 'M5 7.5h14v12H5zM5 11h14M9 4.5v5M15 4.5v5',
  ich: 'M12 12a3.8 3.8 0 1 0 0-7.6a3.8 3.8 0 0 0 0 7.6zM5 19.5c.8-3.4 3.6-5 7-5s6.2 1.6 7 5',
  suche: 'M10.8 17a6.2 6.2 0 1 0 0-12.4a6.2 6.2 0 0 0 0 12.4zM15.4 15.4l4.1 4.1',
  tausch: 'M5 8.5h13M15 5.5l3 3l-3 3M19 15.5H6M9 12.5l-3 3l3 3',
  naechste: 'M6.5 6v12l8.5-6zM17.5 6v12',
  vorige: 'M17.5 6v12L9 12zM6.5 6v12',
  koerper: 'M12 6.6a1.9 1.9 0 1 0 0-3.8a1.9 1.9 0 0 0 0 3.8zM6 9.5c2 .6 4 .9 6 .9s4-.3 6-.9M12 10.4v5M12 15.4l-2.5 5.5M12 15.4l2.5 5.5',
  plus: 'M12 5.5v13M5.5 12h13',
  menue: 'M4.5 7h15M4.5 12h15M4.5 17h15',
  gehen: 'M13.2 5.2a1.6 1.6 0 1 0 0-.01zM9 21l2-5.5-2.2-2.3 1-5 3.2 1.3 1.6 2.7 2.9.9M10.8 8.2L7.6 9.8l-.8 3M12.6 15.4l2.2 2.1.9 3.5',
  muell: 'M5.5 7.5h13M9.5 7.5v-2h5v2M7.5 7.5l.8 12h7.4l.8-12',
  hoch: 'M6 14l6-6l6 6',
  runter: 'M6 10l6 6l6-6',
  signal: 'M7 16.5V11a5 5 0 0 1 10 0v5.5l1.5 1.5h-13zM10.5 20.5h3',
  wissen: 'M9.5 18.5h5M10.5 21h3M12 3.5a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2h5c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.5z',
  schild: 'M12 3.8l6.5 2.4v5.3c0 4-2.7 7-6.5 8.7c-3.8-1.7-6.5-4.7-6.5-8.7V6.2z',
  ordner: 'M4.5 7h5.2l1.8 2h8v9.5h-15z',
  stern: 'M12 4.5l2.3 4.8l5.2.7l-3.8 3.6l.9 5.2L12 16.3l-4.6 2.5l.9-5.2L4.5 10l5.2-.7z',
};

export function icon(name, size = 24) {
  return s('svg', { class: 'icon', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' },
    s('path', { d: PATHS[name] || '' }));
}

/**
 * Markenzeichen: ein Drehpunkt, ein Bogen, ein Punkt in Bewegung. Der Bogen steht für den Weg einer Bewegung,
 * so wie ihn auch die Figur in den Übungen zeigt.
 */
export function logo(size = 32) {
  return s('svg', { class: 'logo', width: size, height: size, viewBox: '0 0 48 48', role: 'img', 'aria-label': 'Stay Flex' },
    s('rect', { x: 1, y: 1, width: 46, height: 46, rx: 11, fill: 'var(--akzent)' }),
    s('path', { d: 'M15 14.5A20.5 20.5 0 0 1 31.6 22.6', fill: 'none', stroke: 'var(--grund)', 'stroke-width': 4.4, 'stroke-linecap': 'round' }),
    s('circle', { cx: 15, cy: 35, r: 3.3, fill: 'var(--grund)' }),
    s('circle', { cx: 34.6, cy: 28.6, r: 4.6, fill: 'var(--akzent-2)' }));
}

export function wordmark() {
  return h('span', { class: 'wortmarke' }, 'Stay Flex');
}
