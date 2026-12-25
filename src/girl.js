// Bug: slender, blonde, chibi. Faces -Z. Holding on for dear life.
import * as THREE from 'three';
import { ell, cap, mirror, sculpt } from './sculpt.js';
import { M, mesh, ball, group, phys, std, cyl } from './materials.js';
import { LOOKS } from './config.js';

const K = LOOKS.skin, H = LOOKS.hair, S = Math.sin, damp = THREE.MathUtils.damp;

// Joint angles for each way of being dragged. `lean` tips the whole body about the hips.
const POSES = {
  skid:  { y: 0.5,  lean: 0.42,  hip: 0.32, knee: -0.42, arm: 1.12, elbow: 0.12, head: -0.3, foot: 0.45 },
  fly:   { y: 0.75, lean: -1.25, hip: -0.12, knee: -0.55, arm: 2.75, elbow: 0.1, head: 0.75, foot: -0.6 },
  belly: { y: 0.15, lean: -1.52, hip: -0.05, knee: -0.75, arm: 3.02, elbow: 0.08, head: 0.8, foot: -0.7 },
  stand: { y: 0.53, lean: 0.0,   hip: 0.0,  knee: 0.0,  arm: 0.75, elbow: 0.55, head: 0.0, foot: 0 },
};

export function makeGirl() {
  const root = new THREE.Group(), hips = new THREE.Group(); root.add(hips);
  const top = std('#ff6f91', { roughness: 0.8 }), shorts = std('#5b86b8', { roughness: 0.9 }), shoes = std('#ffffff', { roughness: 0.5 }), visorMat = std('#fff');

  hips.add(mesh(sculpt([ell([0, 0.0, 0], [0.1, 0.075, 0.08], '#fff'), ...mirror(s => [cap([s * 0.052, -0.02, 0], [s * 0.056, -0.09, 0], 0.058, 0.06, '#fff')])], { res: 30, k: 0.04 }), shorts));
  hips.add(mesh(sculpt([cap([0, 0.03, 0], [0, 0.13, 0], 0.07, 0.068, K), cap([0, 0.24, 0], [0, 0.33, 0], 0.045, 0.036, K), cap([-0.075, 0.245, 0], [0.075, 0.245, 0], 0.036, 0.036, K)], { res: 34, k: 0.05 }), M.skin));
  hips.add(mesh(sculpt([ell([0, 0.165, 0], [0.093, 0.085, 0.078], '#fff'), ...mirror(s => [cap([s * 0.055, 0.2, 0], [s * 0.056, 0.265, 0], 0.03, 0.022, '#fff')])], { res: 32, k: 0.03 }), top));

  // Head
  const head = new THREE.Group(); head.position.y = 0.335; hips.add(head);
  head.add(mesh(sculpt([
    ell([0, 0.23, 0], [0.225, 0.225, 0.215], K),
    ell([0, 0.11, -0.05], [0.135, 0.1, 0.14], K),
    ...mirror(s => [ell([s * 0.115, 0.14, -0.13], [0.06, 0.05, 0.05], '#f6a690', { k: 0.05 }), ell([s * 0.222, 0.19, 0], [0.03, 0.05, 0.035], K, { k: 0.02 })]),
    ell([0, 0.165, -0.222], [0.02, 0.018, 0.024], K, { k: 0.03 }),
  ], { res: 46, k: 0.08 }), M.skin));
  const iris = phys(LOOKS.eyes, { roughness: 0.15, clearcoat: 1 }), white = phys('#fff', { roughness: 0.2, clearcoat: 1 });
  const lash = std('#4a3020'), brow = std('#b98d42');
  for (const s of [1, -1]) {
    const e = new THREE.Group(); e.position.set(s * 0.09, 0.215, -0.183); e.rotation.y = -s * 0.32;
    e.add(ball(0.055, white, 0, 0, 0, 0.95, 1.15, 0.5), ball(0.036, iris, 0, -0.003, -0.016, 1, 1.12, 0.45), ball(0.02, M.black, 0, -0.003, -0.027, 1, 1.1, 0.4), ball(0.009, white, 0.012, 0.018, -0.035));
    const l = mesh(new THREE.TorusGeometry(0.054, 0.008, 6, 16, Math.PI * 0.85), lash, 0, 0.012, -0.018, 0, 0, 0.23); e.add(l);
    const b = mesh(new THREE.CapsuleGeometry(0.009, 0.055, 4, 8), brow, 0, 0.098, -0.012, 0, 0, Math.PI / 2 - s * 0.28); e.add(b);
    head.add(e);
  }
  const mouth = group(ball(0.034, std('#6b1c26'), 0, 0, 0, 1, 1, 0.4), ball(0.02, std('#f08a90'), 0, -0.014, -0.006, 1, 0.6, 0.5)); mouth.position.set(0, 0.102, -0.186); head.add(mouth);

  // Hair: a swept cap plus long flying lengths
  const strands = (x, y, z) => 0.0045 * S(Math.atan2(x, z) * 40 + y * 12) + 0.003 * S(x * 95 + z * 60);
  const streak = (x, y, z, c) => c.multiplyScalar(0.93 + 0.13 * S(Math.atan2(x, z) * 40 + y * 12) + (y - 0.2) * 0.25);
  head.add(mesh(sculpt([
    ell([0, 0.255, 0.03], [0.262, 0.255, 0.25], H),
    ell([0, 0.14, 0.13], [0.23, 0.2, 0.14], H),
    ell([0, 0.12, -0.27], [0.205, 0.235, 0.21], '#000', { sub: true, k: 0.03 }),
    ...mirror(s => [cap([s * 0.05, 0.43, -0.13], [s * 0.2, 0.24, -0.15], 0.05, 0.03, H), cap([s * 0.215, 0.24, -0.12], [s * 0.225, 0.02, -0.09], 0.036, 0.014, H)]),
  ], { res: 60, k: 0.045, disp: strands, paint: streak }), M.hair));
  const mane = [];
  for (const [x, len, w] of [[-0.12, 0.36, 0.085], [0, 0.46, 0.1], [0.12, 0.36, 0.085]]) {
    const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, 0.16, 0.14);
    a.add(mesh(sculpt([cap([0, 0.05, 0], [0, -len / 2, 0.01], w, w * 0.85, H)], { res: 26, disp: (X, Y, Z) => 0.006 * S(X * 110 + Z * 40), paint: (X, Y, Z, c) => c.multiplyScalar(0.94 + 0.14 * S(X * 110 + Z * 40)) }), M.hair));
    b.position.set(0, -len / 2, 0.01);
    b.add(mesh(sculpt([cap([0, 0.01, 0], [0, -len / 2, 0.03], w * 0.85, 0.018, H)], { res: 26, disp: (X, Y, Z) => 0.006 * S(X * 110 + Z * 40), paint: (X, Y, Z, c) => c.multiplyScalar(1 + 0.14 * S(X * 110 + Z * 40)) }), M.hair));
    a.add(b); head.add(a); mane.push([a, b]);
  }
  const shades = new THREE.Group();
  for (const s of [1, -1]) { const l = ball(0.072, M.glass, s * 0.092, 0.215, -0.215, 1, 0.82, 0.25); l.rotation.y = -s * 0.32; shades.add(l); }
  shades.add(ball(0.025, M.black, 0, 0.225, -0.236, 1.6, 0.35, 0.4)); head.add(shades);
  const visor = new THREE.Group();
  visor.add(mesh(new THREE.TorusGeometry(0.252, 0.024, 8, 36), visorMat, 0, 0.36, 0.02, Math.PI / 2 - 0.12));
  const brim = mesh(new THREE.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, 0, 0.9), visorMat, 0, 0.275, -0.25, -0.1); brim.scale.set(1.15, 0.45, 0.95); visor.add(brim); head.add(visor);

  // Limbs
  const arms = [1, -1].map(s => {
    const a = new THREE.Group(), b = new THREE.Group(), hand = new THREE.Object3D(); a.position.set(s * 0.105, 0.245, 0);
    a.add(mesh(sculpt([cap([0, 0, 0], [0, -0.14, 0], 0.032, 0.025, K)], { res: 20 }), M.skin));
    b.position.y = -0.14;
    b.add(mesh(sculpt([cap([0, 0, 0], [0, -0.13, 0], 0.025, 0.02, K), ell([0, -0.155, 0], [0.026, 0.032, 0.026], K)], { res: 24, k: 0.02 }), M.skin));
    hand.position.y = -0.165; b.add(hand); a.add(b); hips.add(a); return { a, b, hand, s };
  });
  const legs = [1, -1].map(s => {
    const a = new THREE.Group(), b = new THREE.Group(), f = new THREE.Group(); a.position.set(s * 0.056, -0.03, 0);
    a.add(mesh(sculpt([cap([0, 0, 0], [0, -0.22, 0], 0.05, 0.035, K)], { res: 24 }), M.skin));
    b.position.y = -0.22;
    b.add(mesh(sculpt([cap([0, 0, 0], [0, -0.2, 0], 0.035, 0.024, K)], { res: 24 }), M.skin), cyl(0.031, 0.03, 0.05, M.white, 0, -0.185, 0));
    f.position.y = -0.22;
    f.add(mesh(sculpt([ell([0, -0.012, -0.035], [0.043, 0.036, 0.08], '#fff'), ell([0, 0.008, 0.012], [0.038, 0.042, 0.04], '#fff')], { res: 26, k: 0.03 }), shoes), ball(0.05, M.white, 0, -0.04, -0.032, 0.92, 0.28, 1.65));
    b.add(f); a.add(b); hips.add(a); return { a, b, f, s };
  });

  const cur = { ...POSES.skid }; let t = 0, wind = 0;
  return {
    root, hands: arms.map(a => a.hand), head,
    outfit(o) {
      top.color.set(o.top); shorts.color.set(o.shorts); shoes.color.set(o.shoes);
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
      mouth.scale.setScalar(1 + w * (0.45 + 0.2 * S(t * 0.9)));
      arms.forEach(({ a, b, s }) => { a.rotation.set(cur.arm + S(t * 1.3 + s) * 0.05 * w, 0, s * (pose === 'stand' ? 0.12 : -0.2)); b.rotation.x = cur.elbow; });
      legs.forEach(({ a, b, f, s }) => {
        const k = S(t * 1.5 + s * 1.5) * loose;
        a.rotation.set(cur.hip + k * 0.65, 0, s * (0.09 + loose * 0.22)); b.rotation.x = cur.knee - Math.max(0, k) * 0.7; f.rotation.x = cur.foot;
      });
      // Hair streams back, whichever way her body is pointing.
      const back = -(cur.lean + cur.head), blow = back - wind * (1.15 + 0.12 * S(t * 1.2)) + THREE.MathUtils.clamp(vy * 0.04, -0.4, 0.4);
      mane.forEach(([a, b], i) => {
        a.rotation.x = damp(a.rotation.x, THREE.MathUtils.clamp(blow, -2.3, 0.15) + S(t * 1.4 + i) * 0.1 * wind, 10, dt);
        a.rotation.z = (i - 1) * (0.1 + 0.12 * wind) + sway * 0.4 + S(t + i * 2) * 0.09 * wind; b.rotation.x = S(t * 1.4 + i - 1) * 0.24 * wind;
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
