// Wissen: kurze, allgemein verständliche Erklärungen rund um Bewegung, dazu die Muskelgruppen
// mit den Übungen, die sie ansprechen. Keine Diagnosen, keine Heilversprechen.

import { h } from '../dom.js';
import { section } from '../components.js';
import { minutesText } from '../cards.js';
import { posterImage } from '../figure.js';
import { openExercise } from '../launch.js';
import { KNOWLEDGE, MUSCLES } from '../../data/knowledge.js';

/** Kurze Texte. Jeder beantwortet eine Frage, die beim Üben aufkommt. */
export const ARTICLES = [
  { id: 'lockern-staerken', title: 'Lockerung oder Stärkung: was wann?', text: [
    'Lockerung bewegt Gelenke und Muskeln sanft durch, ohne Kraftaufwand. Sie passt, wenn du lange gesessen hast, dich steif fühlst oder der Tag anstrengend war.',
    'Stärkung fordert die Muskeln, damit sie Gelenke und Rücken besser halten. Sie passt an Tagen, an denen du dich gut fühlst.',
    'Beides ergänzt sich. Wer unsicher ist, beginnt mit Lockerung und nimmt eine Stärkungsübung dazu, wenn es sich gut anfühlt.'] },
  { id: 'wie-oft', title: 'Wie oft und wie lange?', text: [
    'Kurz und öfter ist besser als selten und lang. Schon zwei bis fünf Minuten unterbrechen langes Sitzen und bringen den Körper in Bewegung.',
    'Als Orientierung empfiehlt die Weltgesundheitsorganisation Erwachsenen 150 bis 300 Minuten moderate Bewegung pro Woche, etwa zügiges Gehen, und an zwei Tagen etwas für die Muskelkraft. Das ist ein Richtwert, kein Muss: Jede Bewegung zählt.'] },
  { id: 'atmen', title: 'Wie atme ich bei den Übungen?', text: [
    'Atme ruhig weiter und halte die Luft nicht an. Viele finden es angenehm, bei der anstrengenderen Phase auszuatmen und beim Zurückgehen einzuatmen.',
    'Die App zeigt bei den Übungen an, wann Ein- und Ausatmen gut passt. Wenn dein eigener Rhythmus anders ist, bleib bei deinem.'] },
  { id: 'zieht', title: 'Wenn es zieht oder unangenehm wird', text: [
    'Ein leichtes Dehngefühl oder spürbare Muskelarbeit gehören dazu. Wird es stechend, scharf oder deutlich unangenehm, hör mit der Übung auf.',
    'Mach die Bewegung kleiner und langsamer oder wähle unter „Alternativen“ eine sanftere Variante. Über „Passt mir nicht“ schlägt dir die App die Übung nicht mehr vor.'] },
  { id: 'sitzen', title: 'Langes Sitzen', text: [
    'Nicht die eine richtige Sitzhaltung zählt, sondern der Wechsel. Steh zwischendurch auf, geh ein paar Schritte, bewege Schultern und Nacken.',
    'Die kurzen Einheiten mit zwei Minuten sind genau dafür gedacht.'] },
  { id: 'walkingpad', title: 'Walkingpad: Tempo und Haltung', text: [
    'Fang langsam an und steigere das Tempo erst, wenn du sicher gehst. Gemütliches Gehen liegt bei etwa 3 bis 4 km/h, zügiges Gehen bei 5 bis 6 km/h.',
    'Schau nach vorn statt auf die Füße, lass die Schultern locker und die Arme mitschwingen, wenn du nicht nebenbei arbeitest. Trag feste Schuhe.'] },
  { id: 'kalorien', title: 'Wie werden die Kalorien geschätzt?', text: [
    'Aus Tempo, Dauer und deinen Körperangaben. Für jedes Gehtempo gibt es einen Erfahrungswert, wie viel mehr Energie der Körper verbraucht als in Ruhe. Dieser Wert wird mit deinem Gewicht und der Dauer verrechnet.',
    'Das Ergebnis ist eine grobe Schätzung. Steigung, Fitness und Gehstil verändern den tatsächlichen Verbrauch.'] },
];

const exercisesFor = (app, muscle) => app.exercises().filter((ex) => KNOWLEDGE[ex.template || ex.id]?.muscles.includes(muscle));

const exRow = (app, ex) => h('button', { type: 'button', class: 'reihe reihe-bild', id: `mu-${ex.id}`, onClick: () => openExercise(app, ex) },
  h('span', { class: 'reihe-poster' }, posterImage(ex, ex.group === 'kraft' ? { variant: '-ende' } : {})),
  h('span', { class: 'reihe-text' }, h('strong', {}, ex.name), h('span', { class: 'klein' }, [ex.group === 'kraft' ? 'Stärkung' : 'Lockerung', ex.durationSec ? minutesText(ex.durationSec) : null].filter(Boolean).join(' · '))));

/** Ein aufklappbarer Eintrag. Alles öffnet sich an Ort und Stelle, es wird nicht auf eine andere Seite gewechselt. */
function fold(app, ui, key, id, title, sub, body) {
  const open = ui[key] === id;
  return h('div', { class: ['frage', open && 'offen'], id: `${key}-${id}` },
    h('button', { type: 'button', class: 'frage-kopf', id: `${key === 'open' ? 'frage' : 'muskel'}-${id}`, 'aria-expanded': String(open), onClick: () => { ui[key] = open ? null : id; app.render(); } },
      h('span', { class: 'frage-titel' }, h('strong', {}, title), sub && !open ? h('span', { class: 'klein' }, sub) : null),
      h('span', { class: 'frage-zeichen', 'aria-hidden': 'true' }, open ? '–' : '+')),
    open ? h('div', { class: 'frage-text' }, body()) : null);
}

export function knowledgeScreen(app) {
  const ui = app.ui.wissen || (app.ui.wissen = { open: null, muscle: null });
  return h('div', { class: 'spalte' },
    h('h1', {}, 'Wissen'),
    h('p', { class: 'vorspann' }, 'Kurz erklärt, was beim Üben hilft.'),
    section('Gut zu wissen',
      h('div', { class: 'fragen', id: 'wissen-fragen' }, ARTICLES.map((a) => fold(app, ui, 'open', a.id, a.title, null, () => a.text.map((t) => h('p', {}, t)))))),
    section('Muskeln und was sie tun',
      h('p', { class: 'klein' }, 'Tippe eine Muskelgruppe an und sieh, welche Übungen sie ansprechen.'),
      h('div', { class: 'fragen', id: 'wissen-muskeln' }, Object.entries(MUSCLES).map(([id, m]) => {
        const list = exercisesFor(app, id);
        if (!list.length) return null;
        return fold(app, ui, 'muscle', id, m.name, `${list.length} ${list.length === 1 ? 'Übung' : 'Übungen'}`, () => [
          h('p', {}, m.text),
          h('div', { class: 'reihen', id: 'muskel-uebungen' }, list.map((ex) => exRow(app, ex)))]);
      }))));
}
