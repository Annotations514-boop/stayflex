// Dateien speichern und Text kopieren.
// In der Claude-Umgebung läuft das Speichern über die dort angebotene Download-Funktion (mit Rückfrage).
// Außerhalb davon über einen normalen Download-Link. Es wird nie etwas automatisch verschickt.

let downloads = null;
let asked = false;

/** Fragt einmal nach der Download-Funktion der Umgebung. Ruft onReady auf, sobald klar ist, was geht. */
export function initDownloads(onReady) {
  if (asked) return;
  asked = true;
  try {
    const p = window.claude?.use?.('downloads');
    if (p && typeof p.then === 'function') p.then((d) => { downloads = d || null; onReady?.(); }).catch(() => {});
  } catch { /* nicht verfügbar */ }
}

export function inClaude() {
  return typeof window.claude?.use === 'function';
}

/** Kann auf diesem Weg überhaupt gespeichert werden? */
export function canSave() {
  return !!downloads || !inClaude();
}

/**
 * @param {string} filename
 * @param {string|Uint8Array} data
 * @returns {Promise<'saved'|'declined'|'unavailable'>}
 */
export async function saveFile(filename, data) {
  if (downloads) {
    try {
      await downloads.save({ filename, data: typeof data === 'string' ? data : new Blob([data]) });
      return 'saved';
    } catch (err) {
      return err && err.code === 'declined' ? 'declined' : 'unavailable';
    }
  }
  if (inClaude()) return 'unavailable';
  try {
    const type = filename.endsWith('.pdf') ? 'application/pdf' : filename.endsWith('.ics') ? 'text/calendar' : filename.endsWith('.json') ? 'application/json' : 'text/plain';
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'saved';
  } catch {
    return 'unavailable';
  }
}

/** Nur aus einem Klick heraus aufrufen. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
