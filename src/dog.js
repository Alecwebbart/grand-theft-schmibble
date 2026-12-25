// Ms. Bella Squirrel: a big brown pitbull. Faces -Z. Neck like a stack of inner tubes.
import * as THREE from 'three';
import { ell, cap, ring, mirror, sculpt, loop, strap, front } from './sculpt.js';
import { M, mesh, ball, group, std, phys, canvas } from './materials.js';
import { LOOKS } from './config.js';

const F = LOOKS.fur, D = LOOKS.furDark, W = LOOKS.furWhite, L = F;
const white = new THREE.Color(W), pink = new THREE.Color('#dd9c98'), dark = new THREE.Color('#2a1d1c'), frost = new THREE.Color('#a3948a');
const step = THREE.MathUtils.smoothstep;
// Ragged edges, so markings look like fur and not paint.
const rag = (x, y, z) => 0.5 * Math.sin(x * 61 + y * 37) + 0.3 * Math.sin(y * 97 - z * 71) + 0.2 * Math.sin(x * 151 + z * 133);
const damp = THREE.MathUtils.damp, S = Math.sin;

export function makeDog() {
  const root = new THREE.Group(), body = new THREE.Group(), PY = 0.86;
  body.position.y = PY; root.add(body);

  // Torso and neck are one continuous sculpt, in root space.
  const nA = [0, 0.98, -0.5], nB = [0, 1.32, -0.98];
  const nd = new THREE.Vector3(0, nB[1] - nA[1], nB[2] - nA[2]).normalize();
  // Three rolls of neck fat, tapering up into the head: [distance along the neck, ring radius, thickness]
  const along = (t) => [0, nA[1] + nd.y * t, nA[2] + nd.z * t], rolls = [[0.2, 0.42, 0.108], [0.4, 0.39, 0.106], [0.59, 0.335, 0.1]], creases = [0.09, 0.301, 0.497];
  const torso = sculpt([
    ell([0, 0.86, -0.36], [0.34, 0.37, 0.42], F),
    ell([0, 0.9, 0.08], [0.27, 0.26, 0.5], F),
    ell([0, 0.92, 0.46], [0.27, 0.27, 0.27], F),
    ...mirror(s => [
      ell([s * 0.22, 0.84, -0.42], [0.16, 0.27, 0.2], F),
      ell([s * 0.17, 0.82, 0.5], [0.15, 0.24, 0.2], F),
    ]),
    ell([0, 0.68, -0.52], [0.2, 0.18, 0.18], L),
    cap(nA, nB, 0.37, 0.3, F, { k: 0.16 }),
    ell([0, 1.0, -0.88], [0.3, 0.2, 0.22], F),      // dewlap
    ell([0, 1.36, -0.72], [0.27, 0.17, 0.24], F),   // scruff
    ...rolls.map(([t, R, w]) => ring(along(t), nd.toArray(), R, w, F, { k: 0.018 })),
  ], {
    res: 110, k: 0.13,
    paint: (x, y, z, c, nx, ny, nz) => {
      c.multiplyScalar(1 + (y - 0.9) * -0.2 + rag(x * 0.4, y * 0.4, z * 0.4) * 0.05);
      // White throat running down into a pointed bib, and a pale tummy
      const w = y > 1 ? 0.2 + (y - 1) * 0.35 : 0.2 * Math.max(0, (y - 0.52) / 0.48) ** 0.7, facing = -nz * 0.62 - ny * 0.62;
      const bib = step(facing, 0.18, 0.34) * step(w + rag(x * 1.7, y * 1.7, z * 1.7) * 0.009 - Math.abs(x), -0.012, 0.016) * (z < -0.42 ? 1 : 0);
      const tum = step(-ny, 0.72, 0.86) * step(0.13 + rag(x, y, z) * 0.02 - Math.abs(x), -0.01, 0.02) * (z > -0.45 && z < 0.4 ? 1 : 0);
      c.lerp(white, Math.max(bib, tum));
      const t = (y - nA[1]) * nd.y + (z - nA[2]) * nd.z;
      for (const q of creases) c.multiplyScalar(1 - 0.42 * Math.exp(-(((t - q) / 0.02) ** 2)));
    },
  });
  const field = torso.userData.field;
  const tg = group(mesh(torso, M.fur)); tg.position.y = -PY; body.add(tg);

  // Harness, collar, chain
  const harnessMat = phys('#c39a68', { roughness: 0.55, sheen: 0.5 }), collarMat = harnessMat.clone();
  const axis = nd.toArray();
  tg.add(
    mesh(strap(field, [0, 0.88, -0.1], [0, 0, 1], 0.1, 0.02), harnessMat),
    mesh(strap(field, [0, nA[1] - nd.y * 0.01, nA[2] - nd.z * 0.01], axis, 0.09, 0.02), harnessMat),
  );
  // White ribbed tank top: a second skin just over her fur, cut away at the neck, legs and tail. uv.y carries the distance to the cut edge.
  const tankGeo = torso.clone(), tp = tankGeo.attributes.position, tn = tankGeo.attributes.normal, uv = new Float32Array(tp.count * 2);
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), t = (y - nA[1]) * nd.y + (z - nA[2]) * nd.z;
    const edge = Math.min(0.1 - t, 0.44 - z, Math.hypot(Math.abs(x) - 0.27, y - 0.66, z + 0.42) - 0.17);
    uv[i * 2] = Math.abs(Math.atan2(x, y - 0.88)) * 5; uv[i * 2 + 1] = THREE.MathUtils.clamp(0.5 + edge * 2, 0.01, 0.99);
    tp.setXYZ(i, x + tn.getX(i) * 0.012, y + tn.getY(i) * 0.012, z + tn.getZ(i) * 0.012);
  }
  tankGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const rib = canvas(32, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#c9cac6'); q.addColorStop(0.5, '#ffffff'); q.addColorStop(1, '#c9cac6'); g.fillStyle = q; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f4f4f0'; g.fillRect(0, h / 2 - 14, w, 14); });
  rib.wrapT = THREE.ClampToEdgeWrapping; rib.colorSpace = THREE.SRGBColorSpace;
  const tank = mesh(tankGeo, std('#f4f4f0', { map: rib, alphaTest: 0.5, roughness: 0.85 })); tg.add(tank);
  const top = (z) => { let y = 1.8; while (field(0, y, z) > 0.004) y -= 0.006; return y; };
  const handle = new THREE.CatmullRomCurve3([[-0.25, 0.015], [-0.18, 0.04], [-0.08, 0.04]].map(([z, u]) => new THREE.Vector3(0, top(z) + u, z)));
  const hm = mesh(new THREE.TubeGeometry(handle, 12, 0.035, 8), harnessMat); hm.scale.x = 1.7; tg.add(hm);
  const ringY = top(-0.08) + 0.06;
  tg.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), M.chrome, 0, ringY, -0.06, 0.5));
  const clip = new THREE.Object3D(); clip.position.set(0, ringY + 0.02, -0.02); tg.add(clip);
  const cAt = along(rolls[0][0]);
  tg.add(mesh(strap(field, cAt, axis, 0.075, 0.02), collarMat));
  // Polka dots, in two staggered rows around the collar
  const dots = new THREE.Group(), dotMat = phys('#ffd92e', { roughness: 0.5 }); tg.add(dots);
  for (const row of [0, 1]) loop(field, cAt, axis, row ? 0.017 : -0.017, 52).forEach(({ p, dir }, i) => {
    if (i % 2 !== row) return;
    const d = ball(0.0145, dotMat, 0, 0, 0, 1, 1, 0.35); d.position.copy(p).addScaledVector(dir, 0.02); d.lookAt(d.position.clone().add(dir)); d.castShadow = false; dots.add(d);
  });
  const bot = loop(field, cAt, axis, 0).reduce((a, b) => (b.p.y < a.p.y ? b : a)).p;
  const tag = new THREE.Group(); tag.position.set(0, bot.y - 0.075, bot.z - 0.035); tag.rotation.x = 0.35;
  const heart = [ball(0.016, phys('#e0708c'), 0.012, 0.008, -0.008, 1, 1, 0.4), ball(0.016, phys('#e0708c'), -0.012, 0.008, -0.008, 1, 1, 0.4), ball(0.016, phys('#e0708c'), 0, -0.01, -0.008, 0.9, 1.2, 0.4)];
  tag.add(mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 24), phys('#f1e6cf', { clearcoat: 1 }), 0, 0, 0, Math.PI / 2), mesh(new THREE.TorusGeometry(0.056, 0.006, 6, 24), M.chrome), mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 14), M.chrome, 0, 0.072, 0), ...heart); tg.add(tag);
  const chain = new THREE.Group();
  loop(field, along(rolls[1][0]), axis, 0, 50).forEach(({ p, dir }, i) => {
    const l = mesh(new THREE.TorusGeometry(0.036, 0.014, 6, 12), M.gold);
    l.position.copy(p).addScaledVector(dir, 0.028); l.lookAt(l.position.clone().add(dir)); l.rotateY(i % 2 ? 0.9 : -0.2);
    chain.add(l);
  });
  tg.add(chain);

  // Head
  const neck = new THREE.Group(); neck.position.set(0, 1.5 - PY, -1.12); body.add(neck);
  const head = new THREE.Group(); head.scale.setScalar(1.16); neck.add(head);
  const skull = sculpt([
    ell([0, 0.08, -0.07], [0.255, 0.185, 0.24], F),                                   // broad, flat, blocky
    ell([0, 0.0, 0.07], [0.25, 0.22, 0.2], F),
    ...mirror(s => [
      ell([s * 0.105, 0.17, -0.09], [0.135, 0.095, 0.165], F),                         // twin domes with a furrow between
      ell([s * 0.18, -0.03, -0.1], [0.115, 0.14, 0.15], F),                            // big jaw muscles
      cap([s * 0.07, 0.236, -0.205], [s * 0.2, 0.155, -0.175], 0.032, 0.022, F, { k: 0.05 }), // worried brows, high in the middle
      ell([s * 0.082, -0.045, -0.4], [0.088, 0.112, 0.14], F),                         // droopy flews
      ell([s * 0.142, -0.105, -0.37], [0.042, 0.105, 0.095], F, { rot: [0.25, 0, s * 0.12], k: 0.05 }), // jowls hanging past the lower jaw
    ]),
    ell([0, 0.035, -0.37], [0.118, 0.085, 0.2], F),
    ell([0, 0.0, -0.485], [0.118, 0.08, 0.075], F),
    cap([0, -0.12, -0.1], [0, -0.148, -0.44], 0.1, 0.082, F),
    ell([0, -0.102, -0.55], [0.088, 0.02, 0.11], '#000', { sub: true, k: 0.02 }),
    ...mirror(s => [ell([s * 0.134, 0.1, -0.32], [0.062, 0.056, 0.06], '#000', { sub: true, k: 0.05 })]),
  ], {
    res: 84, k: 0.065,
    disp: (x, y, z) => (y > 0.12 && z < 0.05 ? 0.013 * Math.exp(-((x / 0.022) ** 2)) * Math.min(1, (y - 0.12) * 14) : 0),
    paint: (x, y, z, c) => {
      const ax = Math.abs(x), n = rag(x, y, z);
      c.multiplyScalar(1 + n * 0.09);
      c.lerp(frost, 0.45 * Math.exp(-(((ax - 0.12) / 0.05) ** 2) - (((y - 0.262 + ax * 0.55) / 0.02) ** 2)) * (z < -0.15 ? 1 : 0) * (0.7 + n * 0.5)); // greying brows
      c.lerp(frost, 0.35 * step(-z, 0.2, 0.32) * step(-y, -0.02, 0.06) * (0.6 + n * 0.6));
      // Blaze: a thin stripe between the eyes that opens out over the whole muzzle
      const g = step(-z, 0.25, 0.4), w = 0.013 + g * g * 0.17, on = step(-z, 0.2 + n * 0.02, 0.27);
      const blaze = y > -0.02 || z < -0.33 ? on * step(w + n * 0.012 - ax, -0.007, 0.009) : 0;
      const chin = y < -0.1 ? step(-z, 0.02, 0.12) * step(0.15 + n * 0.02 - ax, -0.01, 0.02) : 0, wh = Math.max(blaze, chin);
      c.lerp(white, wh);
      if (z < -0.4) { // pink skin beside the nose, and freckles on the lips
        c.lerp(pink, wh * 0.85 * step(n + (x > 0 ? 0.35 : 0.1), 0.05, 0.4) * Math.exp(-(((ax - 0.085) / 0.04) ** 2) - (((y + 0.005) / 0.055) ** 2)));
        if (Math.sin(x * 190 + y * 60) * Math.sin(y * 210 - z * 90) > 0.8 && y < 0) c.lerp(dark, 0.4);
      }
      c.lerp(dark, 0.95 * step(-z, 0.3, 0.36) * step(0.021 - Math.abs(y + 0.108 + (ax > 0.09 ? (ax - 0.09) * 0.35 : 0) + 0.075 * step(ax, 0.115, 0.14)), 0, 0.007)); // dark lips
      const e = Math.hypot(ax - 0.134, (y - 0.1) * 1.1); if (z < -0.15) c.lerp(dark, 0.3 * (1 - step(e, 0.06, 0.09)));
    },
  });
  head.add(mesh(skull, M.fur));
  const face = skull.userData.field;
  const rimMat = std('#4a302a', { roughness: 0.6 }), eyeball = phys('#5a2f17', { roughness: 0.05, clearcoat: 1 }), sclera = phys('#e9cdc0', { roughness: 0.25, clearcoat: 1 }), lidMat = std(F, { roughness: 0.8 });
  for (const s of [1, -1]) { // dark, soulful, slightly worried
    const e = new THREE.Group(); e.position.set(s * 0.134, 0.103, front(face, s * 0.134, 0.103) + 0.022); e.rotation.y = -s * 0.38; e.scale.setScalar(1.55);
    e.add(ball(0.045, sclera, 0, -0.002, 0.003), ball(0.04, eyeball, -s * 0.004, 0.0045, -0.0085), ball(0.0265, M.black, -s * 0.005, 0.006, -0.0245), ball(0.0095, M.white, -s * 0.002, 0.0165, -0.0475, 1.15, 1.15, 0.5), ball(0.0055, M.white, -s * 0.016, -0.007, -0.046, 1, 1, 0.6));
    const lid = mesh(new THREE.SphereGeometry(0.0505, 22, 10, 0, Math.PI * 2, 0, 1.06), lidMat, 0, 0, 0.004, -0.3, 0, s * -0.5); lid.add(mesh(new THREE.TorusGeometry(0.0441, 0.0032, 6, 30), rimMat, 0, 0.0247, 0, Math.PI / 2)); // outer corners droop
    const low = mesh(new THREE.SphereGeometry(0.0485, 22, 8, 0, Math.PI * 2, Math.PI - 0.7, 0.7), rimMat, 0, 0, 0.004, 0.12, 0, s * -0.2); e.add(lid, low); head.add(e);
  }
  // That magnificent nose
  const nz = front(face, 0, 0.045);
  head.add(mesh(sculpt([
    ell([0, 0.012, 0], [0.088, 0.05, 0.055], LOOKS.nose), ell([0, -0.024, 0.004], [0.052, 0.045, 0.045], LOOKS.nose),
    ...mirror(s => [ell([s * 0.05, -0.002, -0.004], [0.04, 0.038, 0.046], LOOKS.nose), ell([s * 0.041, -0.008, -0.052], [0.018, 0.015, 0.03], '#000', { sub: true, k: 0.012 }), ell([s * 0.074, -0.018, -0.03], [0.016, 0.006, 0.03], '#000', { sub: true, k: 0.01 })]),
  ], { res: 46, k: 0.03, disp: (x, y) => (y < 0.012 ? 0.006 * Math.exp(-((x / 0.005) ** 2)) : 0), paint: (x, y, z, c) => { if (Math.hypot(Math.abs(x) - 0.043, y + 0.008) < 0.0175) c.set('#050303'); } }), phys('#fff', { vertexColors: true, roughness: 0.5, clearcoat: 0.18, bumpMap: M.concrete.bumpMap, bumpScale: 0.5 }), 0, 0.05, nz + 0.012));
  // A mighty underbite: the lower jaw is its own shelf, jutting out past the lip with every bottom tooth on show
  const gum = new THREE.Color('#5a2f33');
  head.add(mesh(sculpt([
    ell([0, -0.17, -0.455], [0.142, 0.062, 0.175], W), ell([0, -0.192, -0.55], [0.1, 0.056, 0.082], W),
    cap([0, -0.16, -0.12], [0, -0.17, -0.36], 0.1, 0.1, W),
    ell([0, -0.098, -0.49], [0.106, 0.034, 0.122], '#000', { sub: true, k: 0.02 }),
  ], {
    res: 56, k: 0.05,
    paint: (x, y, z, c, nx, ny) => {
      const n = rag(x, y, z); c.lerp(new THREE.Color(F), 1 - step(-z + n * 0.02, 0.2, 0.3));
      if (y < -0.13 && Math.sin(x * 190 + y * 60) * Math.sin(y * 210 - z * 90) > 0.8) c.lerp(dark, 0.4);
      c.lerp(gum, step(ny, 0.45, 0.75) * step(-z, 0.3, 0.36) * step(y, -0.15, -0.13)); // dark lip and gum
    },
  }), M.fur));
  const enamel = phys('#f6ecd8', { roughness: 0.25, clearcoat: 0.8 });
  const block = new THREE.SphereGeometry(1, 18, 14), bp = block.attributes.position; // squared-off peg for the flat teeth
  for (let i = 0; i < bp.count; i++) { const q = (v, e) => Math.sign(v) * Math.abs(v) ** e; bp.setXYZ(i, q(bp.getX(i), 0.62), q(bp.getY(i), 0.6), q(bp.getZ(i), 0.8)); }
  block.computeVertexNormals();
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) / 3.5, a = u * 1.12, fang = i === 1 || i === 6, h = fang ? 0.042 : 0.026 - Math.abs(u) * 0.004;
    const t = ball(1, enamel, Math.sin(a) * 0.12, -0.139 + h * 0.6, -0.462 - Math.cos(a) * 0.142, fang ? 0.0155 : 0.0148, h, 0.012); if (!fang) t.geometry = block; t.rotation.set(0.12, -a, fang ? -Math.sign(u) * 0.12 : (i % 3 - 1) * 0.07); head.add(t);
  }
  const tongue = new THREE.Group(); tongue.position.set(0.082, -0.112, -0.452); tongue.rotation.y = -0.95; tongue.scale.set(1, 1, 0.8); // lolls out the side, clear of the teeth
  tongue.add(mesh(sculpt([
    ell([0, 0, 0.02], [0.05, 0.02, 0.12], '#d9717c'), ell([0.012, -0.075, -0.1], [0.056, 0.1, 0.022], '#e88b93', { rot: [-0.12, 0, 0.1] }), ell([0.018, -0.15, -0.105], [0.05, 0.055, 0.021], '#ec979d'),
  ], { res: 40, k: 0.045, disp: (x, y, z) => 0.007 * Math.exp(-(((x - 0.008 + y * 0.06) / 0.008) ** 2)) * (z < -0.06 ? 1 : 0) }), M.gloss)); head.add(tongue);
  const mouth = new THREE.Group(); mouth.position.set(0, -0.085, -0.56); head.add(mouth); // carried toys hang here
  const shades = new THREE.Group();
  for (const s of [1, -1]) { const l = ball(0.085, M.glass, s * 0.13, 0.105, -0.37, 1.08, 0.86, 0.34); l.rotation.y = -s * 0.25; shades.add(l); }
  const bridge = ball(0.03, M.black, 0, 0.125, -0.395, 2.2, 0.4, 0.5); shades.add(bridge); head.add(shades);

  // Ears: her right one is a normal floppy ear, her left is puffy, bloated and wrinkled.
  const earR = new THREE.Group(); earR.position.set(0.205, 0.19, 0.0);
  earR.add(mesh(sculpt([
    cap([-0.02, -0.02, 0.01], [0.06, 0.03, 0.0], 0.055, 0.04, D),
    ell([0.095, -0.03, -0.02], [0.03, 0.085, 0.095], D, { rot: [0.35, 0, 0.5] }), ell([0.115, -0.11, -0.055], [0.022, 0.075, 0.055], D, { rot: [0.45, 0, 0.15] }),
  ], { res: 40, k: 0.05 }), M.fur));
  const earL = new THREE.Group(); earL.position.set(-0.19, 0.19, 0.0);
  const wr = (x, y, z) => S(y * 88 + S(z * 46) * 1.9 + x * 30);
  earL.add(mesh(sculpt([
    cap([0.01, -0.02, 0], [-0.06, 0.03, -0.01], 0.06, 0.06, D),
    ell([-0.115, -0.085, -0.035], [0.078, 0.145, 0.11], D, { rot: [0.3, 0, -0.2] }),
    ell([-0.145, -0.17, -0.07], [0.06, 0.07, 0.07], D),
    ell([-0.09, 0.02, 0.01], [0.06, 0.055, 0.07], D),
  ], {
    res: 52, k: 0.05,
    disp: (x, y, z) => 0.011 * Math.max(0, wr(x, y, z)) + 0.005 * S(x * 70 + z * 90),
    paint: (x, y, z, c) => { c.lerp(new THREE.Color('#8a5a52'), 0.22 * step(-z, 0.02, 0.1)); c.multiplyScalar(1.15 - 0.45 * Math.max(0, wr(x, y, z))); },
  }), M.fur));
  head.add(earR, earL);

  // Tail
  const tail = new THREE.Group(); tail.position.set(0, 1.02 - PY, 0.68);
  tail.add(mesh(sculpt([cap([0, 0, -0.04], [0, 0.05, 0.22], 0.065, 0.042, F), cap([0, 0.05, 0.22], [0, 0.2, 0.46], 0.042, 0.014, D)], { res: 30, k: 0.04 }), M.fur)); body.add(tail);

  // Legs
  const leg = (x, y, z, fore) => {
    const up = new THREE.Group(), lo = new THREE.Group(); up.position.set(x, y - PY, z);
    up.add(mesh(sculpt([cap([0, 0.05, 0], [0, -0.36, fore ? 0.03 : 0.06], fore ? 0.13 : 0.15, 0.075, F)], { res: 26 }), M.fur));
    lo.position.set(0, -0.36, fore ? 0.03 : 0.06);
    lo.add(mesh(sculpt([
      cap([0, 0.01, 0], [0, -0.34, -0.02], 0.075, 0.056, F),
      ell([0, -0.38, -0.06], [0.085, 0.056, 0.115], D),
      ...mirror(s => [ell([s * 0.035, -0.385, -0.145], [0.03, 0.036, 0.04], D, { k: 0.02 })]),
    ], { res: 44, k: 0.05, paint: (X, Y, Z, c) => { // white socks, pink toe tips
      const n = rag(X + x, Y, Z); c.lerp(white, step(-Y, (fore ? 0.26 : 0.3) + n * 0.025, (fore ? 0.28 : 0.32) + n * 0.025)); if (Z < -0.14 && Y < -0.38) c.lerp(pink, 0.5);
    } }), M.fur));
    for (const s of [-1, 0, 1]) lo.add(ball(0.011, M.black, s * 0.036, -0.4, -0.178 + Math.abs(s) * 0.012, 0.8, 0.8, 1.5));
    up.add(lo); body.add(up); return { up, lo };
  };
  const legs = [leg(0.2, 0.8, -0.42, true), leg(-0.2, 0.8, -0.42, true), leg(0.18, 0.8, 0.5, false), leg(-0.18, 0.8, 0.5, false)];

  const st = { slide: 0, air: 0, sit: 0, yaw: 0, t: 0 };
  return {
    root, clip, head, mouth,
    carry(id) { mouth.children.forEach(c => { c.visible = c.name === id; }); tongue.visible = !id || id === 'none'; },
    outfit(o) { harnessMat.color.set(o.harness); collarMat.color.set(o.collar || o.harness); dots.visible = !!o.spots; if (o.spots) dotMat.color.set(o.spots); shades.visible = !!o.shades; chain.visible = !!o.chain; tank.visible = !!o.tank; },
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
