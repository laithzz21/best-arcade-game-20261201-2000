// Synthesized sound effects, no audio files: a tiny WebAudio helper that builds each sound
// from oscillators and filtered noise. Everything is best-effort — a missing AudioContext
// (headless screenshots, muted tabs) just means silence, never a crash.
export function createSound() {
  let ctx = null;

  function ac() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  /** A short oscillator blip that slides from `from` Hz to `to` Hz. */
  function tone(from, seconds, type, gain, to) {
    const c = ac();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const amp = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, c.currentTime);
      if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), c.currentTime + seconds);
      amp.gain.setValueAtTime(gain, c.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.001, c.currentTime + seconds);
      osc.connect(amp).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + seconds + 0.02);
    } catch { /* audio is decoration */ }
  }

  /** A burst of filtered noise, for explosions and impacts. */
  function noise(seconds, gain, cutoff) {
    const c = ac();
    if (!c) return;
    try {
      const length = Math.max(1, Math.floor(c.sampleRate * seconds));
      const buffer = c.createBuffer(1, length, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const src = c.createBufferSource();
      src.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const amp = c.createGain();
      amp.gain.value = gain;
      src.connect(filter).connect(amp).connect(c.destination);
      src.start();
    } catch { /* audio is decoration */ }
  }

  return {
    /** Resume the context after a user gesture (browsers start it suspended). */
    unlock() {
      const c = ac();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    shoot() { tone(880, 0.09, 'square', 0.08, 220); },
    rock() { noise(0.22, 0.5, 700); tone(160, 0.18, 'triangle', 0.2, 50); },
    droneDie() { noise(0.3, 0.5, 1200); tone(420, 0.25, 'sawtooth', 0.16, 60); },
    hit() { noise(0.35, 0.6, 900); tone(200, 0.3, 'sawtooth', 0.25, 60); },
    shield() { tone(520, 0.16, 'sine', 0.2, 780); },
    powerup() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'sine', 0.2), i * 70)); },
    extraLife() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.22), i * 110)); },
    wave() { tone(392, 0.16, 'triangle', 0.2); setTimeout(() => tone(587, 0.22, 'triangle', 0.2), 150); },
    over() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.22), i * 200)); },
  };
}
