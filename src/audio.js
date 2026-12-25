// "Schmibb Ridin'": an original reggaeton-meets-chiptune party tune, synthesised live. No samples.
const BPM = 100, STEP = 60 / BPM / 4, SWING = 0.04;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

let ctx, master, music, tone, duck, sfxBus, noise, pulse25, pulse12, bassV, echo, timer = null, step = 0, nextT = 0, muted = false;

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
  string = makeString();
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
  // A short echo that keeps the lead synth bouncing
  echo = node('Gain'); const dl = node('Delay', { delayTime: STEP * 3 }), fb = node('Gain', { gain: 0.25 }), dw = node('Gain', { gain: 0.22 });
  echo.connect(duck); chainUp(echo, dl, dw, duck); chainUp(dl, fb, dl);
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

/* ---- instruments ---- */
// Nylon guitar: one plucked string, simulated once and then re-pitched for every note.
const STRING = 57; let string;
function makeString() {
  const sr = ctx.sampleRate, n = Math.round(sr / hz(STRING)), len = Math.floor(sr * 1.5), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  for (let k = 0; k < 2; k++) { let p = d[n - 1]; for (let i = 0; i < n; i++) { const c = d[i]; d[i] = (c + p) / 2; p = c; } } // soft fingertip, not a pick
  for (let i = n; i < len; i++) d[i] = 0.996 * (0.5 * d[i - n] + 0.5 * d[Math.max(0, i - n - 1)]);
  let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / 2000) / top;
  return b;
}
function pluck(t, m, len, vol) {
  const s = node('BufferSource', { buffer: string }), g = node('Gain'); s.playbackRate.value = 2 ** ((m - STRING) / 12);
  g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + len * STEP, 0.05); chainUp(s, g, duck); s.start(t); s.stop(t + len * STEP + 0.4);
}
// Mariachi trumpets, played as a pair in thirds.
const SCALE = [0, 2, 4, 5, 7, 9, 10]; // F major
const third = (m) => { const want = SCALE[(SCALE.indexOf(m % 12) + 2) % 7]; for (let k = 3; k < 6; k++) if ((m + k) % 12 === want) return m + k; return m + 3; };
function horns(t, m, steps, vol = 0.07) {
  const len = steps * STEP * 0.88;
  for (const [n, v, d] of [[m, vol, 0], [third(m), vol * 0.75, 0.009]]) {
    const o = node('Oscillator', { type: 'sawtooth' }), f = node('BiquadFilter', { type: 'lowpass', Q: 1.6 }), g = node('Gain'), s = t + d;
    o.frequency.setValueAtTime(hz(n - 0.6), s); o.frequency.exponentialRampToValueAtTime(hz(n), s + 0.045);
    if (steps > 3) for (let q = s + 0.18, up = 1; q < s + len; q += 0.085, up = -up) o.frequency.linearRampToValueAtTime(hz(n + up * 0.16), q);
    f.frequency.setValueAtTime(700, s); f.frequency.linearRampToValueAtTime(3400, s + 0.05); f.frequency.linearRampToValueAtTime(1900, s + len);
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + 0.025); g.gain.linearRampToValueAtTime(v * 0.7, s + len); g.gain.linearRampToValueAtTime(0, s + len + 0.05);
    chainUp(o, f, g, duck); o.start(s); o.stop(s + len + 0.1);
  }
}
const conga = (t, f, vol, slap) => { blip({ t, f: f * 1.25, to: f, len: slap ? 0.07 : 0.2, vol, type: 'sine', out: music }); hiss({ t, len: 0.025, vol: vol * (slap ? 0.9 : 0.3), type: 'bandpass', f: slap ? 2400 : 900, q: 1.2, out: music }); };
const guiro = (t, len, vol) => { const n = Math.round(len / 0.014); for (let k = 0; k < n; k++) hiss({ t: t + k * 0.014, len: 0.008, vol: vol * (0.6 + 0.4 * k / n), type: 'bandpass', f: 3300 + k * 90, q: 3, out: music }); };

const clap = (t, vol) => { for (const [d, v] of [[0, 1], [0.011, 0.7], [0.023, 0.8]]) hiss({ t: t + d, len: d > 0.02 ? 0.12 : 0.03, vol: vol * v, type: 'bandpass', f: 1700, q: 0.9, out: music }); };
const snap = (t, vol) => { hiss({ t, len: 0.09, vol, type: 'bandpass', f: 2300, q: 0.6, out: music }); blip({ t, f: 330, to: 190, len: 0.07, vol: vol * 0.75, type: 'triangle', out: music }); };
// Bright, bubbly lead: a chip pulse with a bell-like octave on top
const pop = (t, m, len, vol) => { blip({ t, f: hz(m), len: len * STEP + 0.05, vol, type: pulse25, out: echo, cut: 5200, cutTo: 1500 }); blip({ t, f: hz(m + 12), len: 0.12, vol: vol * 0.5, type: 'sine', out: echo }); };

