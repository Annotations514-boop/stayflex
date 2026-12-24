// Körperwissen: Welche Muskelgruppen und Gelenke sind bei einer Übung beteiligt, und wozu ist sie gut?
// Einfache, allgemein verständliche Angaben. Entwurf, nicht fachlich geprüft.
//
// spots: Stellen am 3D-Modell, an denen die Muskelgruppe im Bild markiert wird
// (ein Knochen oder die Mitte zwischen zwei Knochen; dx/dy verschieben in Bildanteilen).

const pair = (bones, extra = {}) => [
  { bones: bones.map((b) => 'L_' + b), ...extra },
  { bones: bones.map((b) => 'R_' + b), ...extra },
];

import { KRAFT_KNOWLEDGE } from './kraft.js';

export const MUSCLES = {
  nacken: { name: 'Nackenmuskeln', text: 'Halten und bewegen den Kopf.', side: 'hinten', spots: [{ bones: ['Neck'] }] },
  hals: { name: 'Seitliche Halsmuskeln', text: 'Neigen und drehen den Kopf.', side: 'vorn', spots: [{ bones: ['Neck'], dx: -0.035 }, { bones: ['Neck'], dx: 0.035 }] },
  schulterguertel: { name: 'Schultergürtel', text: 'Hebt, senkt und führt die Schulterblätter.', side: 'hinten', spots: [{ bones: ['L_Clavicle'], dy: 0.03 }, { bones: ['R_Clavicle'], dy: 0.03 }] },
  schulter: { name: 'Schultermuskeln', text: 'Heben den Arm nach vorn und zur Seite.', side: 'vorn', spots: pair(['UpperArm']) },
  brust: { name: 'Brustmuskeln', text: 'Führen die Arme nach vorn. Werden gedehnt, wenn die Brust weit wird.', side: 'vorn', spots: [{ bones: ['L_Clavicle', 'Spine2'], dy: 0.03 }, { bones: ['R_Clavicle', 'Spine2'], dy: 0.03 }] },
  oberarm: { name: 'Oberarmmuskeln', text: 'Beugen und strecken den Ellbogen.', side: 'vorn', spots: pair(['UpperArm', 'Forearm']) },
  bauch: { name: 'Bauchmuskeln', text: 'Stabilisieren den Rumpf und kippen das Becken.', side: 'vorn', spots: [{ bones: ['Spine'], dy: 0.01 }] },
  seite: { name: 'Seitliche Rumpfmuskeln', text: 'Neigen und drehen den Oberkörper.', side: 'vorn', spots: [{ bones: ['Spine1'], dx: -0.06 }, { bones: ['Spine1'], dx: 0.06 }] },
  atem: { name: 'Zwerchfell', text: 'Der wichtigste Atemmuskel. Senkt sich beim Einatmen.', side: 'vorn', spots: [{ bones: ['Spine1'], dy: 0.01 }] },
  rueckenstrecker: { name: 'Rückenstrecker', text: 'Richten die Wirbelsäule auf.', side: 'hinten', spots: [{ bones: ['Spine1'], dx: -0.025 }, { bones: ['Spine1'], dx: 0.025 }, { bones: ['Spine'], dx: -0.025 }, { bones: ['Spine'], dx: 0.025 }] },
  hueftbeuger: { name: 'Hüftbeuger', text: 'Heben das Knie und beugen die Hüfte.', side: 'vorn', spots: pair(['Thigh'], { dy: 0.01 }) },
  gesaess: { name: 'Gesäßmuskeln', text: 'Strecken die Hüfte und führen das Bein zur Seite.', side: 'hinten', spots: pair(['Thigh'], { dy: -0.01 }) },
  adduktoren: { name: 'Innenseite der Oberschenkel', text: 'Führen das Bein zur Mitte. Werden gedehnt, wenn das Knie nach außen sinkt.', side: 'vorn', spots: [{ bones: ['L_Thigh', 'L_Calf'], dx: -0.02, dy: -0.04 }, { bones: ['R_Thigh', 'R_Calf'], dx: 0.02, dy: -0.04 }] },
  oberschenkel: { name: 'Vordere Oberschenkelmuskeln', text: 'Strecken das Knie.', side: 'vorn', spots: pair(['Thigh', 'Calf']) },
  beinbeuger: { name: 'Hintere Oberschenkelmuskeln', text: 'Beugen das Knie und strecken die Hüfte.', side: 'hinten', spots: pair(['Thigh', 'Calf']) },
  waden: { name: 'Wadenmuskeln', text: 'Heben die Ferse.', side: 'hinten', spots: pair(['Calf', 'Foot'], { dy: -0.02 }) },
  schienbein: { name: 'Vordere Unterschenkelmuskeln', text: 'Heben die Fußspitze.', side: 'vorn', spots: pair(['Calf', 'Foot']) },
};

