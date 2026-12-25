// The little chocolate-and-tan chihuahua who trots down the sidewalk just ahead of everyone.
import * as THREE from 'three';
import { ell, cap, mirror, sculpt } from './sculpt.js';
import { M, mesh, ball, group, bake, std } from './materials.js';

const PI = Math.PI, COCO = '#5b3826', DARK = '#3b241a', TAN = '#b87a45', CREAM = '#dcb98a';

export function makeChihuahua() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); body.add(head);
  body.add(bake(group( // round barrel body on skinny legs, tan chest, neck as wide as the head
    mesh(sculpt([
      ell([0, 0.42, 0.06], [0.19, 0.185, 0.29], COCO), ell([0, 0.45, 0.22], [0.165, 0.165, 0.15], COCO), ell([0, 0.43, -0.14], [0.17, 0.18, 0.17], COCO),
      cap([0, 0.48, -0.15], [0, 0.61, -0.25], 0.15, 0.125, COCO), ell([0, 0.39, -0.255], [0.105, 0.125, 0.07], CREAM, { k: 0.03 }),
      ...mirror(s => [ell([s * 0.115, 0.36, 0.25], [0.075, 0.11, 0.095], TAN, { k: 0.04 })]),
    ], { res: 52, k: 0.06 }), M.clay),
    mesh(new THREE.TorusGeometry(0.148, 0.02, 8, 26), std('#1f6b4c'), 0, 0.565, -0.215, PI / 2 + 0.65),
    ball(0.024, std('#ffd24a', { metalness: 0.4, roughness: 0.3 }), 0, 0.49, -0.335),
  )));
  head.position.set(0, 0.7, -0.29);
  head.add(bake(group(
    mesh(sculpt([
      ell([0, 0, 0], [0.15, 0.135, 0.14], DARK), ...mirror(s => [ell([s * 0.075, -0.055, -0.075], [0.072, 0.06, 0.075], CREAM, { k: 0.03 }), ell([s * 0.057, 0.058, -0.118], [0.03, 0.018, 0.022], CREAM, { k: 0.012 })]),
      ell([0, -0.05, -0.15], [0.056, 0.046, 0.09], CREAM, { k: 0.04 }), ell([0, -0.017, -0.145], [0.028, 0.026, 0.07], COCO, { k: 0.02 }),
      ...mirror(s => [cap([s * 0.095, 0.07, 0.02], [s * 0.185, 0.27, 0.03], 0.068, 0.014, DARK, { k: 0.03 }), cap([s * 0.108, 0.1, -0.034], [s * 0.172, 0.22, -0.006], 0.036, 0.01, '#c98f72', { k: 0.008 })]),
    ], { res: 62, k: 0.045 }), M.clay),
    ball(0.024, std('#4a2620', { roughness: 0.35 }), 0, -0.03, -0.236, 1.2, 0.85, 0.8),
    ...mirror(s => [ball(0.031, M.black, s * 0.064, 0.012, -0.118), ball(0.009, M.white, s * 0.056, 0.024, -0.146)]),
  )));
  const tail = new THREE.Group(); tail.position.set(0, 0.52, 0.33); body.add(tail);
  tail.add(mesh(sculpt([cap([0, 0, 0], [0, 0.11, 0.11], 0.034, 0.026, COCO), cap([0, 0.11, 0.11], [0, 0.27, 0.1], 0.026, 0.01, DARK)], { res: 26, k: 0.03 }), M.clay));
  const legGeo = sculpt([cap([0, 0.02, 0], [0, -0.26, 0], 0.052, 0.027, TAN), ell([0, -0.29, -0.022], [0.036, 0.026, 0.052], CREAM)], { res: 28, k: 0.02 });
  const legs = [[0.1, -0.17], [-0.1, -0.17], [0.1, 0.24], [-0.1, 0.24]].map(([x, z]) => { const l = mesh(legGeo, M.clay, x, 0.315, z); body.add(l); return l; });
  root.scale.setScalar(1.5);

  let phase = 0, clock = 0, look = 0;
  return {
    root,
    update(dt, speed) {
      clock += dt; const go = Math.min(1, speed / 6); phase += dt * (speed > 0.4 ? 17 + speed * 0.7 : 0);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : PI) + (i > 1 ? 0.5 : 0)) * 0.95 * go; }); // tiny, frantic trot
      body.position.y = Math.abs(Math.sin(phase)) * 0.055 * go; body.rotation.x = Math.sin(phase * 2) * 0.035 * go; body.rotation.z = Math.sin(phase) * 0.04 * go;
      // Every few seconds, a glance back to check that the big one is keeping up.
      const back = go < 0.3 || clock % 6 > 4.7 ? 1 : 0; look += (back - look) * (1 - Math.exp(-9 * dt));
      head.rotation.set(-0.08 + Math.sin(phase + 1) * 0.05 * go, look * 2.2, look * 0.12);
      tail.rotation.z = Math.sin(clock * 15) * 0.38;
    },
  };
}
