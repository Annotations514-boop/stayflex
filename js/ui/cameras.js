// Kameras: Richtung, aus der man auf die Figur schaut (Grad um die Hochachse, 0 = von vorn).
// Eigene kleine Datei ohne 3D-Bibliothek, damit die Oberfläche sie sofort laden kann.

export const CAMERAS = {
  seite: { name: 'Seite', az: -68, el: 7 },
  vorne: { name: 'Vorne', az: 0, el: 6 },
  schraeg: { name: 'Schräg', az: -40, el: 12 },
  andere: { name: 'Andere Seite', az: 68, el: 7 },
  hinten: { name: 'Hinten', az: 178, el: 8 },
  oben: { name: 'Von oben', az: -50, el: 24 },
  liegend: { name: 'Seite', az: -80, el: 16 },
  wand: { name: 'Seite', az: -90, el: 4 },      // genau von der Seite: Die Wand steht als Kante im Bild und verdeckt nichts
  fussende: { name: 'Vom Fußende', az: 10, el: 34 },
  karteVorn: { name: 'Vorn', az: 0, el: 3 },
  karteHinten: { name: 'Hinten', az: 180, el: 3 },
};

/** Die Kamera, mit der eine Übung zuerst gezeigt wird, und die Reihenfolge der weiteren Perspektiven. */
export function cameraOrder(ex) {
  const plane = ex.animation.defaultView;
  const floor = ex.position === 'liegen' || ex.position === 'boden';
  const wall = ex.animation.views?.[plane]?.prop === 'wand';
  const first = ex.animation.camera || (wall ? 'wand' : floor ? 'liegend' : plane === 'vorne' ? 'vorne' : 'seite');
  const rest = floor ? ['liegend', 'oben', 'fussende', 'andere'] : ['vorne', 'seite', 'schraeg', 'andere', 'hinten'];
  return [first, ...rest.filter((c) => c !== first)];
}

/**
 * Bildausschnitt einer Übung im Film und in Live-3D.
 *  focus 'oben': nur der Oberkörper, wenn sich nur Kopf, Schultern oder Atem bewegen.
 *  Im Liegen ist das Bild quer, damit die Figur nicht klein wird.
 */
export function framing(ex) {
  const lying = (ex.position === 'liegen' || ex.position === 'boden') && !ex.animation.camera;
  return { width: lying ? 640 : 540, height: lying ? 440 : 620, focus: ex.animation.focus || null, zoom: 1.03 };
}
