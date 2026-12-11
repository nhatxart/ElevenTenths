// Chiptune audio for ElevenTenths. Original, fully synthesized with Web Audio; no files.
// Synthesis functions take an AudioContext-like `ctx` and a destination node so they
// can render into an OfflineAudioContext (see renderSting / renderJingle).
import { TIERS } from '../engine/tiers.mjs';

export const MASTER_GAIN = 0.5; // must stay <= 0.6

const noteHz = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note -> Hz

function noiseBuffer(ctx, seconds = 1) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let s = 12345; // deterministic LCG so renders are reproducible
  for (let i = 0; i < len; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    d[i] = (s / 4294967296) * 2 - 1;
  }
  return buf;
}

// Gain node with short attack and release (no clicks).
function envelope(ctx, dest, t, dur, peak, attack = 0.006, release = 0.04) {
  const g = ctx.createGain();
  const a = Math.min(attack, dur / 2);
  const r = Math.min(release, dur / 2);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, Math.max(t + a, t + dur - r));
  g.gain.linearRampToValueAtTime(0, t + dur);
  g.connect(dest);
  return g;
}

function tone(ctx, dest, { type = 'square', freq, freqEnd = null, t, dur, gain = 0.25, attack, release }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (freqEnd != null) o.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
  o.connect(envelope(ctx, dest, t, dur, gain, attack, release));
  o.start(t);
  o.stop(t + dur + 0.02);
  return o;
}

function noise(ctx, dest, { t, dur, gain = 0.25, filter = 'lowpass', f0 = 2000, f1 = null, q = 1, attack, release }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, Math.min(2, dur + 0.05));
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1 != null) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  src.connect(f);
  f.connect(envelope(ctx, dest, t, dur, gain, attack, release));
  src.start(t);
  src.stop(t + dur + 0.02);
}

function arpeggio(ctx, dest, t, notes, step, { type = 'square', gain = 0.2, hold = 1.6 } = {}) {
  notes.forEach((n, i) => tone(ctx, dest, { type, freq: noteHz(n), t: t + i * step, dur: step * hold, gain }));
}

// ---- Tier stings (each <= ~1.6 s) --------------------------------------------------
export const STINGS = {
  barriers(ctx, dest, t = 0) {
    noise(ctx, dest, { t, dur: 0.45, gain: 0.45, filter: 'lowpass', f0: 3500, f1: 200, attack: 0.002, release: 0.2 });
    tone(ctx, dest, { type: 'sawtooth', freq: 330, freqEnd: 55, t, dur: 0.7, gain: 0.25, release: 0.2 });
  },
  yellow(ctx, dest, t = 0) {
    tone(ctx, dest, { type: 'square', freq: noteHz(65), t, dur: 0.14, gain: 0.22 });
    tone(ctx, dest, { type: 'square', freq: noteHz(65), t: t + 0.18, dur: 0.2, gain: 0.22 });
  },
  oversteer(ctx, dest, t = 0) {
    noise(ctx, dest, { t, dur: 0.7, gain: 0.35, filter: 'bandpass', f0: 600, f1: 3600, q: 8, attack: 0.03, release: 0.2 });
    tone(ctx, dest, { type: 'sawtooth', freq: 300, freqEnd: 1100, t, dur: 0.35, gain: 0.14 });
    tone(ctx, dest, { type: 'sawtooth', freq: 1100, freqEnd: 500, t: t + 0.35, dur: 0.35, gain: 0.14 });
  },
  green(ctx, dest, t = 0) {
    tone(ctx, dest, { type: 'square', freq: noteHz(67), t, dur: 0.14, gain: 0.22 });
    tone(ctx, dest, { type: 'square', freq: noteHz(74), t: t + 0.16, dur: 0.3, gain: 0.22 });
  },
  latebraker(ctx, dest, t = 0) {
    noise(ctx, dest, { t, dur: 0.4, gain: 0.3, filter: 'bandpass', f0: 400, f1: 4000, q: 2, attack: 0.1, release: 0.15 });
    arpeggio(ctx, dest, t + 0.25, [60, 64, 67, 72], 0.08, { gain: 0.2 });
  },
  purple(ctx, dest, t = 0) {
    arpeggio(ctx, dest, t, [72, 76, 79, 84, 88], 0.075, { gain: 0.17, hold: 1.8 });
    tone(ctx, dest, { type: 'triangle', freq: noteHz(60), t, dur: 0.6, gain: 0.2 });
  },
  eleven(ctx, dest, t = 0) {
    const mel = [[72, 0.12], [76, 0.12], [79, 0.12], [84, 0.2], [79, 0.1], [88, 0.6]];
    let at = t;
    for (const [n, d] of mel) {
      tone(ctx, dest, { type: 'square', freq: noteHz(n), t: at, dur: d, gain: 0.16 });
      tone(ctx, dest, { type: 'triangle', freq: noteHz(n - 12), t: at, dur: d, gain: 0.2 });
      at += d;
    }
    for (let i = 0; i < 8; i++) { // sparkle
      tone(ctx, dest, { type: 'square', freq: noteHz(96 + (i % 4) * 2), t: t + 0.7 + i * 0.07, dur: 0.1, gain: 0.07 });
    }
  },
};

