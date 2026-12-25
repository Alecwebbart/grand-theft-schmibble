// Tiny digital-clay toolkit: describe a shape as soft blobs, get a smooth mesh back.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _e = new THREE.Euler();

export function ell(c, r, color, o = {}) {
  let R = null;
  if (o.rot) { _m.makeRotationFromEuler(_e.set(...o.rot)); R = _m.elements.slice(); }
  const [cx, cy, cz] = c, [rx, ry, rz] = r, big = Math.max(rx, ry, rz);
  return {
    color, ...o,
    min: c.map(v => v - big), max: c.map(v => v + big),
    d(x, y, z) {
      x -= cx; y -= cy; z -= cz;
      if (R) {
        const a = R[0] * x + R[1] * y + R[2] * z, b = R[4] * x + R[5] * y + R[6] * z;
        z = R[8] * x + R[9] * y + R[10] * z; x = a; y = b;
      }
      const k0 = Math.hypot(x / rx, y / ry, z / rz);
      const k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
      return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
    },
  };
}

export function cap(a, b, ra, rb, color, o = {}) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz || 1e-9;
  const m = Math.max(ra, rb);
  return {
    color, ...o,
    min: a.map((v, i) => Math.min(v, b[i]) - m), max: a.map((v, i) => Math.max(v, b[i]) + m),
    d(x, y, z) {
      x -= a[0]; y -= a[1]; z -= a[2];
      const t = Math.min(1, Math.max(0, (x * bx + y * by + z * bz) / L));
      return Math.hypot(x - bx * t, y - by * t, z - bz * t) - (ra + (rb - ra) * t);
    },
  };
}

// A donut: ring radius R, tube radius r, around the (unit) axis n.
export function ring(c, n, R, r, color, o = {}) {
  return {
    color, ...o,
    min: c.map(v => v - R - r), max: c.map(v => v + R + r),
    d(x, y, z) {
      x -= c[0]; y -= c[1]; z -= c[2];
      const h = x * n[0] + y * n[1] + z * n[2], q = Math.sqrt(Math.max(0, x * x + y * y + z * z - h * h));
      return Math.hypot(q - R, h) - r;
    },
  };
}

export const mirror = (fn) => [fn(1), fn(-1)].flat();

