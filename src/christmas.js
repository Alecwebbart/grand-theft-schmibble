// Christmas in Miami: every other stretch of road turns snowy, lit-up and festive.
import * as THREE from 'three';
import { TUNING as T } from './config.js';
import { M, box, cyl, ball, mesh, group, bake } from './materials.js';

const LEN = T.christmasEvery, PI = Math.PI;
// `d` is a spot on the road, in metres from the start of the run.
export const isChristmas = (d) => d > 0 && Math.floor(d / LEN) % 2 === 1;

/* ---------- snow that settles on existing materials ---------- */
export const road = { uDist: { value: 0 } };
// mode 'ground': patchy lawns. mode 'top': only on surfaces that face up.
export function snowy(mat, mode, amount = 1) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uDist = road.uDist;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnowP; varying float vSnowUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnowP=(modelMatrix*vec4(position,1.)).xyz; vSnowUp=normalize(mat3(modelMatrix)*normal).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnowP; varying float vSnowUp; uniform float uDist;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float d=uDist-vSnowP.z, x=vSnowP.x, w=sin(x*2.1+d*.7)*.9+sin(x*.8-d*1.9)*.6;
          float m=mod(d+w,${(LEN * 2).toFixed(1)}); float on=step(1.,d)*smoothstep(${(LEN - 3).toFixed(1)},${LEN.toFixed(1)},m)*(1.-smoothstep(${(LEN * 2 - 3).toFixed(1)},${(LEN * 2).toFixed(1)},m));
          ${mode === 'ground' ? 'float bare=sin(d*.37+x*.61)*sin(d*.23-x*.47)+sin(d*2.3+x*1.7)*.07; on*=smoothstep(-.72,-.5,bare);' : 'on*=smoothstep(.12,.5,abs(vSnowUp)+sin(vSnowP.x*9.+d*7.)*.06);'}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.64,.76)+(diffuseColor.g-.3)*.16,on*${amount.toFixed(2)}); }`);
  };
  mat.customProgramCacheKey = () => 'snow-' + mode + amount;
  return mat;
}

/* ---------- decorations ---------- */
const bulbs = [0, 1].map(() => new THREE.MeshBasicMaterial({ vertexColors: true })); // two sets, so they twinkle
const tint = (m, color, mat = M.clay) => {
  const c = new THREE.Color(color), n = m.geometry.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  m.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3)); m.material = mat; return m;
};
const at = (o, x, y, z, s = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; return o; };
const SNOW = '#dbe5f0', RED = '#d3212f', GREEN = '#1f7a43', GOLD = '#ffc93d', LIGHTS = ['#ff3b3b', '#35e06a', '#ffd23b', '#4aa8ff', '#ff6ad5'];
const cone = (r, h, c, y, x = 0, z = 0, seg = 14) => tint(cyl(0, r, h, M.clay, x, y, z, 0, 0, 0, seg), c);
const orb = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => tint(ball(r, M.clay, x, y, z, sx, sy, sz), c);
const stick = (r, h, c, ...p) => tint(cyl(r, r, h, M.clay, ...p), c);
const finish = (g) => { const b = bake(g); b.traverse(o => { if (bulbs.includes(o.material)) o.castShadow = o.receiveShadow = false; }); return b; }; // bulbs are too small to need shadows
let nth = 0;
const bulb = (x, y, z, r = 0.075, color) => { const i = nth++; return tint(mesh(new THREE.IcosahedronGeometry(r, 0), M.clay, x, y, z), color ?? LIGHTS[i % 5], bulbs[i % 2]); };
// A drooping string of lights from a to b.
function lights(a, b, step = 0.34, sag = 0.09) {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step)), out = [];
  for (let i = 0; i <= n; i++) { const f = i / n, l = (i % 5) / 5; out.push(bulb(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - Math.sin(l * PI) * sag, a[2] + (b[2] - a[2]) * f)); }
  return out;
}
const santaHat = (s = 1) => { const g = group(cone(0.2, 0.42, RED, 0.24), tint(mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 18), M.clay, 0, 0.04, 0, PI / 2), SNOW), orb(0.065, SNOW, 0, 0.46, 0)); g.scale.setScalar(s); return g; };

function tree(h) { // snow-tipped, with lights, baubles and a glowing star
  const g = group(stick(0.13, 0.5, '#6b4a2f', 0, 0.25, 0));
  for (let i = 0; i < 4; i++) {
    const r = 1.05 - i * 0.24, y = 0.85 + i * 0.6;
    g.add(cone(r, 1.05, i % 2 ? GREEN : '#1a6a3a', y), cone(r * 0.6, 0.6, SNOW, y + 0.25));
    for (let j = 0; j < 9 - i * 2; j++) { const a = j / (9 - i * 2) * PI * 2 + i, R = r * 0.86; g.add(j % 3 ? bulb(Math.cos(a) * R, y - 0.4, Math.sin(a) * R, 0.07) : orb(0.09, j % 2 ? RED : GOLD, Math.cos(a) * R, y - 0.44, Math.sin(a) * R)); }
  }
  for (let i = 0; i < 5; i++) { const s = bulb(0, 0, 0, 0.16, '#ffe27a'); s.scale.set(0.45, 1.35, 0.45); s.position.set(Math.sin(i / 5 * PI * 2) * 0.12, 3.32 + Math.cos(i / 5 * PI * 2) * 0.12, 0); s.rotation.z = -i / 5 * PI * 2; g.add(s); }
  g.scale.setScalar(h / 3.4); return g;
}
function snowman(beach) { // faces +Z; the beach one brought shades and a flower lei
  const g = group(orb(0.52, SNOW, 0, 0.45, 0, 1, 0.92, 1), orb(0.38, SNOW, 0, 1.12, 0), orb(0.28, SNOW, 0, 1.65, 0));
  g.add(tint(cyl(0, 0.05, 0.32, M.clay, 0, 1.64, 0.4, PI / 2), '#ff8a2a'));
  for (const s of [1, -1]) {
    g.add(stick(0.022, 0.75, '#5a3d28', s * 0.62, 1.32, 0, 0, 0, -s * 0.95));
    g.add(beach ? orb(0.1, '#15151a', s * 0.11, 1.72, 0.23, 1, 0.75, 0.4) : orb(0.036, '#15151a', s * 0.1, 1.73, 0.25));
  }
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32; g.add(orb(0.022, '#15151a', Math.sin(a) * 0.2, 1.55 - Math.cos(a) * 0.045, 0.245)); }
  for (let i = 0; i < 2; i++) g.add(orb(0.04, '#15151a', 0, 1.02 + i * 0.2, 0.37));
  if (beach) { g.add(orb(0.03, '#15151a', 0, 1.73, 0.27, 3, 0.5, 0.5)); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; g.add(orb(0.075, ['#ff5fa2', '#ffd23b', '#ff8a5c'][i % 3], Math.cos(a) * 0.31, 1.38 - Math.sin(a) * 0.07, Math.sin(a) * 0.31)); } }
  else { g.add(tint(mesh(new THREE.TorusGeometry(0.27, 0.075, 8, 20), M.clay, 0, 1.4, 0, PI / 2), RED), tint(box(0.13, 0.42, 0.06, M.clay, 0.16, 1.2, 0.35, -0.15), RED)); }
  g.add(at(santaHat(1.15), 0.02, 1.84, 0)); return g;
}
function cane(h = 1.15) {
  const c = new THREE.CatmullRomCurve3([[0, 0], [0, h * 0.7], [0.03, h * 0.93], [0.17, h], [0.3, h * 0.92], [0.32, h * 0.78]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const m = tint(mesh(new THREE.TubeGeometry(c, 36, 0.055, 8), M.clay), SNOW), a = m.geometry.attributes.color, r = new THREE.Color(RED);
  for (let i = 0; i <= 36; i++) for (let j = 0; j <= 8; j++) if ((i + Math.round(j / 2)) % 6 < 3) r.toArray(a.array, (i * 9 + j) * 3);
  return m;
}
const gift = (s, c, ribbon) => group(tint(box(s, s * 0.8, s, M.clay, 0, s * 0.4, 0), c), tint(box(s * 1.03, s * 0.82, s * 0.2, M.clay, 0, s * 0.4, 0), ribbon), tint(box(s * 0.2, s * 0.82, s * 1.03, M.clay, 0, s * 0.4, 0), ribbon), orb(s * 0.14, ribbon, s * 0.12, s * 0.88, 0, 1.3, 0.8, 0.8), orb(s * 0.14, ribbon, -s * 0.12, s * 0.88, 0, 1.3, 0.8, 0.8));
const gifts = () => group(at(gift(0.55, RED, GOLD), -0.45, 0, 0, 1, 0.3), at(gift(0.42, '#2f9e9a', SNOW), 0.2, 0, 0.15, 1, -0.4), at(gift(0.34, '#ff6fae', SNOW), -0.1, 0, 0.6, 1, 0.8));
function wreath(r = 0.32) {
  const g = group(tint(mesh(new THREE.TorusGeometry(r, r * 0.3, 8, 20), M.clay), GREEN));
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; g.add(i % 2 ? orb(r * 0.15, RED, Math.cos(a) * r, Math.sin(a) * r, r * 0.28) : bulb(Math.cos(a) * r, Math.sin(a) * r, r * 0.3, r * 0.15)); }
  for (const s of [1, -1]) g.add(orb(r * 0.25, RED, s * r * 0.3, -r, r * 0.25, 1.4, 0.8, 0.6)); return g;
}

// Decorations for one house. Matches the measurements in props.js: 9 wide, 6.5 deep, front faces +Z.
function houseKit(deco, look) {
  const f = 3.25, g = new THREE.Group();
  if (deco) {
    const h = 4.55;
    g.add(tint(box(9.4, 0.2, 6.9, M.clay, 0, h + 0.06, 0), SNOW)); for (let i = 0; i < 11; i++) g.add(orb(0.3, SNOW, -4.4 + i * 0.88, h + 0.02, f + 0.12, 1.7, 0.5 + (i * 7 % 4) * 0.22, 0.6));
    g.add(tint(box(2.5, 0.16, 0.7, M.clay, 1.4, h + 1.2, f - 0.2), SNOW), tint(box(3.4, 0.12, 1.45, M.clay, 1.4, 2.72, f + 0.6), SNOW));
    g.add(...lights([-4.7, h - 0.2, f + 0.3], [4.7, h - 0.2, f + 0.3]), ...lights([-0.3, 2.42, f + 1.4], [3.1, 2.42, f + 1.4], 0.26, 0.05));
    for (const s of [1, -1]) g.add(...lights([s * 4.62, 0.3, f + 0.1], [s * 4.62, h - 0.3, f + 0.1], 0.36, 0), ...lights([s * 4.75, h - 0.2, f], [s * 4.75, h - 0.2, -f], 0.5));
  } else {
    g.add(...lights([-5.15, 3.16, f + 0.7], [5.15, 3.16, f + 0.7]), ...lights([-5.15, 3.2, f + 0.68], [-1.2, 5.12, 0.04], 0.36, 0), ...lights([5.15, 3.2, f + 0.68], [1.2, 5.12, 0.04], 0.36, 0), ...lights([-0.4, 2.5, f + 1.75], [3.2, 2.5, f + 1.75], 0.26, 0.05));
    for (const s of [1, -1]) g.add(...lights([s * 5.18, 3.16, f + 0.6], [s * 5.18, 3.16, -f - 0.6], 0.5));
    for (const x of [-0.1, 2.9]) for (let i = 0; i < 13; i++) g.add(bulb(x + Math.cos(i * 0.9) * 0.16, 0.25 + i * 0.18, f + 1.3 + Math.sin(i * 0.9) * 0.16, 0.05));
  }
  g.add(at(wreath(), 1.4, 1.55, f + 0.14)); for (const x of [-0.6, 3.5]) g.add(...lights([x - 0.72, 2.42, f + 0.12], [x + 0.72, 2.42, f + 0.12], 0.24, 0.04));
  if (look === 0) g.add(at(snowman(false), -0.35, 0, 7.2, 1.2), at(tree(3.6), 5.1, 0, 5.4), at(gifts(), 4.6, 0, 7.1));
  if (look === 1) { g.add(at(tree(3.3), -0.35, 0, 6.4), at(gifts(), -0.3, 0, 8.1), at(snowman(true), 4.5, 0, 6.6, 1.15, 0.2)); }
  if (look === 2) {
    for (let i = 0; i < 4; i++) for (const [x, s] of [[0.62, 1], [2.18, -1]]) { const c = cane(); c.position.set(x, 0, f + 1.7 + i * 1.35); if (s > 0) c.rotation.y = PI; g.add(c); }
    g.add(at(snowman(true), -0.75, 0, 7.9, 1.1), at(snowman(false), -0.7, 0, 6.2, 0.7), at(tree(2.8), 5.2, 0, 6.6));
  }
  return finish(g);
}
function palmKit(h, bend) { // lights wound up the trunk (same curve as the palm itself)
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(bend * 0.2, h * 0.6, 0), new THREE.Vector3(bend * 2, h, 0)), g = new THREE.Group(), n = 46;
  for (let i = 0; i < n; i++) { const u = i / n * 0.93 + 0.03, p = curve.getPoint(u), a = i * 0.72, r = 0.25 - 0.09 * u; g.add(bulb(p.x + Math.cos(a) * r, p.y, Math.sin(a) * r, 0.062)); }
  return finish(g);
}
export function makeKits() {
  const lamp = group(at(wreath(0.34), 0, 3.3, 0.12), at(wreath(0.34), 0, 3.3, -0.12, 1, PI)); lamp.rotation.y = PI / 2;
  for (let i = 0; i < 9; i++) lamp.add(tint(mesh(new THREE.TorusGeometry(0.095, 0.035, 6, 12), M.clay, 0, 0.35 + i * 0.32, 0, PI / 2 + 0.35), RED));
  return {
    houses: [false, true, false, true, false, true].map((deco, i) => houseKit(deco, [0, 1, 2, 0, 1, 2][i])),
    palms: [palmKit(5.6, 0.35), palmKit(6.8, -0.3), palmKit(4.8, 0.6)], lamp: finish(group(lamp)),
  };
}

/* ---------- falling snow and twinkling ---------- */
export function makeSnowfall(scene, N = 420) {
  const pos = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) pos[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 0 }, px: { value: 800 }, uDist: road.uDist },
    vertexShader: 'uniform float t,px,uDist; varying float k; void main(){ vec3 p=position; float s=.6+fract(p.x*37.)*.8; p.x=p.x*18.-9.+sin(t*.8+p.y*40.)*.5; p.y=mod(p.y*10.-t*1.5*s,10.); p.z=mod(p.z*44.+mod(uDist,44.),44.)-37.; vec4 q=viewMatrix*vec4(p,1.); k=smoothstep(1.2,3.5,-q.z); gl_Position=projectionMatrix*q; gl_PointSize=min(.085*s*px/max(.1,-q.z),px*.022); }',
    fragmentShader: 'uniform float a; varying float k; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(1.,1.,1.,a*k*.85*smoothstep(1.,.3,d)); \n#include <colorspace_fragment>\n }',
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  let glow = 1.2, time = 0;
  return {
    points: pts, setGlow(v) { glow = v; },
    update(dt, dist, h) {
      time += dt; const on = isChristmas(dist); m.uniforms.t.value = time; m.uniforms.px.value = h;
      m.uniforms.a.value = THREE.MathUtils.damp(m.uniforms.a.value, on ? 1 : 0, 1.6, dt); pts.visible = m.uniforms.a.value > 0.01;
      const s = 0.5 + 0.5 * Math.sin(time * 3.2); bulbs[0].color.setScalar(glow * (0.55 + 0.6 * s)); bulbs[1].color.setScalar(glow * (1.15 - 0.6 * s));
      return on;
    },
  };
}