// ---- Jingles ------------------------------------------------------------------------
export const JINGLES = {
  // Five red lights, then lights out and a go tone. ~3.2 s.
  start(ctx, dest, t = 0) {
    for (let i = 0; i < 5; i++) {
      tone(ctx, dest, { type: 'square', freq: 440, t: t + 0.1 + i * 0.5, dur: 0.18, gain: 0.22 });
    }
    tone(ctx, dest, { type: 'square', freq: 880, t: t + 2.9, dur: 0.5, gain: 0.25, release: 0.1 });
    tone(ctx, dest, { type: 'triangle', freq: 440, t: t + 2.9, dur: 0.5, gain: 0.25, release: 0.1 });
  },
  // Chequered-flag fanfare. ~2.4 s.
  finish(ctx, dest, t = 0) {
    const mel = [[67, 0.15], [67, 0.15], [67, 0.15], [72, 0.4], [69, 0.15], [71, 0.15], [74, 0.9]];
    let at = t;
    for (const [n, d] of mel) {
      tone(ctx, dest, { type: 'square', freq: noteHz(n), t: at, dur: d, gain: 0.17 });
      tone(ctx, dest, { type: 'triangle', freq: noteHz(n - 12), t: at, dur: d, gain: 0.22 });
      at += d;
    }
    tone(ctx, dest, { type: 'square', freq: noteHz(79), t: at - 0.9, dur: 0.9, gain: 0.1 });
  },
};

// ---- Tick ---------------------------------------------------------------------------
export function playTick(ctx, dest, secondsLeft, t = 0) {
  if (!(secondsLeft >= 1 && secondsLeft <= 5)) return false;
  const hi = secondsLeft <= 3;
  tone(ctx, dest, { type: 'square', freq: hi ? 1320 : 880, t, dur: 0.07, gain: 0.2, attack: 0.003, release: 0.02 });
  return true;
}

// ---- Engine drone -------------------------------------------------------------------
export function createEngineVoice(ctx, dest, t = 0) {
  const clamp = (v) => Math.min(1, Math.max(0, Number(v) || 0));
  const sub = ctx.createOscillator(); sub.type = 'sawtooth';
  const top = ctx.createOscillator(); top.type = 'square';
  const lfo = ctx.createOscillator(); lfo.type = 'sine';
  const lfoGain = ctx.createGain();
  const out = ctx.createGain();
  const subG = ctx.createGain(); subG.gain.value = 0.5;
  const topG = ctx.createGain(); topG.gain.value = 0.18;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  const nz = ctx.createBufferSource(); nz.buffer = noiseBuffer(ctx, 1); nz.loop = true;
  const nzF = ctx.createBiquadFilter(); nzF.type = 'lowpass'; nzF.frequency.value = 400;
  const nzG = ctx.createGain(); nzG.gain.value = 0.15;
  lfoGain.gain.value = 2;
  lfo.frequency.value = 7;
  lfo.connect(lfoGain); lfoGain.connect(sub.frequency); lfoGain.connect(top.frequency);
  sub.connect(subG); top.connect(topG); subG.connect(lp); topG.connect(lp);
  nz.connect(nzF); nzF.connect(nzG); nzG.connect(lp);
  lp.connect(out); out.connect(dest);
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(0.35, t + 0.1);
  const set = (speed, at = t) => {
    const s = clamp(speed);
    const f = 50 + s * 150;
    sub.frequency.setTargetAtTime(f, at, 0.08);
    top.frequency.setTargetAtTime(f * 2.01, at, 0.08);
    lfo.frequency.setTargetAtTime(5 + s * 6, at, 0.1);
    lfoGain.gain.setTargetAtTime(1 + s * 3, at, 0.1);
    lp.frequency.setTargetAtTime(500 + s * 1800, at, 0.1);
    nzG.gain.setTargetAtTime(0.08 + s * 0.12, at, 0.1);
  };
  sub.start(t); top.start(t); lfo.start(t); nz.start(t);
  return {
    set,
    stop(at) {
      out.gain.cancelScheduledValues(at);
      out.gain.setValueAtTime(out.gain.value, at);
      out.gain.linearRampToValueAtTime(0, at + 0.12);
      for (const n of [sub, top, lfo, nz]) n.stop(at + 0.15);
    },
  };
}

