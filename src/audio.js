// "Schmibb Ridin'": an original G-funk-meets-chiptune loop, synthesised live. No samples.
const BPM = 95, STEP = 60 / BPM / 4, SWING = 0.17;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

let ctx, master, music, tone, duck, sfxBus, noise, pulse25, pulse12, bassV, leadV, timer = null, step = 0, nextT = 0, muted = false;

function wave(duty) { // chip-style pulse wave
  const N = 24, re = new Float32Array(N), im = new Float32Array(N);
  for (let n = 1; n < N; n++) { re[n] = Math.sin(2 * Math.PI * n * duty) / (n * Math.PI) * 2; im[n] = (1 - Math.cos(2 * Math.PI * n * duty)) / (n * Math.PI) * 2; }
  return ctx.createPeriodicWave(re, im);
}
const node = (type, props = {}) => { const n = ctx['create' + type](); for (const k in props) n[k] instanceof AudioParam ? n[k].value = props[k] : n[k] = props[k]; return n; };
const chainUp = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  pulse25 = wave(0.25); pulse12 = wave(0.125);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  master = node('Gain', { gain: muted ? 0 : 0.85 });
  const comp = node('DynamicsCompressor', { threshold: -14, ratio: 4, attack: 0.004, release: 0.16 });
  chainUp(master, comp, ctx.destination);
  music = node('Gain', { gain: 0.62 }); sfxBus = node('Gain', { gain: 0.75 }); sfxBus.connect(master);
  tone = node('BiquadFilter', { type: 'lowpass', frequency: 1100, Q: 0.6 });
  const warm = node('WaveShaper'); warm.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 512 - 1) * 1.7) / 1.05);
  chainUp(music, warm, tone, master);
  duck = node('Gain'); duck.connect(music); // everything melodic breathes with the kick

  // Squishy bass: one voice that slides from note to note
  const bo = node('Oscillator', { type: 'sawtooth' }), bs = node('Oscillator', { type: 'sine' }), bf = node('BiquadFilter', { type: 'lowpass', frequency: 220, Q: 7 }), bg = node('Gain', { gain: 0 }), bm = node('Gain', { gain: 0.42 });
  chainUp(bo, bm, bf, bg, duck); bs.connect(bg); bo.start(); bs.start(); bassV = { o: [bo, bs], f: bf, g: bg };
  // Whistling West Coast lead with glide and vibrato
  const l1 = node('Oscillator', { type: 'sine' }), l2 = node('Oscillator'), l2g = node('Gain', { gain: 0.16 }), lg = node('Gain', { gain: 0 }), vib = node('Oscillator', { frequency: 5.6 }), vg = node('Gain', { gain: 14 });
  l2.setPeriodicWave(pulse25); l1.connect(lg); chainUp(l2, l2g, lg); vib.connect(vg); vg.connect(l1.detune); vg.connect(l2.detune);
  const dl = node('Delay', { delayTime: STEP * 3 }), fb = node('Gain', { gain: 0.34 }), dw = node('Gain', { gain: 0.3 });
  lg.connect(duck); chainUp(lg, dl, dw, duck); chainUp(dl, fb, dl); [l1, l2, vib].forEach(o => o.start()); leadV = { o: [l1, l2], g: lg };
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
  start();
}

function env(g, t, a, peak, dcy) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy); }
function blip({ t = ctx.currentTime, f = 440, to = 0, len = 0.15, vol = 0.2, type = 'square', out = sfxBus, a = 0.003, cut = 0, q = 1, cutTo = 0 }) {
  const o = node('Oscillator'), g = node('Gain');
  typeof type === 'string' ? (o.type = type) : o.setPeriodicWave(type);
  o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  env(g, t, a, vol, len);
  if (cut) { const b = node('BiquadFilter', { type: 'lowpass', Q: q }); b.frequency.setValueAtTime(cut, t); if (cutTo) b.frequency.exponentialRampToValueAtTime(cutTo, t + len); chainUp(o, b, g, out); } else chainUp(o, g, out);
  o.start(t); o.stop(t + len + a + 0.05);
}
function hiss({ t = ctx.currentTime, len = 0.1, vol = 0.2, type = 'highpass', f = 7000, to = 0, q = 0.8, out = sfxBus }) {
  const s = node('BufferSource', { buffer: noise }), b = node('BiquadFilter', { type, Q: q }), g = node('Gain');
  b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
  env(g, t, 0.002, vol, len); chainUp(s, b, g, out); s.start(t, Math.random()); s.stop(t + len + 0.05);
}

