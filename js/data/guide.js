// Anleitung zu jeder Übung: Ausgangsposition (Haltung, Füße, Beine, Hände, Rücken), worauf zu achten ist
// und wie die Übung endet. Zusammen mit den Schritten, der Atmung und den Wiederholungen aus exercises.js
// ergibt das die vollständige Anleitung auf der Übungsseite.
//
// Die Texte beschreiben genau die Haltung, die der Film zeigt. Sie sind Entwürfe und nicht fachlich geprüft.
// Eine Übung ohne Eintrag hier gilt als unvollständig und wird nicht angeboten (core/audit.js).

import { KRAFT_GUIDE } from './kraft.js';

const SITZ = {
  haltung: 'Du sitzt auf einem stabilen Stuhl oder Hocker, etwa in der Mitte der Sitzfläche.',
  fuesse: 'Beide Füße stehen flach am Boden, etwa hüftbreit auseinander.',
  beine: 'Die Knie sind gebeugt und stehen über den Füßen.',
  haende: 'Die Hände liegen locker auf den Oberschenkeln.',
  ruecken: 'Du sitzt aufrecht, ohne dich anzulehnen. Der Blick geht geradeaus.',
};
const SITZ_HAENGEND = { ...SITZ, haende: 'Die Arme hängen locker neben dem Körper, die Hände neben der Sitzfläche.' };
const STAND = {
  haltung: 'Du stehst hinter einem stabilen Stuhl oder an einer Arbeitsplatte.',
  fuesse: 'Die Füße stehen hüftbreit und zeigen nach vorn.',
  beine: 'Die Knie sind locker, nicht durchgedrückt.',
  haende: 'Beide Hände liegen auf der Lehne. Sie halten dich, ohne dass du dich aufstützt.',
  ruecken: 'Du stehst aufrecht. Der Blick geht geradeaus.',
};
const LIEGEN = {
  haltung: 'Du liegst auf dem Rücken, auf einer Matte oder einem festen Bett.',
  fuesse: 'Beide Füße sind aufgestellt, etwa hüftbreit auseinander.',
  beine: 'Die Knie sind gebeugt und zeigen zur Decke.',
  haende: 'Die Arme liegen locker neben dem Körper.',
  ruecken: 'Der Rücken liegt entspannt auf. Der Kopf liegt ab, wenn du magst auf einem flachen Kissen.',
};

const LEICHT = 'Bewege dich nur so weit, wie es sich leicht anfühlt.';
const ENDE_STAND = 'Stell dich wieder ruhig auf beide Füße. Halte dich weiter fest, bis du sicher stehst. Dann löst du die Hände.';
const ENDE_LIEGEN = 'Stell beide Füße wieder auf und bleib einen Atemzug lang ruhig liegen. Zum Aufstehen drehst du dich erst auf die Seite.';