// ---- Offline rendering helpers (testing) -------------------------------------------
async function renderOffline(seconds, sampleRate, build) {
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!Offline) throw new Error('OfflineAudioContext unavailable');
  const ctx = new Offline(1, Math.ceil(seconds * sampleRate), sampleRate);
  const master = ctx.createGain();
  master.gain.value = MASTER_GAIN;
  master.connect(ctx.destination);
  build(ctx, master);
  const buf = await ctx.startRendering();
  return buf.getChannelData(0);
}

export function renderSting(tierId, sampleRate = 22050) {
  const fn = STINGS[tierId];
  if (!fn) return Promise.reject(new Error(`unknown tier ${tierId}`));
  return renderOffline(2, sampleRate, (ctx, dest) => fn(ctx, dest, 0));
}

export function renderJingle(name, sampleRate = 22050) {
  const fn = JINGLES[name];
  if (!fn) return Promise.reject(new Error(`unknown jingle ${name}`));
  return renderOffline(4, sampleRate, (ctx, dest) => fn(ctx, dest, 0));
}

export function renderTick(secondsLeft, sampleRate = 22050) {
  return renderOffline(0.3, sampleRate, (ctx, dest) => playTick(ctx, dest, secondsLeft, 0));
}

export function renderEngine(speed, sampleRate = 22050, seconds = 1) {
  return renderOffline(seconds, sampleRate, (ctx, dest) => {
    const v = createEngineVoice(ctx, dest, 0);
    v.set(speed, 0);
  });
}

// ---- Live audio ---------------------------------------------------------------------
export function createAudio({ AudioContextClass } = {}) {
  let ctx = null;
  let master = null;
  let voice = null;
  let unlocked = false;
  let muted = false;

  const live = () => unlocked && !muted && ctx && ctx.state !== 'closed';
  const now = () => ctx.currentTime + 0.01;

  const api = {
    unlock() {
      if (unlocked) { if (ctx.state === 'suspended') ctx.resume?.(); return; }
      const AC = AudioContextClass || globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : MASTER_GAIN;
        master.connect(ctx.destination);
        if (ctx.state === 'suspended') ctx.resume?.();
        unlocked = true;
      } catch { ctx = null; }
    },
    engine(speed = 0) {
      if (!live()) return;
      if (!voice) voice = createEngineVoice(ctx, master, now());
      voice.set(speed, ctx.currentTime);
    },
    stopEngine() {
      if (!voice) return;
      if (ctx) voice.stop(ctx.currentTime);
      voice = null;
    },
    tick(secondsLeft) {
      if (!live()) return;
      playTick(ctx, master, secondsLeft, now());
    },
    tier(tierId) {
      if (!live()) return;
      const fn = STINGS[tierId];
      if (fn) fn(ctx, master, now());
    },
    jingle(name) {
      if (!live()) return;
      const fn = JINGLES[name];
      if (fn) fn(ctx, master, now());
    },
    setMuted(m) {
      muted = !!m;
      if (muted) api.stopEngine();
      if (master) master.gain.setTargetAtTime(muted ? 0 : MASTER_GAIN, ctx.currentTime, 0.02);
    },
    get muted() { return muted; },
    get unlocked() { return unlocked; },
  };
  return api;
}

export const TIER_IDS = TIERS.map((t) => t.id);
