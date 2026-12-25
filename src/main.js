import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TUNING as T, ITEMS, NAMES } from './config.js';
import { save, persist, goals, worn } from './save.js';
import { initAudio, setMood, setMuted, restartTune, sfx } from './audio.js';
import { bindInput } from './input.js';
import { ui } from './ui.js';

const nextFrame = () => new Promise(r => setTimeout(r, 30));
const { damp, lerp, clamp } = THREE.MathUtils;
const canvas = document.querySelector('#game');

async function boot() {
  await Promise.race([Promise.all([document.fonts.load('40px Anton'), document.fonts.load('600 20px "Barlow Condensed"')]), new Promise(r => setTimeout(r, 2500))]);
  await nextFrame();
  const [{ createWorld }, { makeDog }, { makeGirl, makeLeash }, { createCourse, cruise }, { makePuffs }, { schmibbGeometry }, { M, mesh }, { makeTwins }, { makeChihuahua }] = await Promise.all([import('./world.js'), import('./dog.js'), import('./girl.js'), import('./course.js'), import('./fx.js'), import('./props.js'), import('./materials.js'), import('./twins.js'), import('./chihuahua.js')]);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 0.5, 0.1, 400);
  const world = createWorld(scene, renderer), dog = makeDog(), girl = makeGirl(), leash = makeLeash(), course = createCourse(scene), puffs = makePuffs(scene);
  const cast = new THREE.Group(); cast.add(dog.root, girl.root); const fill = new THREE.DirectionalLight('#ffe9d2', 0); fill.position.set(-3, 3.5, -8); scene.add(fill); scene.add(cast, leash);
  const chi = makeChihuahua(), SIDEWALK = 4.98; scene.add(chi.root);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.5, 1.0); composer.addPass(bloom); composer.addPass(new OutputPass());

  // Snapshot each 3D pickup so the menus use the real models as icons.
  function snapshot(obj, r = 128, view = [0.25, 0.55, 1], zoom = 1.75) {
    const rt = new THREE.WebGLRenderTarget(r, r, { samples: 4, colorSpace: THREE.SRGBColorSpace }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, 0.1, 10);
    s.environment = scene.environment; const l = new THREE.DirectionalLight('#fff', 2); l.position.set(1, 2, 3); s.add(l, new THREE.AmbientLight('#fff', 0.4), obj);
    const b = new THREE.Box3().setFromObject(obj), ctr = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3()).length(); c.position.copy(ctr).add(new THREE.Vector3(...view).normalize().multiplyScalar(size * zoom)); c.lookAt(ctr);
    renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.render(s, c); const px = new Uint8Array(r * r * 4); renderer.readRenderTargetPixels(rt, 0, 0, r, r, px); renderer.setRenderTarget(null); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = r; const g = cv.getContext('2d'), im = g.createImageData(r, r); for (let y = 0; y < r; y++) im.data.set(px.subarray((r - 1 - y) * r * 4, (r - y) * r * 4), y * r * 4); g.putImageData(im, 0, 0); return cv.toDataURL();
  }

  let state = 'menu', quality = 2, dist = 0, speed = 0, hearts = 3, count = 0, got = {}, lane = 1, x = 0, y = 0, vy = 0, slideT = 0, queued = null, inv = 0, slow = 0, shake = 0, overT = 0, clock = 0, hintT = 0, unlocked = [], theme = '', festive = false;
  const trail = [], G = (2 * T.jumpHeight) / (T.jumpTime / 2) ** 2, V0 = G * T.jumpTime / 2; // jump arc
  const girlP = { x: 0, y: 0, vx: 0 }, camP = new THREE.Vector3(2.7, 1.5, -4.4), camL = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3(), tmp = new THREE.Vector3();

  function wear() { const t = worn('time').id; if (t !== theme) world.setTheme(theme = t); dog.outfit(worn('dog')); girl.outfit(worn('girl')); dog.carry(worn('toy').id); }
  for (const [id, size, y, turn] of [['ball', 0.42, -0.02, 0], ['bone', 0.74, -0.03, 0], ['lamb', 0.66, -0.1, Math.PI / 2]]) { const t = course.pickups[id].clone(); t.name = id; t.scale.setScalar(size); t.position.y = y; t.rotation.y = turn; dog.mouth.add(t); }
  wear();
  const icons = Object.fromEntries(Object.entries(course.pickups).map(([k, o]) => [k, snapshot(o.clone())])); const one = mesh(schmibbGeometry(), M.gloss); icons.schmibb = snapshot(one);
  document.querySelector('#cheer .shut').src = snapshot(makeTwins(false), 448, [-0.12, 0.05, 1], 1.58); document.querySelector('#cheer .open').src = snapshot(makeTwins(true), 448, [-0.12, 0.05, 1], 1.58);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const pr = Math.min(devicePixelRatio, quality === 2 ? 2 : quality === 1 ? 1.5 : 1.1);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); camera.aspect = w / h; camera.fov = lerp(64, 54, clamp((w / h - 0.45) / 0.2, 0, 1)); camera.updateProjectionMatrix(); puffs.material.uniforms.px.value = h * pr * 0.9;
  }
  new ResizeObserver(resize).observe(canvas); resize();

  function play() {
    initAudio(); setMood(true); restartTune(); sfx.bark(0.05); sfx.bark(0.28);
    course.reset(); state = 'run'; dist = count = 0; got = {}; unlocked = []; speed = 4; hearts = T.hearts; lane = 1; chi.root.position.z = -5; x = y = vy = slideT = inv = slow = shake = 0; queued = null; trail.length = 0; Object.assign(girlP, { x: 0, y: 0, vx: 0 });
    ui.screen('run'); hintT = save.seen ? 0 : 5; ui.hint(hintT > 0); save.seen = true; persist();
  }
  const pause = () => { if (state === 'run') { state = 'pause'; setMood(false); ui.screen('pause'); } };
  const resume = () => { if (state === 'pause') { state = 'run'; setMood(true); ui.screen('run'); } };
  const menu = () => { bank(); state = 'menu'; dist = 0; course.reset(); course.stop(); lane = 1; x = y = vy = slideT = inv = 0; cast.visible = true; setMood(false); ui.screen('menu'); };
  function bank() { save.schmibbs += count; save.best = Math.max(save.best, Math.floor(dist)); persist(); count = 0; got = {}; }
  function act(a) {
    if (a === 'pause') return state === 'pause' ? resume() : pause();
    if (state !== 'run') return;
    if (a === 'left' || a === 'right') { const n = clamp(lane + (a === 'left' ? -1 : 1), 0, 2); if (n !== lane) { lane = n; sfx.lane(); } }
    if (a === 'up') { if (y > 0.05) queued = { a, t: 0.16 }; else { vy = V0; y = 0.06; slideT = 0; sfx.jump(); } }
    if (a === 'down') { if (y > 0.05) { vy = Math.min(vy, -15); queued = { a, t: 0.4 }; } else { slideT = T.slideTime; sfx.slide(); } }
  }
  bindInput(canvas, act);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  ui.init(icons, { play, resume, pause, menu, wear, mute() { save.muted = !save.muted; persist(); setMuted(save.muted); } }); setMuted(save.muted);

  const on = {
    honk: () => sfx.honk(),
    schmibb(p) { count++; sfx.schmibb(); puffs.emit(p, 4, { color: ['#a96532', '#ffd27a'], size: 0.1, life: 0.35, jitter: 2.2, alpha: 1, grav: 6 }); },
    item(k, p) {
      got[k] = (got[k] || 0) + 1; const c = ++save.items[k]; persist(); sfx.item(); sfx.cheer();
      const u = goals(k).find(g => g.at === c), n = goals(k).find(g => g.at > c);
      if (u) { unlocked.push(u); sfx.unlock(); } ui.cheer(k, u ? u.msg ?? `Unlocked: ${u.name}` : n ? `${c} of ${n.at} to unlock` : `${c} in the collection`, !!u);
      puffs.emit(p, k === 'vape' ? 26 : 16, k === 'vape' ? { color: ['#ffc4e6', '#c4f3ff', '#e3d0ff'], size: 0.9, life: 1.3, jitter: 1.6, alpha: 0.5, spread: 0.4 } : { color: ['#fff2b0', '#ff7fb6', '#6ff0ea'], size: 0.2, life: 0.6, jitter: 3.4, alpha: 1 });
    },
    hit(o) {
      if (inv > 0) return; hearts--; inv = T.invulnerable; slow = 0.55; shake = 1; sfx.hit(); ui.flash(); navigator.vibrate?.(70);
      puffs.emit(tmp.set(x, 0.8, -1.2), 18, { color: ['#fff', '#ffd27a', '#ff7fb6'], size: 0.35, jitter: 4, life: 0.5, alpha: 0.9 });
      if (hearts <= 0) { state = 'dying'; overT = 1.7; course.stop(); sfx.over(); setMood(false); }
    },
  };
  function finish() { const m = Math.floor(dist), best = m > save.best; ui.over({ m, s: count, got, best, unlocked }); bank(); state = 'over'; ui.screen('over'); }

  function update(dt) {
    clock += dt; const run = state === 'run', live = run || state === 'dying';
    const want = run ? cruise(dist) * (slow > 0 ? 0.55 : 1) : state === 'menu' ? 0 : 0;
    speed = damp(speed, want, run ? 3.2 : 3.6, dt); slow -= dt; inv -= dt; const dz = speed * dt; dist += dz;
    world.scroll(dz, dist); const snowing = world.snow(dt, dist, puffs.material.uniforms.px.value); if (snowing && !festive && run) sfx.sleigh(); festive = snowing;
    if (queued && (queued.t -= dt) <= 0) queued = null;
    if (y > 0 || vy > 0) { vy -= G * dt; y += vy * dt; if (y <= 0) { y = vy = 0; puffs.emit(tmp.set(x, 0.05, 0), 6, { color: '#e8d8c0', size: 0.4, alpha: 0.35, jitter: 1.4 }); if (queued) { const q = queued.a; queued = null; act(q); } } }
    if (slideT > 0) slideT -= dt;
    const tx = (lane - 1) * T.laneWidth, px = x; x = damp(x, tx, 15, dt); const vx = (x - px) / Math.max(dt, 1e-4), sliding = slideT > 0;
    course.update(dt, dist, speed, run ? { x, y, sliding } : null, on);

    dog.root.position.set(x, y, 0); dog.update(dt, { speed, sliding, air: y > 0.05, vy, turn: clamp(vx * 0.09, -1, 1), sit: !live });
    // Bug replays the dog's moves a beat later, swinging wide on the end of the leash.
    trail.push({ c: clock, y, s: sliding }); while (trail.length > 2 && trail[0].c < clock - 0.17) trail.shift();
    const late = trail[0], sub = Math.min(3, Math.ceil(dt / 0.012));
    for (let i = 0; i < sub; i++) { const h = dt / sub; girlP.vx += ((x - girlP.x) * 95 - girlP.vx * 9.5) * h; girlP.x += girlP.vx * h; }
    girlP.x = clamp(girlP.x, -2.75, 2.75); const gvy = (late.y - girlP.y) / Math.max(dt, 1e-4); girlP.y = damp(girlP.y, late.y, 24, dt);
    const pose = !live ? 'stand' : state === 'dying' ? 'belly' : girlP.y > 0.12 ? 'fly' : late.s || inv > T.invulnerable - 0.7 ? 'belly' : 'skid';
    girl.root.position.set(girlP.x + (live ? 0 : 0.95), girlP.y, live ? 2.15 : -0.35); girl.root.rotation.y = live ? 0 : 0.15;
    girl.update(dt, { pose, speed, sway: clamp(girlP.vx * 0.09, -1, 1), vy: clamp(gvy, -8, 8) });
    cast.visible = !(run && inv > 0 && Math.floor(clock * 14) % 2 && inv < T.invulnerable - 0.25);
    leash.visible = cast.visible; cast.updateMatrixWorld(true); dog.clip.getWorldPosition(va); girl.hands[0].getWorldPosition(vb); girl.hands[1].getWorldPosition(tmp); vb.lerp(tmp, 0.5); leash.span(va, vb, dt, live ? 0.03 : 0.22);
    if (speed > 5 && girlP.y < 0.1 && Math.random() < dt * 34) puffs.emit(tmp.set(girlP.x, 0.06, live && pose === 'belly' ? 2.2 : 1.85), 1, { color: ['#efe0c8', '#d9c8ae'], size: 0.42, spread: 0.14, alpha: 0.38, life: 0.55, v: [0, 0.8, 0], jitter: 0.6, grow: 1.6 });
    puffs.update(dt, dz * 0.75);

    // Camera
    shake = damp(shake, 0, 6, dt); const L = live || state === 'over' || state === 'pause';
    if (L) { va.set(x * 0.62, 4.25, 7.2); vb.set(x * 0.72, 0.95, -4.2); } else { va.set(Math.sin(clock * 0.25) * 0.7 - 1.5, 1.5, -5.4); vb.set(0.32, camera.aspect > 0.52 ? 1.24 : 0.98, 0); } // squarer screens: leave room for the title above Bella
    const kc = L ? 5 : 3; camP.lerp(va, 1 - Math.exp(-kc * dt)); camL.lerp(vb, 1 - Math.exp(-kc * dt));
    if (L) { camP.x = damp(camP.x, va.x, 9, dt); camL.x = damp(camL.x, vb.x, 9, dt); }
    camera.position.copy(camP).add(tmp.set(Math.sin(clock * 71), Math.cos(clock * 83), 0).multiplyScalar(shake * 0.16)); camera.lookAt(camL);
    // The chihuahua keeps to the sidewalk, just far enough ahead to stay in the picture on a narrow phone.
    chi.root.visible = L; chi.update(dt, speed);
    const half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect, ahead = (SIDEWALK - camP.x) / (Math.min(half, 0.5) * 0.74 + (camL.x - camP.x) / 11.4);
    chi.root.position.set(SIDEWALK, 0.11, damp(chi.root.position.z, clamp(camP.z - ahead, -22, -5) + Math.sin(clock * 0.9) * 0.35, 6, dt));
    fill.intensity = damp(fill.intensity, live ? 0 : 1.5, 4, dt);
    ui.hud(Math.floor(dist), count, hearts);
    if (hintT > 0 && (hintT -= dt) <= 0) ui.hint(false);
    if (state === 'dying' && (overT -= dt) <= 0) finish();
  }
  const draw = () => (quality > 0 ? composer.render() : renderer.render(scene, camera));

  course.reset(); course.stop(); ui.screen('menu'); update(0.016); world.warm(draw); draw();
  let last = performance.now(), slowFor = 0, manual = false;
  renderer.setAnimationLoop((now) => {
    if (manual) return; const raw = (now - last) / 1000; last = now; const dt = Math.min(0.05, Math.max(0.001, raw));
    if (state !== 'pause') update(dt); draw();
    // Step quality down if the phone can't keep up.
    if (state === 'run' && raw < 0.3) { slowFor = raw > 0.024 ? slowFor + raw : Math.max(0, slowFor - raw * 0.7); if (slowFor > 2.5 && quality > 0) { quality--; slowFor = 0; resize(); } }
  });

  if (import.meta.env.DEV) window.__game = { // test hooks, stripped from the published build
    act, play, draw, course, scene, camera, camP, camL, renderer, wear, world, dog, girl, save, on,
    step(sec, h = 1 / 60) { manual = true; for (let t = 0; t < sec; t += h) if (state !== 'pause') update(h); draw(); }, auto() { manual = false; last = performance.now(); },
    get s() { return { state, dist, speed, hearts, count, lane, x, y, sliding: slideT > 0, inv, got, quality }; }, god(v = 1e9) { inv = v; },
  };
}
boot().catch(e => { console.error(e); document.querySelector('#loading p').textContent = 'This browser could not start the 3D game. Try updating it.'; });
