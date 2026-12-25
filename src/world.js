// The street, the sky, the light, and the endless recycling of it all.
import * as THREE from 'three';
import { M, canvas, speckle, mesh, std } from './materials.js';
import { makeScenery, pick } from './props.js';
import { makeWreck } from './crime.js';
import { isChristmas, makeKits, makeSnowfall, road, snowy } from './christmas.js';

export const THEMES = {
  day: {
    sky: [[0, '#1583d8'], [0.32, '#4bb4ee'], [0.44, '#a9def3'], [0.5, '#ffe3cf']], fog: '#f3dccd', near: 45, far: 165, cloud: '#ffffff', cloud2: '#ffc4d2',
    sun: '#ffe2b0', sunI: 3.6, sunPos: [-7, 13, 5], disc: ['#fffbe0', 0.2, 0.3], hemi: ['#bfe6ff', '#e8b98f', 0.75], env: 0.55, glow: 0.05, win: 0, exp: 0.98, city: '#a7c9d8',
  },
  sunset: {
    sky: [[0, '#3b2a78'], [0.2, '#a1408f'], [0.36, '#ff5f8f'], [0.45, '#ff9a62'], [0.5, '#ffd27a']], fog: '#ff9f80', near: 35, far: 150, cloud: '#ff8fb0', cloud2: '#ffcf8a',
    sun: '#ffc38f', sunI: 4.0, sunPos: [-9, 9, 5], disc: ['#fff2b8', 0.225, 0.43], hemi: ['#ffd0dc', '#c98aa0', 1.5], env: 0.75, glow: 1.4, win: 0.7, exp: 1.0, city: '#8a3f78',
  },
  night: {
    sky: [[0, '#0b0a2a'], [0.25, '#1d1657'], [0.42, '#5a2a8c'], [0.5, '#d1458f']], fog: '#4a2470', near: 25, far: 135, cloud: '#46307f', cloud2: '#8a3f95',
    sun: '#b9c2ff', sunI: 2.7, sunPos: [-6, 12, 5], disc: ['#f3f5ff', 0.28, 0.4], hemi: ['#a99dff', '#ff7fb8', 2.0], env: 0.9, glow: 3.2, win: 2.2, exp: 1.15, city: '#1a1040',
  },
};

