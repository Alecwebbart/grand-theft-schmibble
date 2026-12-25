// Ms. Bella Squirrel: a big brown pitbull. Faces -Z. Very, very fat neck.
import * as THREE from 'three';
import { ell, cap, mirror, sculpt, loop, strap } from './sculpt.js';
import { M, mesh, ball, group, std, phys } from './materials.js';
import { LOOKS } from './config.js';

const F = LOOKS.fur, D = LOOKS.furDark, L = '#8a5630';
const damp = THREE.MathUtils.damp, S = Math.sin;

export function makeDog() {
  const root = new THREE.Group(), body = new THREE.Group(), PY = 0.86;
  body.position.y = PY; root.add(body);

  // Torso and neck are one continuous sculpt, in root space.
  const nA = [0, 0.98, -0.5], nB = [0, 1.32, -0.98];
  const nd = new THREE.Vector3(0, nB[1] - nA[1], nB[2] - nA[2]).normalize();
  const torso = sculpt([
    ell([0, 0.86, -0.36], [0.34, 0.37, 0.42], F),
    ell([0, 0.9, 0.08], [0.27, 0.26, 0.5], F),
    ell([0, 0.92, 0.46], [0.27, 0.27, 0.27], F),
    ...mirror(s => [
      ell([s * 0.22, 0.84, -0.42], [0.16, 0.27, 0.2], F),
      ell([s * 0.17, 0.82, 0.5], [0.15, 0.24, 0.2], F),
    ]),
    ell([0, 0.68, -0.52], [0.2, 0.18, 0.18], L),
    cap(nA, nB, 0.41, 0.33, F, { k: 0.16 }),
    ell([0, 1.0, -0.88], [0.3, 0.2, 0.22], F),      // dewlap
    ell([0, 1.36, -0.72], [0.27, 0.17, 0.24], F),   // scruff
  ], {
    res: 74, k: 0.13,
    disp: (x, y, z) => { // rolls of neck fat
      const t = (y - nA[1]) * nd.y + (z - nA[2]) * nd.z;
      if (t < 0.06 || t > 0.62) return 0;
      const w = Math.min(1, (t - 0.06) * 8, (0.62 - t) * 8);
      return Math.pow(0.5 + 0.5 * Math.cos(t * 44), 6) * 0.034 * w;
    },
    paint: (x, y, z, c) => {
      c.multiplyScalar(1 + (y - 0.9) * -0.25);
      const t = (y - nA[1]) * nd.y + (z - nA[2]) * nd.z;
      if (t > 0.06 && t < 0.62) c.multiplyScalar(1 - 0.4 * Math.pow(0.5 + 0.5 * Math.cos(t * 44), 6));
    },
  });
  const field = torso.userData.field;
  const tg = group(mesh(torso, M.fur)); tg.position.y = -PY; body.add(tg);

  // Harness, collar, chain
  const harnessMat = phys('#c4262e', { roughness: 0.55, sheen: 0.5 });
  const axis = nd.toArray();
  tg.add(
    mesh(strap(field, [0, 0.88, -0.1], [0, 0, 1], 0.1, 0.02), harnessMat),
    mesh(strap(field, [0, 0.92, -0.44], [0, 0.6, 1], 0.1, 0.02), harnessMat),
  );
  const top = (z) => { let y = 1.8; while (field(0, y, z) > 0.004) y -= 0.006; return y; };
  const handle = new THREE.CatmullRomCurve3([[-0.4, 0.02], [-0.28, 0.04], [-0.1, 0.04]].map(([z, u]) => new THREE.Vector3(0, top(z) + u, z)));
  const hm = mesh(new THREE.TubeGeometry(handle, 12, 0.035, 8), harnessMat); hm.scale.x = 1.7; tg.add(hm);
  const ringY = top(-0.08) + 0.06;
  tg.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), M.chrome, 0, ringY, -0.06, 0.5));
  const clip = new THREE.Object3D(); clip.position.set(0, ringY + 0.02, -0.02); tg.add(clip);
  const cAt = [0, nA[1] + nd.y * 0.36, nA[2] + nd.z * 0.36];
  tg.add(mesh(strap(field, cAt, axis, 0.075, 0.02), harnessMat));
  const bot = loop(field, cAt, axis, 0).reduce((a, b) => (b.p.y < a.p.y ? b : a)).p;
  tg.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 20), M.gold, 0, bot.y - 0.07, bot.z - 0.03, 1.2));
  const chain = new THREE.Group();
  loop(field, [0, nA[1] + nd.y * 0.22, nA[2] + nd.z * 0.22 - 0.02], [0, 0.95, -0.55], 0, 34).forEach(({ p, dir }, i) => {
    const l = mesh(new THREE.TorusGeometry(0.036, 0.014, 6, 12), M.gold);
    l.position.copy(p).addScaledVector(dir, 0.028); l.lookAt(l.position.clone().add(dir)); l.rotateY(i % 2 ? 0.9 : -0.2);
    chain.add(l);
  });
  tg.add(chain);

  // Head
  const neck = new THREE.Group(); neck.position.set(0, 1.5 - PY, -1.12); body.add(neck);
  const head = new THREE.Group(); head.scale.setScalar(1.16); neck.add(head);
  head.add(mesh(sculpt([
    ell([0, 0.1, -0.1], [0.235, 0.2, 0.24], F),
    ell([0, 0.02, 0.05], [0.24, 0.22, 0.22], F),
    ...mirror(s => [
      ell([s * 0.15, 0.0, -0.16], [0.12, 0.13, 0.15], F),
      ell([s * 0.085, 0.165, -0.27], [0.07, 0.04, 0.05], L, { k: 0.05 }),
      ell([s * 0.06, -0.02, -0.42], [0.08, 0.085, 0.12], L),
    ]),
    ell([0, 0.03, -0.38], [0.11, 0.075, 0.19], L),
    cap([0, -0.12, -0.12], [0, -0.135, -0.43], 0.1, 0.07, L),
    ell([0, -0.085, -0.46], [0.135, 0.022, 0.2], '#000', { sub: true, k: 0.02 }),
    ...mirror(s => [ell([s * 0.1, 0.1, -0.35], [0.045, 0.04, 0.05], '#000', { sub: true, k: 0.04 })]),
  ], {
    res: 62, k: 0.07,
    disp: (x, y, z) => (y > 0.13 && z < -0.15 && Math.abs(x) < 0.07 ? 0.006 * S(x * 130) * Math.min(1, (y - 0.13) * 20) : 0),
    paint: (x, y, z, c) => {
      if (Math.abs(y + 0.085) < 0.026 && z < -0.24) c.set('#3a1414');
      if (y > 0.05 && z < -0.2 && Math.hypot(Math.abs(x) - 0.1, (y - 0.1) * 1.2) < 0.055) c.lerp(new THREE.Color('#1d0f08'), 0.75);
    },
  }), M.fur));
  const iris = phys('#c98a2c', { roughness: 0.1, clearcoat: 1 });
  for (const s of [1, -1]) {
    head.add(ball(0.037, iris, s * 0.098, 0.102, -0.312), ball(0.023, M.black, s * 0.102, 0.102, -0.332), ball(0.007, M.white, s * 0.094, 0.114, -0.353));
  }
  head.add(mesh(sculpt([
    ell([0, 0, 0], [0.055, 0.038, 0.04], '#1b1113'),
    ...mirror(s => [ell([s * 0.027, -0.006, -0.032], [0.014, 0.012, 0.014], '#000', { sub: true, k: 0.01 })]),
  ], { res: 26, k: 0.02 }), M.gloss, 0, 0.055, -0.565));
  const tongue = new THREE.Group(); tongue.position.set(0.04, -0.1, -0.42);
  tongue.add(mesh(sculpt([
    cap([0, 0, 0.1], [0.05, -0.02, -0.08], 0.05, 0.05, '#e8697d', { k: 0.05 }),
    cap([0.05, -0.02, -0.08], [0.09, -0.17, -0.06], 0.05, 0.045, '#ef7d8e'),
  ], { res: 26, k: 0.04 }), M.gloss)); tongue.scale.set(1, 1, 0.8); head.add(tongue);
  const mouth = new THREE.Group(); mouth.position.set(0, -0.1, -0.5); head.add(mouth); // carried toys hang here
  const shades = new THREE.Group();
  for (const s of [1, -1]) { const l = ball(0.085, M.glass, s * 0.1, 0.11, -0.36, 1, 0.75, 0.3); l.rotation.y = -s * 0.25; shades.add(l); }
  const bridge = ball(0.03, M.black, 0, 0.125, -0.38, 1.8, 0.4, 0.5); shades.add(bridge); head.add(shades);

  // Ears: her right one is a normal floppy ear, her left is puffy, bloated and wrinkled.
  const earR = new THREE.Group(); earR.position.set(0.15, 0.24, -0.02);
  earR.add(mesh(sculpt([
    cap([0, -0.02, 0], [0.085, 0.045, -0.01], 0.05, 0.045, F),
    ell([0.15, -0.045, -0.035], [0.028, 0.125, 0.085], D, { rot: [0.25, 0, 0.42] }),
  ], { res: 34, k: 0.06 }), M.fur));
  const earL = new THREE.Group(); earL.position.set(-0.15, 0.24, -0.02);
  const wr = (x, y, z) => S(y * 88 + S(z * 46) * 1.9 + x * 30);
  earL.add(mesh(sculpt([
    cap([0, -0.02, 0], [-0.08, 0.05, -0.01], 0.06, 0.07, F),
    ell([-0.15, -0.1, -0.035], [0.082, 0.17, 0.115], F, { rot: [0.2, 0, -0.22] }),
    ell([-0.185, -0.19, -0.06], [0.065, 0.075, 0.075], '#8d5040'),
    ell([-0.115, 0.02, 0.01], [0.065, 0.06, 0.07], F),
  ], {
    res: 52, k: 0.05,
    disp: (x, y, z) => 0.011 * Math.max(0, wr(x, y, z)) + 0.005 * S(x * 70 + z * 90),
    paint: (x, y, z, c) => { c.lerp(new THREE.Color('#a3604f'), 0.25); c.multiplyScalar(1 - 0.4 * Math.max(0, wr(x, y, z))); },
  }), M.fur));
  head.add(earR, earL);

  // Tail
  const tail = new THREE.Group(); tail.position.set(0, 1.02 - PY, 0.68);
  tail.add(mesh(sculpt([cap([0, 0, -0.04], [0, 0.05, 0.22], 0.065, 0.042, F), cap([0, 0.05, 0.22], [0, 0.2, 0.46], 0.042, 0.014, D)], { res: 30, k: 0.04 }), M.fur)); body.add(tail);

  // Legs
  const leg = (x, y, z, front) => {
    const up = new THREE.Group(), lo = new THREE.Group(); up.position.set(x, y - PY, z);
    up.add(mesh(sculpt([cap([0, 0.05, 0], [0, -0.36, front ? 0.03 : 0.06], front ? 0.13 : 0.15, 0.075, F)], { res: 26 }), M.fur));
    lo.position.set(0, -0.36, front ? 0.03 : 0.06);
    lo.add(mesh(sculpt([
      cap([0, 0.01, 0], [0, -0.34, -0.02], 0.075, 0.056, F),
      ell([0, -0.38, -0.06], [0.085, 0.056, 0.115], D),
      ...mirror(s => [ell([s * 0.035, -0.385, -0.145], [0.03, 0.036, 0.04], D, { k: 0.02 })]),
    ], { res: 34, k: 0.05 }), M.fur));
    up.add(lo); body.add(up); return { up, lo };
  };
  const legs = [leg(0.2, 0.8, -0.42, true), leg(-0.2, 0.8, -0.42, true), leg(0.18, 0.8, 0.5, false), leg(-0.18, 0.8, 0.5, false)];

  const st = { slide: 0, air: 0, sit: 0, yaw: 0, t: 0 };
  return {
    root, clip, head, mouth,
    carry(id) { mouth.children.forEach(c => { c.visible = c.name === id; }); tongue.visible = !id || id === 'none'; },
    outfit(o) { harnessMat.color.set(o.harness); shades.visible = !!o.shades; chain.visible = !!o.chain; },
    update(dt, { speed = 0, sliding = false, air = false, vy = 0, turn = 0, sit = false }) {
      st.t += dt * (speed > 0.5 ? 4 + speed * 0.62 : 2.2);
      st.slide = damp(st.slide, sliding ? 1 : 0, 22, dt);
      st.air = damp(st.air, air ? 1 : 0, 16, dt);
      st.sit = damp(st.sit, sit ? 1 : 0, 6, dt);
      st.yaw = damp(st.yaw, turn, 14, dt);
      const t = st.t, run = Math.min(1, speed / 6) * (1 - st.air) * (1 - st.slide), idle = 1 - Math.min(1, speed / 2);
      body.position.y = PY + run * Math.abs(S(t)) * 0.1 - st.slide * 0.47 - st.sit * 0.16 + idle * S(t * 1.3) * 0.006;
      body.rotation.x = run * S(t * 1 + 0.6) * 0.1 + st.air * THREE.MathUtils.clamp(vy * 0.05, -0.32, 0.4) + st.sit * 0.42;
      body.rotation.y = -st.yaw * 0.35; body.rotation.z = -st.yaw * 0.16;
      legs.forEach(({ up, lo }, i) => {
        const front = i < 2, ph = t + (front ? 0 : 2.1) + (i % 2) * 0.35, sw = S(ph);
        let u = run * sw * 1.05, l = run * (front ? -1 : 1) * Math.max(0, Math.cos(ph)) * -1.1;
        u += st.air * (front ? 0.95 : -1.0) + st.slide * (front ? 1.42 : -1.4) + st.sit * (front ? -0.42 : 1.15);
        l += st.air * (front ? -0.5 : -0.3) + st.slide * 0.05 + st.sit * (front ? 0 : -1.75);
        up.rotation.x = u; lo.rotation.x = l; up.rotation.z = st.slide * (i % 2 ? -0.25 : 0.25);
      });
      neck.rotation.x = run * S(t + 2) * 0.09 - st.slide * 0.1 - st.sit * 0.38; neck.rotation.y = -st.yaw * 0.25 + idle * S(t * 0.35) * 0.25;
      const flap = run * S(t * 2) * 0.3 + st.air * 0.7;
      earR.rotation.z = 0.12 + flap; earL.rotation.z = -0.05 - flap * 0.55 + S(t * 4) * 0.03 * run;
      earR.rotation.x = run * 0.2; tongue.rotation.z = S(t * 2) * 0.25 * run; tongue.rotation.x = -run * 0.35 + S(t * 3) * 0.06;
      tail.rotation.y = S(t * (speed > 0.5 ? 1.7 : 4)) * 0.5; tail.rotation.x = -0.1 - st.air * 0.4;
    },
  };
}
