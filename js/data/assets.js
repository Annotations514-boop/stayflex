// Filme und Bilder tragen in der ausgelieferten App einen Kurzcode ihres Inhalts im Dateinamen (kniebeuge-2.3fa9c1d2.mp4).
// Ändert sich ein Film, ändert sich sein Name: Ein Gerät kann dann keine veraltete Fassung aus seinem Zwischenspeicher zeigen.
// Diese Liste ist hier leer (Dateien heißen wie gewohnt); tools/ausliefern.py schreibt die gefüllte Fassung in den Auslieferungsordner.
export const ASSETS = {};

/** Pfad einer Film- oder Bilddatei, wie sie ausgeliefert wird. */
export const asset = (path) => { const code = ASSETS[path]; return code ? path.replace(/\.(\w+)$/, `.${code}.$1`) : path; };
