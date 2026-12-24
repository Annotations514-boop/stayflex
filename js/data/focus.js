// Auswahl nach Körperbereich: Welche Übungen lockern einen Bereich, welche kräftigen ihn?
//
// Jeder Eintrag ist die id einer Übung aus der Bibliothek oder die id einer Kraft-Familie (dann zählt die Familie
// mit ihren Stufen als ein Eintrag). Die Reihenfolge ist die Reihenfolge in der Liste: das Sanfteste zuerst.
//
// lockern   sanft bewegen und lösen
// staerken  kräftigen und stabilisieren
//
// Die Zuordnung ist ein Entwurf und nicht fachlich geprüft. Sie sagt nur, wofür eine Übung gedacht ist.
// Ob sie angeboten wird, entscheiden weiterhin die Einschränkungen, die Belastbarkeit und die Tagesform.

export const FOCUS_KINDS = [['beides', 'Beides'], ['lockern', 'Lockerung'], ['staerken', 'Stärkung']];

export const FOCUS_AREAS = [
  {
    id: 'nacken', name: 'Nacken', text: 'Den Nacken sanft bewegen und die Muskeln kräftigen, die den Kopf tragen.',
    lockern: ['kopf-nicken', 'kopf-drehen', 'nacken-neigen', 'schultern-fallen-lassen', 'schultern-heben-senken'],
    staerken: ['nackenhalt', 'haltung', 'rudern'],
  },
  {
    id: 'schultern', name: 'Schultern', text: 'Die Schultern lösen und die Muskeln um die Schulterblätter kräftigen.',
    lockern: ['schultern-fallen-lassen', 'schultern-heben-senken', 'schultern-kreisen', 'arme-pendeln', 'ellbogen-zurueck', 'schulterblaetter-zusammen', 'tischgleiten', 'unterarme-aussen', 'arme-vor-heben', 'arme-seitlich-heben', 'vierfuessler'],
    staerken: ['wanddruck-seite', 'rudern', 'haltung', 'wandliegestuetz'],
  },
  {
    id: 'arme', name: 'Arme', text: 'Ellbogen und Arme locker bewegen und die Armkraft erhalten.',
    lockern: ['arme-pendeln', 'ellbogen-beugen', 'tischgleiten', 'unterarme-aussen', 'arme-vor-heben', 'arme-seitlich-heben'],
    staerken: ['rudern', 'wandliegestuetz'],
  },
  {
    id: 'ruecken', name: 'Rücken', text: 'Die Wirbelsäule in alle Richtungen bewegen und Bauch, Rücken und Gesäß kräftigen, die sie stützen.',
    lockern: ['becken-kippen-sitz', 'ruecken-rund-lang-sitz', 'seitneigung-sitz', 'oberkoerper-drehen-sitz', 'vorbeuge-sitz', 'schulterblaetter-zusammen', 'ellbogen-zurueck'],
    staerken: ['bauchspannung', 'rumpfsitz', 'haltung', 'bruecke', 'deadbug', 'buecken', 'plank', 'birddog', 'rueckenheben'],
  },
  {
    id: 'huefte', name: 'Hüfte und Leiste', text: 'Die Hüfte beweglich halten und die Muskeln kräftigen, die das Becken führen.',
    lockern: ['knie-fallen-liegen', 'ferse-schieben-liegen', 'knie-heben-sitz', 'gewicht-verlagern-stand', 'bein-abspreizen-stand', 'marschieren-stand', 'vierfuessler'],
    staerken: ['koordination', 'bruecke', 'beckenhalt', 'gesaess', 'beinheben', 'gleichgewicht', 'standwaage'],
  },
  {
    id: 'beine', name: 'Knie und Beine', text: 'Knie und Füße in Bewegung bringen und die Beine für Aufstehen, Gehen und Stehen kräftigen.',
    lockern: ['fuesse-wippen-sitz', 'knie-strecken-sitz', 'knie-heben-sitz', 'ferse-schieben-liegen', 'gewicht-verlagern-stand', 'marschieren-stand'],
    staerken: ['mini-kniebeuge-stand', 'wadenheben-stand', 'aufstehen', 'beinheben', 'wadenheben', 'gleichgewicht', 'kniebeuge', 'beugeziehen'],
  },
];