/* ---- the tune ---- */
const CH = { F: [60, 65, 69, 72], C: [60, 64, 67, 72], D: [62, 65, 69, 74], B: [62, 65, 70, 74] };
const ROOT = { F: 41, C: 36, D: 38, B: 34 };
const PROG = ['F', 'C', 'D', 'B']; // happy, round and round
// [step in 4-bar phrase, note, length in steps]
const HOOK = [[0, 81, 2], [3, 81, 2], [6, 84, 2], [8, 81, 2], [11, 79, 2], [14, 77, 2], [16, 79, 2], [19, 79, 2], [22, 81, 2], [24, 79, 2], [27, 76, 2], [30, 72, 2],
  [32, 77, 2], [35, 77, 2], [38, 81, 2], [40, 77, 2], [43, 76, 2], [46, 74, 2], [48, 74, 2], [51, 77, 2], [54, 79, 2], [56, 81, 1], [58, 79, 1], [60, 77, 1], [62, 79, 1]];
const BOUNCE = [[0, 77, 1], [2, 77, 1], [3, 77, 1], [6, 81, 1], [8, 79, 1], [10, 77, 1], [11, 79, 2], [16, 76, 1], [18, 76, 1], [19, 76, 1], [22, 79, 1], [24, 77, 1], [26, 76, 1], [27, 72, 2],
  [32, 74, 1], [34, 74, 1], [35, 74, 1], [38, 77, 1], [40, 76, 1], [42, 74, 1], [43, 76, 2], [48, 77, 1], [50, 77, 1], [51, 79, 1], [54, 81, 1], [56, 82, 1], [58, 81, 1], [59, 84, 3]];
const HORNS = [[2, 77, 1], [3, 79, 1], [4, 81, 3], [10, 79, 1], [11, 81, 3], [18, 76, 1], [19, 77, 1], [20, 79, 3], [26, 77, 1], [27, 79, 3],
  [34, 74, 1], [35, 76, 1], [36, 77, 3], [42, 79, 1], [43, 81, 3], [48, 82, 2], [51, 81, 2], [54, 79, 2], [56, 77, 2], [59, 79, 3]];
const BASS = [[0, 0, 2], [3, 0, 2], [6, 12, 1], [8, 0, 2], [11, 7, 2], [14, 12, 1]];