/* ---- the tune ---- */
//            Dm9                  G13                  Bbmaj9               A7
const CH = { D: [53, 57, 60, 64], G: [53, 57, 59, 64], B: [53, 57, 58, 62], A: [52, 55, 58, 61] };
const ROOT = { D: 38, G: 31, B: 34, A: 33 };
const PROG = ['D', 'D', 'G', 'G', 'B', 'A', 'D', 'A'];
// [step in 4-bar phrase, note, length in steps]
const HOOK = [[0, 81, 5], [6, 79, 2], [8, 77, 3], [12, 74, 4], [18, 72, 2], [20, 74, 6], [27, 77, 2], [30, 76, 2], [32, 74, 5], [38, 71, 2], [40, 74, 4], [46, 76, 2], [48, 79, 6], [55, 77, 1], [56, 76, 3], [60, 74, 4]];
const TURN = [[0, 77, 4], [5, 79, 1], [6, 81, 4], [12, 84, 3], [16, 82, 3], [20, 81, 3], [24, 79, 3], [28, 76, 3], [32, 74, 6], [40, 69, 2], [42, 72, 2], [44, 74, 4], [50, 77, 2], [52, 76, 3], [56, 73, 6]];
const BOUNCE = [[0, 74, 1], [2, 74, 1], [4, 77, 2], [7, 79, 1], [8, 81, 3], [14, 79, 1], [16, 77, 2], [19, 74, 1], [20, 72, 2], [24, 74, 5], [32, 74, 1], [34, 74, 1], [36, 76, 2], [39, 77, 1], [40, 79, 3], [46, 77, 1], [48, 76, 2], [51, 74, 1], [52, 71, 2], [56, 74, 5]];
const BASS = [[0, 0, 3], [3, 12, 1], [6, 0, 2], [9, 7, 1], [10, 10, 2], [13, 12, 1], [14, 7, 2]];
const BASS2 = [[0, 0, 2], [2, 0, 1], [5, 12, 2], [8, 0, 1], [10, 7, 2], [12, 10, 2], [15, 11, 1]];

function voice(v, m, t, len, vol, glide) {
  v.o.forEach(o => o.frequency.setTargetAtTime(hz(m), t, glide));
  v.g.gain.setTargetAtTime(vol, t, 0.012); v.g.gain.setTargetAtTime(0, t + len * STEP * 0.86, 0.035);
}
function play(s, t) {
  const bar = Math.floor(s / 16) % 32, i = s % 16, c = PROG[bar % 8], ph = s % 64, sec = Math.floor(bar / 8), brk = bar >= 28;
  // Drums: fat boom-bap
  const kick = [0, 7, 10].includes(i) || (bar % 4 === 3 && i === 13);
  if (kick && !(brk && bar === 31 && i > 7)) {
    blip({ t, f: 150, to: 42, len: 0.24, vol: 0.95, type: 'sine', out: music });
    duck.gain.setValueAtTime(0.5, t); duck.gain.linearRampToValueAtTime(1, t + 0.17);
  }
  if (i === 4 || i === 12) { hiss({ t, len: 0.16, vol: 0.42, type: 'bandpass', f: 1900, q: 0.6, out: music }); blip({ t, f: 215, to: 150, len: 0.09, vol: 0.34, type: 'triangle', out: music }); hiss({ t: t + 0.014, len: 0.09, vol: 0.25, type: 'bandpass', f: 1200, q: 1.5, out: music }); }
  if (bar % 8 === 7 && (i === 14 || i === 15)) hiss({ t, len: 0.08, vol: 0.24, type: 'bandpass', f: 1700, q: 0.7, out: music });
  if (i % 2 === 0) hiss({ t, len: i === 14 ? 0.2 : 0.035, vol: i % 4 ? 0.1 : 0.065, out: music }); else if ([3, 11].includes(i)) hiss({ t, len: 0.025, vol: 0.05, out: music });
  if (sec % 2 === 1 && [3, 6, 11].includes(i)) blip({ t, f: 560, len: 0.05, vol: 0.05, type: 'square', out: music });
  // Bass
  for (const [a, n, l] of (sec === 2 ? BASS2 : BASS)) if (a === i) {
    voice(bassV, ROOT[c] + n, t, l, 0.44, 0.022);
    bassV.f.frequency.setValueAtTime(950, t); bassV.f.frequency.exponentialRampToValueAtTime(170, t + l * STEP + 0.06);
  }
  // Gooey wah chords on the off-beats
  if ([2, 6, 11].includes(i)) CH[c].forEach((n, k) => blip({ t: t + k * 0.007, f: hz(n + 12), len: i === 6 ? 0.34 : 0.17, vol: 0.036, type: 'sawtooth', out: duck, cut: 2600, cutTo: 420, q: 5 }));
  // Chip arpeggio sparkle
  if (sec === 1 || sec === 2 || brk) { const n = CH[c][[0, 2, 1, 3][s % 4]] + (i % 8 > 3 ? 24 : 12); blip({ t, f: hz(n), len: 0.085, vol: 0.036, type: pulse12, out: duck }); }
  // Lead
  if (!brk) { const L = sec === 2 ? BOUNCE : bar % 8 < 4 ? HOOK : TURN; for (const [a, n, l] of L) if (a === ph) voice(leadV, n, t, l, 0.115, 0.034); }
}
function start() {
  if (timer) return; nextT = ctx.currentTime + 0.08;
  timer = setInterval(() => {
    if (ctx.state !== 'running') { nextT = ctx.currentTime + 0.08; return; }
    if (nextT < ctx.currentTime - 0.2) nextT = ctx.currentTime + 0.03;
    while (nextT < ctx.currentTime + 0.16) { play(step, nextT + (step % 2 ? STEP * SWING : 0)); step++; nextT += STEP; }
  }, 30);
}

