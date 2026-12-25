// The popsicle twins: two red pops stuck together, Bug's biggest fans.
import * as THREE from 'three';
import { cap, mirror, sculpt } from './sculpt.js';
import { M, mesh, ball, group, phys, std, furBump } from './materials.js';

export function makeTwins(talking) {
  const plush = phys('#fff', { vertexColors: true, roughness: 0.85, bumpMap: furBump, bumpScale: 1.2, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ff8a80') });
  const stitch = (x, y) => (y < -0.3 ? Math.exp(-(((Math.abs(x) - 0.23) / 0.016) ** 2)) + Math.exp(-(((Math.abs(x) - 0.47) / 0.016) ** 2)) : 0) * Math.min(1, (-0.3 - y) * 9);
  const pops = mesh(sculpt([
    cap([-0.335, -0.56, 0], [-0.325, 0.46, 0], 0.37, 0.345, '#e3131f', { k: 0.03 }),
    cap([0.335, -0.56, 0], [0.325, 0.5, 0], 0.37, 0.345, '#e3131f', { k: 0.03 }),
  ], {
    res: 78, k: 0.03, disp: (x, y) => 0.035 * stitch(x, y),
    paint: (x, y, z, c) => c.multiplyScalar((1 - 0.4 * stitch(x, y)) * (1 - 0.45 * Math.exp(-((x / 0.022) ** 2)))),
  }), plush);
  pops.scale.z = 0.64;
  const sticks = mesh(sculpt(mirror(s => [cap([s * 0.31, -0.85, 0], [s * 0.31, -1.2, 0.02], 0.115, 0.14, '#efe2a4')]), {
    res: 80, paint: (x, y, z, c) => { const u = Math.abs(x) - 0.31; if (Math.sin((y * 1.0 + u * u * 16) * 78) > 0.66) c.set('#a99a2e'); },
  }), M.clay);
  const g = group(pops, sticks), line = std('#1c0a0c'), pink = std('#ff8f9c');
  for (const s of [1, -1]) {
    const f = new THREE.Group(); f.position.set(s * 0.335, 0.3, 0.2);
    for (const e of [1, -1]) f.add(ball(0.042, M.black, e * 0.135, 0.06, 0.006, 0.82, 1.2, 0.6), ball(0.013, M.white, e * 0.135 + 0.012, 0.085, 0.032));
    if (talking) f.add(ball(0.075, line, 0, -0.035, 0.012, 1, 0.95, 0.4), ball(0.045, pink, 0, -0.066, 0.03, 1, 0.6, 0.45));
    else f.add(mesh(new THREE.TorusGeometry(0.07, 0.011, 8, 20, Math.PI * 0.8), line, 0, 0.02, 0.028, 0, 0, Math.PI * 1.1));
    g.add(f);
  }
  return g;
}
