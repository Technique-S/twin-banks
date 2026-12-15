// The game's own sounds, synthesised with the Web Audio API: no audio files, no network.
export function createAudio() {
  let actx = null;
  let unlocked = false;

  function ensure() {
    if (typeof window === 'undefined') return null;
    if (!actx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      actx = new Ctor();
    }
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }

  function tone(freq, to, ms, gain, type = 'sine') {
    const a = ensure();
    if (!a) return;
    const t0 = a.currentTime;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to && to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t0 + ms / 1000);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
    osc.connect(g).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + ms / 1000 + 0.02);
  }

  return {
    unlock() {
      ensure();
      unlocked = true;
    },
    get unlocked() { return unlocked; },
    find() { if (unlocked) tone(760, 1180, 110, 0.14, 'triangle'); },
    miss() { if (unlocked) tone(240, 140, 140, 0.10, 'sine'); },
    hint() { if (unlocked) tone(520, 820, 180, 0.12, 'sine'); },
    start() { if (unlocked) { tone(392, 523, 150, 0.12, 'triangle'); tone(523, 659, 180, 0.10, 'triangle'); } },
    win() {
      if (!unlocked) return;
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, i) => setTimeout(() => tone(f, f, 140, 0.12, 'triangle'), i * 130));
    },
    tick() { if (unlocked) tone(1000, 1000, 40, 0.04, 'square'); },
  };
}