export const setMood = (open) => ctx && tone.frequency.setTargetAtTime(open ? 9500 : 1100, ctx.currentTime, 0.25);
export const restartTune = () => { step = 0; };
export function setMuted(m) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.85, ctx.currentTime, 0.02); }

let munch = 0, munchT = 0;
export const sfx = new Proxy({
  schmibb() { const n = performance.now(); munch = n - munchT < 500 ? Math.min(munch + 1, 14) : 0; munchT = n; const s = [0, 2, 3, 5, 7, 9, 10]; blip({ f: hz(74 + s[munch % 7] + 12 * Math.floor(munch / 7)), len: 0.08, vol: 0.1, type: pulse25 }); hiss({ len: 0.04, vol: 0.12, type: 'bandpass', f: 1500, q: 1 }); },
  item() { [74, 77, 81, 84, 89].forEach((n, i) => blip({ t: ctx.currentTime + i * 0.055, f: hz(n), len: 0.2, vol: 0.13, type: pulse25 })); },
  cheer() { // two tiny voices babbling in harmony
    [0, 4, 7, 5, 9, 7, 12].forEach((n, i) => { const t = ctx.currentTime + 0.22 + i * 0.095; for (const [v, d] of [[0, 0], [4, 0.012]]) blip({ t: t + d, f: hz(77 + n + v), to: hz(75 + n + v + (i % 2) * 4), len: 0.075, vol: 0.055, type: pulse25, cut: 2600, q: 4 }); });
  },
  unlock() { [62, 69, 74, 77, 81, 86].forEach((n, i) => blip({ t: ctx.currentTime + 0.2 + i * 0.08, f: hz(n), len: 0.5, vol: 0.12, type: pulse12 })); },
  jump() { blip({ f: 220, to: 620, len: 0.2, vol: 0.1, type: 'triangle' }); hiss({ len: 0.22, vol: 0.07, type: 'bandpass', f: 700, to: 2200 }); },
  slide() { hiss({ len: 0.42, vol: 0.16, type: 'bandpass', f: 1800, to: 420, q: 1.2 }); },
  lane() { hiss({ len: 0.1, vol: 0.07, type: 'bandpass', f: 1000, to: 1800 }); },
  bark(at = 0) { const t = ctx.currentTime + at; blip({ t, f: 250, to: 105, len: 0.15, vol: 0.5, type: 'sawtooth', cut: 1500, cutTo: 420, q: 3 }); hiss({ t, len: 0.11, vol: 0.2, type: 'bandpass', f: 850, q: 1.4 }); },
  hit() { blip({ f: 170, to: 38, len: 0.32, vol: 0.6, type: 'triangle' }); hiss({ len: 0.24, vol: 0.4, type: 'lowpass', f: 2400, to: 260 }); sfx.bark(0.12); },
  honk() { for (const f of [392, 494]) blip({ f, len: 0.32, vol: 0.05, type: 'sawtooth', cut: 1700, a: 0.02 }); },
  over() { [74, 72, 69, 65, 62].forEach((n, i) => blip({ t: ctx.currentTime + 0.3 + i * 0.15, f: hz(n), to: hz(n - 1), len: 0.32, vol: 0.13, type: pulse25 })); },
}, { get: (o, k) => (...a) => { if (ctx && ctx.state === 'running') o[k](...a); } });