export const GUIDE = {
  'atem-ruhe-sitz': { start: SITZ,
    cues: ['Der Bauch wird beim Einatmen weit und sinkt beim Ausatmen zurück.', 'Die Schultern bleiben unten.', 'Atme nicht tiefer oder schneller als sonst. Bei Schwindel atmest du normal weiter.'],
    finish: 'Nach dem letzten Ausatmen atmest du normal weiter. Bleib noch einen Moment sitzen.' },
  'koerperreise-sitz': { start: SITZ,
    cues: ['Du bewegst dich nicht. Du wanderst nur mit der Aufmerksamkeit durch den Körper.', 'Es gibt nichts zu erreichen. Schweifen die Gedanken ab, kehrst du einfach zurück.'],
    finish: 'Öffne die Augen, bewege Hände und Füße ein wenig und komm langsam wieder an.' },
  'nacken-neigen': { start: SITZ,
    cues: ['Das Ohr sinkt zur Schulter. Die Schulter kommt dem Ohr nicht entgegen.', 'Die Nase zeigt weiter nach vorn, der Kopf dreht sich nicht.', LEICHT],
    finish: 'Bring den Kopf langsam in die Mitte zurück. Der Blick geht wieder geradeaus.' },
  'schultern-heben-senken': { start: SITZ_HAENGEND,
    cues: ['Die Arme bleiben lang und locker, nur die Schultern bewegen sich.', 'Lass die Schultern langsam sinken, nicht fallen.', 'Der Kopf bleibt ruhig.'],
    finish: 'Lass die Schultern unten und die Arme locker hängen. Atme einmal ruhig aus.' },
  'schultern-kreisen': { start: SITZ_HAENGEND,
    cues: ['Die Kreise sind klein und langsam.', 'Die Arme hängen locker mit, sie führen die Bewegung nicht.', LEICHT],
    finish: 'Lass die Schultern nach dem letzten Kreis unten ausruhen. Die Arme hängen locker.' },
  'arme-vor-heben': { start: SITZ_HAENGEND,
    cues: ['Die Hände bleiben unter Schulterhöhe.', 'Die Schultern bleiben unten, sie wandern nicht zu den Ohren.', 'Der Rücken bleibt aufrecht, du lehnst dich nicht zurück.', LEICHT],
    finish: 'Senke die Arme langsam, bis sie wieder locker neben dem Körper hängen.' },
  'ellbogen-zurueck': { start: { ...SITZ, haende: 'Die Arme sind angewinkelt, die Unterarme zeigen nach vorn. Die Ellbogen liegen am Körper.' },
    cues: ['Die Ellbogen gleiten nah am Körper nach hinten.', 'Die Schultern bleiben unten.', 'Der untere Rücken bleibt ruhig, du gehst nicht ins Hohlkreuz.'],
    finish: 'Bring die Ellbogen zurück neben den Körper und leg die Hände auf die Oberschenkel.' },
  'becken-kippen-sitz': { start: { ...SITZ, haltung: 'Du sitzt auf der vorderen Hälfte eines stabilen Stuhls oder Hockers.' },
    cues: ['Die Bewegung kommt aus dem Becken. Schultern und Kopf bleiben ruhig darüber.', 'Die Bewegung ist klein.', LEICHT],
    finish: 'Finde die Mitte zwischen rund und lang. Dort bleibst du aufrecht sitzen.' },
  'ruecken-rund-lang-sitz': { start: SITZ,
    cues: ['Der Kopf folgt der Bewegung des Rückens, er führt sie nicht.', 'Die Hände bleiben auf den Oberschenkeln und stützen leicht.', 'Du streckst dich nur bis aufrecht, nicht ins Hohlkreuz.'],
    finish: 'Richte dich auf, bis du gerade sitzt. Der Blick geht nach vorn.' },
  'seitneigung-sitz': { start: SITZ_HAENGEND,
    cues: ['Beide Sitzhälften bleiben auf dem Stuhl.', 'Du neigst dich gerade zur Seite, nicht nach vorn.', 'Die Hand gleitet nur ein kleines Stück nach unten.'],
    finish: 'Richte dich in die Mitte auf. Beide Arme hängen wieder gleich lang.' },
  'ferse-schieben-liegen': { start: LIEGEN,
    cues: ['Die Ferse bleibt die ganze Zeit am Boden und gleitet.', 'Das Becken bleibt ruhig liegen.', 'Du streckst das Bein nur so weit, wie es sich leicht anfühlt.'],
    finish: ENDE_LIEGEN },
  'knie-heben-sitz': { start: SITZ,
    cues: ['Das Knie hebt sich nur wenige Zentimeter.', 'Der Oberkörper bleibt aufrecht, du lehnst dich nicht zurück.', 'Setz den Fuß leise wieder ab.'],
    finish: 'Stell beide Füße wieder flach auf den Boden.' },
  'knie-strecken-sitz': { start: { ...SITZ, haltung: 'Du sitzt weit hinten auf einem stabilen Stuhl oder Hocker. Die Oberschenkel liegen auf.' },
    cues: ['Der Oberschenkel bleibt auf der Sitzfläche liegen.', 'Du streckst das Knie langsam und drückst es nicht durch.', 'Senke den Fuß langsam, lass ihn nicht fallen.'],
    finish: 'Stell beide Füße wieder flach auf den Boden.' },
  'fuesse-wippen-sitz': { start: { ...SITZ, haende: 'Die Hände liegen locker auf den Oberschenkeln oder neben dir auf der Sitzfläche.' },
    cues: ['Erst heben sich die Fersen, dann die Zehen.', 'Die Knie bleiben über den Füßen.', 'Die Bewegung ist ruhig und gleichmäßig.'],
    finish: 'Stell beide Füße wieder flach auf den Boden.' },
  'gewicht-verlagern-stand': { start: STAND,
    cues: ['Beide Füße bleiben ganz am Boden.', 'Die Hüfte schiebt zur Seite, der Oberkörper bleibt aufrecht.', 'Die Hände bleiben auf der Lehne.'],
    finish: ENDE_STAND },
  'kopf-drehen': { start: SITZ,
    cues: ['Das Kinn bleibt auf gleicher Höhe.', 'Die Schultern drehen nicht mit.', LEICHT],
    finish: 'Dreh den Kopf langsam zur Mitte zurück. Der Blick geht wieder geradeaus.' },
  'kopf-nicken': { start: SITZ,
    cues: ['Das Kinn sinkt nur ein kleines Stück zur Brust.', 'Der Rücken bleibt aufrecht, nur der Kopf bewegt sich.', 'Du legst den Kopf nicht in den Nacken.'],
    finish: 'Heb den Kopf langsam, bis der Blick wieder geradeaus geht.' },
  'schulterblaetter-zusammen': { start: SITZ_HAENGEND,
    cues: ['Die Schultern wandern nach hinten, nicht nach oben.', 'Die Arme bleiben locker.', 'Der untere Rücken bleibt ruhig.'],
    finish: 'Lass die Schultern nach vorn in ihre Ruhelage zurückgleiten. Die Arme hängen locker.' },
  'arme-seitlich-heben': { start: SITZ_HAENGEND,
    cues: ['Die Hände bleiben unter Schulterhöhe.', 'Die Schultern bleiben unten.', 'Du bleibst aufrecht und neigst dich nicht zur Seite.', LEICHT],
    finish: 'Senke die Arme langsam, bis sie wieder locker neben dem Körper hängen.' },
  'ellbogen-beugen': { start: SITZ_HAENGEND,
    cues: ['Die Oberarme bleiben am Körper.', 'Nur die Unterarme bewegen sich.', 'Die Schultern bleiben unten.'],
    finish: 'Streck die Arme langsam, bis sie wieder locker neben dem Körper hängen.' },
  'arme-pendeln': { start: { ...SITZ_HAENGEND, haltung: 'Du sitzt an der vorderen Kante eines stabilen Stuhls oder Hockers.' },
    cues: ['Die Arme schwingen locker, ohne Kraft.', 'Die Bewegung bleibt klein, die Hände bleiben tief.', 'Der Oberkörper bleibt ruhig.'],
    finish: 'Lass das Pendeln von selbst kleiner werden, bis die Arme ruhig hängen.' },
  'tischgleiten': { start: { ...SITZ, haltung: 'Du sitzt auf einem stabilen Stuhl oder Hocker nah vor einem Tisch.', haende: 'Unterarme und Hände liegen auf der Tischplatte, die Daumen zeigen nach oben. Ein Tuch darunter hilft beim Gleiten.' },
    cues: ['Der Tisch trägt die Arme die ganze Zeit. Du hebst sie nicht an.', 'Die Bewegung kommt aus dem Vorlehnen, die Hände gleiten nur mit.', 'Die Schultern bleiben unten.', LEICHT],
    finish: 'Richte dich auf, bis du gerade sitzt. Die Hände ruhen auf dem Tisch.' },
  'unterarme-aussen': { start: { ...SITZ, haende: 'Die Arme sind angewinkelt, die Unterarme zeigen nach vorn. Die Ellbogen liegen am Körper.' },
    cues: ['Die Ellbogen bleiben die ganze Zeit am Körper.', 'Die Unterarme bleiben waagerecht.', 'Die Schultern bleiben unten.', LEICHT],
    finish: 'Dreh die Unterarme nach vorn und leg die Hände auf die Oberschenkel.' },
  'wanddruck-seite': { start: { ...STAND, haltung: 'Du stehst seitlich neben einer freien Wand, etwa eine Handbreit entfernt.', haende: 'Der Ellbogen auf der Wandseite ist angewinkelt und liegt am Körper, der Unterarm zeigt nach vorn. Der andere Arm hängt locker.' },
    cues: ['Drück nur leicht, etwa mit einem Drittel deiner Kraft.', 'Der Ellbogen bleibt am Körper, der Arm bewegt sich beim Drücken nicht.', 'Atme ruhig weiter.', 'Für den anderen Arm drehst du dich um und machst die Übung noch einmal.'],
    finish: 'Löse den Druck langsam und lass den Arm locker hängen.' },
  'oberkoerper-drehen-sitz': { start: SITZ,
    cues: ['Beide Sitzhälften bleiben auf dem Stuhl, die Knie zeigen nach vorn.', 'Du bleibst lang und aufrecht, während du drehst.', 'Der Kopf dreht nur so weit mit wie die Schultern.', LEICHT],
    finish: 'Dreh dich langsam zur Mitte zurück. Die Schultern stehen wieder über dem Becken.' },
  'vorbeuge-sitz': { start: SITZ,
    cues: ['Der Rücken bleibt lang, du knickst in der Hüfte ab.', 'Die Hände bleiben auf den Oberschenkeln und stützen dich.', 'Du lehnst dich nur ein Stück nach vorn. Bei Schwindel richtest du dich auf.'],
    finish: 'Richte dich mit langem Rücken auf, bis du wieder gerade sitzt.' },
  'wadenheben-stand': { start: STAND,
    cues: ['Du hebst die Fersen gerade nach oben, die Füße kippen nicht nach außen.', 'Die Knie bleiben locker gestreckt.', 'Senke die Fersen langsam ab.'],
    finish: ENDE_STAND },
  'mini-kniebeuge-stand': { start: STAND,
    cues: ['Du gehst nur ein kleines Stück tief, als wolltest du dich gleich setzen.', 'Die Knie zeigen in Richtung der Zehen.', 'Die Fersen bleiben am Boden.', 'Der Rücken bleibt lang.'],
    finish: ENDE_STAND },
  'bein-abspreizen-stand': { start: STAND,
    cues: ['Der Oberkörper bleibt aufrecht und neigt sich nicht zur Gegenseite.', 'Der Fuß zeigt nach vorn, das Bein hebt sich nur ein kleines Stück.', 'Das Standbein bleibt locker.'],
    finish: ENDE_STAND },
  'marschieren-stand': { start: STAND,
    cues: ['Die Knie heben sich nur so hoch, wie du sicher stehst.', 'Der Oberkörper bleibt aufrecht.', 'Setz die Füße leise ab.'],
    finish: ENDE_STAND },
  'knie-fallen-liegen': { start: LIEGEN,
    cues: ['Das andere Knie bleibt aufgestellt.', 'Das Becken bleibt möglichst ruhig liegen.', 'Das Knie sinkt nur so weit, wie es sich leicht anfühlt. In der Leiste soll es nicht ziehen.'],
    finish: ENDE_LIEGEN },
  'atem-liegen': { start: LIEGEN,
    cues: ['Der Bauch hebt sich beim Einatmen und senkt sich beim Ausatmen.', 'Schultern und Nacken bleiben weich.', 'Atme nicht tiefer oder schneller als sonst.'],
    finish: 'Atme normal weiter und bleib einen Moment liegen. Zum Aufstehen drehst du dich erst auf die Seite.' },
  'atem-lang-aus': { start: SITZ,
    cues: ['Das Ausatmen dauert länger als das Einatmen.', 'Du presst die Luft nicht heraus und hältst sie nicht an.', 'Bei Schwindel atmest du normal weiter.'],
    finish: 'Nach dem letzten Ausatmen atmest du normal weiter. Bleib noch einen Moment sitzen.' },
  'schultern-fallen-lassen': { start: { ...SITZ_HAENGEND, haltung: 'Du sitzt bequem auf einem stabilen Stuhl oder Hocker.' },
    cues: ['Du spannst nur leicht an, nicht mit voller Kraft.', 'Atme beim Anspannen weiter.', 'Nimm dir beim Loslassen Zeit und spüre den Unterschied.'],
    finish: 'Lass die Schultern unten und die Arme schwer hängen. Atme einmal ruhig aus.' },
};

Object.assign(GUIDE, KRAFT_GUIDE);

/** Reihenfolge und Bezeichnungen der Angaben zur Ausgangsposition. */
export const START_PARTS = [['haltung', 'Haltung'], ['fuesse', 'Füße'], ['beine', 'Beine'], ['haende', 'Hände und Arme'], ['ruecken', 'Rücken und Kopf']];

/** Anleitung einer Übung. Eigene Übungen übernehmen die Anleitung ihrer Vorlage. */
export const guideFor = (ex) => GUIDE[ex.template || ex.id] || null;
