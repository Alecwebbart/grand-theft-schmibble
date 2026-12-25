// Draws the title lettering (our own chunky block letters) into src/title.svg. Run: node tools/title.mjs
import { writeFileSync } from 'node:fs';
const W = 92, H = 134, UP = -30, GAP = 13, R = 22, a = 41, b = 52; // a..b is the thin slot inside every letter
// A polygon whose corners can each be rounded: [x, y, radius]
const poly = (...p) => p.map(([x, y, r = 0], i) => {
  if (!r) return `${i ? 'L' : 'M'}${x} ${y}`;
  const [px, py] = p[(i + p.length - 1) % p.length], [nx, ny] = p[(i + 1) % p.length];
  const to = (qx, qy) => { const l = Math.hypot(qx - x, qy - y); return `${+(x + (qx - x) / l * r).toFixed(1)} ${+(y + (qy - y) / l * r).toFixed(1)}`; };
  return `${i ? 'L' : 'M'}${to(px, py)}Q${x} ${y} ${to(nx, ny)}`;
}).join('') + 'Z';
const rect = (x0, y0, x1, y1, tl = 0, tr = 0, br = 0, bl = 0) => poly([x0, y0, tl], [x1, y0, tr], [x1, y1, br], [x0, y1, bl]);
const E = 1; // cuts run a hair past the edge
const L = { // w: width, on: white shapes, off: black cuts
  g: { on: [poly([0, 0, R], [W, 0], [W, 176, R], [0, 176], [0, 146], [b, 146], [b, H], [0, H, R])], off: [rect(a, 34, b, 100)] },
  r: { on: [poly([0, 0], [W, 0, R], [W, 58, 8], [82, 67], [W, 76, 8], [W, 142], [150, 142], [150, 176], [74, 176, R], [b, 166, 10], [b, H], [0, H])], off: [rect(a, 34, b, 50), rect(a, 84, b, H + E)] },
  a: { on: [rect(0, 0, W, H, R, R, 0, R)], off: [rect(-E, 42, b, 52), rect(a, 32, b, 52), rect(a, 84, b, 102)] },
  n: { on: [rect(0, 0, W, H, 0, R, 0, 0)], off: [rect(a, 34, b, H + E)] },
  d: { on: [poly([0, 0, R], [b, 0], [b, UP], [W, UP], [W, H], [0, H, R])], off: [rect(a, 34, b, 100)] },
  t: { on: [poly([0, -10], [a, -10], [a, 6], [W, 6], [W, H, R], [0, H, R], [0, 40], [-9, 40], [-9, 6], [0, 6])], off: [rect(a, 40, W + E, 51), rect(a, 40, b, 100)] },
  h: { on: [poly([0, UP], [a, UP], [a, 0], [W, 0, R], [W, H], [0, H])], off: [rect(a, 34, b, H + E)] },
  e: { on: [rect(0, 0, W, H, R, R, R, R)], off: [rect(a, 32, b, 52), rect(a, 82, W + E, 92), rect(a, 82, b, 102)] },
  f: { on: [poly([0, 0, R], [W, 0], [W, 34], [b, 34], [b, 52], [84, 52], [84, 84], [b, 84], [b, H], [0, H])], off: [] },
  s: { on: [rect(0, 0, W, H, R, R, R, R)], off: [rect(a, 34, W + E, 46), rect(-E, 88, b, 100)] },
  c: { on: [rect(0, 0, W, H, R, R, R, R)], off: [rect(a, 34, b, 100), rect(a, 56, W + E, 78)] },
  m: { w: 144, on: [rect(0, 0, 144, H, 0, R, 0, 0)], off: [rect(a, 34, b, H + E), rect(92, 34, 103, H + E)] },
  i: { w: 42, on: [rect(0, 0, 42, H), rect(0, UP - 6, 42, -12)], off: [] },
  b: { on: [poly([0, UP], [a, UP], [a, 0], [W, 0, R], [W, H, R], [0, H])], off: [rect(a, 34, b, 100)] },
  l: { w: 42, on: [rect(0, UP, 42, H)], off: [] },
};
const wide = (w) => [...w].reduce((n, c) => n + (L[c].w ?? W) + GAP, -GAP);
const full = wide('schmibble'), pitch = W + GAP, left = (full - wide('grand') - pitch) / 2 + 4;
const on = [], off = [];
for (const [word, x0, y] of [['grand', left, 0], ['theft', left + pitch, 176], ['schmibble', 0, 356]]) {
  let x = x0;
  for (const c of word) { const g = `<g transform="translate(${+x.toFixed(1)} ${y})">`; on.push(`${g}<path d="${L[c].on.join('')}"/></g>`); if (L[c].off.length) off.push(`${g}<path d="${L[c].off.join('')}"/></g>`); x += (L[c].w ?? W) + GAP; }
}
const P = 24, box = [-P - 2, UP - P, full + P * 2 + 4, 356 + H + P * 2 - UP];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}"><defs><g id="w">${on.join('')}</g></defs><use href="#w" fill="#0b0a10" stroke="#0b0a10" stroke-width="${P * 2 - 6}" stroke-linejoin="round"/><use href="#w" fill="#fff"/><g fill="#0b0a10">${off.join('')}</g></svg>\n`;
writeFileSync(new URL('../src/title.svg', import.meta.url), svg); console.log(box, svg.length);
