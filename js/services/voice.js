// Sprachbegleitung auf Deutsch. Zwei austauschbare Quellen:
//   'geraet' : die Sprachausgabe des Browsers (Web Speech API). Läuft auf dem Gerät, auch ohne Internet.
//   'claude' : die Vorlese-Funktion der Claude-Umgebung, falls die Seite dort läuft und sie angeboten wird.
// 'auto' nimmt die Gerätestimme, wenn es eine gibt, sonst die Claude-Stimme.
// Später kann hier eine dritte Quelle für aufgenommene Audiodateien (exercise.media.audio) dazukommen.

export function createVoice(getSettings) {
  const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  let claudeTts = null;
  let deVoice = null;
  let busy = false;
  let token = 0;
  const listeners = new Set();

  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices() || [];
    deVoice = voices.find((v) => /^de(-|_|$)/i.test(v.lang) && v.localService) || voices.find((v) => /^de(-|_|$)/i.test(v.lang)) || null;
    notify();
  }
  if (synth) {
    pickVoice();
    try { synth.addEventListener('voiceschanged', pickVoice); } catch { /* ältere Browser */ }
  }
  // Die Claude-Stimme meldet sich erst später (oder gar nicht).
  try {
    const p = window.claude?.use?.('tts');
    if (p && typeof p.then === 'function') p.then((t) => { claudeTts = t || null; notify(); }).catch(() => {});
  } catch { /* nicht verfügbar */ }

  function notify() { for (const fn of listeners) fn(status()); }

  function source() {
    const pref = getSettings().voiceSource || 'auto';
    if (pref === 'geraet') return synth ? 'geraet' : null;
    if (pref === 'claude') return claudeTts ? 'claude' : null;
    if (synth && deVoice) return 'geraet';
    if (claudeTts) return 'claude';
    return synth ? 'geraet' : null;
  }

  function status() {
    return { geraet: !!synth, geraetDeutsch: !!deVoice, claude: !!claudeTts, aktiv: source() };
  }

  function stop() {
    token++;
    busy = false;
    try { synth?.cancel(); } catch { /* egal */ }
    try { claudeTts?.stop?.(); } catch { /* egal */ }
  }

  /**
   * @param {string} text
   * @param {'hoch'|'normal'|'niedrig'} priority  hoch: unterbricht; normal: unterbricht; niedrig: nur wenn gerade Ruhe ist
   * @param {boolean} force  auch sprechen, wenn die Einstellung gerade erst eingeschaltet wurde
   */
  function speak(text, priority = 'normal', force = false) {
    if (!text) return false;
    if (!force && !getSettings().voice) return false;
    const src = source();
    if (!src) return false;
    if (busy && priority === 'niedrig') return false;
    stop();
    const my = ++token;
    busy = true;
    const done = () => { if (my === token) busy = false; };
    if (src === 'geraet') {
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'de-DE';
        if (deVoice) u.voice = deVoice;
        u.rate = 0.92; u.pitch = 1; u.volume = 1;
        u.onend = done; u.onerror = done;
        synth.speak(u);
      } catch { done(); return false; }
    } else {
      try { claudeTts.speak(text, { language: 'de', rate: 0.9 }).then(done, done); } catch { done(); return false; }
    }
    return true;
  }

  return { speak, stop, status, onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); } };
}
