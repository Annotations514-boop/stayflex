// Alltagsprogramme: kurze Einheiten für typische Momente des Tages.
// prefs gewichtet die Kategorien, aus denen das Programm zusammengestellt wird.
// items legt stattdessen eine feste Abfolge fest, areas zeigt das Programm auch auf der Seite dieser Körperbereiche.
// Welche Übungen es am Ende sind, entscheidet js/core/composer.js nach Tagesform und Einschränkungen.

export const PROGRAMS = [
  { id: 'morgen', name: 'Morgenroutine', text: 'Sanft in den Tag kommen', minutes: 5,
    prefs: { nacken: 3, schultern: 3, mobilitaet: 3, ruecken: 2, arme: 1, atmung: 1 }, preview: 'ruecken-rund-lang-sitz' },
  { id: 'buero', name: 'Kurze Pause', text: 'Zwischendurch, ohne aufzustehen', minutes: 2,
    prefs: { nacken: 3, schultern: 3, arme: 2, mobilitaet: 2 }, positions: ['sitzen'], preview: 'schultern-kreisen' },
  { id: 'sitzen', name: 'Nach langem Sitzen', text: 'Hüfte und Beine wecken', minutes: 5,
    prefs: { huefte: 3, beine: 3, ganzkoerper: 3, ruecken: 2, mobilitaet: 2 }, preview: 'gewicht-verlagern-stand' },
  { id: 'feierabend', name: 'Feierabend', text: 'Den Tag aus Rücken und Schultern lösen', minutes: 5,
    prefs: { ruecken: 3, mobilitaet: 3, schultern: 2, nacken: 2, entspannung: 1 }, preview: 'seitneigung-sitz' },
  { id: 'abend', name: 'Abendroutine', text: 'Ruhig werden vor dem Schlafen', minutes: 5,
    prefs: { entspannung: 3, atmung: 3, nacken: 2, ruecken: 1 }, maxIntensity: 1, preview: 'kopf-nicken' },
  { id: 'entspannung', name: 'Kurze Entspannung', text: 'Zwei Minuten nur für den Atem', minutes: 2,
    prefs: { atmung: 3, entspannung: 3 }, calm: true, preview: 'atem-ruhe-sitz' },
  // Für Arme, die beim Anheben schmerzen: nur Übungen, bei denen die Oberarme unten bleiben.
  { id: 'schulter', name: 'Schulter schonend', text: 'Beweglich bleiben, ohne die Arme zu heben', minutes: 8,
    items: ['arme-pendeln', 'schultern-kreisen', 'tischgleiten', 'schulterblaetter-zusammen', 'unterarme-aussen', 'wanddruck-seite', 'ellbogen-zurueck', 'nacken-neigen'],
    areas: ['schultern', 'arme'], preview: 'arme-pendeln' },
];
export const PROGRAM_BY_ID = Object.fromEntries(PROGRAMS.map((p) => [p.id, p]));

export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
