// Feste Texte und Auswahllisten: Fragen zur Vorgeschichte, Tagesform.
// Alles in einfacher Alltagssprache. Keine Diagnosen, keine Heilversprechen.

/** Fragen zur Vorgeschichte, in vier Schritten. */
export const ANAMNESE = [
  {
    id: 'ruecken', titel: 'Dein Rücken',
    fragen: [
      { id: 'ruecken_ort', text: 'Wo spürst du den Rücken?', typ: 'mehrfach', optionen: [
        ['oben', 'Oben, zwischen den Schulterblättern'], ['mitte', 'In der Mitte'], ['unten', 'Unten, im Kreuz'], ['wechselt', 'Das wechselt'] ] },
      { id: 'ruecken_dauer', text: 'Seit wann hast du die Rückenschmerzen?', typ: 'einfach', optionen: [
        ['tage', 'Seit ein paar Tagen'], ['wochen', 'Seit einigen Wochen'], ['monate', 'Länger als drei Monate'], ['jahre', 'Immer wieder, seit Jahren'] ] },
      { id: 'ruecken_art', text: 'Wann tut der Rücken weh?', typ: 'einfach', optionen: [
        ['dauernd', 'Eigentlich ständig'], ['bewegung', 'Nur bei bestimmten Bewegungen'], ['kommt-geht', 'Es kommt und geht'] ] },
      { id: 'ruecken_staerke', text: 'Wie stark sind die Rückenschmerzen meistens?', typ: 'skala' },
    ],
  },
  {
    id: 'leiste', titel: 'Deine linke Leiste',
    fragen: [
      { id: 'leiste_ort', text: 'Wo genau sitzt der Schmerz?', typ: 'einfach', optionen: [
        ['vorne', 'Vorne in der Beuge'], ['innen', 'Innen am Oberschenkel'], ['aussen', 'Außen, Richtung Hüfte'], ['unklar', 'Schwer zu sagen'] ] },
      { id: 'leiste_wann', text: 'Wann spürst du die Leiste?', typ: 'mehrfach', optionen: [
        ['gehen', 'Beim Gehen'], ['sitzen', 'Beim Sitzen'], ['aufstehen', 'Beim Aufstehen'], ['bein-anheben', 'Wenn ich das Bein anhebe'], ['ruhe', 'Auch in Ruhe'] ] },
      { id: 'leiste_staerke', text: 'Wie stark sind die Schmerzen in der Leiste meistens?', typ: 'skala' },
    ],
  },
  {
    id: 'arme', titel: 'Deine Arme und Schultern',
    fragen: [
      { id: 'arm_bewegung', text: 'Welche Bewegungen fallen dir schwer?', typ: 'mehrfach', optionen: [
        ['vorne-hoch', 'Den Arm nach vorne oben heben'], ['seite-hoch', 'Den Arm zur Seite heben'], ['hinter-kopf', 'Hinter den Kopf greifen'], ['hinter-ruecken', 'Hinter den Rücken greifen'], ['ueber-schulter', 'Etwas über Schulterhöhe halten'] ] },
      { id: 'arm_seite', text: 'Welcher Arm ist betroffen?', typ: 'einfach', optionen: [
        ['links', 'Der linke'], ['rechts', 'Der rechte'], ['beide', 'Beide'] ] },
      { id: 'arm_staerke', text: 'Wie stark sind die Beschwerden in Schulter oder Arm meistens?', typ: 'skala' },
    ],
  },
  {
    id: 'vorgeschichte', titel: 'Was schon bekannt ist',
    fragen: [
      { id: 'diagnose', text: 'Hat eine Ärztin oder ein Arzt schon eine Diagnose gestellt?', typ: 'einfach', optionen: [['nein', 'Nein, noch nicht'], ['ja', 'Ja']] },
      { id: 'diagnose_text', text: 'Wenn ja: Welche? (freiwillig)', typ: 'text' },
      { id: 'physio', text: 'Warst du schon zur Untersuchung in einer Physiotherapie?', typ: 'einfach', optionen: [['nein', 'Nein'], ['ja', 'Ja']] },
      { id: 'erkrankungen', text: 'Bekannte Erkrankungen an Gelenken, Muskeln oder Wirbelsäule (freiwillig)', typ: 'text' },
      { id: 'verletzungen', text: 'Verletzungen, Operationen oder andere Einschränkungen (freiwillig)', typ: 'text' },
    ],
  },
];

/** Tagesform: Mehrfachauswahl im täglichen Check-in. */
export const MOODS = [
  { id: 'gut', kurz: 'Gut', text: 'Heute fühle ich mich gut' },
  { id: 'verspannt', kurz: 'Verspannt', text: 'Ich bin etwas verspannt' },
  { id: 'ruecken', kurz: 'Rücken', text: 'Mein Rücken schmerzt', bereich: 'ruecken' },
  { id: 'leiste', kurz: 'Leiste links', text: 'Meine linke Leiste schmerzt', bereich: 'huefte' },
  { id: 'schulter', kurz: 'Schulter, Arm', text: 'Schulter oder Arm fühlen sich eingeschränkt an', bereich: 'schultern' },
  { id: 'muede', kurz: 'Müde', text: 'Ich bin heute müde' },
  { id: 'entspannen', kurz: 'Nur Ruhe', text: 'Ich möchte heute nur entspannen' },
];

export const BEREICH_NAME = { nacken: 'Nacken', schultern: 'Schultern und Arme', ruecken: 'Rücken', huefte: 'Hüfte und Leiste', beine: 'Beine und Füße' };

export const SCHMERZ_ORTE = [
  { id: 'ruecken', text: 'Rücken' },
  { id: 'huefte', text: 'Linke Leiste' },
  { id: 'schultern', text: 'Schulter oder Arm' },
  { id: 'woanders', text: 'Woanders' },
];

export const TXT = {
  auslassen: 'Heute lassen wir das Training aus. Achte auf dich.',
  wiederDa: 'Schön, dass du heute wieder etwas Zeit für dich genommen hast.',
  erinnerung: 'Atme ruhig weiter. Wenn Schmerzen auftreten, beende die Bewegung.',
  abschluss: 'Sehr gut. Die Übung ist abgeschlossen.',
  hinweisKeinErsatz: 'Stay Flex ersetzt keine ärztliche Untersuchung und keine Physiotherapie.',
};
