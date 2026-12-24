// Übungsdatenbank.
//
// Alle Inhalte sind ein Entwurf (review: 'entwurf').
//
// Felder:
//   areas         Körperbereiche, die die Übung bewegt. Danach filtert die Tagesform
//                 (schmerzt ein Bereich heute, wird er nur sehr sanft oder gar nicht bewegt).
//                 Leer bei Übungen, die nichts bewegen (ruhiges Atmen, Wahrnehmen).
//   intensity     1 = sehr sanft, 2 = sanft aktiv
//   armElevation  'keine' | 'unter-schulter' | 'ueber-schulter' (wird in den Tests gegen die Animation geprüft)
//   also          weitere Kategorien, unter denen die Übung in der Bibliothek erscheint
//   status        'aktiv' | 'deaktiviert' (Inhaltsverwaltung). Deaktivierte Übungen erscheinen nirgends.
//   media         Austauschbare Medien. animation: 'figur' nutzt die eingebaute Figur aus dem Feld animation.
//                 video und audio sind Platzhalter für später (Datei- oder Asset-Pfad).

import { KRAFT } from './kraft.js';
import { P, SIT_SIDE, SIT_SIDE_HANG, SIT_FRONT, SIT_FRONT_HANG, STAND_FRONT, STAND_SIDE, LIE_SIDE, ON_THIGHS } from './poses.js';

export const CATEGORIES = [
  { id: 'atmung', name: 'Atmung' },
  { id: 'entspannung', name: 'Entspannung' },
  { id: 'nacken', name: 'Nacken' },
  { id: 'schultern', name: 'Schultern' },
  { id: 'arme', name: 'Arme' },
  { id: 'ruecken', name: 'Rücken' },
  { id: 'huefte', name: 'Hüfte' },
  { id: 'beine', name: 'Beine' },
  { id: 'ganzkoerper', name: 'Ganzkörper' },
  { id: 'mobilitaet', name: 'Mobilität' },
];

const STUHL = ['Ein stabiler Stuhl ohne Rollen'];
const SITZ_TAGS = { onChair: true, noChange: true, noMat: true };
const ALLG_KONTRA = 'Nicht, wenn die Bewegung Schmerzen auslöst oder verstärkt.';

const defaults = {
  equipment: STUHL, position: 'sitzen', armElevation: 'keine', intensity: 1,
  tags: SITZ_TAGS, media: { animation: 'figur', video: null, audio: null }, review: 'entwurf', alternatives: [], also: [], status: 'aktiv',
};
const ex = (o) => ({ ...defaults, ...o });

