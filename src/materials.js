import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function canvas(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
export function speckle(g, w, h, n, colors, s0 = 1, s1 = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[i % colors.length];
    const s = rnd(s0, s1); g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}

export const furBump = canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) {
    const v = rnd(70, 190) | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`;
    const x = Math.random() * w, y = Math.random() * h;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y + rnd(4, 11)); g.stroke();
  }
});
export const grainBump = canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 9000, ['#6b6b6b', '#999', '#777', '#8c8c8c'], 1, 3);
});

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
export const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o });

export const M = {
  fur: phys('#ffffff', { vertexColors: true, roughness: 0.62, bumpMap: furBump, bumpScale: 0.6, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#d99a63') }),
  skin: phys('#ffffff', { vertexColors: true, roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#ff9a80') }),
  hair: phys('#ffffff', { vertexColors: true, roughness: 0.38, sheen: 0.6, sheenColor: new THREE.Color('#fff0b8') }),
  clay: std('#ffffff', { vertexColors: true, roughness: 0.7 }),
  gloss: phys('#ffffff', { vertexColors: true, roughness: 0.25, clearcoat: 0.7 }),
  black: phys('#121214', { roughness: 0.2, clearcoat: 1 }),
  rubber: std('#1a1a1c', { roughness: 0.85 }),
  chrome: std('#dfe5ea', { metalness: 1, roughness: 0.18 }),
  gold: std('#ffc23d', { metalness: 1, roughness: 0.22 }),
  glass: phys('#12242c', { roughness: 0.06, metalness: 0.3, clearcoat: 1 }),
  white: std('#e6e2d8'),
  concrete: std('#cfc8bb', { bumpMap: grainBump, bumpScale: 0.5 }),
  wood: std('#a8794f', { bumpMap: grainBump }),
  trunk: std('#a08a72', { bumpMap: grainBump, bumpScale: 2, roughness: 0.95 }),
  frond: std('#4c9a3c', { side: THREE.DoubleSide, roughness: 0.55 }),
  hedge: std('#3f8a3a', { bumpMap: grainBump, bumpScale: 4, roughness: 0.9 }),
  roof: std('#c8623d', { roughness: 0.8 }),
  lampGlow: std('#fff2cf', { emissive: '#ffd58a', emissiveIntensity: 0.2 }),
  window: phys('#3d6f85', { roughness: 0.08, clearcoat: 1, emissive: '#ffc873', emissiveIntensity: 0 }),
  neonPink: std('#ff62b0', { emissive: '#ff2f95', emissiveIntensity: 0.4 }),
  neonTeal: std('#4be3dd', { emissive: '#12d8d0', emissiveIntensity: 0.4 }),
  headlight: std('#fffbe8', { emissive: '#fff1c4', emissiveIntensity: 1.2 }),
  tail: std('#ff3434', { emissive: '#ff1a1a', emissiveIntensity: 0.7 }),
  orange: std('#ff7a1f'),
  pinkPlastic: phys('#ff6fae', { roughness: 0.35, clearcoat: 0.5 }),
};

export function mesh(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w, h, d, mat, x, y, z, rx, ry, rz) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
export const cyl = (r0, r1, h, mat, x, y, z, rx, ry, rz, seg = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, rx, ry, rz);
export const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 20, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
export const group = (...kids) => { const g = new THREE.Group(); kids.flat().forEach(k => k && g.add(k)); return g; };

// Merge a static group into one mesh per material: far fewer draw calls on phones.
export function bake(src) {
  src.updateMatrixWorld(true);
  const inv = src.matrixWorld.clone().invert(), by = new Map();
  src.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(o.material.vertexColors ? ['color'] : [])].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.userData = {};
    if (!by.has(o.material)) by.set(o.material, []);
    by.get(o.material).push(g);
  });
  const out = new THREE.Group();
  for (const [mat, gs] of by) out.add(mesh(mergeGeometries(gs), mat));
  return out;
}