function skyTexture(T, night) {
  const t = canvas(4096, 2048, (g, w, h) => {
    g.scale(2, 2); w /= 2; h /= 2;
    const q = g.createLinearGradient(0, 0, 0, h); T.sky.forEach(([a, c]) => q.addColorStop(a, c)); q.addColorStop(0.503, T.fog); q.addColorStop(1, T.fog);
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    if (night) for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; const s = Math.random() * 2.2; g.fillRect(Math.random() * w, Math.random() * h * 0.42, s, s); }
    const [c, u, v] = T.disc, X = u * w, Y = v * h, r = night ? 11 : 15;
    const s = g.createRadialGradient(X, Y, r * 0.5, X, Y, r * 13); s.addColorStop(0, c); s.addColorStop(0.12, c + '88'); s.addColorStop(1, c + '00'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = c; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill();
    for (let i = 0; i < 34; i++) { // tall stacked tropical clouds
      const x = (i * 0.618 % 1) * w, y = h * (0.31 + 0.15 * ((i * 0.37) % 1)), S = 24 + 46 * ((i * 0.73) % 1) * (0.5 - y / h) * 5;
      for (let j = 0; j < 26; j++) {
        const a = Math.random() * 6.3, px = x + Math.cos(a) * S * 2.4 * Math.random(), py = y - Math.abs(Math.sin(a)) * S * 1.1 * Math.random(), R = S * (0.3 + Math.random() * 0.45);
        const k = g.createRadialGradient(px, py - R * 0.2, 0, px, py, R); k.addColorStop(0, (j % 3 ? T.cloud : T.cloud2) + '66'); k.addColorStop(1, T.cloud + '00'); g.fillStyle = k; g.fillRect(px - R, py - R, R * 2, R * 2);
      }
    }
    for (let layer = 0; layer < 2; layer++) for (let x = 0; x < w;) { // skyline
      const bw = 4 + Math.random() * 9, near = Math.exp(-(((x / w - 0.25) / 0.09) ** 2)), bh = 4 + Math.random() * 9 + near * (8 + Math.random() * 34) * (layer ? 0.7 : 1);
      g.globalAlpha = layer ? 0.8 : 0.5; g.fillStyle = T.city; g.fillRect(x, h * 0.503 - bh, bw, bh); if (Math.random() < 0.3) g.fillRect(x + bw / 2 - 1, h * 0.503 - bh - 5, 1, 5);
      if (T.win) { g.globalAlpha = Math.min(1, T.win * 0.6); for (let i = 0; i < bh * bw / 14; i++) { g.fillStyle = pick(['#ffd98a', '#ff9ad0', '#8ff3ef']); g.fillRect(x + 1 + Math.random() * Math.max(0, bw - 3.5), h * 0.503 - Math.random() * bh, 0.8, 0.8); } }
      g.globalAlpha = 1; x += bw + Math.random() * 3;
    }
  }, false);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const rgb = (t) => { t.colorSpace = THREE.SRGBColorSpace; return t; };
export function createWorld(scene, renderer) {
  const pm = new THREE.PMREMGenerator(renderer), cache = {};
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 22, bottom: -16, near: 1, far: 70 });
  sun.target.position.set(0, 0, -7); scene.add(sun, sun.target, hemi); scene.fog = new THREE.Fog('#fff', 40, 160);

  // Ground strips scroll by texture offset; `m` = metres per texture repeat.
  const strips = [], LEN = 260;
  const strip = (w, x, y, m, tex, o = {}) => {
    const mat = std('#fff', { map: tex, roughness: o.r ?? 0.92 }); if (o.snow) snowy(mat, 'ground', o.snow);
    tex.repeat.set(o.rx ?? w / m, LEN / m);
    const p = mesh(new THREE.PlaneGeometry(w, LEN), mat, x, y, -LEN / 2 + 45, -Math.PI / 2); p.castShadow = false; scene.add(p); strips.push([tex, m]);
  };
  const asphalt = rgb(canvas(512, 1024, (g, w, h) => {
    g.fillStyle = '#94919a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 16000, ['#a19ea7', '#898690', '#aba8b0', '#827f89'], 1, 3);
    for (let i = 0; i < 9; i++) { g.strokeStyle = '#77747e'; g.lineWidth = 2; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += Math.random() * 40 - 20; y += 20; g.lineTo(x, y); } g.stroke(); }
    const lane = 1.9 / 6.4 * w; g.fillStyle = '#fffdf4'; for (const s of [-0.5, 0.5]) for (const y of [0, h / 2]) g.fillRect(w / 2 + s * lane - 5, y + 60, 10, h * 0.24);
    g.fillStyle = '#ffb81c'; g.fillRect(12, 0, 9, h); g.fillRect(w - 21, 0, 9, h);
  }));
  strip(6.4, 0, 0, 12, asphalt, { rx: 1, r: 0.8 });
  const grass = () => rgb(canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#5fae45'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14000; i++) { g.strokeStyle = pick(['#4f9c3b', '#74c254', '#86cf5c', '#458c36']); const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 6 - 3, y - 5 - Math.random() * 6); g.stroke(); }
  }));
  const walk = () => rgb(canvas(256, 256, (g, w, h) => { g.fillStyle = '#d9cfc0'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, ['#e5dccd', '#cabfae', '#d2c4b0'], 1, 3); g.fillStyle = '#aea292'; g.fillRect(0, 0, w, 5); }));
  const curb = () => rgb(canvas(32, 256, (g, w, h) => { g.fillStyle = '#e6ddcf'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4b9a8'; g.fillRect(0, 0, w, 4); }));
  for (const s of [-1, 1]) {
    strip(0.3, s * 3.35, 0.1, 2.4, curb(), { rx: 1 }); strip(1.1, s * 4.05, 0.09, 4, grass(), { snow: 0.95 }); strip(1.7, s * 5.45, 0.11, 1.7, walk(), { rx: 1, snow: 0.45 }); strip(60, s * 36.3, 0.08, 4, grass(), { snow: 0.95 });
    const face = mesh(new THREE.PlaneGeometry(LEN, 0.1), std('#c9beae'), s * 3.2, 0.05, -LEN / 2 + 45, 0, -s * Math.PI / 2); scene.add(face);
  }

  // Houses, palms and lamps on conveyor belts.
  const sc = makeScenery(), kits = makeKits(), snowfall = makeSnowfall(scene), belts = [];
  snowy(M.hedge, 'top'); snowy(M.frond, 'top', 0.6); snowy(M.roof, 'top');
  const dress = (o, kit) => { const k = kit.clone(); k.visible = false; o.add(k); o.userData.kit = k; return o; };
  const belt = (n, gap, start, make) => { for (let i = 0; i < n; i++) { const o = make(i); scene.add(o); belts.push({ o, kit: o.userData.kit, z: 40 - start - i * gap, span: n * gap }); } };
  for (const s of [-1, 1]) {
    belt(14, 13, s > 0 ? 0 : 6, i => { const n = (i * (s > 0 ? 1 : 5) + (s > 0 ? 0 : 2)) % 6, o = dress(sc.houses[n].clone(), kits.houses[n]); o.position.x = s * 16.3; o.position.y = 0.06; o.rotation.y = -s * Math.PI / 2; return o; });
    belt(16, 11, s > 0 ? 2 : 7, i => { const n = (i + (s > 0 ? 0 : 1)) % 3, o = dress(sc.palms[n].clone(), kits.palms[n]); o.position.x = s * 4.05; o.rotation.y = i * 1.9; return o; });
    belt(6, 29, s > 0 ? 5 : 19, () => { const o = dress(sc.lamp.clone(), kits.lamp); o.position.x = s * 3.75; o.rotation.y = s > 0 ? Math.PI : 0; return o; });
  }

  // Now and then, a car has ended up on somebody's lawn (always between two houses).
  [[1, 84.5, '#c23a3a'], [-1, 116.5, '#3f7fc4']].forEach(([s, start, color]) => { const w = makeWreck(color); belt(2, 91, start, () => { const o = w.clone(); o.position.set(s * 9.3, 0.08, 0); o.rotation.y = s > 0 ? 0 : Math.PI; return o; }); });

  return {
    sun,
    setTheme(id) {
      const T = THEMES[id] || THEMES.day;
      if (!cache[id]) { const tex = skyTexture(T, id === 'night'); cache[id] = { tex, env: pm.fromEquirectangular(tex).texture }; }
      scene.background = cache[id].tex; scene.environment = cache[id].env; scene.environmentIntensity = T.env;
      scene.fog.color.set(T.fog); scene.fog.near = T.near; scene.fog.far = T.far;
      sun.color.set(T.sun); sun.intensity = T.sunI; sun.position.set(...T.sunPos).multiplyScalar(2); sun.position.z -= 7;
      hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2];
      M.window.emissiveIntensity = T.win; M.lampGlow.emissiveIntensity = 0.1 + T.glow * 1.3; M.neonPink.emissiveIntensity = M.neonTeal.emissiveIntensity = 0.3 + T.glow; M.headlight.emissiveIntensity = 0.7 + T.glow;
      renderer.toneMappingExposure = T.exp; snowfall.setGlow(1.15 + T.glow * 0.35);
    },
    // `dist` is how far she has walked, so each house knows whether it stands on a Christmas stretch.
    // Draw every decoration once while loading, so the first snowy stretch doesn't stutter.
    warm(draw) { for (const b of belts) if (b.kit) b.kit.visible = true; snowfall.points.visible = true; draw(); for (const b of belts) if (b.kit) b.kit.visible = false; snowfall.points.visible = false; },
    snow: (dt, dist, h) => snowfall.update(dt, dist, h),
    scroll(dz, dist) {
      road.uDist.value = dist;
      for (const [t, m] of strips) t.offset.y = (t.offset.y + dz / m) % 1;
      for (const b of belts) { b.z += dz; if (b.z > 40) b.z -= b.span; b.o.position.z = b.z; if (b.kit) b.kit.visible = isChristmas(dist - b.z); }
    },
  };
}