export function sculpt(prims, { res = 40, k = 0.06, disp = null, paint = null } = {}) {
  const solid = prims.filter(p => !p.sub);
  const f = (x, y, z) => {
    let d = 1e3;
    for (const p of prims) {
      const e = p.d(x, y, z), kk = p.k ?? k;
      if (p.sub) { const h = Math.max(kk - Math.abs(d + e), 0) / kk; d = Math.max(d, -e) + h * h * kk * 0.25; }
      else { const h = Math.max(kk - Math.abs(d - e), 0) / kk; d = Math.min(d, e) - h * h * kk * 0.25; }
    }
    return disp ? d + disp(x, y, z) : d;
  };
  const lo = [0, 1, 2].map(i => Math.min(...solid.map(p => p.min[i])));
  const hi = [0, 1, 2].map(i => Math.max(...solid.map(p => p.max[i])));
  const h = Math.max(...hi.map((v, i) => v - lo[i])) / res;
  const n = [0, 1, 2].map(i => { lo[i] -= 2.5 * h; hi[i] += 2.5 * h; return Math.ceil((hi[i] - lo[i]) / h) + 1; });
  const [nx, ny, nz] = n, sx = 1, sy = nx, sz = nx * ny;
  const val = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
  for (let c = 0, q = 0; c < nz; c++) for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++, q++)
    val[q] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);

  const pos = [], idx = [];
  const off = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let c = 0; c < nz - 1; c++) for (let b = 0; b < ny - 1; b++) for (let a = 0; a < nx - 1; a++) {
    const q = a + b * sy + c * sz;
    let mask = 0;
    for (let i = 0; i < 8; i++) if (val[q + off[i]] < 0) mask |= 1 << i;
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [i, j] of edges) {
      const v0 = val[q + off[i]], v1 = val[q + off[j]];
      if (v0 < 0 === v1 < 0) continue;
      const t = v0 / (v0 - v1);
      x += (i & 1) + ((j & 1) - (i & 1)) * t;
      y += (i >> 1 & 1) + ((j >> 1 & 1) - (i >> 1 & 1)) * t;
      z += (i >> 2) + ((j >> 2) - (i >> 2)) * t;
      m++;
    }
    id[q] = pos.length / 3;
    pos.push(lo[0] + (a + x / m) * h, lo[1] + (b + y / m) * h, lo[2] + (c + z / m) * h);
  }
  const quad = (p, q, r, s, flip) => flip ? idx.push(p, r, q, p, s, r) : idx.push(p, q, r, p, r, s);
  for (let c = 1; c < nz - 1; c++) for (let b = 1; b < ny - 1; b++) for (let a = 1; a < nx - 1; a++) {
    const q = a + b * sy + c * sz, v = val[q] < 0;
    if (v !== val[q + sx] < 0) quad(id[q - sy - sz], id[q - sz], id[q], id[q - sy], !v);
    if (v !== val[q + sy] < 0) quad(id[q - sz - sx], id[q - sx], id[q], id[q - sz], !v);
    if (v !== val[q + sz] < 0) quad(id[q - sx - sy], id[q - sy], id[q], id[q - sx], !v);
  }

  const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), uv = new Float32Array(N * 2);
  const cols = solid.map(p => new THREE.Color(p.color)), out = new THREE.Color(), e = h * 0.6;
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    const d = Math.max(-h, Math.min(h, f(x, y, z))) * 0.8;
    x -= gx * d; y -= gy * d; z -= gz * d;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    nor.set([gx, gy, gz], i * 3);
    let w = 0; out.setRGB(0, 0, 0);
    solid.forEach((p, j) => {
      const a = Math.exp(-Math.max(-0.02, p.d(x, y, z)) * 70) + 1e-9;
      w += a; out.r += cols[j].r * a; out.g += cols[j].g * a; out.b += cols[j].b * a;
    });
    out.multiplyScalar(1 / w);
    if (paint) paint(x, y, z, out, gx, gy, gz);
    col.set([out.r, out.g, out.b], i * 3);
    uv[i * 2] = (x + z * 0.6) * 3; uv[i * 2 + 1] = (y + z * 0.5) * 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.userData.field = f;
  return g;
}

// Find the loop where a plane cuts the sculpture (used for straps and chains that hug the body).
export function loop(f, origin, normal, offset = 0, seg = 56, far = 0.9) {
  const n = new THREE.Vector3(...normal).normalize();
  const u = new THREE.Vector3(1, 0, 0).cross(n).normalize(), v = n.clone().cross(u);
  const o = new THREE.Vector3(...origin).addScaledVector(n, offset);
  const pts = [];
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2;
    const dir = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    let r = far;
    for (let s = 0; s < 40; s++) {
      const d = f(o.x + dir.x * r, o.y + dir.y * r, o.z + dir.z * r);
      if (d < 0.003) break;
      r = Math.max(0.02, r - d * 0.8);
    }
    pts.push({ p: o.clone().addScaledVector(dir, r), dir });
  }
  return pts;
}

export function strap(f, origin, normal, width = 0.08, thick = 0.022) {
  const A = loop(f, origin, normal, -width / 2), B = loop(f, origin, normal, width / 2);
  const S = A.length, pos = [], idx = [];
  for (let i = 0; i <= S; i++) {
    const a = A[i % S], b = B[i % S];
    for (const [q, t] of [[a, -0.02], [a, thick], [b, thick], [b, -0.02]]) {
      const p = q.p.clone().addScaledVector(q.dir, t); pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < S; i++) for (let j = 0; j < 3; j++) {
    const a = i * 4 + j, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  return g;
}

// Depth of the front (-Z) surface at x, y. Lets eyes and mouths sit exactly on a face.
export function front(f, x, y, from = -0.8) {
  let z = from;
  for (let i = 0; i < 60; i++) { const d = f(x, y, z); if (d < 0.0015 || z > 0.5) break; z += d * 0.7; }
  return z;
}
