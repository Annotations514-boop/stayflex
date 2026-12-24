// Fragen zur Vorgeschichte: sehen im Einstieg und später unter "Mehr" gleich aus.

import { h } from './dom.js';
import { choice, painScale } from './components.js';
import { ANAMNESE } from '../data/texts.js';

/** Ein Schritt der Fragen zur Vorgeschichte. answers wird direkt verändert; rerender zeichnet neu. */
export function anamneseGroup({ group, answers, rerender }) {
  return h('div', { class: 'fragen' }, group.fragen.map((q) => {
    const set = (v) => { answers[q.id] = v; rerender(); };
    let field;
    if (q.typ === 'einfach') field = choice({ id: `q-${q.id}`, options: q.optionen, value: answers[q.id], onChange: set, label: q.text });
    else if (q.typ === 'mehrfach') field = choice({ id: `q-${q.id}`, options: q.optionen, value: answers[q.id] || [], multi: true, onChange: set, label: q.text });
    else if (q.typ === 'skala') field = painScale({ id: `q-${q.id}`, value: answers[q.id], onChange: set, label: q.text });
    else field = h('textarea', { id: `q-${q.id}`, class: 'feld', rows: 2, 'aria-label': q.text, value: answers[q.id] || '', onInput: (e) => { answers[q.id] = e.target.value; } });
    if (q.id === 'diagnose_text' && answers.diagnose !== 'ja') return null;
    return h('div', { class: 'frage' },
      h('h3', {}, q.text),
      q.typ === 'mehrfach' ? h('p', { class: 'klein' }, 'Mehrere Antworten sind möglich.') : null,
      field);
  }));
}

export const ANAMNESE_GROUPS = ANAMNESE;
