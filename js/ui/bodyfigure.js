// Die Figur als Körperbild von vorn oder hinten, mit Markierungen an Körperstellen.
// Genutzt von der Körperkarte (antippbar) und vom Körperwissen (zeigt Muskelgruppen).
//
// Das Bild ist ein fertiges Vorschaubild, die Lage der Körperstellen steht in js/data/bodypoints.js.
// Beides erzeugt tools/poster.py aus dem 3D-Modell. So braucht diese Ansicht kein WebGL und ist sofort da.

import { asset } from '../data/assets.js';
import { h } from './dom.js';
import { currentModel } from './figure.js';
import { BODY_POINTS } from '../data/bodypoints.js';

/** Lage einer Körperstelle im Bild (0..1): ein Knochen oder die Mitte mehrerer, verschoben um dx/dy. */
export function locate(model, side, spot) {
  const table = BODY_POINTS[model]?.[side] || {};
  const pts = spot.bones.map((b) => table[b]).filter(Boolean);
  if (!pts.length) return null;
  const x = pts.reduce((n, p) => n + p[0], 0) / pts.length, y = pts.reduce((n, p) => n + p[1], 0) / pts.length;
  return { x: x + (spot.dx || 0), y: y + (spot.dy || 0) };
}

/**
 * @param {object} o
 * @param {'vorn'|'hinten'} o.side
 * @param {{id:string, name:string, bones:string[], dx?:number, dy?:number, level?:number}[]} o.spots
 * @param {(spot:object) => void} [o.onPick]  antippbar, wenn gesetzt
 * @param {string} o.label  Beschreibung des Bildes
 */
export function bodyFigure({ side = 'vorn', spots = [], onPick = null, label = '' }) {
  const model = currentModel();
  const img = h('img', { class: 'poster', src: asset(`posters/${model}/koerper-${side}.webp`), alt: label, decoding: 'async', draggable: 'false' });
  const marks = spots.map((sp) => {
    const p = locate(model, side, sp);
    if (!p) return null;
    const level = sp.level || 0;
    const cls = ['punkt', level >= 7 ? 'stark' : level >= 4 ? 'mittel' : level >= 1 ? 'leicht' : 'leer'];
    const style = `left:${(p.x * 100).toFixed(2)}%;top:${(p.y * 100).toFixed(2)}%`;
    if (!onPick) return h('span', { class: cls, style, 'aria-hidden': 'true' });
    return h('button', { type: 'button', class: cls, style, id: `kk-${sp.id}`, 'aria-label': level ? `${sp.name}: ${level} von 10` : sp.name, onClick: () => onPick(sp) },
      level ? h('span', {}, String(level)) : null);
  }).filter(Boolean);
  const el = h('div', { class: ['koerper', onPick && 'antippbar'], 'data-seite': side }, img, h('div', { class: 'koerper-punkte' }, marks));
  return { el, destroy() {} };
}
