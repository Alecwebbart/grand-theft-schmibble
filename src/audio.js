// "Schmibb Ridin'": an original Chicano-rap-meets-chiptune cruiser, synthesised live. No samples.
const BPM = 90, STEP = 60 / BPM / 4, SWING = 0.17;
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
const SCALE = [2, 4, 5, 7, 9, 10, 1]; // D harmonic minor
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

/* ---- the tune ---- */
const CH = { D: [62, 65, 69, 74], G: [62, 67, 70, 74], B: [62, 65, 70, 74], A: [61, 64, 67, 73], C: [60, 64, 67, 72] };
const ROOT = { D: 38, G: 31, B: 34, A: 33, C: 36 };
const VERSE = ['D', 'D', 'G', 'G', 'D', 'B', 'A', 'A'], WALK = ['D', 'C', 'B', 'A', 'D', 'C', 'B', 'A']; // WALK is the old Spanish walk-down
// [step in 4-bar phrase, note, length in steps]
const HOOK = [[0, 81, 6], [6, 82, 2], [8, 81, 3], [12, 77, 4], [16, 76, 3], [20, 77, 2], [22, 74, 8], [32, 79, 5], [38, 81, 2], [40, 82, 5], [46, 81, 2], [48, 79, 4], [52, 77, 3], [56, 76, 2], [58, 74, 6]];
const TURN = [[0, 86, 4], [5, 85, 1], [6, 86, 4], [12, 81, 4], [16, 82, 3], [20, 81, 3], [24, 77, 6], [32, 76, 3], [36, 77, 2], [38, 79, 2], [40, 81, 6], [48, 82, 3], [52, 81, 2], [54, 79, 2], [56, 76, 3], [60, 73, 4]];
const HORNS = [[0, 77, 3], [3, 77, 1], [4, 81, 5], [10, 79, 1], [11, 77, 1], [12, 76, 2], [14, 77, 2], [16, 74, 8], [32, 79, 3], [35, 79, 1], [36, 82, 5], [42, 81, 1], [43, 79, 1], [44, 77, 2], [46, 79, 2], [48, 74, 8]];
const STAB = { D: 74, C: 72, B: 70, A: 69 };
const BASS = [[0, 0, 5], [6, 0, 2], [8, 12, 1], [10, 0, 3], [14, 7, 2]];
const BASS2 = [[0, 0, 3], [3, 0, 2], [6, 7, 2], [8, 0, 1], [10, 12, 2], [13, 7, 2], [15, 12, 1]];

function voice(v, m, t, len, vol, glide) {
  v.o.forEach(o => o.frequency.setTargetAtTime(hz(m), t, glide));
  v.g.gain.setTargetAtTime(vol, t, 0.012); v.g.gain.setTargetAtTime(0, t + len * STEP * 0.86, 0.035);
}
// 32 bars: whistle lead, trumpets, the walk-down, then everybody.
function play(s, t) {
  const bar = Math.floor(s / 16) % 32, i = s % 16, sec = Math.floor(bar / 8), c = (sec === 2 ? WALK : VERSE)[bar % 8], ph = s % 64, brk = bar >= 30;
  // Drums: slow, heavy, rolling
  if ([0, 6, 10].includes(i) || (bar % 4 === 3 && i === 15)) if (!(brk && i > 0)) {
    blip({ t, f: 140, to: 38, len: 0.32, vol: 1, type: 'sine', out: music });
    duck.gain.setValueAtTime(0.5, t); duck.gain.linearRampToValueAtTime(1, t + 0.17);
  }
  if (i === 4 || i === 12) for (const [d, v] of [[0, 0.4], [0.013, 0.28], [0.027, 0.2]]) hiss({ t: t + d, len: d ? 0.1 : 0.17, vol: v, type: 'bandpass', f: 1500, q: 0.7, out: music });
  if (i % 2 === 0) hiss({ t, len: i === 14 ? 0.18 : 0.03, vol: i % 4 ? 0.09 : 0.055, out: music });
  // Congas and guiro
  if ([3, 6].includes(i)) conga(t, 310, 0.17, true); if ([10, 11].includes(i)) conga(t, 205, 0.24); if (i === 14) conga(t, 255, 0.2);
  if (bar % 2 && i === 15) conga(t, 310, 0.15, true);
  if (sec > 0) { if (i % 8 === 0) guiro(t, 0.15, 0.09); if (i % 8 === 4 || i % 8 === 6) guiro(t, 0.05, 0.075); }
  // Low-rider bass
  for (const [a, n, l] of (sec === 2 ? BASS2 : BASS)) if (a === i) {
    voice(bassV, ROOT[c] + n, t, l, 0.5, 0.03);
    bassV.f.frequency.setValueAtTime(800, t); bassV.f.frequency.exponentialRampToValueAtTime(150, t + l * STEP + 0.06);
  }
  // Nylon guitar: rolling picks, then a quick strum
  const pick = { 0: -1, 2: 0, 3: 1, 5: 2, 7: 3, 8: 1, 10: 2, 11: 1 }[i];
  if (pick !== undefined) pluck(t, pick < 0 ? CH[c][0] - 12 : CH[c][pick], 4, 0.21);
  if (i === 13 || i === 14) CH[c].forEach((n, k, l) => pluck(t + (i === 13 ? k : l.length - k) * 0.011, n, i === 13 ? 1 : 2, 0.12));
  if (brk) { const run = bar === 30 ? [81, 82, 81, 79, 77, 79, 77, 76] : [74, 76, 77, 76, 73, 76, 73, 69]; if (i % 2 === 0) pluck(t, run[i / 2], 2, 0.3); }
  // Chip sparkle keeps it a video game
  if (sec === 2 && !brk) blip({ t, f: hz(CH[c][[0, 2, 1, 3][s % 4]] + 12), len: 0.085, vol: 0.026, type: pulse12, out: duck });
  if (brk) return;
  // Trumpets
  if (sec === 1 && bar % 8 < 4) for (const [a, n, l] of HORNS) if (a === ph) horns(t, n, l);
  if (sec === 2) { const l = { 0: 3, 3: 1, 4: 3, 10: 2, 12: 3 }[i]; if (l) horns(t, STAB[c] + (i === 10 && c !== 'C' ? (c === 'A' ? 4 : c === 'B' ? 4 : 3) : 0), l, 0.062); }
  if (sec === 3 && bar % 4 === 1 && i === 8) [74, 76, 77, 79].forEach((n, k) => horns(t + k * STEP * 2, n, k === 3 ? 3 : 2, 0.05));
  // The whistle
  if (sec !== 2) { const L = bar % 8 >= 4 ? TURN : sec === 1 ? [] : HOOK; for (const [a, n, l] of L) if (a === ph) voice(leadV, n, t, l, 0.115, 0.045); }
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
  honk() { for (const f of [392, 494]) blip({ f, len: 0.32, vol: 0.05, type: 'sawtooth', cut: 1700, a: 0.02 }); },
  over() { [74, 72, 69, 65, 62].forEach((n, i) => blip({ t: ctx.currentTime + 0.3 + i * 0.15, f: hz(n), to: hz(n - 1), len: 0.32, vol: 0.13, type: pulse25 })); },
}, { get: (o, k) => (...a) => { if (ctx && ctx.state === 'running') o[k](...a); } });