const K = (muscles, joints, why) => ({ muscles, joints, why });

export const KNOWLEDGE = {
  'atem-ruhe-sitz': K(['atem', 'bauch'], 'Kein Gelenk wird bewegt. Brustkorb und Bauch heben und senken sich mit dem Atem.', 'Ruhiges Atmen in den Bauch kann helfen, Anspannung loszulassen.'),
  'atem-liegen': K(['atem', 'bauch'], 'Kein Gelenk wird bewegt. Im Liegen ist der Rücken entlastet.', 'Im Liegen fällt es vielen leichter, den Bauch beim Atmen loszulassen.'),
  'atem-lang-aus': K(['atem', 'bauch'], 'Kein Gelenk wird bewegt. Die Ausatmung ist länger als die Einatmung.', 'Eine lange Ausatmung wirkt bei vielen Menschen beruhigend.'),
  'koerperreise-sitz': K(['atem'], 'Kein Gelenk wird bewegt. Die Aufmerksamkeit wandert durch den Körper.', 'Wer Anspannung bemerkt, kann sie leichter loslassen.'),
  'schultern-fallen-lassen': K(['schulterguertel', 'nacken'], 'Schultergürtel: heben und senken.', 'Nach kurzer Anspannung fühlt sich Loslassen deutlicher an.'),
  'nacken-neigen': K(['hals', 'nacken'], 'Halswirbelsäule: Neigung zur Seite.', 'Hält die seitliche Beweglichkeit des Nackens.'),
  'kopf-drehen': K(['hals', 'nacken'], 'Halswirbelsäule: Drehung nach links und rechts.', 'Die Drehung des Kopfes braucht man beim Schulterblick und im Alltag ständig.'),
  'kopf-nicken': K(['nacken'], 'Halswirbelsäule: Beugung nach vorn.', 'Lässt den hinteren Nacken lang werden.'),
  'schultern-heben-senken': K(['schulterguertel', 'nacken'], 'Schultergürtel: heben und senken.', 'Lockert Schultern und Nacken, ohne die Arme zu heben.'),
  'schultern-kreisen': K(['schulterguertel', 'brust'], 'Schultergürtel: heben, zurückführen, senken, vorführen.', 'Bewegt die Schulterblätter in alle Richtungen.'),
  'schulterblaetter-zusammen': K(['schulterguertel', 'brust'], 'Schultergürtel: Schulterblätter zur Wirbelsäule führen.', 'Richtet den oberen Rücken auf und öffnet die Brust.'),
  'ellbogen-zurueck': K(['schulterguertel', 'brust', 'schulter'], 'Schultergelenk: Oberarme nach hinten. Schulterblätter gleiten zueinander.', 'Gegenbewegung zum langen Sitzen mit runden Schultern.'),
  'arme-vor-heben': K(['schulter', 'schulterguertel'], 'Schultergelenk: Arme nach vorn heben, unter Schulterhöhe.', 'Erhält die Armhebung in dem Bereich, der leicht geht.'),
  'arme-seitlich-heben': K(['schulter', 'schulterguertel'], 'Schultergelenk: Arme zur Seite heben, unter Schulterhöhe.', 'Erhält die Beweglichkeit der Schulter zur Seite.'),
  'ellbogen-beugen': K(['oberarm'], 'Ellbogengelenk: beugen und strecken.', 'Bewegt Ellbogen und Oberarme, ohne die Schulter zu belasten.'),
  'arme-pendeln': K(['schulter', 'schulterguertel'], 'Schultergelenk: kleines Vor- und Zurückschwingen.', 'Lockeres Pendeln bewegt die Schulter mit sehr wenig Kraft.'),
  'tischgleiten': K(['schulter', 'schulterguertel'], 'Schultergelenk: Arme nach vorn führen, der Tisch trägt das Gewicht.', 'Bewegt die Schulter, ohne dass sie den Arm selbst heben muss.'),
  'unterarme-aussen': K(['schulter', 'schulterguertel'], 'Schultergelenk: Drehung nach außen bei anliegendem Ellbogen.', 'Spricht die Muskeln an, die den Oberarmkopf in der Schulter führen.'),
  'wanddruck-seite': K(['schulter', 'schulterguertel'], 'Schultergelenk: Anspannen gegen Widerstand, ohne Bewegung.', 'Belastet die Schultermuskeln, ohne den Arm zu heben.'),
  'becken-kippen-sitz': K(['bauch', 'rueckenstrecker'], 'Lendenwirbelsäule und Becken: nach hinten rollen und aufrichten.', 'Bewegt den unteren Rücken in kleinen, kontrollierten Schritten.'),
  'ruecken-rund-lang-sitz': K(['rueckenstrecker', 'bauch', 'nacken'], 'Ganze Wirbelsäule: runden und strecken.', 'Bewegt jeden Abschnitt der Wirbelsäule einmal durch.'),
  'seitneigung-sitz': K(['seite', 'rueckenstrecker'], 'Wirbelsäule: Neigung zur Seite.', 'Dehnt die Flanke und hält die Seitneigung beweglich.'),
  'oberkoerper-drehen-sitz': K(['seite', 'rueckenstrecker'], 'Brust- und Lendenwirbelsäule: Drehung. Das Becken bleibt ruhig.', 'Die Drehung des Rumpfes geht beim vielen Sitzen leicht verloren.'),
  'vorbeuge-sitz': K(['rueckenstrecker', 'gesaess'], 'Hüftgelenk: Beugung. Der Rücken bleibt lang.', 'Übt das Vorlehnen aus der Hüfte, wie beim Aufstehen.'),
  'ferse-schieben-liegen': K(['hueftbeuger', 'oberschenkel'], 'Hüft- und Kniegelenk: strecken und beugen, ohne das Bein zu heben.', 'Bewegt Hüfte und Knie mit sehr wenig Last.'),
  'knie-fallen-liegen': K(['adduktoren', 'gesaess'], 'Hüftgelenk: Drehung nach außen und Abspreizen.', 'Öffnet die Hüfte sanft. Die Bewegung wird geführt, nicht fallen gelassen.'),
  'knie-heben-sitz': K(['hueftbeuger', 'bauch'], 'Hüftgelenk: Beugung gegen das Gewicht des Beins.', 'Kräftigt die Hüftbeuger in kleinem Umfang.'),
  'knie-strecken-sitz': K(['oberschenkel'], 'Kniegelenk: strecken und beugen.', 'Kräftigt die Oberschenkel für Aufstehen und Treppensteigen.'),
  'fuesse-wippen-sitz': K(['waden', 'schienbein'], 'Sprunggelenk: Fußspitze heben und Ferse heben.', 'Bewegt die Fußgelenke und regt den Kreislauf in den Beinen an.'),
  'gewicht-verlagern-stand': K(['gesaess', 'oberschenkel'], 'Hüft- und Sprunggelenke: Gewicht wandert von einem Bein auf das andere.', 'Übt das sichere Stehen und bereitet auf das Gehen vor.'),
  'wadenheben-stand': K(['waden'], 'Sprunggelenk: Ferse heben und senken.', 'Kräftigt die Waden für Gehen und Treppensteigen.'),
  'mini-kniebeuge-stand': K(['oberschenkel', 'gesaess'], 'Hüft-, Knie- und Sprunggelenk beugen und strecken gemeinsam.', 'Die Bewegung von Hinsetzen und Aufstehen, in klein.'),
  'bein-abspreizen-stand': K(['gesaess'], 'Hüftgelenk: Bein zur Seite führen.', 'Die seitliche Hüftmuskulatur hält beim Gehen das Becken gerade.'),
  'marschieren-stand': K(['hueftbeuger', 'oberschenkel', 'waden'], 'Hüft- und Kniegelenk: abwechselnd beugen.', 'Regt den Kreislauf an und übt den Wechsel von Bein zu Bein.'),
};

// Kraft & Stabilität
Object.assign(KNOWLEDGE, KRAFT_KNOWLEDGE);
