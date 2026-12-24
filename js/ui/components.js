// Wiederverwendbare Bausteine der Oberfläche.

import { h } from './dom.js';
import { icon } from './icons.js';

/** Große Auswahlzeilen (für Fragen mit längeren Antworten). options: [[wert, text], ...] */
export function choice({ id, options, value, multi = false, onChange, label }) {
  const selected = (v) => (multi ? (value || []).includes(v) : value === v);
  return h('div', { class: 'auswahl', role: 'group', 'aria-label': label },
    options.map(([v, text], i) => h('button', {
      type: 'button', id: `${id}-${i}`, class: ['wahl', selected(v) && 'gewaehlt'], 'aria-pressed': String(selected(v)),
      onClick: () => {
        if (multi) {
          const set = new Set(value || []);
          set.has(v) ? set.delete(v) : set.add(v);
          onChange([...set]);
        } else onChange(v);
      },
    }, h('span', {}, text), h('span', { class: 'wahl-marke', 'aria-hidden': 'true' }, selected(v) ? icon('haken', 16) : null))));
}

/** Kurze Auswahl als Reihe von Plättchen. */
export function chips({ id, options, value, multi = false, onChange, label }) {
  const selected = (v) => (multi ? (value || []).includes(v) : value === v);
  return h('div', { class: 'plaettchen', role: 'group', 'aria-label': label },
    options.map(([v, text], i) => h('button', {
      type: 'button', id: `${id}-${i}`, class: ['chip', selected(v) && 'gewaehlt'], 'aria-pressed': String(selected(v)),
      onClick: () => {
        if (multi) {
          const set = new Set(value || []);
          set.has(v) ? set.delete(v) : set.add(v);
          onChange([...set]);
        } else onChange(v);
      },
    }, text)));
}

/** Entweder-oder in einer Leiste. */
export function segmented({ id, options, value, onChange, label }) {
  return h('div', { class: 'segmente', role: 'group', 'aria-label': label },
    options.map(([v, text], i) => h('button', {
      type: 'button', id: `${id}-${i}`, class: ['segment', value === v && 'gewaehlt'], 'aria-pressed': String(value === v), onClick: () => onChange(v),
    }, text)));
}

const PAIN_LABEL = ['Keine Schmerzen', 'Kaum Schmerzen', 'Leichte Schmerzen', 'Leichte Schmerzen', 'Mittlere Schmerzen', 'Mittlere Schmerzen', 'Mittlere Schmerzen', 'Starke Schmerzen', 'Starke Schmerzen', 'Sehr starke Schmerzen', 'Sehr starke Schmerzen'];

/** Schmerzskala 0 bis 10: große Zahl, darunter elf Stufen zum Antippen. */
export function painScale({ id, value, onChange, label = 'Wie stark sind die Schmerzen gerade?' }) {
  return h('div', { class: 'skala-block' },
    h('div', { class: 'skala-wert', 'aria-hidden': 'true' },
      h('strong', {}, value == null ? '–' : String(value)),
      h('span', {}, value == null ? 'Tippe auf eine Stufe' : PAIN_LABEL[value])),
    h('div', { class: 'skala', role: 'radiogroup', 'aria-label': `${label} 0 bedeutet keine, 10 die stärksten vorstellbaren Schmerzen.` },
      Array.from({ length: 11 }, (_, n) => h('button', {
        type: 'button', id: `${id}-${n}`, role: 'radio', 'aria-checked': String(value === n), 'aria-label': `${n} von 10`,
        class: ['skala-knopf', value != null && n <= value && 'gefuellt', value === n && 'gewaehlt'],
        style: `--stufe:${n}`,
        onClick: () => onChange(n),
      }, h('span', { class: 'skala-balken', 'aria-hidden': 'true' }), h('span', { class: 'skala-zahl', 'aria-hidden': 'true' }, String(n))))));
}

/** Hinweis. art: 'info' | 'warn' | 'ruhe' | 'gut' */
export function note(art, title, text, ...extra) {
  return h('div', { class: `hinweis hinweis-${art}`, role: art === 'warn' ? 'alert' : null },
    h('div', { class: 'hinweis-text' }, title ? h('strong', {}, title) : null, text ? h('p', {}, text) : null, ...extra));
}

export function button(text, onClick, { id, kind = 'haupt', ic, disabled = false, big = false, icEnd = false } = {}) {
  const i = ic ? icon(ic, big ? 26 : 22) : null;
  return h('button', { type: 'button', id, class: ['btn', `btn-${kind}`, big && 'btn-gross'], disabled, onClick }, icEnd ? null : i, h('span', {}, text), icEnd ? i : null);
}