function voice(v, m, t, len, vol, glide) {
  v.o.forEach(o => o.frequency.setTargetAtTime(hz(m), t, glide));
  v.g.gain.setTargetAtTime(vol, t, 0.008); v.g.gain.setTargetAtTime(0, t + len * STEP * 0.8, 0.025);
}
// 32 bars: hook, trumpets, a clap-along breakdown that builds, then the whole party.
function play(s, t) {
  const bar = Math.floor(s / 16) % 32, i = s % 16, sec = Math.floor(bar / 8), c = PROG[bar % 4], ph = s % 64;
  const down = sec === 2 && bar % 8 < 4, build = bar === 23, stop = build && i >= 14; // a tiny gap before the party comes back
  // The dembow: four on the floor, with the snare bouncing 3-3-2 against it
  if (i % 4 === 0 && !build && !(down && i % 8)) {
    blip({ t, f: 150, to: 46, len: 0.2, vol: 0.95, type: 'sine', out: music });
    duck.gain.setValueAtTime(0.6, t); duck.gain.linearRampToValueAtTime(1, t + 0.12);
  }
  if ([3, 6, 11, 14].includes(i) && !build) snap(t, i % 8 === 3 ? 0.36 : 0.44);
  if (build && !stop) snap(t, 0.12 + i * 0.024); // snare roll
  if (bar % 8 === 7 && !build && i >= 12) snap(t, 0.2 + (i - 12) * 0.06);
  if (i % 2 === 0 && !stop) hiss({ t, len: i % 4 === 2 ? 0.07 : 0.025, vol: i % 4 === 2 ? 0.11 : 0.06, out: music });
  if ((down || sec === 3) && i % 8 === 4) clap(t, 0.34);
  // Congas and guiro
  if (!build) { if (i === 2 || i === 7) conga(t, 330, 0.14, true); if (i === 10) conga(t, 220, 0.2); if (i === 13) conga(t, 275, 0.17); }
  if (sec > 0 && !build) { if (i % 8 === 0) guiro(t, 0.11, 0.07); if (i % 8 === 4 || i % 8 === 6) guiro(t, 0.04, 0.06); }
  // Bouncing bass
  if (!build) for (const [a, n, l] of BASS) if (a === i) {
    voice(bassV, ROOT[c] + n, t, l, 0.46, 0.006);
    bassV.f.frequency.setValueAtTime(1300, t); bassV.f.frequency.exponentialRampToValueAtTime(260, t + l * STEP + 0.04);
  }
  // Guitar chops in the gaps
  if (!build && [2, 6, 10, 14].includes(i)) CH[c].forEach((n, k, l) => pluck(t + (i % 8 === 2 ? k : l.length - k) * 0.007, n + (n < 62 ? 12 : 0), 1.2, 0.12));
  // Chip sparkle
  if (sec === 3 || build) { if (!stop) blip({ t, f: hz(CH[c][s % 4] + 12 + (build && i > 7 ? 12 : 0)), len: 0.06, vol: 0.026, type: pulse12, out: duck }); }
  // Tunes
  if (build) return;
  const solo = sec === 1 && bar % 8 < 4, lead = down || sec === 1 ? BOUNCE : HOOK;
  if (solo) { for (const [a, n, l] of HORNS) if (a === ph) horns(t, n, l, 0.066); }
  else if (sec === 1 || (sec === 3 && bar % 8 >= 4)) { if ([0, 3, 6].includes(i)) horns(t, ROOT[c] + (ROOT[c] < 36 ? 36 : 24), i === 6 ? 2 : 1, 0.05); } // chord stabs behind the lead
  if (!solo) for (const [a, n, l] of lead) if (a === ph) pop(t, n, l, down ? 0.1 : 0.12);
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
  sleigh() { // sleigh bells and a snatch of Jingle Bells, in the tune's own key
    const t = ctx.currentTime + 0.05; for (let i = 0; i < 10; i++) hiss({ t: t + i * 0.16, len: 0.07, vol: i % 2 ? 0.05 : 0.09, type: 'bandpass', f: 8200, q: 3 });
    [[0, 81], [1, 81], [2, 81], [4, 81], [5, 81], [6, 81], [8, 81], [9, 84], [10, 77], [11.5, 79], [12, 81]].forEach(([b, n]) => blip({ t: t + b * 0.16, f: hz(n), len: 0.3, vol: 0.1, type: pulse12 }));
  },
  jump() { blip({ f: 220, to: 620, len: 0.2, vol: 0.1, type: 'triangle' }); hiss({ len: 0.22, vol: 0.07, type: 'bandpass', f: 700, to: 2200 }); },
  slide() { hiss({ len: 0.42, vol: 0.16, type: 'bandpass', f: 1800, to: 420, q: 1.2 }); },
  lane() { hiss({ len: 0.1, vol: 0.07, type: 'bandpass', f: 1000, to: 1800 }); },
  bark(at = 0) { const t = ctx.currentTime + at; blip({ t, f: 250, to: 105, len: 0.15, vol: 0.5, type: 'sawtooth', cut: 1500, cutTo: 420, q: 3 }); hiss({ t, len: 0.11, vol: 0.2, type: 'bandpass', f: 850, q: 1.4 }); },
  hit() { blip({ f: 170, to: 38, len: 0.32, vol: 0.6, type: 'triangle' }); hiss({ len: 0.24, vol: 0.4, type: 'lowpass', f: 2400, to: 260 }); sfx.bark(0.12); },
  siren() { const t = ctx.currentTime; for (const k of [0, 0.42]) { blip({ t: t + k, f: 520, to: 1250, len: 0.2, vol: 0.055, type: pulse25, cut: 3200, a: 0.02 }); blip({ t: t + k + 0.2, f: 1250, to: 560, len: 0.2, vol: 0.05, type: pulse25, cut: 3200, a: 0.01 }); } }, // whoop whoop
  honk() { for (const f of [392, 494]) blip({ f, len: 0.32, vol: 0.05, type: 'sawtooth', cut: 1700, a: 0.02 }); },
  over() { [74, 72, 69, 65, 62].forEach((n, i) => blip({ t: ctx.currentTime + 0.3 + i * 0.15, f: hz(n), to: hz(n - 1), len: 0.32, vol: 0.13, type: pulse25 })); },
}, { get: (o, k) => (...a) => { if (ctx && ctx.state === 'running') o[k](...a); } });
