// Bug: slender, blonde, chibi. Faces -Z. Holding on for dear life.
import * as THREE from 'three';
import { ell, cap, mirror, sculpt, front } from './sculpt.js';
import { M, mesh, ball, group, phys, std, cyl, canvas } from './materials.js';
import { LOOKS } from './config.js';

const K = LOOKS.skin, H = LOOKS.hair, S = Math.sin, damp = THREE.MathUtils.damp;

// Joint angles for each way of being dragged. `lean` tips the whole body about the hips.
const POSES = {
  skid:  { y: 0.5,  lean: 0.42,  hip: 0.32, knee: -0.42, arm: 1.12, elbow: 0.12, head: -0.3, foot: 0.45 },
  fly:   { y: 0.75, lean: -1.25, hip: -0.12, knee: -0.55, arm: 2.75, elbow: 0.1, head: 0.75, foot: -0.6 },
  belly: { y: 0.15, lean: -1.52, hip: -0.05, knee: -0.75, arm: 3.02, elbow: 0.08, head: 0.8, foot: -0.7 },
  stand: { y: 0.53, lean: 0.0,   hip: 0.0,  knee: 0.0,  arm: 0.75, elbow: 0.55, head: 0.0, foot: 0 },
};

const srgb = (t) => { t.colorSpace = THREE.SRGBColorSpace; return t; };
const floral = () => srgb(canvas(512, 512, (g, w, h) => { // blue sundress print
  g.fillStyle = '#7ea5cf'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? '#8bb0d722' : '#6c94c022'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  const blob = (x, y, r, c) => { g.fillStyle = c; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } };
  for (let i = 0; i < 16; i++) {
    const x = (i % 4 + (Math.floor(i / 4) % 2) * 0.5 + 0.25) * w / 4, y = (Math.floor(i / 4) + 0.5) * h / 4 + (i % 3) * 8;
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + i, d = 27; blob(x + Math.cos(a) * d, y + Math.sin(a) * d, 7, '#3f6fa5'); blob(x + Math.cos(a) * (d + 8), y + Math.sin(a) * (d + 8), 4, '#3f6fa5'); }
    for (let k = 0; k < 7; k++) { const a = k * 0.9; blob(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 8, k % 2 ? '#d98f9f' : '#c8748a'); } blob(x, y, 7, '#e7b3b8');
  }
}));
const inkwork = (seed) => srgb(canvas(256, 256, (g, w, h) => { // floral tattoo sleeve: roses and leaves
  const rose = (x, y, r) => { g.fillStyle = '#4a413e66'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#2b2628'; for (let k = 1; k <= 4; k++) { g.lineWidth = 3.4; g.beginPath(); for (let a = 0; a <= 6.4; a += 0.2) { const R = r * k / 4 * (1 + 0.11 * Math.sin(a * 5 + k * 2)); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.stroke(); } };
  const leaf = (x, y, a, l) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#3a3331b0'; g.strokeStyle = '#2b2628'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l / 2, -l / 3, l, 0); g.quadraticCurveTo(l / 2, l / 3, 0, 0); g.fill(); g.stroke(); g.restore(); };
  [[128, 58], [20, 100], [128, 160], [20, 214], [200, 30]].forEach(([x, y], i) => { for (let k = 0; k < 6; k++) leaf(x + Math.cos(k + seed) * 26, y + Math.sin(k + seed) * 26, k + seed, 40); rose(x, y, 34 - (i % 2) * 6); });
}));

export function makeGirl() {
  const root = new THREE.Group(), hips = new THREE.Group(); root.add(hips);
  const print = floral(), dressMat = std('#ffffff', { map: print, roughness: 0.85, side: THREE.DoubleSide }), dress = new THREE.Group(), separates = new THREE.Group(); hips.add(dress, separates);
  const top = std('#ff6f91', { roughness: 0.8 }), shorts = std('#5b86b8', { roughness: 0.9 }), shoes = std('#ffffff', { roughness: 0.5 }), visorMat = std('#fff');

  const undies = mesh(sculpt([ell([0, 0.0, 0], [0.1, 0.075, 0.08], '#fff'), ...mirror(s => [cap([s * 0.052, -0.02, 0], [s * 0.056, -0.09, 0], 0.058, 0.06, '#fff')])], { res: 30, k: 0.04 }), shorts); hips.add(undies);
  hips.add(mesh(sculpt([cap([0, 0.03, 0], [0, 0.13, 0], 0.07, 0.068, K), cap([0, 0.24, 0], [0, 0.33, 0], 0.045, 0.036, K), cap([-0.075, 0.245, 0], [0.075, 0.245, 0], 0.036, 0.036, K)], { res: 34, k: 0.05 }), M.skin));
  separates.add(mesh(sculpt([ell([0, 0.165, 0], [0.093, 0.085, 0.078], '#fff'), ...mirror(s => [cap([s * 0.055, 0.2, 0], [s * 0.056, 0.265, 0], 0.03, 0.022, '#fff')])], { res: 32, k: 0.03 }), top));

  // White ribbed tank top
  const tank = mesh(sculpt([
    ell([0, 0.165, 0], [0.097, 0.09, 0.082], '#fff'), cap([0, 0.14, 0], [0, 0.025, 0], 0.079, 0.093, '#fff'),
    ...mirror(s => [[0.058, 0.22, -0.066], [0.06, 0.27, -0.043], [0.062, 0.29, 0], [0.06, 0.27, 0.043], [0.058, 0.21, 0.064]].slice(1).map((b, i, r) => { const a = i ? r[i - 1] : [0.058, 0.22, -0.066]; return cap([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], 0.017, 0.017, '#fff', { k: 0.01 }); })),
  ], { res: 72, k: 0.03, disp: (x, y, z) => 0.0011 * S(Math.atan2(x, z) * 44) }), std('#f4f4f0', { roughness: 0.85 })); hips.add(tank);

  // Tiered sundress. The skirt follows her legs, with a slip inside so it always stays decent.
  dress.add(mesh(sculpt([
    ell([0, 0.165, 0], [0.095, 0.088, 0.08], '#fff'), cap([0, 0.13, 0], [0, 0.03, 0], 0.076, 0.088, '#fff'),
    ...mirror(s => [[0.052, 0.21, -0.064], [0.058, 0.262, -0.043], [0.06, 0.285, 0], [0.058, 0.262, 0.043], [0.052, 0.2, 0.062]].slice(1).map((b, i, r) => { const a = i ? r[i - 1] : [0.052, 0.21, -0.064]; return cap([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], 0.011, 0.011, '#fff', { k: 0.01 }); })),
  ], { res: 64, k: 0.03 }), dressMat));
  const skirt = new THREE.Group(); skirt.position.y = 0.035; dress.add(skirt);
  const tier = (y0, y1, r0, r1, waves, amp) => {
    const A = 72, B = 8, pos = [], uv = [], idx = [];
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const v = j / B, a = i / A * Math.PI * 2, r = r0 + (r1 - r0) * v + amp * v * S(a * waves) + 0.003;
      pos.push(Math.cos(a) * r, y0 + (y1 - y0) * v + amp * 0.35 * v * Math.cos(a * waves), S(a) * r * 0.92); uv.push(i / A * 2, (y0 + (y1 - y0) * v) * 2.6);
    }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return mesh(g, dressMat);
  };
  const hem = tier(-0.235, -0.345, 0.15, 0.2, 13, 0.014), slip = mesh(new THREE.CircleGeometry(0.168, 28), std('#5f88b5', { side: THREE.DoubleSide }), 0, -0.27, 0, Math.PI / 2);
  skirt.add(tier(0, -0.17, 0.086, 0.138, 6, 0.004), tier(-0.155, -0.25, 0.136, 0.178, 12, 0.012), hem, slip);

  // Head
  const head = new THREE.Group(); head.position.y = 0.335; hips.add(head);
  const skull = sculpt([
    ell([0, 0.235, 0], [0.218, 0.222, 0.212], K),
    ell([0, 0.115, -0.055], [0.142, 0.115, 0.14], K),
    ell([0, 0.035, -0.1], [0.062, 0.045, 0.06], K),
    ...mirror(s => [ell([s * 0.118, 0.135, -0.125], [0.066, 0.055, 0.055], '#ee9d84', { k: 0.05 }), ell([s * 0.222, 0.185, -0.005], [0.028, 0.05, 0.036], K, { k: 0.02 })]),
    ell([0, 0.2, -0.2], [0.022, 0.05, 0.03], K, { k: 0.04 }), ell([0, 0.155, -0.226], [0.036, 0.031, 0.037], '#ec9f87', { k: 0.025 }),
  ], { res: 60, k: 0.075 });
  head.add(mesh(skull, M.skin));
  const face = skull.userData.field;
  const iris = phys(LOOKS.eyes, { roughness: 0.12, clearcoat: 1 }), white = phys('#fbf7f2', { roughness: 0.2, clearcoat: 1 });
  const lidMat = phys('#e9a988', { roughness: 0.55 }), lash = std('#3a241a'), brow = std(LOOKS.brows);
  for (const s of [1, -1]) {
    const e = new THREE.Group(); e.position.set(s * 0.09, 0.238, front(face, s * 0.09, 0.238) + 0.012); e.rotation.y = -s * 0.32;
    // Big irises tucked under relaxed lids: warm, not startled
    e.add(ball(0.054, white, 0, 0, 0, 1, 1, 0.5), ball(0.0445, iris, -s * 0.003, -0.001, -0.0125, 1, 1.02, 0.42), ball(0.028, M.black, -s * 0.003, -0.001, -0.0235, 1, 1.04, 0.33), ball(0.0115, white, 0.011, 0.014, -0.0315, 1, 1, 0.5), ball(0.006, white, -0.013, -0.015, -0.031, 1, 1, 0.5));
    const lid = mesh(new THREE.SphereGeometry(0.0575, 24, 10, 0, Math.PI * 2, 0, 0.84), lidMat, 0, 0, 0.001, -0.08, 0, -s * 0.2); lid.scale.z = 0.66;
    const under = mesh(new THREE.SphereGeometry(0.0565, 24, 10, 0, Math.PI * 2, Math.PI - 0.72, 0.72), lidMat, 0, 0, 0.001, 0.1); under.scale.z = 0.66;
    const line = new THREE.CatmullRomCurve3([-0.72, -0.4, 0, 0.5, 1].map(q => q * s).map(u => new THREE.Vector3(u * 0.052, 0.042 - 0.021 * u * u - s * u * 0.01, -0.029 * Math.sqrt(1 - u * u * 0.8) - 0.004)));
    e.add(lid, under, mesh(new THREE.TubeGeometry(line, 20, 0.0045, 6), lash));
    for (const k of [0, 1, 2]) e.add(mesh(new THREE.ConeGeometry(0.0036, 0.02, 5), lash, s * (0.041 + k * 0.006), 0.029 - k * 0.009, -0.022 + k * 0.004, -0.5, 0, -s * (0.75 + k * 0.25)));
    head.add(e);
    const P = []; for (let k = 0; k <= 6; k++) { const u = k / 6, x = s * (0.036 + u * 0.112), y = 0.325 + 0.016 * S(Math.PI * (0.3 + u * 0.62)) + 0.011 * (1 - u); P.push(new THREE.Vector3(x, y, front(face, x, y) - 0.003)); } // strong raised brows
    const br = new THREE.CatmullRomCurve3(P); for (let k = 0; k <= 22; k++) { const u = k / 22, q = br.getPoint(u), r = 0.0098 * (u < 0.55 ? 1 : 1 - (u - 0.55) * 1.5); head.add(ball(r, brow, q.x, q.y, q.z, 1, 0.95, 0.55)); }
    head.add(mesh(new THREE.TorusGeometry(0.026, 0.0045, 8, 22), M.chrome, s * 0.236, 0.118, -0.012, 0, 0.5 * s));
  }
  // A light dusting of freckles over her cheeks and nose, sunk in so only a flat dot shows
  const freckle = std('#c78560', { roughness: 0.55 });
  for (const [x, y, r] of [[0.078, 0.166, 5], [0.098, 0.174, 4], [0.112, 0.158, 5], [0.092, 0.15, 4], [0.13, 0.17, 4], [0.062, 0.176, 3.6], [-0.074, 0.17, 4.4], [-0.094, 0.162, 5], [-0.108, 0.174, 4], [-0.124, 0.16, 4.6], [-0.086, 0.148, 3.6], [-0.06, 0.18, 4], [0.012, 0.184, 3.6], [-0.014, 0.176, 4]]) {
    const f = ball(r / 1000, freckle, x, y, front(face, x, y) - 0.0004, 1, 0.9, 0.3); f.rotation.y = -x * 5; f.castShadow = false; head.add(f);
  }
  // A huge toothy grin, wrapped onto her face
  const mouth = new THREE.Group(), my = 0.092; mouth.position.y = my; head.add(mouth);
  const grin = (wd, up, h, v0, v1, lift, mat) => {
    const A = 24, B = 8, pos = [], idx = [];
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const u = i / A * 2 - 1, v = v0 + (v1 - v0) * j / B, x = u * wd, t = 0.026 * u * u + up, y = t - (h + 2 * up) * Math.sqrt(Math.max(0, 1 - u * u)) * v; pos.push(x, y, front(face, x, y + my) - lift); }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mat.side = THREE.DoubleSide; const m = mesh(g, mat); m.castShadow = false; return m;
  };
  mouth.add(grin(0.084, 0.006, 0.043, 0, 1, 0.002, std('#cf6a66', { roughness: 0.5 })), grin(0.076, 0, 0.042, 0, 1, 0.004, std('#5a1a20')), grin(0.042, 0, 0.04, 0.64, 0.98, 0.0055, std('#dd7780')), grin(0.071, -0.001, 0.042, 0, 0.46, 0.007, phys('#fffdf6', { roughness: 0.2, clearcoat: 1 })));

  // Hair: honey blonde with darker roots, parted in the middle and tucked behind her ears
  const rootCol = new THREE.Color(LOOKS.roots), tip = new THREE.Color('#f3cd7c');
  const strands = (x, y, z) => 0.0032 * S(Math.atan2(Math.abs(x) + 0.02, z) * 38 + y * 14) + 0.012 * Math.exp(-((x / 0.012) ** 2)) * (y > 0.33 ? 1 : 0);
  const streak = (x, y, z, c) => { c.multiplyScalar(0.95 + 0.12 * S(Math.atan2(Math.abs(x) + 0.02, z) * 38 + y * 14)); c.lerp(rootCol, 0.95 * THREE.MathUtils.smoothstep(y, 0.33, 0.45) * (1 - 0.5 * Math.min(1, Math.abs(x) / 0.2))); };
  head.add(mesh(sculpt([
    ell([0, 0.265, 0.035], [0.25, 0.245, 0.24], H), ell([0, 0.14, 0.13], [0.225, 0.2, 0.13], H),
    ell([0, 0.2, -0.29], [0.205, 0.235, 0.27], '#000', { sub: true, k: 0.03 }), ell([0, 0.405, -0.2], [0.085, 0.085, 0.13], '#000', { sub: true, k: 0.03 }),
    ...mirror(s => [ell([s * 0.225, 0.17, -0.06], [0.05, 0.075, 0.075], '#000', { sub: true, k: 0.03 }), cap([s * 0.022, 0.468, -0.075], [s * 0.185, 0.372, -0.085], 0.032, 0.034, H), cap([s * 0.185, 0.372, -0.085], [s * 0.245, 0.21, 0.03], 0.034, 0.034, H)]),
  ], { res: 72, k: 0.045, disp: strands, paint: streak }), M.hair));
  const mane = [];
  const lock = (w, len, ph) => { // one long wavy length, in two swinging halves
    const wv = (y) => 0.022 * S(y * 17 + ph), geo = (y0, y1, r0, r1) => { const n = 5, P = []; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, ya = y0 + (y1 - y0) * a, yb = y0 + (y1 - y0) * b; P.push(cap([wv(ya), ya - y0, 0], [wv(yb), yb - y0, 0], r0 + (r1 - r0) * a, r0 + (r1 - r0) * b, H)); } return sculpt(P, { res: 30, k: 0.03, disp: (X, Y, Z) => 0.005 * S((X - wv(Y + y0)) * 120 + Z * 45), paint: (X, Y, Z, c) => { c.lerp(tip, THREE.MathUtils.clamp(-(Y + y0) / len, 0, 1) * 0.7); c.multiplyScalar(0.96 + 0.13 * S((X - wv(Y + y0)) * 120 + Z * 45)); } }); };
    return [mesh(geo(0.04, -len / 2, w * 0.9, w), M.hair), mesh(geo(-len / 2 + 0.02, -len, w, w * 0.35), M.hair)];
  };
  for (const [x, z, len, w] of [[-0.13, 0.13, 0.4, 0.08], [0, 0.16, 0.27, 0.085], [0.13, 0.13, 0.4, 0.08], [-0.215, 0.05, 0.46, 0.058], [0.215, 0.05, 0.46, 0.058]]) {
    const a = new THREE.Group(), b = new THREE.Group(), [m1, m2] = lock(w, len, x * 9); a.position.set(x, 0.18, z); m1.position.y = 0.04; m2.position.y = 0.02;
    b.position.y = -len / 2; a.add(m1, b); b.add(m2); head.add(a); mane.push([a, b, x]);
  }
  const shades = new THREE.Group();
  for (const s of [1, -1]) { const l = ball(0.072, M.glass, s * 0.092, 0.238, -0.215, 1, 0.82, 0.25); l.rotation.y = -s * 0.32; shades.add(l); }
  shades.add(ball(0.025, M.black, 0, 0.248, -0.232, 1.6, 0.35, 0.4)); head.add(shades);
  const visor = new THREE.Group();
  visor.add(mesh(new THREE.TorusGeometry(0.252, 0.024, 8, 36), visorMat, 0, 0.36, 0.02, Math.PI / 2 - 0.12));
  const brim = mesh(new THREE.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, 0, 0.9), visorMat, 0, 0.275, -0.25, -0.1); brim.scale.set(1.15, 0.45, 0.95); visor.add(brim); head.add(visor);

  // Limbs
  const arms = [1, -1].map(s => {
    const a = new THREE.Group(), b = new THREE.Group(), hand = new THREE.Object3D(); a.position.set(s * 0.105, 0.245, 0);
    a.add(mesh(sculpt([cap([0, 0, 0], [0, -0.14, 0], 0.032, 0.025, K)], { res: 20 }), M.skin));
    b.position.y = -0.14;
    b.add(mesh(sculpt([cap([0, 0, 0], [0, -0.13, 0], 0.025, 0.02, K), ell([0, -0.155, 0], [0.026, 0.032, 0.026], K)], { res: 24, k: 0.02 }), M.skin));
    if (s < 0) { // her left arm: tattoo sleeve, and bracelets
      const ink = (seed) => new THREE.MeshStandardMaterial({ map: inkwork(seed), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const sleeve = (r0, r1, h, y, seed) => { const m = mesh(new THREE.CylinderGeometry(r0, r1, h, 24, 1, true), ink(seed), 0, y, 0); m.castShadow = false; return m; };
      a.add(sleeve(0.0318, 0.0268, 0.115, -0.075, 0.4)); b.add(sleeve(0.0262, 0.0222, 0.095, -0.05, 2.1));
      for (const [y, mat] of [[-0.108, M.chrome], [-0.119, std('#b08d6a')], [-0.128, M.chrome]]) b.add(mesh(new THREE.TorusGeometry(0.0245, 0.004, 8, 24), mat, 0, y, 0, Math.PI / 2 + 0.1));
    }
    hand.position.y = -0.165; b.add(hand); a.add(b); hips.add(a); return { a, b, hand, s };
  });
  const socks = [], flats = [];
  const legs = [1, -1].map(s => {
    const a = new THREE.Group(), b = new THREE.Group(), f = new THREE.Group(); a.position.set(s * 0.056, -0.03, 0);
    a.add(mesh(sculpt([cap([0, 0, 0], [0, -0.22, 0], 0.05, 0.035, K)], { res: 24 }), M.skin));
    b.position.y = -0.22; const sock = cyl(0.031, 0.03, 0.05, M.white, 0, -0.185, 0); socks.push(sock);
    b.add(mesh(sculpt([cap([0, 0, 0], [0, -0.2, 0], 0.035, 0.024, K)], { res: 24 }), M.skin), sock);
    f.position.y = -0.22;
    f.add(mesh(sculpt([ell([0, -0.012, -0.035], [0.043, 0.036, 0.08], '#fff'), ell([0, 0.008, 0.012], [0.038, 0.042, 0.04], '#fff')], { res: 26, k: 0.03 }), shoes), ball(0.05, M.white, 0, -0.04, -0.032, 0.92, 0.28, 1.65)); const janes = group(mesh(sculpt([ell([0, 0.022, -0.028], [0.03, 0.022, 0.03], K)], { res: 14 }), M.skin), mesh(new THREE.TorusGeometry(0.036, 0.007, 6, 20), shoes, 0, 0.004, -0.022, 0.25)); f.add(janes); flats.push(janes);
    b.add(f); a.add(b); hips.add(a); return { a, b, f, s };
  });

  const cur = { ...POSES.skid }; let t = 0, wind = 0;
  return {
    root, hands: arms.map(a => a.hand), head,
    outfit(o) {
      top.color.set(o.top); shorts.color.set(o.shorts); shoes.color.set(o.shoes);
      dress.visible = !!o.dress; separates.visible = !o.dress && !o.tank; tank.visible = !!o.tank; undies.scale.setScalar(o.dress ? 0.8 : 1); socks.forEach(k => { k.visible = !o.dress; }); flats.forEach(k => { k.visible = !!o.dress; });
      shades.visible = !!o.shades; visor.visible = !!o.visor; if (o.visor) visorMat.color.set(o.visor);
    },
    update(dt, { pose = 'skid', speed = 0, sway = 0, vy = 0 }) {
      t += dt * (speed > 1 ? 10 + speed * 0.5 : 2.4);
      const P = POSES[pose], q = pose === 'belly' ? 20 : 13;
      for (const k in P) cur[k] = damp(cur[k], P[k], q, dt);
      const w = Math.min(1, speed / 10); wind = damp(wind, w, 5, dt);
      const loose = pose === 'fly' ? 1 : pose === 'belly' ? 0.45 : pose === 'skid' ? 0.16 : 0;
      hips.position.y = cur.y + (pose === 'skid' ? Math.abs(S(t * 1.3)) * 0.035 * w : pose === 'belly' ? Math.abs(S(t * 1.6)) * 0.05 * w : 0);
      hips.rotation.set(cur.lean + S(t * 1.3) * 0.045 * w, -sway * 0.35, -sway * 0.42 + S(t * 0.8) * 0.05 * w, 'YXZ');
      head.rotation.set(cur.head + S(t * 1.3 + 1) * 0.07 * w, S(t * 0.6) * 0.1, S(t) * 0.05 * w);
      mouth.scale.y = 1 + w * (0.28 + 0.16 * S(t * 0.9));
      skirt.rotation.x = cur.hip * 0.9 + S(t * 1.4) * 0.07 * w; skirt.rotation.z = sway * 0.25 + S(t * 0.9) * 0.05 * w; hem.rotation.y = S(t * 1.1) * 0.08 * w; hem.scale.setScalar(1 + (0.05 + 0.03 * S(t * 2.1)) * w);
      arms.forEach(({ a, b, s }) => { a.rotation.set(cur.arm + S(t * 1.3 + s) * 0.05 * w, 0, s * (pose === 'stand' ? 0.12 : -0.2)); b.rotation.x = cur.elbow; });
      legs.forEach(({ a, b, f, s }) => {
        const k = S(t * 1.5 + s * 1.5) * loose;
        a.rotation.set(cur.hip + k * 0.65, 0, s * (0.09 + loose * 0.22)); b.rotation.x = cur.knee - Math.max(0, k) * 0.7; f.rotation.x = cur.foot;
      });
      // Hair streams back, whichever way her body is pointing.
      const back = -(cur.lean + cur.head), blow = back - wind * (1.15 + 0.12 * S(t * 1.2)) + THREE.MathUtils.clamp(vy * 0.04, -0.4, 0.4);
      mane.forEach(([a, b, x], i) => {
        a.rotation.x = damp(a.rotation.x, THREE.MathUtils.clamp(blow, -2.3, 0.15) + S(t * 1.4 + i) * 0.1 * wind, 10, dt);
        a.rotation.z = x * (0.35 + 1.8 * wind) + sway * 0.4 + S(t + i * 2) * 0.09 * wind; b.rotation.x = S(t * 1.4 + i - 1) * 0.24 * wind;
      });
    },
  };
}

// A leather leash that hangs a little and hums when it's pulled tight.
export function makeLeash() {
  const N = 16, R = 6, r = 0.02, g = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * R * 3), nor = new Float32Array((N + 1) * R * 3), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; idx.push(a, b, a + R, b, b + R, a + R); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = mesh(g, std(LOOKS.leash, { roughness: 0.6, side: THREE.DoubleSide })); m.frustumCulled = false; m.receiveShadow = false;
  const p = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let t = 0;
  m.span = (a, b, dt, sag) => {
    t += dt * 40; d.subVectors(b, a).normalize(); u.crossVectors(d, up).normalize(); v.crossVectors(u, d);
    for (let i = 0; i <= N; i++) {
      const f = i / N, e = S(f * Math.PI); p.lerpVectors(a, b, f); p.y += -e * sag + e * S(f * 9 + t) * 0.008;
      for (let j = 0; j < R; j++) {
        const q = j / R * Math.PI * 2, c = Math.cos(q), s = S(q), o = (i * R + j) * 3;
        for (const [k, ax] of [[0, 'x'], [1, 'y'], [2, 'z']]) { nor[o + k] = u[ax] * c + v[ax] * s; pos[o + k] = p[ax] + nor[o + k] * r; }
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return m;
}