/** Runder Symbolknopf. */
export function iconButton(ic, label, onClick, { id, cls = '', size = 24 } = {}) {
  return h('button', { type: 'button', id, class: `rund ${cls}`, 'aria-label': label, title: label, onClick }, icon(ic, size));
}

/** Abschnitt ohne Kartenrahmen: Überschrift, darunter Inhalt. */
export function section(title, ...kids) {
  return h('section', { class: 'abschnitt' }, title ? h('h2', {}, title) : null, ...kids);
}

export function backBar(text, onClick) {
  return h('button', { type: 'button', class: 'zurueck', id: 'zurueck', onClick }, icon('zurueck', 22), h('span', {}, text));
}

/** Schalter mit Text. */
export function toggle({ id, label, hint, checked, onChange }) {
  return h('label', { class: 'schalter', for: id },
    h('span', { class: 'schalter-text' }, h('span', {}, label), hint ? h('small', {}, hint) : null),
    h('input', { type: 'checkbox', id, checked, role: 'switch', onChange: (e) => onChange(e.target.checked) }),
    h('span', { class: 'schalter-bahn', 'aria-hidden': 'true' }));
}

/**
 * Dialog innerhalb der Seite (alert und confirm sind in eingebetteten Seiten gesperrt).
 * actions: [{text, kind, onClick}]. body: beliebiger Inhalt zwischen Text und Knöpfen (z. B. eine Auswahl).
 */
export function dialog({ title, text, body = null, actions = [], art = 'info', stacked = false, onClose = null }) {
  return h('div', { class: 'dialog-hintergrund', onClick: (e) => { if (onClose && e.target === e.currentTarget) onClose(); } },
    h('div', { class: `dialog dialog-${art}`, role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'dialog-titel', 'aria-describedby': text ? 'dialog-text' : null },
      onClose ? h('button', { type: 'button', class: 'rund dialog-zu', id: 'dialog-zu', 'aria-label': 'Schließen', onClick: onClose }, icon('kreuz', 22)) : null,
      h('h2', { id: 'dialog-titel', tabindex: '-1' }, title),
      text ? h('p', { id: 'dialog-text' }, text) : null,
      body ? h('div', { class: 'dialog-inhalt' }, body) : null,
      actions.length ? h('div', { class: ['dialog-knoepfe', stacked && 'gestapelt'] }, actions.map((a, i) => button(a.text, a.onClick, { id: a.id || `dialog-${i}`, kind: a.kind || 'haupt', disabled: a.disabled }))) : null));
}
export function tag(text, cls = '') {
  return h('span', { class: `marke ${cls}` }, text);
}

/** Zeile zum Antippen mit Titel, Unterzeile und Pfeil. */
export function linkRow(id, title, sub, onClick, { ic = null, end = null } = {}) {
  return h('button', { type: 'button', id, class: 'reihe', onClick },
    ic ? h('span', { class: 'reihe-symbol', 'aria-hidden': 'true' }, icon(ic, 22)) : null,
    h('span', { class: 'reihe-text' }, h('strong', {}, title), sub ? h('span', { class: 'klein' }, sub) : null),
    end || h('span', { class: 'reihe-pfeil', 'aria-hidden': 'true' }, icon('weiter', 20)));
}

/** Waagerechte Reihe zum Wischen, mit Überschrift. */
export function scroller(title, items, { id = null, action = null } = {}) {
  return h('section', { class: 'band', id },
    h('div', { class: 'band-kopf' }, h('h2', {}, title), action),
    h('div', { class: 'reihe-scroll', tabindex: '0', role: 'list', 'aria-label': title }, items.map((it) => h('div', { class: 'band-teil', role: 'listitem' }, it))));
}

/** Beschriftetes Eingabefeld. */
export function field({ id, label, value = '', onInput, type = 'text', placeholder = '', rows = 0, max = 80 }) {
  const input = rows
    ? h('textarea', { id, class: 'feld', rows, placeholder, value, onInput: (e) => onInput(e.target.value) })
    : h('input', { id, class: 'feld', type, placeholder, value, maxlength: max, autocomplete: 'off', onInput: (e) => onInput(e.target.value) });
  return h('div', { class: 'feld-block' }, h('label', { for: id }, label), input);
}

/** Kleine Zahl mit Beschriftung. */
export function stat(value, label, id = null) {
  return h('div', { class: 'zahl', id }, h('strong', {}, String(value)), h('span', {}, label));
}
