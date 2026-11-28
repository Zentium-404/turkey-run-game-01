// WebAudio synthesised sound: no audio files, everything is oscillators and noise bursts.
// Created lazily on the first user gesture; every effect is fire-and-forget so a blocked
// audio context can never stall the game.

export function createAudio() {
  let context = null;
  let sizzle = null;
  let enabled = true;

  function ensure() {
    if (!context) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, duration, type = 'square', gain = 0.12, slideTo = null) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + duration);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  function noise(duration, gain = 0.1, filterHz = 900) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx) return;
    const frames = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterHz;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start();
  }

  function cluck() {
    tone(760 + Math.random() * 140, 0.09, 'square', 0.08, 500);
  }

  function startSizzle() {
    if (!enabled || sizzle) return;
    const ctx = ensure();
    if (!ctx) return;
    const frames = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3200;
    const amp = ctx.createGain();
    amp.gain.value = 0.035;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start();
    sizzle = { src, amp };
  }

  function stopSizzle() {
    if (!sizzle) return;
    sizzle.amp.gain.setTargetAtTime(0, sizzle.src.context.currentTime, 0.05);
    const dying = sizzle;
    setTimeout(() => dying.src.stop(), 200);
    sizzle = null;
  }

  return {
    jump() { tone(320, 0.14, 'triangle', 0.14, 640); cluck(); },
    land() { noise(0.07, 0.06, 500); },
    corn() { tone(880, 0.08, 'square', 0.1); tone(1320, 0.1, 'square', 0.08); },
    hit() { noise(0.18, 0.16, 400); tone(180, 0.22, 'sawtooth', 0.12, 90); cluck(); cluck(); },
    spotted() { tone(1180, 0.09, 'square', 0.1); setTimeout(() => tone(1180, 0.09, 'square', 0.1), 120); },
    nearMiss() { tone(1500, 0.06, 'sine', 0.07, 2200); },
    caught() { tone(420, 0.5, 'sawtooth', 0.16, 70); noise(0.4, 0.14, 300); },
    escaped() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.13), i * 140));
      cluck();
    },
    duck() { tone(300, 0.08, 'sine', 0.06, 200); },
    /** Sizzle runs while the turkey is close to a roasting oven. */
    setSizzle(on) { if (on) startSizzle(); else stopSizzle(); },
    toggle() {
      enabled = !enabled;
      if (!enabled) stopSizzle();
      return enabled;
    },
    /** Prime the context from a real user gesture so later calls are instant. */
    unlock() { ensure(); },
  };
}
