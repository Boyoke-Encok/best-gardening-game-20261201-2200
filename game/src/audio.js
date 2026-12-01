// All sound is synthesised with WebAudio: short oscillator blips and filtered
// noise, no audio files. Every effect is a small function so the game can stay
// silent until the player first interacts (browsers block audio before that).

export function createAudio() {
  let context = null;
  let muted = false;
  let rainNodes = null;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopRain();
      return muted;
    },
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    click() {
      tone(660, 0.06, 'triangle', 0.12);
    },
    buy() {
      tone(880, 0.07, 'triangle', 0.14);
      tone(1320, 0.09, 'triangle', 0.12, 0.06);
    },
    plant() {
      tone(320, 0.09, 'sine', 0.2, 0, 520);
      noise(0.08, 0.1, 900);
    },
    water() {
      noise(0.35, 0.22, 1400);
      tone(420, 0.18, 'sine', 0.06, 0.05, 240);
    },
    harvest() {
      tone(523, 0.1, 'triangle', 0.16);
      tone(659, 0.1, 'triangle', 0.16, 0.08);
      tone(784, 0.16, 'triangle', 0.18, 0.16);
    },
    coin() {
      tone(988, 0.09, 'sine', 0.14);
      tone(1319, 0.14, 'sine', 0.12, 0.07);
    },
    weed() {
      noise(0.12, 0.16, 700);
      tone(220, 0.1, 'square', 0.05, 0, 140);
    },
    error() {
      tone(160, 0.14, 'square', 0.08, 0, 110);
    },
    dayEnd() {
      tone(392, 0.14, 'sine', 0.12);
      tone(523, 0.14, 'sine', 0.12, 0.12);
      tone(659, 0.22, 'sine', 0.12, 0.24);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.13));
    },
    startRain() {
      const ctx = ensure();
      if (!ctx || muted || rainNodes) return;
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      rainNodes = { src, gain };
    },
    stopRain() {
      if (!rainNodes) return;
      try {
        rainNodes.gain.gain.setTargetAtTime(0, rainNodes.src.context.currentTime, 0.1);
        rainNodes.src.stop(rainNodes.src.context.currentTime + 0.5);
      } catch {
        // Already stopped.
      }
      rainNodes = null;
    },
  };
}
