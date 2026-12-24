// Leise akustische Signale beim Phasenwechsel und am Ende einer Übung.
// Damit lässt sich eine Übung machen, ohne ständig auf das Handy zu schauen.
// Der Ton entsteht im Browser (Web Audio), es wird keine Datei geladen.

export function createSignals(getSettings) {
  let ctx = null;
  const tone = (freq, at, len, gain) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g); g.connect(ctx.destination);
    o.start(at); o.stop(at + len + 0.03);
  };
  return {
    available: () => typeof (window.AudioContext || window.webkitAudioContext) === 'function',
    /** Muss aus einem Tipp heraus aufgerufen werden, sonst bleibt der Ton stumm. */
    unlock() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        if (!ctx) ctx = new AC();
        if (ctx.state === 'suspended') ctx.resume();
        return true;
      } catch { return false; }
    },
    /** kind: 'phase' (ein kurzer Ton) | 'ende' (zwei Töne) */
    play(kind, force = false) {
      if (!force && !getSettings().signals) return false;
      if (!ctx || ctx.state !== 'running') return false;
      try {
        const t = ctx.currentTime + 0.01;
        if (kind === 'ende') { tone(660, t, 0.22, 0.16); tone(880, t + 0.24, 0.34, 0.16); }
        else tone(587, t, 0.14, 0.1);
        this.count = (this.count || 0) + 1;
        return true;
      } catch { return false; }
    },
    count: 0,
  };
}
