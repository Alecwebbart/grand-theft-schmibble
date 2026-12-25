// The Grand Theft part: police cars, traffic stops, an arrest, burning wrecks and a burglar on the run. All cartoon, nobody gets hurt.
import * as THREE from 'three';
import { M, mesh, box, cyl, ball, group, bake, std, phys, canvas } from './materials.js';
import { makeCar, makePerson, rbox, label, text } from './props.js';
import { clock } from './fx.js';

const PI = Math.PI, at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

/* ---------- flashing lights ---------- */
const red = std('#ff2a2a', { emissive: '#ff1010', roughness: 0.3 }), blue = std('#2f6bff', { emissive: '#1545ff', roughness: 0.3 });
const blob = canvas(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffffff'); q.addColorStop(0.3, '#ffffff77'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, false);
const glow = (color) => new THREE.SpriteMaterial({ map: blob, color, transparent: true, depthWrite: false });
const redGlow = glow('#ff2020'), blueGlow = glow('#2a5cff');
export function flash(time) { // the two sides take turns, slowly enough to be easy on the eyes
  const s = Math.sin(time * 9), r = THREE.MathUtils.smoothstep(s, -0.1, 0.4), b = THREE.MathUtils.smoothstep(-s, -0.1, 0.4);
  red.emissiveIntensity = 0.15 + r * 3; blue.emissiveIntensity = 0.15 + b * 3; redGlow.opacity = r * 0.85; blueGlow.opacity = b * 0.85;
}
const beacons = (x, z, turned = false, y = 1.56) => [[redGlow, 1], [blueGlow, -1]].map(([m, s]) => { const p = new THREE.Sprite(m); p.scale.setScalar(1.7); p.position.set(x + (turned ? -s : s) * 0.36, y, z); return p; });

/* ---------- fire and smoke, animated entirely on the graphics chip ---------- */
const fireMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { t: clock.t, h: clock.h },
  vertexShader: `attribute vec2 seed; uniform float t,h; varying vec4 c; void main(){
    float smoke=step(.62,seed.y), l=fract(t*mix(1.25,.42,smoke)+seed.x), w=seed.x*40.+seed.y*17.;
    vec3 p=position; p.y+=l*mix(1.35,3.6,smoke)+smoke*.7; p.x+=sin(t*4.+w)*.16*l+smoke*l*.7; p.z+=cos(t*3.+w)*.14*l;
    vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q;
    float s=mix(.95*(1.-l*.75),.7+1.5*l,smoke); gl_PointSize=s*projectionMatrix[1][1]*h*.5/max(1.,-q.z);
    vec3 f=mix(vec3(1.5,1.15,.35),vec3(1.25,.28,.05),smoothstep(0.,.65,l));
    c=mix(vec4(f,.85*(1.-l)*smoothstep(0.,.12,l)+.1*(1.-l)),vec4(vec3(.17,.16,.18),.42*(1.-l)*smoothstep(0.,.2,l)),smoke); }`,
  fragmentShader: 'varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c.rgb,c.a*smoothstep(1.,.2,d));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
});
function fire(x, y, z, w, d, onlySmoke = false) {
  const N = onlySmoke ? 16 : 54, pos = [], seed = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) { pos.push(x + (Math.random() - 0.5) * w, y, z + (Math.random() - 0.5) * d); seed.push(Math.random(), onlySmoke ? 0.65 + Math.random() * 0.35 : Math.random()); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + 1.5, z), 4);
  const p = new THREE.Points(g, fireMat); p.renderOrder = 2; return p;
}