export const EXERCISES = [
  ex({
    id: 'atem-ruhe-sitz', name: 'Ruhig atmen im Sitzen', category: 'atmung',
    description: 'Du sitzt bequem und atmest ruhig in den Bauch. Sonst bewegt sich nichts.',
    goal: 'Zur Ruhe kommen und den Atem wahrnehmen.',
    startPosition: 'Setz dich bequem auf einen Stuhl. Beide Füße stehen am Boden, die Hände liegen auf den Oberschenkeln.',
    steps: ['Atme ruhig durch die Nase ein. Der Bauch wird weit.', 'Atme langsam aus. Die Schultern sinken.', 'Bleib in deinem eigenen Tempo.'],
    durationSec: 70, repetitions: '6 ruhige Atemzüge',
    regions: ['Bauch und Brustkorb (nur Atembewegung)'], relaxedRegions: ['Schultern', 'Arme', 'Gesicht'],
    prerequisites: ['Du kannst einige Minuten bequem sitzen.'],
    contraindications: ['Wenn dir schwindelig wird: normal weiteratmen und Pause machen.'],
    areas: [],
    breathing: 'Durch die Nase ein, langsam aus. Nicht pressen, nicht die Luft anhalten.',
    commonMistakes: ['Zu tief oder zu schnell atmen.', 'Die Schultern beim Einatmen hochziehen.'],
    alternatives: ['koerperreise-sitz'],
    animation: {
      defaultView: 'seite', relaxed: ['schultern', 'arme'],
      views: { seite: { prop: 'stuhl', poses: { start: SIT_SIDE, ein: P(SIT_SIDE, { s2: 0, belly: 1, sh: [0, -1] }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Setz dich bequem hin, die Hände ruhen auf den Oberschenkeln.' },
      cycle: [
        { to: 'ein', sec: 4, breath: 'ein', caption: 'Atme ruhig durch die Nase ein. Der Bauch wird weit.', cue: 'Ein.', active: ['bauch'] },
        { to: 'start', sec: 6, breath: 'aus', caption: 'Atme langsam aus. Die Schultern sinken.', cue: 'Und langsam aus.', active: ['bauch'] },
      ],
      reps: 6, outro: { sec: 4, caption: 'Sehr gut. Die Atempause ist abgeschlossen.' },
    },
  }),

  ex({
    id: 'koerperreise-sitz', also: ['ganzkoerper'], name: 'Kurze Körperreise', category: 'entspannung',
    description: 'Du wanderst mit der Aufmerksamkeit einmal durch den Körper, von den Füßen bis zum Gesicht. Du bewegst dich dabei nicht.',
    goal: 'Den Körper wahrnehmen und locker lassen.',
    startPosition: 'Setz dich bequem auf einen Stuhl. Die Hände liegen auf den Oberschenkeln. Wenn du magst, schließ die Augen.',
    steps: ['Spüre deine Füße auf dem Boden.', 'Wandere zu den Beinen.', 'Spüre Bauch und Rücken.', 'Lass Schultern und Arme locker.', 'Zum Schluss Nacken und Gesicht.'],
    durationSec: 66, repetitions: 'Einmal durch den Körper',
    regions: ['Keine. Es wird nichts bewegt.'], relaxedRegions: ['Der ganze Körper'],
    prerequisites: ['Du kannst einige Minuten bequem sitzen.'],
    contraindications: ['Wenn dir das Stillsitzen unangenehm wird: einfach aufhören.'],
    areas: [],
    breathing: 'Der Atem kommt und geht von allein.',
    commonMistakes: ['Etwas erzwingen wollen. Es reicht, nur hinzuspüren.'],
    alternatives: ['atem-ruhe-sitz'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'stuhl', poses: { start: SIT_SIDE } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Setz dich bequem hin. Du musst nichts tun, nur spüren.' },
      cycle: [
        { to: 'start', sec: 11, caption: 'Spüre deine Füße auf dem Boden. Sie dürfen schwer werden.', active: ['fuesse'], label: 'Füße' },
        { to: 'start', sec: 11, caption: 'Wandere zu den Beinen. Die Oberschenkel sinken in den Stuhl.', active: ['beine'], label: 'Beine' },
        { to: 'start', sec: 11, caption: 'Spüre Bauch und Rücken. Der Atem kommt und geht von allein.', active: ['bauch', 'ruecken'], label: 'Bauch und Rücken' },
        { to: 'start', sec: 11, caption: 'Lass Schultern und Arme locker. Die Hände ruhen.', active: ['schultern', 'arme'], label: 'Schultern und Arme' },
        { to: 'start', sec: 11, caption: 'Zum Schluss Nacken und Gesicht. Die Stirn wird glatt, der Kiefer locker.', active: ['nacken'], label: 'Nacken und Gesicht' },
      ],
      reps: 1, outro: { sec: 5, caption: 'Sehr gut. Komm langsam wieder an. Die Übung ist abgeschlossen.' },
    },
  }),

  ex({
    id: 'nacken-neigen', name: 'Kopf sanft zur Seite neigen', category: 'nacken',
    description: 'Du neigst den Kopf langsam zur einen und zur anderen Seite. Nur so weit, wie es angenehm ist.',
    goal: 'Den Nacken sanft bewegen.',
    startPosition: 'Setz dich aufrecht hin. Die Hände liegen auf den Oberschenkeln, die Schultern sind locker.',
    steps: ['Neige den Kopf langsam zur Seite. Das Ohr sinkt Richtung Schulter.', 'Bleib kurz dort und atme aus.', 'Komm langsam zur Mitte zurück.', 'Dann zur anderen Seite.'],
    durationSec: 64, repetitions: '3-mal je Seite',
    regions: ['Nacken'], relaxedRegions: ['Schultern', 'Arme'],
    prerequisites: ['Du kannst aufrecht sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht bei Schwindel, Kribbeln oder Taubheit in Armen oder Händen.'],
    areas: ['nacken'],
    breathing: 'Beim Neigen ausatmen, beim Zurückkommen einatmen.',
    commonMistakes: ['Mit der Hand am Kopf ziehen.', 'Die Schulter zum Ohr hochziehen.', 'Den Kopf nach vorn oder hinten kippen.'],
    alternatives: ['schultern-heben-senken'],
    animation: {
      defaultView: 'vorne', relaxed: ['schultern', 'arme'],
      views: { vorne: { prop: 'stuhl', poses: { start: SIT_FRONT, a: P(SIT_FRONT, { neck: 20 }), b: P(SIT_FRONT, { neck: -20 }) },
        mistake: { pose: P(SIT_FRONT, { neck: 36, sh: [0, -9] }), marks: ['nacken', 'schultern'], text: 'Nicht so weit, und die Schultern bleiben unten.' } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Sitz aufrecht, die Schultern sind locker.' },
      cycle: [
        { to: 'a', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Neige den Kopf langsam zur Seite. Das Ohr sinkt Richtung Schulter.', cue: 'Zur Seite.', active: ['nacken'], track: 'head' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Komm langsam zur Mitte zurück.', cue: 'Zur Mitte.', active: ['nacken'], track: 'head' },
        { to: 'b', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Jetzt zur anderen Seite. Die Schultern bleiben unten.', cue: 'Andere Seite.', active: ['nacken'], track: 'head' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Und wieder zur Mitte.', cue: 'Zur Mitte.', active: ['nacken'], track: 'head' },
      ],
      reps: 3, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'schultern-heben-senken', name: 'Schultern heben und sinken lassen', category: 'schultern',
    description: 'Du ziehst beide Schultern sanft nach oben und lässt sie langsam wieder sinken. Die Arme hängen dabei locker.',
    goal: 'Schultern und Nacken lockern, ohne die Arme zu heben.',
    startPosition: 'Setz dich aufrecht hin. Die Arme hängen locker neben dem Körper.',
    steps: ['Zieh die Schultern beim Einatmen sanft Richtung Ohren.', 'Halte kurz.', 'Lass sie beim Ausatmen langsam sinken.'],
    durationSec: 64, repetitions: '6-mal',
    regions: ['Schultern'], relaxedRegions: ['Arme', 'Hände', 'Kiefer'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern'],
    breathing: 'Beim Heben einatmen, beim Sinkenlassen ausatmen.',
    commonMistakes: ['Die Schultern ruckartig fallen lassen.', 'Die Arme anspannen oder mit anheben.', 'Den Kopf nach vorn schieben.'],
    alternatives: ['schultern-kreisen'],
    animation: {
      defaultView: 'vorne', relaxed: ['arme'],
      views: {
        vorne: { prop: 'stuhl', poses: { start: SIT_FRONT_HANG, hoch: P(SIT_FRONT_HANG, { sh: [0, -10] }) } },
        seite: { prop: 'stuhl', poses: { start: SIT_SIDE_HANG, hoch: P(SIT_SIDE_HANG, { sh: [0, -10] }) } },
      },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Sitz aufrecht, die Arme hängen locker.' },
      cycle: [
        { to: 'hoch', sec: 3, breath: 'ein', hold: 1, end: true, caption: 'Zieh die Schultern sanft Richtung Ohren.', cue: 'Hoch.', active: ['schultern'], track: 'shL' },
        { to: 'start', sec: 4, breath: 'aus', hold: 1, holdLabel: 'Pause', caption: 'Lass sie langsam wieder sinken.', cue: 'Und sinken lassen.', active: ['schultern'], track: 'shL' },
      ],
      reps: 6, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'schultern-kreisen', also: ['mobilitaet'], name: 'Schultern langsam kreisen', category: 'schultern',
    description: 'Du kreist beide Schultern langsam nach hinten. Die Arme hängen locker und bleiben unten.',
    goal: 'Die Schultern rundum sanft bewegen.',
    startPosition: 'Setz dich aufrecht hin. Die Arme hängen locker neben dem Körper.',
    steps: ['Führe die Schultern langsam nach oben.', 'Dann weit nach hinten.', 'Lass sie nach unten sinken.', 'Und komm wieder nach vorn.'],
    durationSec: 50, repetitions: '5 langsame Kreise',
    regions: ['Schultern', 'Oberer Rücken'], relaxedRegions: ['Arme', 'Hände', 'Nacken'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern'],
    breathing: 'Ruhig weiteratmen. Nach oben und hinten ein, nach unten und vorn aus.',
    commonMistakes: ['Zu schnell kreisen.', 'Die Arme mitschwingen.', 'Große Kreise erzwingen. Kleine Kreise reichen.'],
    alternatives: ['schultern-heben-senken'],
    animation: {
      defaultView: 'seite', relaxed: ['arme', 'nacken'],
      views: { seite: { prop: 'stuhl', poses: {
        start: SIT_SIDE_HANG, hoch: P(SIT_SIDE_HANG, { sh: [1, -10] }), hinten: P(SIT_SIDE_HANG, { sh: [-8, -3] }),
        unten: P(SIT_SIDE_HANG, { sh: [0, 3] }), vorn: P(SIT_SIDE_HANG, { sh: [6, -3] }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Die Arme hängen locker.' },
      cycle: [
        { to: 'hoch', sec: 2, breath: 'ein', caption: 'Führe die Schultern langsam nach oben,', cue: 'Und weiter kreisen.', active: ['schultern'], track: 'shL' },
        { to: 'hinten', sec: 2, breath: 'ein', caption: 'weit nach hinten,', cue: '', active: ['schultern'], track: 'shL' },
        { to: 'unten', sec: 2, breath: 'aus', caption: 'nach unten', cue: '', active: ['schultern'], track: 'shL' },
        { to: 'vorn', sec: 2, breath: 'aus', caption: 'und wieder nach vorn.', cue: '', active: ['schultern'], track: 'shL' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'arme-vor-heben', name: 'Arme nach vorn heben, unter Schulterhöhe', category: 'arme', intensity: 2,
    armElevation: 'unter-schulter',
    description: 'Du hebst beide Arme langsam nach vorn. Sie bleiben deutlich unter Schulterhöhe.',
    goal: 'Schultern und Arme im schmerzfreien Bereich bewegen.',
    startPosition: 'Setz dich aufrecht hin. Die Arme hängen locker neben dem Körper.',
    steps: ['Hebe beide Arme langsam nach vorn.', 'Nur so weit, wie es leicht geht, und höchstens bis knapp unter Schulterhöhe.', 'Lass die Arme langsam wieder sinken.'],
    durationSec: 60, repetitions: '5-mal',
    regions: ['Schultern', 'Arme'], relaxedRegions: ['Nacken', 'Kiefer'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht über Schulterhöhe.'],
    areas: ['schultern'],
    breathing: 'Beim Heben einatmen, beim Senken ausatmen.',
    commonMistakes: ['Die Arme über Schulterhöhe heben.', 'Die Schultern hochziehen.', 'Mit Schwung arbeiten.'],
    alternatives: ['schultern-heben-senken'],
    animation: {
      defaultView: 'seite', relaxed: ['nacken'],
      views: { seite: { prop: 'stuhl', poses: { start: SIT_SIDE_HANG, hoch: P(SIT_SIDE_HANG, { aL: [118, 112], aR: [118, 112] }) },
        mistake: { pose: P(SIT_SIDE_HANG, { aL: [62, 56], aR: [62, 56], sh: [0, -8] }), marks: ['arme', 'schultern'], text: 'Nicht über Schulterhöhe, und die Schultern bleiben unten.' } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Die Arme hängen locker.' },
      cycle: [
        { to: 'hoch', sec: 4, breath: 'ein', hold: 1, end: true, caption: 'Hebe beide Arme langsam nach vorn. Nur so weit, wie es leicht geht.', cue: 'Heben.', active: ['arme', 'schultern'], track: 'haL' },
        { to: 'start', sec: 4, breath: 'aus', hold: 1, holdLabel: 'Pause', caption: 'Lass die Arme langsam wieder sinken.', cue: 'Und senken.', active: ['arme', 'schultern'], track: 'haL' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'ellbogen-zurueck', also: ['ruecken'], name: 'Ellbogen sanft nach hinten', category: 'schultern',
    description: 'Mit angewinkelten Armen ziehst du die Ellbogen ein kleines Stück nach hinten. Die Brust wird weit.',
    goal: 'Den oberen Rücken und die Schultern sanft öffnen, ohne die Arme zu heben.',
    startPosition: 'Setz dich aufrecht hin. Winkle die Arme an, die Unterarme zeigen nach vorn, die Ellbogen bleiben am Körper.',
    steps: ['Zieh die Ellbogen beim Einatmen sanft nach hinten.', 'Halte kurz. Die Schultern bleiben unten.', 'Löse beim Ausatmen und komm nach vorn.'],
    durationSec: 55, repetitions: '5-mal',
    regions: ['Schultern', 'Oberer Rücken'], relaxedRegions: ['Nacken', 'Hände'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern', 'ruecken'],
    breathing: 'Nach hinten einatmen, beim Lösen ausatmen.',
    commonMistakes: ['Ins Hohlkreuz gehen.', 'Die Schultern hochziehen.', 'Die Ellbogen weit vom Körper abspreizen.'],
    alternatives: ['schultern-kreisen'],
    animation: {
      defaultView: 'seite', relaxed: ['nacken'],
      views: { seite: { prop: 'stuhl', poses: {
        start: P(SIT_SIDE, { aL: [178, 95], aR: [178, 95] }),
        zurueck: P(SIT_SIDE, { aL: [202, 100], aR: [202, 100], sh: [-4, 0], s2: -1 }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Winkle die Arme an, die Ellbogen bleiben am Körper.' },
      cycle: [
        { to: 'zurueck', sec: 3, breath: 'ein', hold: 2, end: true, caption: 'Zieh die Ellbogen sanft nach hinten. Die Brust wird weit.', cue: 'Nach hinten.', active: ['schultern', 'ruecken-oben'], track: 'elL' },
        { to: 'start', sec: 3, breath: 'aus', hold: 1, holdLabel: 'Pause', caption: 'Löse wieder und komm nach vorn.', cue: 'Und lösen.', active: ['schultern', 'ruecken-oben'], track: 'elL' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'becken-kippen-sitz', also: ['mobilitaet', 'huefte'], name: 'Becken kippen im Sitzen', category: 'ruecken',
    description: 'Du rollst das Becken im Sitzen ein wenig nach hinten und richtest es wieder auf. Eine kleine Bewegung im unteren Rücken.',
    goal: 'Den unteren Rücken sanft bewegen.',
    startPosition: 'Setz dich auf die vordere Hälfte des Stuhls. Die Füße stehen fest, die Hände liegen auf den Oberschenkeln.',
    steps: ['Lass das Becken beim Ausatmen nach hinten rollen. Der untere Rücken wird rund.', 'Richte das Becken beim Einatmen wieder auf.', 'Bleib in einem kleinen, angenehmen Bereich.'],
    durationSec: 60, repetitions: '5-mal',
    regions: ['Unterer Rücken'], relaxedRegions: ['Schultern', 'Arme'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht, wenn Schmerzen ins Bein ausstrahlen.'],
    areas: ['ruecken'],
    breathing: 'Beim Rundwerden ausatmen, beim Aufrichten einatmen.',
    commonMistakes: ['Die Bewegung aus den Schultern machen.', 'Weit ins Hohlkreuz drücken.', 'Zu große Bewegungen.'],
    alternatives: ['ruecken-rund-lang-sitz'],
    animation: {
      defaultView: 'seite', relaxed: ['schultern', 'arme'],
      views: { seite: { prop: 'stuhl', poses: {
        start: SIT_SIDE, rund: P(SIT_SIDE, { s1: -14, s2: 14, neck: 10 }), lang: P(SIT_SIDE, { s1: 5, s2: -3, neck: 0 }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Sitz aufrecht, die Füße stehen fest.' },
      cycle: [
        { to: 'rund', sec: 4, breath: 'aus', hold: 1, caption: 'Lass das Becken nach hinten rollen. Der untere Rücken wird rund.', cue: 'Rund werden.', active: ['ruecken-unten'], track: 'mid' },
        { to: 'lang', sec: 4, breath: 'ein', hold: 1, end: true, caption: 'Richte das Becken wieder auf. Du wirst groß.', cue: 'Und aufrichten.', active: ['ruecken-unten'], track: 'mid' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'ruecken-rund-lang-sitz', also: ['mobilitaet'], name: 'Rücken rund und lang im Sitzen', category: 'ruecken',
    description: 'Du machst den ganzen Rücken langsam rund und richtest dich wieder auf. Die Hände gleiten dabei auf den Oberschenkeln mit.',
    goal: 'Die ganze Wirbelsäule sanft beugen und strecken.',
    startPosition: 'Setz dich aufrecht hin. Die Füße stehen fest, die Hände liegen auf den Oberschenkeln.',
    steps: ['Mach den Rücken beim Ausatmen langsam rund. Das Kinn sinkt zur Brust.', 'Die Hände gleiten Richtung Knie.', 'Richte dich beim Einatmen Wirbel für Wirbel wieder auf.'],
    durationSec: 60, repetitions: '5-mal',
    regions: ['Rücken', 'Nacken'], relaxedRegions: ['Arme', 'Kiefer'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht, wenn Schmerzen ins Bein ausstrahlen.', 'Nicht bei Schwindel.'],
    areas: ['ruecken', 'nacken'],
    breathing: 'Beim Rundwerden ausatmen, beim Aufrichten einatmen.',
    commonMistakes: ['Sich mit den Armen nach vorn ziehen.', 'Den Kopf in den Nacken werfen.', 'Zu schnell wieder hochkommen.'],
    alternatives: ['becken-kippen-sitz'],
    animation: {
      defaultView: 'seite', relaxed: ['arme'],
      views: { seite: { prop: 'stuhl', poses: {
        start: SIT_SIDE,
        rund: P(SIT_SIDE, { s1: -10, s2: 24, neck: 42, aL: [166, 104], aR: [166, 104], fs: ON_THIGHS }),
        lang: P(SIT_SIDE, { s1: 4, s2: -6, neck: -8, sh: [-3, 0], aL: [172, 124], aR: [172, 124], fs: ON_THIGHS }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Sitz aufrecht, die Hände liegen auf den Oberschenkeln.' },
      cycle: [
        { to: 'rund', sec: 4, breath: 'aus', hold: 1, caption: 'Mach den Rücken langsam rund. Das Kinn sinkt zur Brust.', cue: 'Rund werden.', active: ['ruecken', 'nacken'], track: 'head' },
        { to: 'lang', sec: 4, breath: 'ein', hold: 1, end: true, caption: 'Richte dich Wirbel für Wirbel auf. Der Blick geht nach vorn.', cue: 'Und lang werden.', active: ['ruecken', 'nacken'], track: 'head' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'seitneigung-sitz', also: ['mobilitaet'], name: 'Sanft zur Seite neigen im Sitzen', category: 'ruecken',
    description: 'Du neigst den Oberkörper langsam zur einen und zur anderen Seite. Die Arme hängen locker nach unten.',
    goal: 'Die Seiten des Rumpfes sanft bewegen, ohne die Arme zu heben.',
    startPosition: 'Setz dich aufrecht hin. Die Arme hängen locker neben dem Körper.',
    steps: ['Neige dich beim Ausatmen langsam zur Seite. Die Hand gleitet Richtung Boden.', 'Komm beim Einatmen zur Mitte zurück.', 'Dann zur anderen Seite.'],
    durationSec: 64, repetitions: '3-mal je Seite',
    regions: ['Rücken', 'Rumpfseiten'], relaxedRegions: ['Schultern', 'Arme'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht, wenn Schmerzen ins Bein ausstrahlen.'],
    areas: ['ruecken'],
    breathing: 'Beim Neigen ausatmen, beim Zurückkommen einatmen.',
    commonMistakes: ['Nach vorn kippen statt zur Seite.', 'Das Gesäß vom Stuhl heben.', 'Den Arm über den Kopf nehmen.'],
    alternatives: ['becken-kippen-sitz'],
    animation: {
      defaultView: 'vorne', relaxed: ['schultern', 'arme'],
      views: { vorne: { prop: 'stuhl', poses: {
        start: SIT_FRONT_HANG,
        a: P(SIT_FRONT_HANG, { s1: 8, s2: 16, neck: 16, aL: [180, 180] }),
        b: P(SIT_FRONT_HANG, { s1: -8, s2: -16, neck: -16, aR: [180, 180] }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Sitz aufrecht, die Arme hängen locker.' },
      cycle: [
        { to: 'a', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Neige dich langsam zur Seite. Die Hand gleitet Richtung Boden.', cue: 'Zur Seite.', active: ['ruecken'], track: 'head' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Komm zur Mitte zurück.', cue: 'Zur Mitte.', active: ['ruecken'], track: 'head' },
        { to: 'b', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Jetzt zur anderen Seite. Das Gesäß bleibt auf dem Stuhl.', cue: 'Andere Seite.', active: ['ruecken'], track: 'head' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Und wieder zur Mitte.', cue: 'Zur Mitte.', active: ['ruecken'], track: 'head' },
      ],
      reps: 3, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'ferse-schieben-liegen', name: 'Ferse schieben in Rückenlage', category: 'huefte', position: 'liegen',
    equipment: ['Eine weiche Unterlage: Matte, Teppich oder Bett'], tags: { onChair: false, noChange: true, noMat: false },
    description: 'Du liegst auf dem Rücken, die Knie sind aufgestellt. Eine Ferse gleitet langsam über die Unterlage nach vorn und wieder zurück.',
    goal: 'Hüfte und Knie sanft bewegen, ohne das Bein anzuheben.',
    startPosition: 'Leg dich auf den Rücken. Stell beide Füße auf, die Arme liegen neben dem Körper.',
    steps: ['Schiebe eine Ferse beim Ausatmen langsam nach vorn, bis das Bein fast gestreckt ist.', 'Zieh die Ferse beim Einatmen wieder zu dir.', 'Dann das andere Bein.', 'Die Ferse bleibt die ganze Zeit auf der Unterlage.'],
    durationSec: 55, repetitions: '2-mal je Bein',
    regions: ['Hüfte', 'Knie', 'Beine'], relaxedRegions: ['Rücken', 'Schultern', 'Nacken'],
    prerequisites: ['Du kommst ohne Mühe auf den Boden oder nutzt das Bett.'],
    contraindications: [ALLG_KONTRA, 'Nicht, wenn das Heranziehen des Beins in der Leiste schmerzt.'],
    areas: ['huefte', 'beine'],
    breathing: 'Beim Strecken ausatmen, beim Heranziehen einatmen.',
    commonMistakes: ['Das Bein anheben statt die Ferse zu schieben.', 'Ins Hohlkreuz gehen.', 'Die Luft anhalten.'],
    alternatives: ['fuesse-wippen-sitz'],
    animation: {
      defaultView: 'seite', relaxed: ['ruecken', 'schultern'],
      views: { seite: { prop: 'matte', poses: {
        start: LIE_SIDE, streckL: P(LIE_SIDE, { lL: [84, 103.5, 30] }), streckR: P(LIE_SIDE, { lR: [84, 103.5, 30] }) } } },
      intro: { pose: 'start', sec: 7, caption: 'Wir beginnen ganz langsam. Du liegst auf dem Rücken, beide Füße sind aufgestellt.' },
      cycle: [
        { to: 'streckL', sec: 5, breath: 'aus', hold: 1, end: true, caption: 'Schiebe eine Ferse langsam über die Unterlage nach vorn.', cue: 'Strecken.', active: ['beinL', 'huefte'], track: 'anL' },
        { to: 'start', sec: 5, breath: 'ein', caption: 'Zieh die Ferse langsam wieder zu dir.', cue: 'Und zurück.', active: ['beinL', 'huefte'], track: 'anL' },
        { to: 'streckR', sec: 5, breath: 'aus', hold: 1, end: true, caption: 'Jetzt das andere Bein.', cue: 'Anderes Bein.', active: ['beinR', 'huefte'], track: 'anR' },
        { to: 'start', sec: 5, breath: 'ein', caption: 'Und wieder zurück.', cue: 'Zurück.', active: ['beinR', 'huefte'], track: 'anR' },
      ],
      reps: 2, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'knie-heben-sitz', name: 'Knie abwechselnd leicht anheben', category: 'huefte', intensity: 2,
    description: 'Im Sitzen hebst du abwechselnd ein Knie ein kleines Stück an und setzt den Fuß wieder ab.',
    goal: 'Die Hüfte aktiv und in kleinem Umfang bewegen.',
    startPosition: 'Setz dich aufrecht hin. Die Füße stehen fest, die Hände liegen auf den Oberschenkeln.',
    steps: ['Hebe ein Knie ein kleines Stück an. Wenige Zentimeter reichen.', 'Setz den Fuß sanft wieder ab.', 'Dann das andere Knie.'],
    durationSec: 60, repetitions: '5-mal je Bein',
    regions: ['Hüfte', 'Leiste', 'Oberschenkel'], relaxedRegions: ['Schultern', 'Arme'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht, wenn das Anheben des Beins in der Leiste schmerzt.'],
    areas: ['huefte', 'beine'],
    breathing: 'Beim Anheben einatmen, beim Absetzen ausatmen.',
    commonMistakes: ['Das Knie zu hoch ziehen.', 'Sich nach hinten lehnen.', 'Den Fuß fallen lassen.'],
    alternatives: ['fuesse-wippen-sitz', 'ferse-schieben-liegen'],
    animation: {
      defaultView: 'seite', relaxed: ['schultern', 'arme'],
      views: { seite: { prop: 'stuhl', poses: {
        start: SIT_SIDE, hochL: P(SIT_SIDE, { lL: [78, 180, 100] }), hochR: P(SIT_SIDE, { lR: [78, 180, 100] }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Sitz aufrecht, die Füße stehen fest.' },
      cycle: [
        { to: 'hochL', sec: 2, breath: 'ein', hold: 1, end: true, caption: 'Hebe ein Knie ein kleines Stück an.', cue: 'Heben.', active: ['beinL', 'huefte'], track: 'knL' },
        { to: 'start', sec: 2, breath: 'aus', caption: 'Setz den Fuß sanft wieder ab.', cue: 'Absetzen.', active: ['beinL', 'huefte'], track: 'knL' },
        { to: 'hochR', sec: 2, breath: 'ein', hold: 1, end: true, caption: 'Jetzt das andere Knie.', cue: 'Anderes Knie.', active: ['beinR', 'huefte'], track: 'knR' },
        { to: 'start', sec: 2, breath: 'aus', caption: 'Und absetzen.', cue: 'Absetzen.', active: ['beinR', 'huefte'], track: 'knR' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'knie-strecken-sitz', name: 'Knie strecken im Sitzen', category: 'beine', intensity: 2,
    description: 'Im Sitzen streckst du abwechselnd ein Bein langsam nach vorn und senkst es wieder ab.',
    goal: 'Knie und Oberschenkel aktiv bewegen.',
    startPosition: 'Setz dich aufrecht hin und rutsch etwas nach hinten, sodass die Oberschenkel aufliegen.',
    steps: ['Strecke ein Bein beim Ausatmen langsam nach vorn. Der Oberschenkel bleibt auf dem Stuhl.', 'Halte kurz.', 'Senke den Fuß beim Einatmen langsam ab.', 'Dann das andere Bein.'],
    durationSec: 58, repetitions: '3-mal je Bein',
    regions: ['Knie', 'Oberschenkel', 'Hüfte (leicht)'], relaxedRegions: ['Schultern', 'Arme'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht, wenn es dabei in der Leiste zieht oder schmerzt.'],
    areas: ['beine', 'huefte'],
    breathing: 'Beim Strecken ausatmen, beim Senken einatmen.',
    commonMistakes: ['Das Knie mit Schwung durchdrücken.', 'Den Oberschenkel vom Stuhl heben.', 'Sich nach hinten lehnen.'],
    alternatives: ['fuesse-wippen-sitz'],
    animation: {
      defaultView: 'seite', relaxed: ['schultern', 'arme'],
      views: { seite: { prop: 'stuhl', poses: {
        start: SIT_SIDE, streckL: P(SIT_SIDE, { lL: [90, 98, 12] }), streckR: P(SIT_SIDE, { lR: [90, 98, 12] }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Sitz aufrecht, die Oberschenkel liegen auf.' },
      cycle: [
        { to: 'streckL', sec: 3, breath: 'aus', hold: 2, end: true, caption: 'Strecke ein Bein langsam nach vorn. Der Oberschenkel bleibt liegen.', cue: 'Strecken.', active: ['beinL'], track: 'anL' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Senke den Fuß langsam wieder ab.', cue: 'Und senken.', active: ['beinL'], track: 'anL' },
        { to: 'streckR', sec: 3, breath: 'aus', hold: 2, end: true, caption: 'Jetzt das andere Bein.', cue: 'Anderes Bein.', active: ['beinR'], track: 'anR' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Und langsam absenken.', cue: 'Und senken.', active: ['beinR'], track: 'anR' },
      ],
      reps: 3, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'fuesse-wippen-sitz', name: 'Füße wippen im Sitzen', category: 'beine',
    description: 'Im Sitzen hebst du abwechselnd die Fußspitzen und die Fersen an. Eine kleine Bewegung für Füße und Waden.',
    goal: 'Füße und Unterschenkel nach längerem Sitzen bewegen.',
    startPosition: 'Setz dich aufrecht hin. Beide Füße stehen flach am Boden.',
    steps: ['Hebe die Fußspitzen an. Die Fersen bleiben am Boden.', 'Leg die Füße wieder ab.', 'Hebe die Fersen an. Die Zehen bleiben am Boden.', 'Leg die Füße wieder ab.'],
    durationSec: 60, repetitions: '5-mal',
    regions: ['Füße', 'Unterschenkel'], relaxedRegions: ['Schultern', 'Arme', 'Rücken'],
    prerequisites: ['Du kannst einige Minuten bequem auf einem Stuhl sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht bei einem geschwollenen, heißen oder schmerzenden Unterschenkel.'],
    areas: ['beine'],
    breathing: 'Atme ruhig und gleichmäßig weiter. Die Atmung folgt keinem Takt, halte die Luft nicht an.',
    commonMistakes: ['Zu schnell wippen.', 'Die Zehen einkrallen.'],
    alternatives: ['knie-strecken-sitz'],
    animation: {
      defaultView: 'seite', relaxed: ['schultern', 'arme'],
      views: { seite: { prop: 'stuhl', poses: {
        start: SIT_SIDE, zehen: P(SIT_SIDE, { lL: [90, 180, 62], lR: [90, 180, 62] }), fersen: P(SIT_SIDE, { lL: [82, 180, 113], lR: [82, 180, 113] }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Beide Füße stehen flach am Boden.' },
      cycle: [
        { to: 'zehen', sec: 2, hold: 1, end: true, caption: 'Hebe die Fußspitzen an. Die Fersen bleiben am Boden.', cue: 'Spitzen hoch.', active: ['fuesse'], track: 'toL' },
        { to: 'start', sec: 2, caption: 'Und ablegen.', cue: '', active: ['fuesse'], track: 'toL' },
        { to: 'fersen', sec: 2, hold: 1, end: true, caption: 'Jetzt die Fersen anheben. Die Zehen bleiben am Boden.', cue: 'Fersen hoch.', active: ['fuesse', 'unterschenkel'], track: 'anL' },
        { to: 'start', sec: 2, caption: 'Und ablegen.', cue: '', active: ['fuesse', 'unterschenkel'], track: 'anL' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'gewicht-verlagern-stand', also: ['beine', 'huefte'], name: 'Gewicht verlagern im Stehen', category: 'ganzkoerper', intensity: 2, position: 'stehen',
    equipment: ['Ein stabiler Stuhl oder eine Tischkante zum Festhalten'], tags: { onChair: false, noChange: true, noMat: true },
    description: 'Du stehst hinter einem Stuhl und verlagerst dein Gewicht langsam von einem Bein auf das andere. Beide Füße bleiben am Boden.',
    goal: 'Standgefühl und Hüftbewegung im kleinen Umfang.',
    startPosition: 'Stell dich hinter einen stabilen Stuhl. Die Füße stehen hüftbreit, die Hände liegen locker auf der Lehne.',
    steps: ['Verlagere dein Gewicht langsam auf ein Bein.', 'Halte kurz. Beide Füße bleiben am Boden.', 'Komm zur Mitte.', 'Dann langsam auf das andere Bein.'],
    durationSec: 66, repetitions: '4-mal je Seite',
    regions: ['Hüfte', 'Beine'], relaxedRegions: ['Schultern', 'Nacken'],
    prerequisites: ['Du stehst sicher und kannst dich festhalten.'],
    contraindications: [ALLG_KONTRA, 'Nicht bei Schwindel oder unsicherem Stand.', 'Nicht, wenn das Belasten des linken Beins in der Leiste schmerzt.'],
    areas: ['huefte', 'beine'],
    breathing: 'Atme ruhig und gleichmäßig weiter. Halte die Luft beim Verlagern nicht an.',
    commonMistakes: ['Einen Fuß vom Boden heben.', 'Die Hüfte weit zur Seite herausschieben.', 'Sich auf die Lehne stützen statt nur festzuhalten.'],
    alternatives: ['fuesse-wippen-sitz'],
    animation: {
      defaultView: 'vorne', relaxed: ['schultern'],
      views: { vorne: { prop: 'lehne', poses: {
        start: STAND_FRONT,
        a: P(STAND_FRONT, { root: [160, 153], lL: [183.8, 183.8, 125], lR: [187.8, 187.8, 235] }),
        b: P(STAND_FRONT, { root: [140, 153], lL: [172.2, 172.2, 125], lR: [176.2, 176.2, 235] }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Wir beginnen ganz langsam. Steh hüftbreit, die Hände liegen locker auf der Lehne.' },
      cycle: [
        { to: 'a', sec: 3, hold: 2, end: true, caption: 'Verlagere dein Gewicht langsam auf ein Bein. Beide Füße bleiben am Boden.', cue: 'Zur Seite.', active: ['huefte', 'beine'], track: 'head' },
        { to: 'start', sec: 2, caption: 'Komm zur Mitte.', cue: '', active: ['huefte', 'beine'], track: 'head' },
        { to: 'b', sec: 3, hold: 2, end: true, caption: 'Und langsam auf das andere Bein.', cue: 'Andere Seite.', active: ['huefte', 'beine'], track: 'head' },
        { to: 'start', sec: 2, caption: 'Zur Mitte.', cue: '', active: ['huefte', 'beine'], track: 'head' },
      ],
      reps: 4, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'kopf-drehen', name: 'Kopf langsam drehen', category: 'nacken', also: ['mobilitaet'],
    description: 'Du drehst den Kopf langsam nach links und rechts, als würdest du über die Schulter schauen.',
    goal: 'Die Drehung im Nacken sanft erhalten.',
    startPosition: 'Setz dich aufrecht hin. Die Hände liegen auf den Oberschenkeln, der Blick geht nach vorn.',
    steps: ['Dreh den Kopf langsam zu einer Seite.', 'Halte kurz, ohne zu ziehen.', 'Komm zur Mitte zurück.', 'Dann zur anderen Seite.'],
    durationSec: 63, repetitions: '3 Mal je Seite',
    regions: ['Nacken'], relaxedRegions: ['Schultern', 'Arme'],
    prerequisites: ['Du kannst den Kopf ohne Schwindel drehen.'],
    contraindications: [ALLG_KONTRA, 'Wenn dir schwindelig wird: aufhören.'],
    areas: ['nacken'],
    breathing: 'Ruhig weiteratmen. Beim Drehen ausatmen.',
    commonMistakes: ['Den Kopf mit Schwung drehen.', 'Die Schultern mitdrehen.'],
    alternatives: ['nacken-neigen', 'kopf-nicken'],
    animation: {
      defaultView: 'vorne',
      views: { vorne: { prop: 'stuhl', poses: { start: SIT_FRONT, a: P(SIT_FRONT, { tw: [0, 34] }), b: P(SIT_FRONT, { tw: [0, -34] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich aufrecht hin. Der Blick geht nach vorn.' },
      cycle: [
        { to: 'a', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Dreh den Kopf langsam zur Seite. Nur so weit, wie es leicht geht.', cue: 'Zur Seite.' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Komm langsam zur Mitte zurück.', cue: 'Zur Mitte.' },
        { to: 'b', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Jetzt zur anderen Seite. Die Schultern bleiben ruhig.', cue: 'Andere Seite.' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Und wieder zur Mitte.', cue: 'Zur Mitte.' },
      ],
      reps: 3, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'kopf-nicken', name: 'Sanft nicken', category: 'nacken',
    description: 'Du senkst das Kinn langsam Richtung Brust und hebst den Kopf wieder.',
    goal: 'Den hinteren Nacken sanft lang werden lassen.',
    startPosition: 'Setz dich aufrecht hin. Die Hände liegen auf den Oberschenkeln.',
    steps: ['Senke das Kinn langsam Richtung Brust.', 'Spüre die Länge im Nacken.', 'Hebe den Kopf langsam wieder.'],
    durationSec: 59, repetitions: '5 Mal',
    regions: ['Nacken'], relaxedRegions: ['Schultern', 'Arme'],
    prerequisites: ['Du kannst einige Minuten bequem sitzen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['nacken'],
    breathing: 'Beim Senken ausatmen, beim Heben einatmen.',
    commonMistakes: ['Den ganzen Rücken mit rund machen.', 'Das Kinn nach unten drücken.'],
    alternatives: ['nacken-neigen', 'kopf-drehen'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'stuhl', poses: { start: SIT_SIDE, ab: P(SIT_SIDE, { neck: 26 }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich aufrecht hin. Der Rücken bleibt lang.' },
      cycle: [
        { to: 'ab', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Senke das Kinn langsam Richtung Brust.', cue: 'Kinn senken.' },
        { to: 'start', sec: 4, breath: 'ein', caption: 'Hebe den Kopf langsam wieder.', cue: 'Und heben.' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'schulterblaetter-zusammen', name: 'Schulterblätter zueinander', category: 'schultern', also: ['ruecken'],
    description: 'Du ziehst die Schulterblätter sanft nach hinten zueinander und lässt wieder los.',
    goal: 'Den oberen Rücken aufrichten und die Brust öffnen.',
    startPosition: 'Setz dich aufrecht hin. Die Arme hängen locker neben dem Körper.',
    steps: ['Zieh die Schulterblätter sanft nach hinten zueinander.', 'Halte kurz. Die Schultern bleiben unten.', 'Lass langsam wieder los.'],
    durationSec: 59, repetitions: '5 Mal',
    regions: ['Schultergürtel', 'Oberer Rücken'], relaxedRegions: ['Nacken', 'Arme'],
    prerequisites: ['Du kannst einige Minuten bequem sitzen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern', 'ruecken'],
    breathing: 'Beim Zusammenziehen einatmen, beim Lösen ausatmen.',
    commonMistakes: ['Die Schultern zu den Ohren ziehen.', 'Ins Hohlkreuz gehen.'],
    alternatives: ['ellbogen-zurueck', 'schultern-kreisen'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'stuhl', poses: { start: SIT_SIDE_HANG, zurueck: P(SIT_SIDE_HANG, { sh: [-8, 1], s2: -1 }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich aufrecht hin. Die Arme hängen locker.' },
      cycle: [
        { to: 'zurueck', sec: 3, breath: 'ein', hold: 3, end: true, caption: 'Zieh die Schulterblätter sanft nach hinten zueinander.', cue: 'Zueinander.' },
        { to: 'start', sec: 3, breath: 'aus', hold: 1, holdLabel: 'Pause', caption: 'Lass langsam wieder los.', cue: 'Und lösen.' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'arme-seitlich-heben', name: 'Arme zur Seite heben, unter Schulterhöhe', category: 'arme', also: ['schultern'], intensity: 2, armElevation: 'unter-schulter',
    description: 'Du hebst beide Arme langsam zur Seite, deutlich unter Schulterhöhe, und senkst sie wieder.',
    goal: 'Die Schultern zur Seite hin beweglich halten.',
    startPosition: 'Setz dich aufrecht hin. Die Arme hängen locker neben dem Körper.',
    steps: ['Hebe beide Arme langsam zur Seite.', 'Bleib unter Schulterhöhe.', 'Senke die Arme langsam wieder.'],
    durationSec: 59, repetitions: '5 Mal',
    regions: ['Schultern', 'Arme'], relaxedRegions: ['Nacken'],
    prerequisites: ['Du kannst die Arme ohne Schmerz ein Stück zur Seite heben.'],
    contraindications: [ALLG_KONTRA, 'Nicht über Schulterhöhe.'],
    areas: ['schultern'],
    breathing: 'Beim Heben einatmen, beim Senken ausatmen.',
    commonMistakes: ['Die Schultern hochziehen.', 'Die Arme über Schulterhöhe heben.'],
    alternatives: ['arme-vor-heben', 'arme-pendeln'],
    animation: {
      defaultView: 'vorne',
      views: { vorne: { prop: 'stuhl', poses: { start: SIT_FRONT_HANG, hoch: P(SIT_FRONT_HANG, { aL: [112, 112], aR: [248, 248] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich aufrecht hin. Die Arme hängen locker.' },
      cycle: [
        { to: 'hoch', sec: 4, breath: 'ein', hold: 1, end: true, caption: 'Hebe beide Arme langsam zur Seite. Bleib unter Schulterhöhe.', cue: 'Heben.' },
        { to: 'start', sec: 4, breath: 'aus', hold: 1, holdLabel: 'Pause', caption: 'Senke die Arme langsam wieder.', cue: 'Und senken.' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'ellbogen-beugen', name: 'Ellbogen beugen und strecken', category: 'arme',
    description: 'Du beugst beide Ellbogen und führst die Hände Richtung Schultern. Dann streckst du die Arme wieder.',
    goal: 'Ellbogen und Oberarme sanft bewegen.',
    startPosition: 'Setz dich aufrecht hin. Die Arme hängen locker neben dem Körper.',
    steps: ['Beuge beide Ellbogen. Die Hände kommen Richtung Schultern.', 'Die Oberarme bleiben am Körper.', 'Strecke die Arme langsam wieder.'],
    durationSec: 57, repetitions: '6 Mal',
    regions: ['Oberarme', 'Ellbogen'], relaxedRegions: ['Schultern', 'Nacken'],
    prerequisites: ['Du kannst einige Minuten bequem sitzen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern'],
    breathing: 'Beim Beugen einatmen, beim Strecken ausatmen.',
    commonMistakes: ['Mit Schwung arbeiten.', 'Die Schultern nach vorn ziehen.'],
    alternatives: ['arme-pendeln', 'arme-vor-heben'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'stuhl', poses: { start: SIT_SIDE_HANG, beugen: P(SIT_SIDE_HANG, { aL: [178, 50], aR: [178, 50] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich aufrecht hin. Die Arme hängen locker.' },
      cycle: [
        { to: 'beugen', sec: 3, breath: 'ein', hold: 1, end: true, caption: 'Beuge beide Ellbogen. Die Oberarme bleiben am Körper.', cue: 'Beugen.' },
        { to: 'start', sec: 4, breath: 'aus', caption: 'Strecke die Arme langsam wieder.', cue: 'Und strecken.' },
      ],
      reps: 6, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'arme-pendeln', name: 'Arme locker pendeln', category: 'mobilitaet', also: ['schultern', 'arme'],
    description: 'Du lässt die Arme im Wechsel locker vor und zurück schwingen, wie beim Gehen.',
    goal: 'Schultern lockern, ohne die Arme zu heben.',
    startPosition: 'Setz dich aufrecht an die vordere Stuhlkante. Die Arme hängen locker.',
    steps: ['Ein Arm schwingt locker nach vorn, der andere nach hinten.', 'Dann wechseln.', 'Die Bewegung bleibt klein und weich.'],
    durationSec: 54, repetitions: '9 Mal je Seite',
    regions: ['Schultern'], relaxedRegions: ['Hände', 'Nacken'],
    prerequisites: ['Du kannst einige Minuten bequem sitzen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern'],
    breathing: 'Atme ruhig und gleichmäßig weiter. Das Pendeln hat keinen Atemtakt.',
    commonMistakes: ['Zu weit ausholen.', 'Den Oberkörper mitdrehen.'],
    alternatives: ['schultern-kreisen', 'ellbogen-beugen'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'stuhl', poses: {
        start: SIT_SIDE_HANG, vor: P(SIT_SIDE_HANG, { aL: [150, 146], aR: [205, 200] }), zurueck: P(SIT_SIDE_HANG, { aL: [205, 200], aR: [150, 146] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich aufrecht hin. Die Arme hängen locker.' },
      cycle: [
        { to: 'vor', sec: 2.5, caption: 'Lass die Arme locker pendeln, wie beim Gehen.', cue: '' },
        { to: 'zurueck', sec: 2.5, caption: 'Klein und weich. Die Schultern bleiben unten.', cue: '' },
      ],
      reps: 9, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'oberkoerper-drehen-sitz', name: 'Oberkörper sanft drehen', category: 'mobilitaet', also: ['ruecken'],
    description: 'Du drehst den Oberkörper im Sitzen langsam nach links und rechts. Das Becken bleibt ruhig.',
    goal: 'Die Drehung der Wirbelsäule sanft erhalten.',
    startPosition: 'Setz dich aufrecht hin. Beide Füße stehen am Boden, die Hände liegen auf den Oberschenkeln.',
    steps: ['Dreh Brust und Kopf langsam zu einer Seite.', 'Das Becken bleibt gerade.', 'Komm zur Mitte zurück.', 'Dann zur anderen Seite.'],
    durationSec: 63, repetitions: '3 Mal je Seite',
    regions: ['Rücken', 'Rumpf'], relaxedRegions: ['Schultern', 'Arme'],
    prerequisites: ['Du kannst aufrecht sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nicht mit Schwung und nicht bis zum Anschlag drehen.'],
    areas: ['ruecken'],
    breathing: 'Beim Drehen ausatmen, zur Mitte einatmen.',
    commonMistakes: ['Mit den Armen nachziehen.', 'Das Becken mitdrehen.'],
    alternatives: ['seitneigung-sitz', 'ruecken-rund-lang-sitz'],
    animation: {
      defaultView: 'vorne',
      views: { vorne: { prop: 'stuhl', poses: { start: SIT_FRONT, a: P(SIT_FRONT, { tw: [26, 36] }), b: P(SIT_FRONT, { tw: [-26, -36] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich aufrecht hin. Beide Füße stehen am Boden.' },
      cycle: [
        { to: 'a', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Dreh Brust und Kopf langsam zur Seite. Das Becken bleibt ruhig.', cue: 'Drehen.' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Komm zur Mitte zurück.', cue: 'Zur Mitte.' },
        { to: 'b', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Jetzt zur anderen Seite.', cue: 'Andere Seite.' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Und wieder zur Mitte.', cue: 'Zur Mitte.' },
      ],
      reps: 3, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'tischgleiten', name: 'Hände auf dem Tisch gleiten lassen', category: 'schultern', also: ['arme', 'mobilitaet'],
    equipment: ['Ein stabiler Stuhl ohne Rollen', 'Ein Tisch', 'Ein Tuch unter den Händen'],
    description: 'Die Hände liegen auf einem Tuch auf dem Tisch. Du lehnst dich nach vorn und schiebst sie dabei mit. Der Tisch trägt die Arme.',
    goal: 'Die Schultern bewegen, ohne die Arme selbst heben zu müssen.',
    startPosition: 'Setz dich aufrecht vor einen Tisch. Die Unterarme und Hände liegen auf der Tischplatte, die Daumen zeigen nach oben. Ein Tuch darunter lässt sie leichter gleiten.',
    steps: ['Lehne dich langsam nach vorn und lass die Hände über den Tisch gleiten.', 'Bleib kurz dort. Die Arme bleiben auf dem Tisch liegen.', 'Richte dich auf und zieh die Hände zurück.'],
    durationSec: 64, repetitions: '5-mal',
    regions: ['Schultern'], relaxedRegions: ['Nacken', 'Hände'],
    prerequisites: ['Du kannst die Unterarme schmerzfrei auf einen Tisch legen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern'],
    breathing: 'Beim Vorgleiten ausatmen, beim Zurückkommen einatmen.',
    commonMistakes: ['Die Arme vom Tisch abheben.', 'Die Schultern zu den Ohren ziehen.', 'Weiter gleiten, als es leicht geht.'],
    alternatives: ['arme-pendeln', 'schultern-kreisen'],
    animation: {
      defaultView: 'seite', relaxed: ['nacken'],
      views: { seite: { prop: 'tisch', poses: {
        start: P(SIT_SIDE, { aL: [172, 92], aR: [172, 92] }),
        vor: P(SIT_SIDE, { s1: 18, s2: 20, neck: 12, aL: [162, 88], aR: [162, 88] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich vor einen Tisch. Die Unterarme und Hände liegen auf der Platte.' },
      cycle: [
        { to: 'vor', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Lehne dich nach vorn und lass die Hände über den Tisch gleiten.', cue: 'Nach vorn gleiten.', active: ['schultern'], track: 'haL', short: 'Nach vorn' },
        { to: 'start', sec: 4, breath: 'ein', hold: 1, holdLabel: 'Pause', caption: 'Richte dich auf und zieh die Hände zurück.', cue: 'Und zurück.', active: ['schultern'], track: 'haL', short: 'Zurück' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'unterarme-aussen', name: 'Unterarme nach außen drehen', category: 'schultern', also: ['arme'],
    description: 'Die Ellbogen bleiben angewinkelt am Körper. Du drehst beide Unterarme langsam nach außen und wieder nach vorn.',
    goal: 'Die Muskeln ansprechen, die die Schulter von hinten führen, ohne die Arme zu heben.',
    startPosition: 'Setz dich aufrecht hin. Winkle die Arme an, die Unterarme zeigen nach vorn, die Ellbogen liegen am Körper.',
    steps: ['Dreh beide Unterarme langsam nach außen.', 'Halte kurz. Die Ellbogen bleiben am Körper.', 'Dreh die Unterarme langsam wieder nach vorn.'],
    durationSec: 63, repetitions: '6-mal',
    regions: ['Schultern'], relaxedRegions: ['Nacken', 'Hände'],
    prerequisites: ['Du kannst die Ellbogen schmerzfrei anwinkeln.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern'],
    breathing: 'Beim Drehen nach außen einatmen, beim Zurückdrehen ausatmen.',
    commonMistakes: ['Die Ellbogen vom Körper abheben.', 'Die Schultern hochziehen.', 'Mit Schwung drehen.'],
    alternatives: ['ellbogen-zurueck', 'schulterblaetter-zusammen'],
    animation: {
      defaultView: 'seite', camera: 'schraeg', focus: 'oben', relaxed: ['nacken'],
      views: { seite: { prop: 'stuhl', poses: {
        start: P(SIT_SIDE, { aL: [180, 90], aR: [180, 90], fs: { faL: 1, faR: 1 } }),
        aussen: P(SIT_SIDE, { aL: [180, 90], aR: [180, 90], fs: { faL: 0.62, faR: 0.62 } }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Winkle die Arme an. Die Unterarme zeigen nach vorn, die Ellbogen liegen am Körper.' },
      cycle: [
        { to: 'aussen', sec: 3, breath: 'ein', hold: 2, end: true, caption: 'Dreh beide Unterarme langsam nach außen. Die Ellbogen bleiben am Körper.', cue: 'Nach außen.', active: ['schultern'], track: 'haL', short: 'Nach außen' },
        { to: 'start', sec: 3, breath: 'aus', hold: 1, holdLabel: 'Pause', caption: 'Dreh die Unterarme langsam wieder nach vorn.', cue: 'Und zurück.', active: ['schultern'], track: 'haL', short: 'Nach vorn' },
      ],
      reps: 6, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'wanddruck-seite', name: 'Handrücken gegen die Wand drücken', category: 'schultern', also: ['arme'],
    position: 'stehen', tags: { onChair: false, noChange: false, noMat: true }, equipment: ['Eine freie Wand'],
    description: 'Du stehst seitlich neben einer Wand, der Ellbogen ist angewinkelt am Körper. Der Handrücken drückt leicht gegen die Wand, der Arm bewegt sich dabei nicht.',
    goal: 'Die Schultermuskeln anspannen, ohne das Gelenk viel zu bewegen.',
    startPosition: 'Stell dich seitlich neben eine Wand. Der Ellbogen auf der Wandseite ist angewinkelt und liegt am Körper, der Unterarm zeigt nach vorn.',
    steps: ['Führe den Handrücken an die Wand.', 'Drück leicht dagegen und halte die Spannung.', 'Löse langsam wieder.', 'Dreh dich danach um und mach dasselbe mit dem anderen Arm.'],
    durationSec: 69, repetitions: '5-mal, je 7 Sekunden halten',
    regions: ['Schulter'], relaxedRegions: ['Nacken', 'Anderer Arm'],
    prerequisites: ['Du kannst sicher frei stehen.'],
    contraindications: [ALLG_KONTRA, 'Nur mit etwa einem Drittel der Kraft drücken.'],
    areas: ['schultern'],
    breathing: 'Beim Drücken ruhig weiteratmen, nicht die Luft anhalten.',
    commonMistakes: ['Mit voller Kraft drücken.', 'Den Ellbogen vom Körper abheben.', 'Die Luft anhalten.'],
    alternatives: ['unterarme-aussen', 'schulterblaetter-zusammen'],
    animation: {
      defaultView: 'seite', camera: 'schraeg', focus: 'oben', relaxed: ['nacken'],
      views: { seite: { prop: 'wandseite', poses: {
        start: { ...STAND_SIDE, grip: false, aL: [180, 90], aR: [180, 176], fs: { faL: 1.14 } },
        druck: { ...STAND_SIDE, grip: false, aL: [180, 90], aR: [180, 176], fs: { faL: 0.972 } } } } },
      intro: { pose: 'start', sec: 5, caption: 'Stell dich seitlich neben eine Wand. Der Ellbogen ist angewinkelt und liegt am Körper.' },
      cycle: [
        { to: 'druck', sec: 2, breath: 'aus', hold: 7, holdLabel: 'Drücken', end: true, caption: 'Drück den Handrücken leicht gegen die Wand. Atme ruhig weiter.', cue: 'Drücken.', active: ['schulterL'], track: 'haL', short: 'Drücken' },
        { to: 'start', sec: 2, breath: 'ein', hold: 1, holdLabel: 'Pause', caption: 'Löse langsam wieder.', cue: 'Und lösen.', active: ['schulterL'], track: 'haL', short: 'Lösen' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'vorbeuge-sitz', name: 'Aus der Hüfte nach vorn lehnen', category: 'mobilitaet', also: ['ruecken', 'huefte'],
    description: 'Du lehnst dich mit langem Rücken ein Stück nach vorn und richtest dich wieder auf. Die Hände gleiten zu den Knien.',
    goal: 'Hüfte und Rücken gemeinsam bewegen.',
    startPosition: 'Setz dich aufrecht hin. Die Hände liegen auf den Oberschenkeln.',
    steps: ['Lehne dich mit langem Rücken langsam nach vorn.', 'Die Hände gleiten Richtung Knie.', 'Richte dich langsam wieder auf.'],
    durationSec: 64, repetitions: '5 Mal',
    regions: ['Hüfte', 'Rücken'], relaxedRegions: ['Schultern', 'Nacken'],
    prerequisites: ['Du kannst aufrecht sitzen.'],
    contraindications: [ALLG_KONTRA, 'Nur so weit, wie es in Leiste und Rücken angenehm bleibt.'],
    areas: ['ruecken', 'huefte'],
    breathing: 'Beim Vorlehnen ausatmen, beim Aufrichten einatmen.',
    commonMistakes: ['Den Rücken rund fallen lassen.', 'Zu weit nach vorn gehen.'],
    alternatives: ['becken-kippen-sitz', 'ruecken-rund-lang-sitz'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'stuhl', poses: { start: SIT_SIDE, vor: P(SIT_SIDE, { s1: 16, s2: 18, neck: 14, aL: [162, 116], aR: [162, 116], fs: ON_THIGHS }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich aufrecht hin. Die Hände liegen auf den Oberschenkeln.' },
      cycle: [
        { to: 'vor', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Lehne dich mit langem Rücken langsam nach vorn.', cue: 'Nach vorn.' },
        { to: 'start', sec: 4, breath: 'ein', hold: 1, holdLabel: 'Pause', caption: 'Richte dich langsam wieder auf.', cue: 'Und aufrichten.' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'wadenheben-stand', name: 'Fersen heben im Stehen', category: 'beine', intensity: 2, position: 'stehen',
    equipment: ['Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne'], tags: { onChair: false, noChange: false, noMat: true },
    description: 'Du hältst dich fest, hebst beide Fersen ein Stück vom Boden und senkst sie langsam wieder.',
    goal: 'Waden kräftigen und die Fußgelenke bewegen.',
    startPosition: 'Stell dich hüftbreit hin und halte dich mit beiden Händen fest.',
    steps: ['Hebe beide Fersen langsam an.', 'Bleib kurz oben.', 'Senke die Fersen langsam ab.'],
    durationSec: 57, repetitions: '6 Mal',
    regions: ['Waden', 'Füße'], relaxedRegions: ['Schultern'],
    prerequisites: ['Du kannst sicher stehen und dich festhalten.'],
    contraindications: [ALLG_KONTRA, 'Nicht, wenn du dich im Stehen unsicher fühlst.'],
    areas: ['beine'],
    breathing: 'Beim Heben ausatmen, beim Senken einatmen.',
    commonMistakes: ['Nach vorn kippen.', 'Zu schnell absenken.'],
    alternatives: ['fuesse-wippen-sitz', 'gewicht-verlagern-stand'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'lehne', poses: { start: STAND_SIDE, hoch: P(STAND_SIDE, { root: [152, 143.5], lL: [180, 180, 124], lR: [180, 180, 124] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Stell dich hüftbreit hin und halte dich fest.' },
      cycle: [
        { to: 'hoch', sec: 3, breath: 'aus', hold: 1, end: true, caption: 'Hebe beide Fersen langsam an.', cue: 'Fersen hoch.' },
        { to: 'start', sec: 3, breath: 'ein', hold: 1, holdLabel: 'Pause', caption: 'Senke die Fersen langsam wieder ab.', cue: 'Und senken.' },
      ],
      reps: 6, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'mini-kniebeuge-stand', name: 'Kleine Kniebeuge mit Festhalten', category: 'beine', also: ['ganzkoerper', 'huefte'], intensity: 2, position: 'stehen',
    equipment: ['Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne'], tags: { onChair: false, noChange: false, noMat: true },
    description: 'Du hältst dich fest und beugst die Knie ein kleines Stück, als wolltest du dich hinsetzen. Dann richtest du dich wieder auf.',
    goal: 'Beine und Hüfte für Aufstehen und Hinsetzen kräftigen.',
    startPosition: 'Stell dich hüftbreit hin und halte dich mit beiden Händen fest.',
    steps: ['Schiebe das Gesäß ein Stück nach hinten und beuge die Knie.', 'Nur ein kleines Stück.', 'Richte dich langsam wieder auf.'],
    durationSec: 59, repetitions: '5 Mal',
    regions: ['Oberschenkel', 'Gesäß', 'Hüfte'], relaxedRegions: ['Schultern', 'Nacken'],
    prerequisites: ['Du kannst sicher stehen und dich festhalten.', 'Die Leiste lässt eine leichte Beugung der Hüfte zu.'],
    contraindications: [ALLG_KONTRA, 'Nicht tief gehen.'],
    areas: ['beine', 'huefte'],
    breathing: 'Beim Beugen einatmen, beim Aufrichten ausatmen.',
    commonMistakes: ['Die Knie nach innen fallen lassen.', 'Zu tief gehen.'],
    alternatives: ['knie-strecken-sitz', 'gewicht-verlagern-stand'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'lehne', poses: { start: STAND_SIDE, tief: P(STAND_SIDE, { root: [133.5, 160.5], s1: 14, s2: 16, neck: 6, lL: [150, 190, 90], lR: [150, 190, 90] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Stell dich hüftbreit hin und halte dich fest.' },
      cycle: [
        { to: 'tief', sec: 4, breath: 'ein', hold: 1, end: true, caption: 'Schiebe das Gesäß nach hinten und beuge die Knie ein kleines Stück.', cue: 'Beugen.' },
        { to: 'start', sec: 4, breath: 'aus', hold: 1, holdLabel: 'Pause', caption: 'Richte dich langsam wieder auf.', cue: 'Und aufrichten.' },
      ],
      reps: 5, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'bein-abspreizen-stand', name: 'Bein zur Seite führen', category: 'huefte', also: ['beine'], intensity: 2, position: 'stehen',
    equipment: ['Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne'], tags: { onChair: false, noChange: false, noMat: true },
    description: 'Du hältst dich fest und führst ein gestrecktes Bein ein Stück zur Seite. Der Oberkörper bleibt aufrecht.',
    goal: 'Die seitliche Hüftmuskulatur kräftigen.',
    startPosition: 'Stell dich aufrecht hin und halte dich mit beiden Händen fest.',
    steps: ['Führe ein Bein langsam ein Stück zur Seite.', 'Der Oberkörper bleibt aufrecht.', 'Stell das Bein langsam zurück.', 'Dann das andere Bein.'],
    durationSec: 51, repetitions: '3 Mal je Seite',
    regions: ['Hüfte außen', 'Gesäß'], relaxedRegions: ['Schultern'],
    prerequisites: ['Du kannst sicher auf einem Bein stehen, wenn du dich festhältst.'],
    contraindications: [ALLG_KONTRA, 'Nicht, wenn die Leiste dabei schmerzt.'],
    areas: ['huefte', 'beine'],
    breathing: 'Beim Abspreizen ausatmen, beim Zurückstellen einatmen.',
    commonMistakes: ['Den Oberkörper zur Seite neigen.', 'Das Bein mit Schwung heben.'],
    alternatives: ['gewicht-verlagern-stand', 'knie-fallen-liegen'],
    animation: {
      defaultView: 'vorne',
      views: { vorne: { prop: 'lehne', poses: {
        start: STAND_FRONT,
        ausL: P(STAND_FRONT, { root: [148, 153], lL: [152, 152, 125], lR: [182, 182, 235] }),
        ausR: P(STAND_FRONT, { root: [152, 153], lR: [208, 208, 235], lL: [178, 178, 125] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Stell dich aufrecht hin und halte dich fest.' },
      cycle: [
        { to: 'ausL', sec: 3, breath: 'aus', hold: 1, end: true, caption: 'Führe ein Bein langsam zur Seite. Der Oberkörper bleibt aufrecht.', cue: 'Zur Seite.' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Stell das Bein langsam zurück.', cue: 'Zurück.' },
        { to: 'ausR', sec: 3, breath: 'aus', hold: 1, end: true, caption: 'Jetzt das andere Bein.', cue: 'Anderes Bein.' },
        { to: 'start', sec: 3, breath: 'ein', caption: 'Und zurück.', cue: 'Zurück.' },
      ],
      reps: 3, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'marschieren-stand', name: 'Auf der Stelle gehen', category: 'ganzkoerper', also: ['beine', 'huefte'], intensity: 2, position: 'stehen',
    equipment: ['Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne'], tags: { onChair: false, noChange: false, noMat: true },
    description: 'Du hältst dich fest und hebst im Wechsel ein Knie ein Stück an, als würdest du langsam auf der Stelle gehen.',
    goal: 'Den Kreislauf anregen und die Hüfte bewegen.',
    startPosition: 'Stell dich aufrecht hin und halte dich mit beiden Händen fest.',
    steps: ['Hebe ein Knie ein Stück an.', 'Setz den Fuß sanft ab.', 'Dann das andere Knie.'],
    durationSec: 49, repetitions: '4 Mal je Seite',
    regions: ['Hüfte', 'Beine'], relaxedRegions: ['Schultern'],
    prerequisites: ['Du kannst sicher stehen und dich festhalten.', 'Du kannst ein Knie anheben, ohne dass die Leiste schmerzt.'],
    contraindications: [ALLG_KONTRA, 'Das Knie nur so hoch heben, wie es in der Leiste angenehm ist.'],
    areas: ['huefte', 'beine'],
    breathing: 'Atme ruhig und gleichmäßig weiter. Halte die Luft beim Anheben nicht an.',
    commonMistakes: ['Den Oberkörper nach hinten lehnen.', 'Die Füße fallen lassen.'],
    alternatives: ['knie-heben-sitz', 'gewicht-verlagern-stand'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'lehne', poses: { start: STAND_SIDE, hochL: P(STAND_SIDE, { lL: [120, 180, 98] }), hochR: P(STAND_SIDE, { lR: [120, 180, 98] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Stell dich aufrecht hin und halte dich fest.' },
      cycle: [
        { to: 'hochL', sec: 2, hold: 1, end: true, caption: 'Hebe ein Knie ein Stück an.', cue: 'Heben.' },
        { to: 'start', sec: 2, caption: 'Setz den Fuß sanft ab.', cue: 'Absetzen.' },
        { to: 'hochR', sec: 2, hold: 1, end: true, caption: 'Jetzt das andere Knie.', cue: 'Anderes Knie.' },
        { to: 'start', sec: 2, caption: 'Und absetzen.', cue: 'Absetzen.' },
      ],
      reps: 4, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'knie-fallen-liegen', name: 'Knie zur Seite sinken lassen', category: 'huefte', position: 'liegen',
    equipment: ['Eine Matte oder ein Bett'], tags: { onChair: false, noChange: true, noMat: false },
    description: 'Du liegst auf dem Rücken, beide Füße aufgestellt. Ein Knie sinkt langsam ein Stück zur Seite und kommt wieder zurück.',
    goal: 'Die Hüfte sanft nach außen öffnen.',
    startPosition: 'Leg dich auf den Rücken. Beide Füße stehen hüftbreit, die Arme liegen neben dem Körper.',
    steps: ['Lass ein Knie langsam ein Stück zur Seite sinken.', 'Das andere Bein bleibt stehen.', 'Hol das Knie langsam zurück.', 'Dann die andere Seite.'],
    durationSec: 70, repetitions: '3 Mal je Seite',
    regions: ['Hüfte', 'Innenseite der Oberschenkel'], relaxedRegions: ['Rücken', 'Schultern'],
    prerequisites: ['Du kannst bequem auf dem Rücken liegen.'],
    contraindications: [ALLG_KONTRA, 'Links nur so weit, wie die Leiste es ohne Ziehen zulässt.'],
    areas: ['huefte'],
    breathing: 'Beim Sinken ausatmen, beim Zurückholen einatmen.',
    commonMistakes: ['Das Becken mitrollen lassen.', 'Das Knie fallen lassen statt es zu führen.'],
    alternatives: ['ferse-schieben-liegen', 'becken-kippen-sitz'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'matte', poses: {
        // Der Fuß bleibt stehen, nur das Knie sinkt zur Seite: Der Oberschenkel öffnet sich nach außen, der Unterschenkel führt genauso weit zurück nach innen.
        start: LIE_SIDE, ausL: P(LIE_SIDE, { lL: [53, 142, 90], fs: { thL: 0.86, shL: 1.153 } }), ausR: P(LIE_SIDE, { lR: [53, 142, 90], fs: { thR: 0.86, shR: 1.153 } }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Leg dich auf den Rücken. Beide Füße stehen hüftbreit.' },
      cycle: [
        { to: 'ausL', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Lass ein Knie langsam zur Seite sinken. Der Fuß bleibt an seinem Platz.', cue: 'Sinken lassen.' },
        { to: 'start', sec: 4, breath: 'ein', caption: 'Hol das Knie langsam zurück.', cue: 'Und zurück.' },
        { to: 'ausR', sec: 4, breath: 'aus', hold: 2, end: true, caption: 'Jetzt die andere Seite.', cue: 'Andere Seite.' },
        { to: 'start', sec: 4, breath: 'ein', caption: 'Und wieder zurück.', cue: 'Zurück.' },
      ],
      reps: 3, outro: { sec: 4 },
    },
  }),

  ex({
    id: 'atem-liegen', name: 'Ruhig atmen im Liegen', category: 'atmung', position: 'liegen',
    equipment: ['Eine Matte oder ein Bett'], tags: { onChair: false, noChange: true, noMat: false },
    description: 'Du liegst bequem auf dem Rücken und atmest ruhig in den Bauch.',
    goal: 'Zur Ruhe kommen und den Rücken entlasten.',
    startPosition: 'Leg dich auf den Rücken. Die Füße stehen aufgestellt, die Arme liegen neben dem Körper.',
    steps: ['Atme ruhig durch die Nase ein. Der Bauch hebt sich.', 'Atme langsam aus. Der Rücken wird schwer.', 'Bleib in deinem eigenen Tempo.'],
    durationSec: 70, repetitions: '6 ruhige Atemzüge',
    regions: ['Bauch und Brustkorb (nur Atembewegung)'], relaxedRegions: ['Der ganze Körper'],
    prerequisites: ['Du kannst bequem auf dem Rücken liegen.'],
    contraindications: ['Wenn dir schwindelig wird: normal weiteratmen und Pause machen.'],
    areas: [],
    breathing: 'Durch die Nase ein, langsam aus. Nicht pressen, nicht die Luft anhalten.',
    commonMistakes: ['Zu tief oder zu schnell atmen.', 'Die Schultern anspannen.'],
    alternatives: ['atem-ruhe-sitz', 'atem-lang-aus'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'matte', poses: { start: LIE_SIDE, ein: P(LIE_SIDE, { belly: 1 }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Leg dich bequem auf den Rücken. Die Füße stehen aufgestellt.' },
      cycle: [
        { to: 'ein', sec: 4, breath: 'ein', caption: 'Atme ruhig durch die Nase ein. Der Bauch hebt sich.', cue: 'Ein.' },
        { to: 'start', sec: 6, breath: 'aus', caption: 'Atme langsam aus. Der Rücken wird schwer.', cue: 'Und langsam aus.' },
      ],
      reps: 6, outro: { sec: 4, caption: 'Sehr gut. Die Atempause ist abgeschlossen.' },
    },
  }),

  ex({
    id: 'atem-lang-aus', name: 'Länger ausatmen', category: 'atmung', also: ['entspannung'],
    description: 'Du atmest kurz ein und doppelt so lang wieder aus. Das beruhigt.',
    goal: 'Über die lange Ausatmung ruhiger werden.',
    startPosition: 'Setz dich bequem auf einen Stuhl. Die Hände liegen auf den Oberschenkeln.',
    steps: ['Atme drei Sekunden durch die Nase ein.', 'Atme etwa sieben Sekunden langsam aus, als würdest du eine Kerze nur flackern lassen.', 'Bleib dabei locker.'],
    durationSec: 70, repetitions: '6 Atemzüge',
    regions: ['Bauch und Brustkorb (nur Atembewegung)'], relaxedRegions: ['Schultern', 'Gesicht'],
    prerequisites: ['Du kannst einige Minuten bequem sitzen.'],
    contraindications: ['Wenn dir schwindelig wird: normal weiteratmen und Pause machen.'],
    areas: [],
    breathing: 'Kurz ein, lang aus. Nicht pressen.',
    commonMistakes: ['Die Luft anhalten.', 'Beim Ausatmen pressen.'],
    alternatives: ['atem-ruhe-sitz', 'atem-liegen'],
    animation: {
      defaultView: 'seite',
      views: { seite: { prop: 'stuhl', poses: { start: SIT_SIDE, ein: P(SIT_SIDE, { s2: 0, belly: 1, sh: [0, -1] }) } } },
      intro: { pose: 'start', sec: 6, caption: 'Setz dich bequem hin. Wir atmen kurz ein und lang aus.' },
      cycle: [
        { to: 'ein', sec: 3, breath: 'ein', caption: 'Atme durch die Nase ein.', cue: 'Ein.' },
        { to: 'start', sec: 7, breath: 'aus', caption: 'Und ganz langsam aus.', cue: 'Lang aus.' },
      ],
      reps: 6, outro: { sec: 4, caption: 'Sehr gut. Die Atempause ist abgeschlossen.' },
    },
  }),

  ex({
    id: 'schultern-fallen-lassen', name: 'Anspannen und loslassen', category: 'entspannung', also: ['schultern'],
    description: 'Du ziehst die Schultern hoch, hältst die Spannung kurz und lässt sie dann ganz los. Danach spürst du nach.',
    goal: 'Den Unterschied zwischen Anspannung und Entspannung spüren.',
    startPosition: 'Setz dich bequem hin. Die Arme hängen locker neben dem Körper.',
    steps: ['Zieh die Schultern Richtung Ohren und halte kurz.', 'Lass mit dem Ausatmen ganz los.', 'Spüre nach, wie die Schultern sinken.'],
    durationSec: 65, repetitions: '4 Mal',
    regions: ['Schultern', 'Nacken'], relaxedRegions: ['Arme', 'Gesicht'],
    prerequisites: ['Du kannst einige Minuten bequem sitzen.'],
    contraindications: [ALLG_KONTRA],
    areas: ['schultern'],
    breathing: 'Beim Anspannen einatmen, beim Loslassen lang ausatmen.',
    commonMistakes: ['Zu fest anspannen.', 'Das Nachspüren auslassen.'],
    alternatives: ['koerperreise-sitz', 'schultern-heben-senken'],
    animation: {
      defaultView: 'vorne',
      views: { vorne: { prop: 'stuhl', poses: { start: SIT_FRONT_HANG, hoch: P(SIT_FRONT_HANG, { sh: [0, -10] }) } } },
      intro: { pose: 'start', sec: 5, caption: 'Setz dich bequem hin. Die Arme hängen locker.' },
      cycle: [
        { to: 'hoch', sec: 3, breath: 'ein', hold: 4, holdLabel: 'Halten', caption: 'Zieh die Schultern hoch und halte die Spannung kurz.', cue: 'Anspannen.' },
        { to: 'start', sec: 2, breath: 'aus', hold: 5, holdLabel: 'Nachspüren', end: true, caption: 'Lass ganz los und spüre nach.', cue: 'Loslassen.' },
      ],
      reps: 4, outro: { sec: 4 },
    },
  }),
];

// Welches Gelenk zeigt den Weg der Bewegung als Pfeil? Für Übungen, deren Schritte das nicht selbst angeben.
// Zielhaltung -> Gelenk. 'blick' steht für die Blickrichtung beim Kopfdrehen.
const TRACKS = {
  'kopf-drehen': { a: 'blick', b: 'blick', start: 'blick' },
  'kopf-nicken': { ab: 'head', start: 'head' },
  'schulterblaetter-zusammen': { zurueck: 'shL', start: 'shL' },
  'arme-seitlich-heben': { hoch: 'haL', start: 'haL' },
  'ellbogen-beugen': { beugen: 'haL', start: 'haL' },
  'arme-pendeln': { vor: 'haL', zurueck: 'haL' },
  'oberkoerper-drehen-sitz': { a: 'rumpf', b: 'rumpf', start: 'rumpf' },
  'vorbeuge-sitz': { vor: 'head', start: 'head' },
  'wadenheben-stand': { hoch: 'anL', start: 'anL' },
  'mini-kniebeuge-stand': { tief: 'mid', start: 'mid' },
  'bein-abspreizen-stand': { ausL: 'anL', ausR: 'anR', start: 'anL' },
  'marschieren-stand': { hochL: 'knL', hochR: 'knR', start: 'knL' },
  'knie-fallen-liegen': { ausL: 'knL', ausR: 'knR', start: 'knL' },
  'schultern-fallen-lassen': { hoch: 'shL', start: 'shL' },
};
// Übungen, bei denen sich nur Kopf, Schultern oder der Atem bewegen: Der Film zeigt den Oberkörper groß.
const UPPER = ['nacken-neigen', 'kopf-drehen', 'kopf-nicken', 'schultern-heben-senken', 'schultern-kreisen', 'schulterblaetter-zusammen',
  'schultern-fallen-lassen', 'atem-ruhe-sitz', 'atem-lang-aus'];
// Stichworte für die Ablaufleiste unter dem Film, wo das Kommando allein nicht reicht.
const SHORT = {
  'atem-ruhe-sitz': ['Einatmen', 'Ausatmen'], 'atem-liegen': ['Einatmen', 'Ausatmen'], 'atem-lang-aus': ['Einatmen', 'Lang ausatmen'],
  'schultern-kreisen': ['Hoch', 'Nach hinten', 'Nach unten', 'Nach vorn'],
  'arme-pendeln': ['Nach vorn', 'Nach hinten'],
  'gewicht-verlagern-stand': ['Zur Seite', 'Zur Mitte', 'Andere Seite', 'Zur Mitte'],
  'schultern-heben-senken': ['Hoch', 'Sinken lassen'],
};
for (const ex of EXERCISES) {
  SHORT[ex.id]?.forEach((text, i) => { if (ex.animation.cycle[i]) ex.animation.cycle[i].short = text; });
  // Der Abschluss sagt, wie die Bewegung endet (data/guide.js). Dafür braucht es etwas mehr Zeit zum Lesen.
  if (!ex.animation.outro.caption) { ex.animation.outro.sec += 2; ex.durationSec += 2; }
  const map = TRACKS[ex.id];
  if (map) for (const step of ex.animation.cycle) if (!step.track && map[step.to]) step.track = map[step.to];
  // Der Rückweg zeigt dasselbe Gelenk wie der Hinweg.
  ex.animation.cycle.forEach((step, i, all) => { if (i > 0 && step.to === ex.animation.intro.pose && all[i - 1].track) step.track = all[i - 1].track; });
  if (UPPER.includes(ex.id)) ex.animation.focus = 'oben';
  // Knie zur Seite sinken lassen: vom Fußende gesehen, sonst liegt die Bewegung in der Blickrichtung.
  if (ex.id === 'knie-fallen-liegen') ex.animation.camera = 'fussende';
}

// Kraft & Stabilität: eigene Datei, eigene Regeln (group 'kraft', drei Stufen je Familie).
EXERCISES.push(...KRAFT);

export const EXERCISE_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
export const CATEGORY_NAME = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));
export const INTENSITY_NAME = { 1: 'Sehr sanft', 2: 'Sanft aktiv', 3: 'Kräftigend' };
export const POSITION_NAME = { sitzen: 'Im Sitzen', stehen: 'Im Stehen', liegen: 'Im Liegen', boden: 'Am Boden' };
