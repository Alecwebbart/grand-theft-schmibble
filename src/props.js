// Pickups, obstacles, neighbours, cars, houses. Everything is built from code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ell, cap, mirror, sculpt } from './sculpt.js';
import { BANNERS } from './config.js';
import { M, mesh, box, cyl, ball, group, bake, std, phys, canvas, grainBump } from './materials.js';

const PI = Math.PI, V = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const rbox = (w, h, d, r, mat, x, y, z, rx, ry, rz) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, rx, ry, rz);
const lathe = (pts, mat, y = 0, seg = 28) => { const m = mesh(new THREE.LatheGeometry(pts.map(p => V(...p)), seg), mat, 0, y, 0); return m; };
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
export const label = (w, h, draw) => new THREE.MeshStandardMaterial({ map: canvas(w, h, draw, false), roughness: 0.7 });
export const text = (g, s, x, y, size, color, font = 'Anton') => { g.fillStyle = color; g.font = `${size}px ${font}, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

/* ---------- pickups ---------- */
export function schmibbGeometry() {
  return sculpt([
    ell([0, 0, 0], [0.125, 0.115, 0.07], '#9a5a2b'), ell([0.05, 0.05, 0.01], [0.07, 0.06, 0.055], '#a96532'),
    ell([-0.06, -0.03, 0], [0.07, 0.07, 0.055], '#8a4e24'), ell([0, 0, 0.09], [0.05, 0.05, 0.03], '#000', { sub: true, k: 0.03 }),
  ], { res: 22, k: 0.05, disp: (x, y, z) => 0.005 * Math.sin(x * 90) * Math.sin(y * 80 + z * 60) });
}

function coffee() {
  const liquid = phys('#4a2612', { roughness: 0.12, clearcoat: 1 }), cup = phys('#fffaf0', { roughness: 0.22, clearcoat: 0.8 }), band = phys('#ff5fa2', { roughness: 0.3 });
  const foam = std('#e9c9a0');
  return group(
    lathe([[0, 0], [0.15, 0], [0.17, 0.02], [0.23, 0.18], [0.25, 0.36], [0.235, 0.365], [0.215, 0.2], [0.14, 0.05]], cup, -0.18),
    lathe([[0.233, 0.17], [0.247, 0.17], [0.256, 0.25], [0.245, 0.25]], band, -0.18),
    mesh(new THREE.CircleGeometry(0.235, 28), liquid, 0, 0.14, 0, -PI / 2),
    mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 24), foam, 0, 0.142, 0, PI / 2), ball(0.05, foam, 0, 0.142, 0, 1, 0.25, 1),
    mesh(new THREE.TorusGeometry(0.1, 0.028, 10, 20), cup, 0.28, 0.0, 0),
    lathe([[0, 0], [0.24, 0], [0.34, 0.04], [0.33, 0.055], [0.22, 0.02]], cup, -0.22),
  );
}
function pasta() {
  const bowl = phys('#2aa7b8', { roughness: 0.2, clearcoat: 1 }), noodle = phys('#f4cf73', { roughness: 0.35, clearcoat: 0.4 }), sauce = phys('#d5341c', { roughness: 0.25, clearcoat: 0.8 });
  const g = group(
    lathe([[0, 0], [0.15, 0], [0.17, 0.03], [0.32, 0.16], [0.37, 0.24], [0.35, 0.245], [0.28, 0.16], [0, 0.08]], bowl, -0.2),
    mesh(sculpt([ell([0, 0, 0], [0.17, 0.075, 0.17], '#fff'), ell([0.08, -0.02, 0.09], [0.09, 0.05, 0.08], '#fff'), ell([-0.1, -0.02, -0.04], [0.08, 0.05, 0.1], '#fff')], { res: 26 }), sauce, 0, 0.13, 0),
    ball(0.075, std('#8a4326'), 0.05, 0.2, 0.02), ball(0.065, std('#8a4326'), -0.07, 0.19, 0.05),
    ball(0.05, std('#3da043'), -0.01, 0.245, -0.03, 1.4, 0.25, 0.7), ball(0.045, std('#3da043'), 0.05, 0.26, 0.05, 0.7, 0.25, 1.3),
  );
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, r = 0.05 + (i % 5) * 0.042;
    g.add(mesh(new THREE.TorusGeometry(0.09 + (i % 3) * 0.025, 0.017, 6, 20), noodle, Math.cos(a) * r, 0.07 + (i % 4) * 0.014, Math.sin(a) * r, PI / 2 + Math.sin(i) * 0.5, Math.cos(i * 1.7) * 0.5));
  }
  return g;
}
function slider() {
  const bun = phys('#d98d3b', { roughness: 0.35, clearcoat: 0.35 }), crumb = std('#a9541a', { roughness: 0.95 }), sauce = phys('#cf2f1a', { roughness: 0.25, clearcoat: 0.6 }), cheese = phys('#fff1cf', { roughness: 0.4 }), basil = std('#3da043'), seed = std('#fff0cb');
  const one = () => {
    const s = group(cyl(0.15, 0.14, 0.05, bun, 0, 0.025, 0), cyl(0.178, 0.172, 0.062, crumb, 0, 0.078, 0, 0, 0, 0, 11), cyl(0.155, 0.16, 0.018, sauce, 0, 0.108, 0),
      box(0.25, 0.015, 0.25, cheese, 0, 0.124, 0, 0, 0.5), ball(0.05, basil, 0.11, 0.13, 0.05, 1.3, 0.2, 0.8), ball(0.155, bun, 0, 0.13, 0, 1, 0.62, 1));
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + i * 0.009; s.add(ball(0.011, seed, Math.cos(a) * r, 0.224 - r * r * 1.5, Math.sin(a) * r, 1, 0.6, 1.6)); }
    return s;
  };
  return group(at(one(), -0.16, -0.24, 0.06, 0.3), at(one(), 0.16, -0.24, 0.06, 1.2), at(one(), 0, -0.24, -0.2, 2), at(one(), 0, -0.02, 0, 0.8), cyl(0.008, 0.008, 0.3, M.wood, 0, 0.27, 0), ball(0.028, std('#5f8f2f'), 0, 0.4, 0));
}
function vape() {
  const oil = phys('#ffab2e', { roughness: 0.08, clearcoat: 1, emissive: '#d86a00', emissiveIntensity: 0.35 }), tip = phys('#15161a', { roughness: 0.25, clearcoat: 1 });
  const g = group(
    cyl(0.1, 0.1, 0.3, oil, 0, 0, 0), cyl(0.022, 0.022, 0.32, M.chrome, 0, 0, 0), cyl(0.112, 0.112, 0.05, M.chrome, 0, 0.17, 0), cyl(0.112, 0.112, 0.06, M.chrome, 0, -0.17, 0),
    cyl(0.07, 0.075, 0.09, M.chrome, 0, -0.24, 0), lathe([[0.1, 0], [0.095, 0.05], [0.055, 0.12], [0.045, 0.2], [0.05, 0.22], [0, 0.22]], tip, 0.19),
  );
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.TorusGeometry(0.073, 0.007, 6, 20), M.chrome, 0, -0.22 - i * 0.018, 0, PI / 2));
  const o = group(g); g.rotation.z = -0.4; return o;
}
/* ---------- dog toys ---------- */
function bone() {
  const c = '#f3e3c0', t = '#dcc08c';
  return group(mesh(sculpt([
    cap([-0.34, 0, 0], [0.34, 0, 0], 0.105, 0.105, c),
    ...mirror(s => [ell([s * 0.42, 0.115, 0], [0.15, 0.14, 0.125], c), ell([s * 0.42, -0.115, 0], [0.15, 0.14, 0.125], c)]),
  ], { res: 54, k: 0.07, disp: (x, y, z) => 0.004 * Math.sin(x * 40 + y * 25) * Math.sin(z * 50), paint: (x, y, z, col) => col.lerp(new THREE.Color(t), 0.35 + 0.3 * Math.sin(x * 9 + y * 14)) }), M.gloss));
}
function tennisBall() {
  const r = 0.3, felt = std('#d3ee2f', { roughness: 1, bumpMap: grainBump, bumpScale: 3 }), pts = [];
  for (let i = 0; i < 90; i++) { const t = i / 90 * PI * 2; pts.push(V3(0.72 * Math.cos(t) + 0.28 * Math.cos(3 * t), 0.72 * Math.sin(t) - 0.28 * Math.sin(3 * t), 2 * Math.sqrt(0.72 * 0.28) * Math.sin(2 * t)).multiplyScalar(r)); }
  return group(mesh(new THREE.SphereGeometry(r, 36, 24), felt), mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 140, 0.017, 6, true), M.white));
}
function lamb() { // floppy fleece lamb, lying on its tummy, facing +Z
  const W = '#e6d9ba', P = '#e9e5da', R = '#dd1f2b', T = '#eec398';
  const curl = (x, y, z) => 0.011 * Math.sin(x * 52 + Math.sin(z * 31)) * Math.sin(y * 50) * Math.sin(z * 48);
  const red = std(R, { roughness: 0.7 }), pale = std(P), tan = std(T);
  const g = group(
    mesh(sculpt([
      ell([0, 0, -0.12], [0.17, 0.145, 0.34], W), ell([0, 0.16, 0.24], [0.185, 0.175, 0.175], W), ell([0, 0.27, 0.22], [0.13, 0.1, 0.12], W),
      ...mirror(s => [cap([s * 0.13, -0.05, 0.1], [s * 0.19, -0.09, 0.36], 0.075, 0.07, W), cap([s * 0.1, -0.05, -0.36], [s * 0.15, -0.08, -0.58], 0.08, 0.07, W)]),
      ell([0, 0.12, -0.46], [0.045, 0.05, 0.08], W),
    ], { res: 68, k: 0.05, disp: curl }), M.clay),
    mesh(sculpt([ell([0, 0.13, 0.37], [0.125, 0.105, 0.13], P), ell([0, 0.2, 0.31], [0.1, 0.09, 0.1], P)], { res: 32 }), M.clay),
    ball(0.055, red, 0, 0.055, 0.448, 1, 0.42, 0.7), box(0.007, 0.05, 0.01, M.rubber, 0, 0.125, 0.499, -0.1),
  );
  for (const s of [1, -1]) {
    g.add(ball(0.05, M.rubber, s * 0.088, 0.225, 0.4, 0.42, 1, 0.42), ball(0.088, red, s * 0.2, -0.09, 0.43, 0.95, 0.85, 1.25), ball(0.078, pale, s * 0.155, -0.08, -0.62, 0.95, 0.85, 1.15));
    const ear = ball(0.1, tan, s * 0.225, 0.13, 0.22, 0.32, 1.35, 0.75); ear.rotation.z = s * 0.45; g.add(ear);
    g.children.at(-4).rotation.z = s * 0.45;
  }
  return g;
}
function cash() { // three banded stacks of play money
  const face = label(256, 128, (g) => { g.fillStyle = '#3d9444'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#0f3d1c'; g.lineWidth = 9; g.strokeRect(10, 10, 236, 108); g.beginPath(); g.arc(128, 64, 38, 0, 7); g.fillStyle = '#a5d39b'; g.fill(); g.stroke(); text(g, '$', 128, 68, 62, '#0f3d1c'); });
  const edge = label(64, 64, (g) => { g.fillStyle = '#4fa552'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1f6a30'; for (let i = 0; i < 64; i += 7) g.fillRect(0, i, 64, 2.5); }), band = std('#fff6e4');
  const one = () => group(box(0.56, 0.13, 0.27, edge, 0, 0, 0), mesh(new THREE.PlaneGeometry(0.56, 0.27), face, 0, 0.067, 0, -PI / 2), mesh(new THREE.PlaneGeometry(0.56, 0.27), face, 0, -0.067, 0, PI / 2), box(0.1, 0.142, 0.28, band, 0.17, 0, 0), box(0.1, 0.142, 0.28, band, -0.17, 0, 0));
  return group(at(one(), 0, -0.15, 0, 0.1), at(one(), 0.02, -0.01, 0.01, -0.22), at(one(), -0.01, 0.13, 0, 0.3));
}
export const PICKUP_SCALE = { cash: 1.5, bone: 1.75, ball: 1.55, lamb: 1.5 };
export const makePickups = () => Object.fromEntries(Object.entries({ coffee, pasta, slider, vape, bone, ball: tennisBall, lamb, cash }).map(([k, f]) => [k, bake(f())]));

/* ---------- people & pups ---------- */
export function makePerson({ skin = '#c98d63', shirt = '#fff', pants = '#444', hair = '#2c1c14', hat, bag, long = false, shorts = true, shoes = '#f2f2f2', paint = null, extra = [] }) {
  const g = new THREE.Group(), mat = M.clay;
  const body = [
    mesh(sculpt([cap([0, 0.9, 0], [0, 1.28, 0], 0.16, 0.18, shirt), cap([-0.17, 1.36, 0], [0.17, 1.36, 0], 0.08, 0.08, shirt), cap([0, 1.4, 0], [0, 1.52, 0], 0.065, 0.06, skin), ell([0, 0.86, 0], [0.175, 0.13, 0.14], pants)], { res: paint ? 60 : 34, paint }), mat),
    mesh(sculpt([
      ell([0, 1.68, 0], [0.145, 0.175, 0.155], skin), ell([0, 1.66, -0.16], [0.025, 0.035, 0.03], skin, { k: 0.03 }), ell([0, 1.75, 0.035], [0.16, 0.14, 0.15], hair, { k: 0.015 }),
      ...(long ? [cap([0, 1.7, 0.1], [0, 1.42, 0.11], 0.12, 0.09, hair)] : []),
    ], { res: 32 }), mat),
    ball(0.018, M.black, 0.055, 1.69, -0.142), ball(0.018, M.black, -0.055, 1.69, -0.142),
  ];
  if (hat) body.push(cyl(0.155, 0.17, 0.12, std(hat), 0, 1.86, 0.01), cyl(0.25, 0.26, 0.02, std(hat), 0, 1.8, -0.03));
  if (bag) body.push(rbox(0.14, 0.32, 0.42, 0.04, std('#7a4b2a'), 0.27, 0.92, 0.02), box(0.05, 0.75, 0.03, std('#5a351c'), 0.02, 1.2, -0.19, 0.05, 0, 0.6), box(0.12, 0.02, 0.2, M.white, 0.27, 1.09, -0.02, 0.3));
  body.push(...extra); g.add(bake(group(body)));
  const legs = [1, -1].map(s => {
    const l = new THREE.Group(); l.position.set(s * 0.09, 0.85, 0);
    l.add(mesh(sculpt([cap([0, 0, 0], [0, -0.32, 0], 0.095, 0.085, pants), cap([0, -0.3, 0], [0, -0.74, 0], shorts ? 0.055 : 0.075, 0.05, shorts ? skin : pants, { k: 0.02 }), ell([0, -0.8, -0.05], [0.06, 0.05, 0.12], shoes, { k: 0.02 })], { res: 32, k: 0.03 }), mat)); g.add(l); return l;
  });
  const arms = [1, -1].map(s => {
    const a = new THREE.Group(); a.position.set(s * 0.23, 1.36, 0); a.rotation.z = s * 0.12;
    a.add(mesh(sculpt([cap([0, 0, 0], [0, -0.22, 0], 0.07, 0.062, shirt), cap([0, -0.2, 0], [0, -0.52, -0.04], 0.045, 0.038, skin, { k: 0.02 })], { res: 26, k: 0.03 }), mat)); g.add(a); return a;
  });
  g.userData.walk = (t) => { const k = Math.sin(t); legs[0].rotation.x = k * 0.55; legs[1].rotation.x = -k * 0.55; arms[0].rotation.x = -k * 0.4; arms[1].rotation.x = k * 0.4; g.children[0].position.y = Math.abs(Math.cos(t)) * 0.02; };
  return g;
}

export function makePup({ fur = '#f0e2c8', dark = '#d5bd93', collar = '#19b7b2', fluffy = false, long = 1 }) {
  const g = new THREE.Group(), disp = fluffy ? (x, y, z) => 0.012 * Math.sin(x * 48) * Math.sin(y * 48) * Math.sin(z * 48) : null;
  g.add(bake(group(
    mesh(sculpt([
      ell([0, 0.34, 0], [0.125, 0.125, 0.24 * long], fur), cap([0, 0.38, -0.2 * long], [0, 0.52, -0.3 * long], 0.09, 0.07, fur),
      ell([0, 0.58, -0.32 * long], [0.105, 0.1, 0.11], fur), ell([0, 0.545, -0.32 * long - 0.12], [0.05, 0.042, 0.075], dark),
      ...mirror(s => [cap([s * 0.075, 0.62, -0.3 * long], fluffy ? [s * 0.14, 0.52, -0.29 * long] : [s * 0.11, 0.75, -0.28 * long], 0.045, 0.02, dark, { k: 0.02 })]),
      cap([0, 0.4, 0.22 * long], [0, 0.6, 0.33 * long], 0.035, fluffy ? 0.06 : 0.015, fur),
    ], { res: 46, k: 0.05, disp }), M.clay),
    ball(0.02, M.black, 0, 0.56, -0.32 * long - 0.19), ball(0.016, M.black, 0.045, 0.6, -0.32 * long - 0.095), ball(0.016, M.black, -0.045, 0.6, -0.32 * long - 0.095),
    mesh(new THREE.TorusGeometry(0.088, 0.016, 6, 18), std(collar), 0, 0.44, -0.245 * long, PI / 2 + 0.5),
  )));
  const legs = [[0.07, -0.15], [-0.07, -0.15], [0.07, 0.16], [-0.07, 0.16]].map(([x, z]) => {
    const l = new THREE.Group(); l.position.set(x, 0.28, z * long);
    l.add(mesh(sculpt([cap([0, 0, 0], [0, -0.22, 0], 0.045, 0.028, fur), ell([0, -0.25, -0.015], [0.036, 0.028, 0.048], dark)], { res: 18, k: 0.02 }), M.clay)); g.add(l); return l;
  });
  g.userData.walk = (t) => legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 1.7 + (i === 0 || i === 3 ? 0 : PI)) * 0.6; });
  return g;
}

/* ---------- vehicles (facing +Z, toward the player) ---------- */
const extrude = (pts, w, mat, bevel = 0.09) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => V(...p))), { depth: w - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-PI / 2);
  return mesh(g, mat);
};
const wheel = (x, z, r = 0.32) => group(cyl(r, r, 0.22, M.rubber, x, r, z, 0, 0, PI / 2, 24), cyl(r * 0.62, r * 0.62, 0.235, M.chrome, x, r, z, 0, 0, PI / 2, 10));
const wheels = (r = 0.32, z = 1.22, x = 0.72) => [wheel(x, z, r), wheel(-x, z, r), wheel(x, -z, r), wheel(-x, -z, r)];
export function makeCar(color, kind = 'coupe') {
  const paint = phys(color, { roughness: 0.28, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
  const g = group(wheels());
  g.add(extrude([[-1.95, 0.32], [1.95, 0.32], [2.0, 0.58], [1.85, 0.76], [0.85, 0.88], [-1.2, 0.9], [-1.95, 0.84]], 1.66, paint));
  if (kind === 'convertible') {
    g.add(box(1.25, 0.12, 1.5, std('#f1e2c8'), 0, 0.92, -0.35), box(1.3, 0.34, 0.05, M.glass, 0, 1.1, 0.72, -0.5), rbox(1.2, 0.36, 0.18, 0.07, std('#f1e2c8'), 0, 1.05, -0.3), rbox(1.2, 0.36, 0.18, 0.07, std('#f1e2c8'), 0, 1.05, -1.0));
  } else {
    const back = kind === 'suv' ? -1.75 : -1.3, h = kind === 'suv' ? 1.5 : 1.34;
    g.add(extrude([[back - 0.15, 0.85], [0.95, 0.85], [0.35, h], [back + 0.25, h]], 1.38, M.glass, 0.06), rbox(1.3, 0.07, 0.3 - back - 0.2, 0.03, paint, 0, h + 0.06, (0.25 + back + 0.3) / 2));
  }
  g.add(rbox(1.68, 0.16, 0.12, 0.05, M.chrome, 0, 0.42, 2.02), box(0.8, 0.13, 0.05, M.black, 0, 0.6, 2.04), rbox(1.68, 0.16, 0.12, 0.05, M.chrome, 0, 0.42, -2.02));
  for (const s of [1, -1]) g.add(ball(0.13, M.headlight, s * 0.6, 0.64, 1.99, 1.3, 0.8, 0.45), box(0.34, 0.1, 0.05, M.tail, s * 0.58, 0.7, -2.03), rbox(0.14, 0.12, 0.1, 0.03, paint, s * 0.88, 0.98, 0.62));
  return bake(g);
}
function mailTruck() {
  const w = phys('#dfe0de', { roughness: 0.35, clearcoat: 0.5 });
  const side = label(256, 128, (g) => { g.fillStyle = '#dfe0de'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#1e4fa3'; g.fillRect(0, 78, 256, 14); g.fillStyle = '#d8303a'; g.fillRect(0, 96, 256, 8); text(g, 'MIAMI MAIL', 128, 42, 44, '#1e4fa3'); });
  const g = group(wheels(0.34, 1.15, 0.74), rbox(1.66, 1.5, 2.8, 0.1, w, 0, 1.2, -0.45), rbox(1.6, 0.62, 1.2, 0.12, w, 0, 0.72, 1.3), box(1.4, 0.62, 0.05, M.glass, 0, 1.45, 0.98, -0.08), box(1.3, 0.13, 0.05, M.black, 0, 0.66, 1.91));
  for (const s of [1, -1]) g.add(mesh(new THREE.PlaneGeometry(2.5, 1.1), side, s * 0.84, 1.3, -0.5, 0, s * PI / 2), ball(0.11, M.headlight, s * 0.58, 0.8, 1.9, 1, 1, 0.4), rbox(0.1, 0.24, 0.14, 0.03, M.black, s * 0.95, 1.42, 1.05));
  return bake(g);
}

/* ---------- obstacles: `h` = clearance to jump, `under` = slide beneath ---------- */
function cooler() {
  return group(rbox(1.15, 0.42, 0.55, 0.06, phys('#e23b3b', { roughness: 0.3 }), 0, 0.23, 0), rbox(1.2, 0.13, 0.6, 0.05, M.white, 0, 0.49, 0), mesh(new THREE.TorusGeometry(0.42, 0.13, 12, 28), M.pinkPlastic, 0, 0.5, 0.42, -0.35), ball(0.2, phys('#ffd23c'), 0.55, 0.2, 0.55));
}
function bins() {
  const g1 = phys('#2f7d5b', { roughness: 0.5 });
  const bin = group(rbox(0.5, 0.85, 0.55, 0.07, g1, 0, 0.45, 0), rbox(0.56, 0.08, 0.62, 0.03, phys('#255f46'), 0, 0.9, 0)); bin.rotation.z = PI / 2; bin.position.set(0.65, 0.28, 0);
  return group(bin, ball(0.24, M.black, -0.52, 0.18, 0.3, 1.1, 0.8, 1), ball(0.2, M.black, -0.6, 0.16, -0.15, 1, 0.85, 1.1), box(0.35, 0.03, 0.35, std('#e9c892'), -0.2, 0.02, 0.4, 0, 0.5));
}
function hedge() { return group(mesh(sculpt([ell([-0.42, 0.3, 0], [0.36, 0.33, 0.3], '#fff'), ell([0.05, 0.32, 0], [0.38, 0.35, 0.3], '#fff'), ell([0.48, 0.28, 0], [0.32, 0.32, 0.28], '#fff')], { res: 40, disp: (x, y, z) => 0.03 * Math.sin(x * 32) * Math.sin(y * 30) * Math.sin(z * 34) }), M.hedge), ...[[-0.5, 0.5, 0.2], [0, 0.62, 0.15], [0.35, 0.45, 0.26], [0.6, 0.5, 0.08], [-0.15, 0.4, 0.3]].map(p => ball(0.065, M.neonPink, ...p))); }
function flamingoOne() {
  const c = '#ff7fb6';
  return group(mesh(sculpt([ell([0, 0.42, 0.02], [0.1, 0.1, 0.19], c), cap([0, 0.46, -0.12], [0, 0.62, -0.2], 0.045, 0.03, c), cap([0, 0.62, -0.2], [0, 0.72, -0.12], 0.03, 0.028, c), ell([0, 0.73, -0.15], [0.045, 0.045, 0.06], c), cap([0, 0.72, -0.2], [0, 0.66, -0.25], 0.022, 0.01, '#222')], { res: 34, k: 0.04 }), M.gloss), cyl(0.01, 0.01, 0.36, M.chrome, 0.035, 0.18, 0.02), cyl(0.01, 0.01, 0.36, M.chrome, -0.035, 0.18, 0.02));
}
function flamingos() { return group(at(flamingoOne(), -0.5, 0, 0, 0.6), at(flamingoOne(), 0, 0, 0.12, -0.5), at(flamingoOne(), 0.5, 0, -0.05, 1.8)); }
function barrier() {
  const stripes = label(256, 48, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#ff6a13'; for (let i = -1; i < 8; i++) { g.beginPath(); g.moveTo(i * 44, 48); g.lineTo(i * 44 + 22, 48); g.lineTo(i * 44 + 46, 0); g.lineTo(i * 44 + 24, 0); g.fill(); } });
  const g = group(box(1.75, 0.3, 0.07, stripes, 0, 1.44, 0), box(1.75, 0.24, 0.07, stripes, 0, 1.84, 0));
  for (const s of [1, -1]) g.add(box(0.08, 2.05, 0.08, M.white, s * 0.8, 1.02, 0), box(0.1, 0.08, 0.7, M.white, s * 0.8, 0.04, 0), ball(0.09, M.headlight, s * 0.8, 2.13, 0));
  return g;
}
const cloth = (w, h, mat, x, y) => { const g = new THREE.PlaneGeometry(w, h, 10, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.05); g.computeVertexNormals(); const m = mesh(g, mat, x, y, 0); return m; };
function banner(words, from, to) { // spans all three lanes
  const sign = label(2048, 306, (g) => {
    const q = g.createLinearGradient(0, 0, 2048, 0); q.addColorStop(0, from); q.addColorStop(1, to); g.fillStyle = q; g.fillRect(0, 0, 2048, 306);
    g.font = '200px Anton, Impact, sans-serif'; text(g, words, 1024, 164, Math.min(215, 200 * 1880 / g.measureText(words).width), '#fff8e6'); // as big as fits
  });
  sign.side = THREE.DoubleSide;
  return group(cloth(5.7, 0.85, sign, 0, 1.75), cyl(0.05, 0.06, 2.5, M.white, 3.0, 1.25, 0), cyl(0.05, 0.06, 2.5, M.white, -3.0, 1.25, 0), box(6, 0.03, 0.03, M.rubber, 0, 2.2, 0));
}
function laundry() {
  const mats = ['#ffd84a', '#19c2bd', '#ff6f9f', '#ffffff', '#8a6bff', '#ff8a3c'].map(c => std(c, { side: THREE.DoubleSide }));
  return group(cyl(0.05, 0.06, 2.5, M.wood, 3.0, 1.25, 0), cyl(0.05, 0.06, 2.5, M.wood, -3.0, 1.25, 0), box(6, 0.025, 0.025, M.white, 0, 2.3, 0), ...mats.map((m, i) => cloth(0.78, 0.8 + (i % 2) * 0.12, m, -2.3 + i * 0.92, 1.88 - (i % 2) * 0.06)));
}
function palmDown() { // leaning trunk across one lane
  const p = makePalmGeo(3.4, 0.2); p.scale.setScalar(0.62); p.rotation.z = -1.2; p.position.set(-1.15, 1.02, 0);
  return group(p, box(0.5, 1.25, 0.5, M.concrete, -0.9, 0.62, 0));
}

export function makeObstacles() {
  const o = {
    cooler: { low: true, d: 0.7, m: bake(cooler()) }, bins: { low: true, d: 0.6, m: bake(bins()) }, hedge: { low: true, d: 0.6, m: bake(hedge()) }, flamingos: { low: true, d: 0.4, m: bake(flamingos()) },
    barrier: { high: true, d: 0.3, m: bake(barrier()) },
    ...Object.fromEntries(BANNERS.map(([words, from, to], i) => ['banner' + i, { high: true, wide: true, d: 0.3, m: bake(banner(words, from, to)) }])),
    laundry: { high: true, wide: true, d: 0.3, m: bake(laundry()) },
    truck: { full: true, d: 3.6, m: mailTruck() },
  };
  [['#ff6fae', 'convertible'], ['#19c2bd', 'coupe'], ['#ffd24a', 'coupe'], ['#dcd8ce', 'suv'], ['#7a4fe0', 'convertible'], ['#ff7a3c', 'suv']].forEach(([c, k], i) => { o['car' + i] = { full: true, car: true, d: 3.8, m: makeCar(c, k) }; });
  return o;
}
export const makePeople = () => [
  { m: makePerson({ shirt: '#9cc3e8', pants: '#2c4468', hat: '#2c4468', bag: true, skin: '#a86f48' }), mail: true },
  { m: makePerson({ shirt: '#ff8a5c', pants: '#f4efe2', skin: '#e3ab84', hair: '#7a4526', long: true }) },
  { m: makePerson({ shirt: '#33c4a8', pants: '#3a3550', skin: '#6f4630', hair: '#15100e' }) },
  { m: makePerson({ shirt: '#ffe07a', pants: '#e0568f', skin: '#d59a70', hair: '#dcdcdc', hat: '#fff4d8' }) },
];
export const makePups = () => [
  makePup({}), makePup({ fur: '#ffffff', dark: '#efe8e2', fluffy: true, collar: '#ff4f9a' }), makePup({ fur: '#8a4a24', dark: '#3a1e10', long: 1.45, collar: '#ffd24a' }), makePup({ fur: '#33302f', dark: '#c98a4c', collar: '#e23b3b' }),
];

/* ---------- scenery ---------- */
function makePalmGeo(h, bend) {
  const curve = new THREE.QuadraticBezierCurve3(V3(0, 0, 0), V3(bend * 0.2, h * 0.6, 0), V3(bend * 2, h, 0));
  const tr = new THREE.TubeGeometry(curve, 22, 0.17, 9), p = tr.attributes.position, tip = curve.getPoint(1);
  for (let i = 0; i <= 22; i++) { const c = curve.getPoint(i / 22), s = (1.25 - 0.55 * i / 22) * (i % 2 ? 1.08 : 0.94); for (let j = 0; j <= 9; j++) { const q = i * 10 + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * s, p.getY(q), c.z + (p.getZ(q) - c.z) * s); } }
  tr.computeVertexNormals();
  const g = group(mesh(tr, M.trunk));
  for (let n = 0; n < 13; n++) {
    const L = 1.9 + (n % 3) * 0.25, seg = 9, pos = [], idx = [], droop = n > 8 ? 0.35 : 1;
    for (let i = 0; i <= seg; i++) { const f = i / seg, w = 0.34 * Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.08)) * (i % 2 ? 1 : 0.72), y = (n > 8 ? 0.7 : 0.42) * f * L - droop * f * f * L * 0.85; pos.push(f * L * 0.92, y - w * 0.55, -w, f * L * 0.92, y, 0, f * L * 0.92, y - w * 0.55, w); }
    for (let i = 0; i < seg; i++) { const a = i * 3; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setIndex(idx); f.computeVertexNormals();
    g.add(mesh(f, M.frond, tip.x, tip.y, tip.z, 0, n * 2.4));
  }
  for (let i = 0; i < 4; i++) g.add(ball(0.12, M.wood, tip.x + Math.cos(i * 1.6) * 0.17, tip.y - 0.14, Math.sin(i * 1.6) * 0.17));
  return g;
}

function hipRoof(w, d, h, mat, y) {
  const a = w / 2, b = d / 2, r = Math.max(0.2, a - b), P = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-r, h, 0], [r, h, 0]], pos = [];
  for (const f of [[0, 1, 5], [0, 5, 4], [1, 2, 5], [2, 3, 4], [2, 4, 5], [3, 0, 4], [0, 3, 2], [0, 2, 1]]) for (const i of f) pos.push(...P[i]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return mesh(g, mat, 0, y, 0);
}

function house(color, trim, style, carColor) { // front faces +Z
  const wall = std(color, { roughness: 0.9 }), tr = std(trim), g = new THREE.Group(), w = 9, d = 6.5, h = style === 'deco' ? 4.4 : 3.2;
  g.add(box(w, h, d, wall, 0, h / 2, 0), box(w + 0.2, 0.3, d + 0.2, tr, 0, 0.15, 0));
  if (style === 'deco') {
    g.add(box(w + 0.3, 0.25, d + 0.3, tr, 0, h, 0), box(2.4, 1.3, 0.6, wall, 1.4, h + 0.5, d / 2 - 0.2), rbox(3.4, 0.22, 1.5, 0.1, tr, 1.4, 2.55, d / 2 + 0.6));
    for (let i = 0; i < 3; i++) g.add(box(w + 0.12, 0.07, 0.1, i === 1 ? M.neonTeal : M.neonPink, 0, h - 0.45 - i * 0.2, d / 2 + 0.03), box(0.14, 1.9, 0.14, tr, 0.9 + i * 0.5, h + 0.6, d / 2 + 0.15));
  } else {
    g.add(hipRoof(w + 1.3, d + 1.3, 1.9, M.roof, h));
    for (const s of [-0.1, 2.9]) g.add(cyl(0.13, 0.13, 2.6, tr, s, 1.3, d / 2 + 1.3));
    g.add(box(3.7, 0.18, 1.8, M.roof, 1.4, 2.7, d / 2 + 0.8, 0.12), box(3.6, 0.14, 1.8, M.concrete, 1.4, 0.07, d / 2 + 0.8));
  }
  g.add(rbox(1.05, 2.15, 0.12, 0.03, style === 'deco' ? M.neonTeal : std('#1b8a8a'), 1.4, 1.1, d / 2 + 0.03));
  for (const x of [-0.6, 3.5]) g.add(box(1.5, 1.35, 0.08, tr, x, 1.7, d / 2 + 0.01), box(1.3, 1.15, 0.1, M.window, x, 1.7, d / 2 + 0.03), box(0.05, 1.15, 0.12, tr, x, 1.7, d / 2 + 0.05));
  g.add(box(2.6, 2.2, 0.08, tr, -3.0, 1.12, d / 2 + 0.02)); for (let i = 0; i < 4; i++) g.add(box(2.4, 0.46, 0.1, M.white, -3.0, 0.32 + i * 0.52, d / 2 + 0.05));
  for (const s of [1, -1]) g.add(box(0.08, 1.15, 1.5, M.window, s * (w / 2 + 0.02), 1.7, 0.6));
  g.add(box(2.9, 0.05, 6.6, M.concrete, -3.0, 0.03, d / 2 + 3.2), box(1.1, 0.05, 6.6, M.concrete, 1.4, 0.03, d / 2 + 3.2));
  if (carColor) g.add(at(makeCar(carColor), -3.0, 0.04, d / 2 + 3));
  const bush = (x, z, s) => { const b = hedge(); b.position.set(x, 0, z); b.scale.setScalar(s); g.add(b); };
  bush(-0.6, d / 2 + 0.75, 1.25); bush(3.7, d / 2 + 0.75, 1.25);
  g.add(at(flamingoOne(), 3.4, 0, d / 2 + 3.2, 0.7), at(flamingoOne(), 2.9, 0, d / 2 + 3.7, 2.4));
  g.add(box(0.09, 1, 0.09, M.white, 2.3, 0.5, d / 2 + 5.9), rbox(0.26, 0.26, 0.46, 0.08, phys('#1e4fa3'), 2.3, 1.1, d / 2 + 5.9));
  return bake(g);
}
export function makeScenery() {
  const lamp = bake(group(cyl(0.05, 0.09, 4.4, std('#3d5a5a'), 0, 2.2, 0), box(1.0, 0.07, 0.07, std('#3d5a5a'), 0.45, 4.35, 0), rbox(0.5, 0.1, 0.22, 0.04, M.lampGlow, 0.9, 4.28, 0)));
  return {
    houses: [house('#ff9d9a', '#fff6ea', 'tile', '#19c2bd'), house('#8fdcd0', '#ffffff', 'deco'), house('#ffd689', '#ffffff', 'tile'), house('#f7f0e4', '#ff7fae', 'deco', '#ffd24a'), house('#b9a3ef', '#fff6ea', 'tile', '#dcd8ce'), house('#ffb3d1', '#38c2bd', 'deco')],
    palms: [bake(makePalmGeo(5.6, 0.35)), bake(makePalmGeo(6.8, -0.3)), bake(makePalmGeo(4.8, 0.6))], lamp,
  };
}
export { pick };