/* ---------- police cars (facing +Z) ---------- */
let doors, bonnet;
function patrol() {
  doors ??= label(512, 160, (g) => { g.fillStyle = '#eef0f2'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#c9a227'; g.fillRect(0, 138, 512, 9); text(g, 'POLICE', 256, 74, 116, '#14204a'); });
  bonnet ??= label(256, 128, (g) => { g.fillStyle = '#15171f'; g.fillRect(0, 0, 256, 128); text(g, 'POLICE', 128, 68, 74, '#f2f4f6'); });
  const g = group(makeCar('#15171f', 'coupe'), rbox(1.34, 0.08, 1.3, 0.03, phys('#eef0f2', { roughness: 0.3, clearcoat: 1 }), 0, 1.41, -0.42),
    rbox(1.16, 0.06, 0.26, 0.02, M.black, 0, 1.46, -0.3), rbox(0.5, 0.17, 0.24, 0.05, red, 0.33, 1.55, -0.3), rbox(0.5, 0.17, 0.24, 0.05, blue, -0.33, 1.55, -0.3),
    mesh(new THREE.PlaneGeometry(1.15, 0.5), bonnet, 0, 0.875, 1.36, -PI / 2 + 0.115), box(1.0, 0.09, 0.07, M.rubber, 0, 0.62, 2.1), box(0.07, 0.42, 0.07, M.rubber, 0.42, 0.56, 2.1), box(0.07, 0.42, 0.07, M.rubber, -0.42, 0.56, 2.1));
  for (const s of [1, -1]) g.add(mesh(new THREE.PlaneGeometry(2.0, 0.42), doors, s * 0.842, 0.62, -0.2, 0, s * PI / 2));
  const back = mesh(new THREE.PlaneGeometry(0.95, 0.2), doors, 0, 0.55, -2.04, 0, PI); g.add(back); return g;
}
const lit = (o, ...spots) => { o.add(...spots.flat()); return o; };

/* ---------- people ---------- */
const badge = () => [ball(0.035, M.gold, -0.085, 1.3, -0.165, 1, 1.15, 0.4), cyl(0.18, 0.18, 0.07, M.black, 0, 0.93, 0, 0, 0, 0, 18), box(0.06, 0.05, 0.02, M.gold, 0, 0.93, -0.185)];
const officer = (skin, hair) => makePerson({ shirt: '#26407e', pants: '#17223f', skin, hair, hat: '#17223f', shorts: false, shoes: '#111114', extra: badge() });
const stripes = (x, y, z, c) => { if (y > 0.95 && Math.sin(y * 62) > 0) c.set('#17171b'); };
function burglar() {
  const bag = std('#b89a63', { roughness: 0.95 }), mark = label(128, 128, (g) => { g.fillStyle = '#b89a63'; g.fillRect(0, 0, 128, 128); text(g, '$', 64, 68, 110, '#2c5a2e'); });
  return makePerson({ shirt: '#f2f2ee', paint: stripes, pants: '#22222a', hair: '#17171b', skin: '#e3ab84', shorts: false, shoes: '#111114', extra: [
    ball(0.152, M.black, 0, 1.7, -0.012, 1, 0.3, 1.06), ball(0.026, M.white, 0.055, 1.7, -0.158, 1, 0.8, 0.5), ball(0.026, M.white, -0.055, 1.7, -0.158, 1, 0.8, 0.5), ball(0.165, std('#17171b'), 0, 1.8, 0.02, 1, 0.75, 1), // mask and beanie
    ball(0.3, bag, 0.06, 1.2, 0.42, 1, 1.12, 0.95), cyl(0.05, 0.1, 0.16, bag, 0.06, 1.58, 0.34, 0.5), mesh(new THREE.CircleGeometry(0.15, 20), mark, 0.355, 1.2, 0.42, 0, PI / 2), mesh(new THREE.CircleGeometry(0.15, 20), mark, -0.235, 1.2, 0.42, 0, -PI / 2),
  ] });
}
const pose = (p, armR, armL = armR, spread = 0) => { const [, , , r, l] = p.children; r.rotation.set(armR, 0, 0.12 + spread); l.rotation.set(armL, 0, -0.12 - spread); return p; };

/* ---------- things that block the road. `side` is the curb they're parked against: 1 right, -1 left ---------- */
function trafficStop(side) {
  const cop = officer('#8d5a3c', '#17110d'), pad = box(0.16, 0.22, 0.03, M.white, side * 0.22 - 0.0, 1.18, -0.42, 0.5);
  const o = bake(group(at(makeCar('#ff7a3c', 'convertible'), 0, 0, -2.55, PI), at(patrol(), 0, 0, 2.55, PI), at(group(pose(cop, 1.15), pad), side * 1.2, 0.02, -2.2, side * PI / 2)));
  const driver = bake(makePerson({ shirt: '#ffe07a', skin: '#e3ab84', hair: '#7a4526', long: true })); driver.scale.setScalar(0.82); driver.position.set(-0.32, -0.12, -2.15); o.add(driver);
  return lit(o, beacons(0, 2.85, true));
}
function arrest(side) {
  const cop = pose(officer('#e3ab84', '#5a3a22'), 1.45, 0.25), crook = pose(makePerson({ shirt: '#c9443c', pants: '#3a3a44', skin: '#c98d63', shorts: false }), 2.85, 2.85, 0.25);
  return lit(bake(group(at(patrol(), 0, 0, -0.9, 0.0), at(crook, -side * 0.3, 0, 2.0, PI), at(cop, side * 0.5, 0, 2.55, side * 0.95), cyl(0.02, 0.2, 0.5, M.orange, -side * 0.75, 0.25, 2.9), cyl(0.125, 0.155, 0.09, M.white, -side * 0.75, 0.24, 2.9), box(0.42, 0.04, 0.42, M.orange, -side * 0.75, 0.02, 2.9))), beacons(0, -1.2));
}
function burning() {
  const o = bake(group(at(makeCar('#4a3530', 'suv'), 0, 0, 0, 0.12), rbox(1.2, 0.05, 0.9, 0.02, M.black, 0.1, 1.05, 1.5, -0.75)));
  o.add(fire(0.1, 0.85, 1.1, 1.3, 1.3), fire(0, 1.45, -0.6, 1.0, 1.6)); return o;
}
export function makeCrime() {
  const runner = { full: true, d: 0.6 };
  return {
    obstacles: {
      cop: { full: true, car: true, siren: true, d: 3.8, m: lit(bake(patrol()), beacons(0, -0.3)) },
      stopR: { full: true, siren: true, d: 9.2, m: trafficStop(1) }, stopL: { full: true, siren: true, d: 9.2, m: trafficStop(-1) },
      arrestR: { full: true, siren: true, d: 6, m: arrest(1) }, arrestL: { full: true, siren: true, d: 6, m: arrest(-1) },
      burning: { full: true, d: 4.1, m: burning() },
    },
    chase: [{ ...runner, m: burglar() }, { ...runner, m: officer('#6f4630', '#15100e') }, { ...runner, m: officer('#e3ab84', '#c9873c') }],
  };
}

/* ---------- a car that missed the bend and ended up on somebody's lawn ---------- */
export function makeWreck(color) {
  const car = at(makeCar(color, 'coupe'), 0.6, 0.12, 0, 1.05); car.rotation.set(-0.09, 1.05, 0.13, 'YXZ');
  const planks = [[-1.5, 0.5, 0.4], [2.6, 1.3, 1.9], [1.9, -1.5, 0.9], [-1.1, 1.6, 2.6]].map(([x, z, r]) => box(0.14, 0.05, 1.0, M.white, x, 0.05, z, 0, r));
  const posts = [-2.6, -2.0, 2.9].map((z, i) => box(0.1, 0.8, 0.1, M.white, -2.1, 0.38, z, 0, 0, i === 1 ? 0.5 : 0)), mud = std('#5b4330', { roughness: 1 });
  const ruts = [0.55, -0.55].map(k => box(0.24, 0.02, 3.2, mud, -1.9 + k * 0.5, 0.015, -1.1 + k * 0.85, 0, 1.05));
  const cop = pose(officer('#c98d63', '#2c1c14'), 0.2, 2.3);
  const o = bake(group(car, planks, posts, ruts, at(cop, -0.9, 0, 2.5, -0.9), rbox(1.2, 0.05, 0.8, 0.02, M.chrome, 1.75, 0.95, 0.75, -0.9, 1.05)));
  o.add(fire(2.0, 0.8, 0.85, 0.5, 0.5, true)); return o;
}
