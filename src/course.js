// Decides what's coming down the street, and always leaves a way through.
import * as THREE from 'three';
import { TUNING as T, ITEMS } from './config.js';
import { makeObstacles, makePeople, makePups, makePickups, schmibbGeometry, pick, PICKUP_SCALE } from './props.js';
import { makeLeash } from './girl.js';
import { M } from './materials.js';
import { makeHalos } from './fx.js';
import { makeCrime, flash } from './crime.js';

const chance = (p) => Math.random() < p;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rigs = (proto) => { // clone a walking figure and keep its animation working
  const g = proto.clone(), src = proto.children;
  g.userData.walk = (t) => { proto.userData.walk(t); src.forEach((c, i) => { g.children[i].rotation.copy(c.rotation); g.children[i].position.copy(c.position); }); };
  return g;
};

// Full running speed at a given distance. Obstacle spacing uses this too, so rows never bunch up while she's still accelerating.
export const cruise = (d) => Math.min(T.maxSpeed, T.startSpeed + d * T.speedUp);

export function createCourse(scene) {
  const crime = makeCrime(), obs = { ...makeObstacles(), ...crime.obstacles }, people = makePeople(), pups = makePups(), pickups = makePickups();
  const pools = {}, live = [], MAXS = 170, SEE = 150;
  const schm = new THREE.InstancedMesh(schmibbGeometry(), M.gloss, MAXS); schm.frustumCulled = false; schm.castShadow = true; scene.add(schm);
  const halos = makeHalos(scene, MAXS + 20);
  let bits = [], row = 0, nextAt = 0, clear = [0, 0, 0], sinceItem = 0, lastLane = 1, time = 0, bag = [], scenes = [];
  const cars = Object.keys(obs).filter(k => obs[k].car), lows = ['cooler', 'bins', 'hedge', 'flamingos'];
  const banners = shuffle(Object.keys(obs).filter(k => k.startsWith('banner') && k !== 'banner0')); let nextBanner = 0; // taken in turn, so she sees them all
  const take = (key, make) => { const p = pools[key] ??= []; const o = p.pop() || make(); o.userData.key = key; o.visible = true; scene.add(o); return o; };
  const drop = (o) => { o.visible = false; scene.remove(o); pools[o.userData.key].push(o); };
  const X = (l) => (l - 1) * T.laneWidth;
  const put = (key, make, o) => { const m = take(key, make); m.position.set(o.x ?? X(o.lane), 0, -o.at); m.rotation.y = o.ry ?? 0; live.push({ m, k: 0, hit: false, ...o }); return m; };
  const obstacle = (key, lane, at, extra = {}) => { const b = obs[key]; put(key, () => b.m.clone(), { lane, at, d: b.d, low: b.low, high: b.high, full: b.full, wide: b.wide, car: b.car, siren: b.siren, k: b.car ? 0.42 : 0, x: b.wide ? 0 : X(lane), ry: !b.car && !b.wide && b.low && chance(0.5) ? Math.PI : 0, ...extra }); };
  const person = (i, lane, at, o) => put('person' + i, () => rigs(people[i].m), { lane, at, d: 0.5, full: true, k: 0.1, ry: Math.PI, walk: 7, ...o });
  const trail = (lane, from, to, arc) => { for (let z = from; z < to; z += 1.5) if (bits.length < MAXS) { const f = arc === undefined ? 0 : Math.max(0, 1 - ((z - arc) / 4.2) ** 2); bits.push({ lane, x: X(lane), at: z, y: 0.42 + f * 1.45, r: Math.random() * 6 }); } };

  function spawnRow(at, diff, gap) {
    row++; clear = clear.map(c => Math.max(0, c - 1));
    let open = [0, 1, 2], arcLane = -1; const r = Math.random();
    if (row <= 2) { /* gentle start */ }
    else if (row === 3) { obstacle('banner0', 1, at); } // every run opens with the first banner
    else if (r < 0.13) { obstacle(chance(0.35) ? 'laundry' : banners[nextBanner++ % banners.length], 1, at); }
    else if (r < 0.3) { // a neighbour whose own dog has wandered across the next lane
      const flip = chance(0.5), a = flip ? 2 : 0, b = 1, i = 1 + Math.floor(Math.random() * 3), j = Math.floor(Math.random() * pups.length);
      if (!clear[a]) {
        const pm = person(i, a, at, {}), dm = put('pup' + j, () => rigs(pups[j].m || pups[j]), { lane: b, at: at + 0.4, d: 0.5, low: true, k: 0.1, ry: Math.PI, walk: 11 });
        const l = take('leash', makeLeash); live.push({ m: l, leash: [pm, dm, flip ? -1 : 1], at, k: 0.1, lane: -9 }); open = open.filter(q => q !== a); arcLane = b;
      }
    } else if (r < 0.5 && row > 4) { // police business
      if (!scenes.length) scenes = shuffle(['stop', 'arrest', 'burning', 'chase']);
      const kind = scenes.pop(), s = chance(0.5) ? 1 : -1, l = [s, -s].map(q => q + 1).find(q => !clear[q]);
      if (kind === 'chase') { // they sprint across; the way through is behind them, on the side they came from
        if (!clear[1] && !clear[s + 1]) { [0, 1.3, 2.1].forEach((off, i) => put('chase' + i, () => rigs(crime.chase[i].m), { lane: 1, at: at + (i === 2 ? 1 : 0), d: 0.6, full: true, ry: -s * Math.PI / 2, walk: 15, cross: s, off, siren: i === 1 })); open = [1 - s]; }
      } else if (l !== undefined) { obstacle(kind === 'burning' ? kind : kind + (l === 2 ? 'R' : 'L'), l, at); open = open.filter(q => q !== l); }
    } else {
      const n = chance(diff * 0.3) ? 3 : chance(0.25 + diff * 0.4) ? 2 : 1, lanes = shuffle([0, 1, 2]).slice(0, n); let walls = 0;
      for (const l of lanes) {
        const maxW = n === 3 ? 2 : 2, q = Math.random();
        if (q < 0.5 && walls < maxW && !clear[l]) {
          walls++; open = open.filter(z => z !== l);
          if (q < 0.27 && row > 4) { obstacle(chance(0.2) ? 'cop' : pick(cars), l, at); clear[l] = 3; } else if (q < 0.39) person(0, l, at, {}); else obstacle(chance(0.5) ? 'truck' : pick(cars), l, at, { k: 0, car: false, ry: Math.PI });
        } else if (q < 0.8 || clear[l]) { if (clear[l]) continue; obstacle(pick(lows), l, at); arcLane = l; } else obstacle('barrier', l, at);
      }
    }
    // Schmibbs lead the way through; treats turn up now and then.
    const near = open.filter(l => Math.abs(l - lastLane) <= 1), lane = pick(near.length ? near : open); lastLane = lane; sinceItem++;
    if (sinceItem > 3 && chance(0.42)) {
      sinceItem = 0; if (!bag.length) bag = shuffle(Object.keys(ITEMS));
      const key = bag.pop(); put(key, () => pickups[key].clone(), { lane, at: at + gap * 0.5, item: key, d: 0.6 });
    } else if (chance(0.82)) { const h = gap * 0.36; trail(lane, at - h, at + h, lane === arcLane ? at : undefined); }
  }

  const dm = new THREE.Object3D(), va = new THREE.Vector3(), vb = new THREE.Vector3();
  return {
    pickups, live,
    reset() { live.splice(0).forEach(o => drop(o.m)); bits = []; row = 0; nextAt = 26; clear = [0, 0, 0]; sinceItem = 2; lastLane = 1; },
    stop() { nextAt = Infinity; },
    // Draw the police scenes once while loading, so the first one doesn't stutter.
    warm(draw) { const all = [...Object.values(crime.obstacles), ...crime.chase].map(o => o.m); all.forEach(m => { m.position.set(0, 0, -20); scene.add(m); }); draw(); all.forEach(m => { scene.remove(m); m.position.set(0, 0, 0); }); },
    update(dt, dist, speed, me, on) {
      time += dt; halos.begin(time); flash(time); const diff = Math.min(1, dist / T.rampOver);
      while (nextAt < dist + SEE) { const gap = cruise(nextAt) * THREE.MathUtils.lerp(T.gapStart, T.gapEnd, diff); spawnRow(nextAt, diff, gap); nextAt += gap; }
      for (let i = live.length - 1; i >= 0; i--) {
        const o = live[i], base = dist - o.at, z = base * (1 + o.k);
        if (z > 16) { drop(o.m); live.splice(i, 1); continue; }
        if (o.leash) {
          const [p, d, s] = o.leash; o.m.visible = p.visible && d.visible; va.set(p.position.x + s * 0.28, 0.86, p.position.z - 0.02); vb.set(d.position.x, 0.52, d.position.z + 0.2); o.m.span(va, vb, 0, 0.16); continue;
        }
        o.m.position.z = z; o.m.userData.walk?.(time * o.walk + o.at);
        if (o.item) { o.m.position.y = 1 + Math.sin(time * 3.2 + o.at) * 0.2; o.m.rotation.y = time * 2.4; halos.add(o.m.position.x, o.m.position.y + 0.12, z - 0.45, true); o.m.scale.setScalar(PICKUP_SCALE[o.item] ?? 1.35); }
        if (o.cross) { const q = o.cross * (1.9 - o.off + z * 0.25); o.m.position.x = q; o.m.visible = Math.abs(q) < 9.5; }
        if (!me) continue;
        if (o.siren && !o.heard && z > -36) { o.heard = true; on.siren(); }
        if (o.car && !o.siren && !o.honk && z > -34 && Math.abs(me.x - o.m.position.x) < 1) { o.honk = true; on.honk(); }
        if (o.hit) continue;
        const inZ = z + o.d / 2 > -1.25 && z - o.d / 2 < 0.35, inX = o.wide || Math.abs(me.x - o.m.position.x) < (o.item ? 1.05 : 0.85);
        if (!inZ || !inX) continue;
        if (o.item) { if (me.y < 1.6) { on.item(o.item, o.m.position); drop(o.m); live.splice(i, 1); } continue; }
        if (o.full || (o.low && me.y < 0.22) || (o.high && !me.sliding)) { o.hit = true; on.hit(o); }
      }
      let n = 0;
      bits = bits.filter(b => {
        const z = dist - b.at; if (z > 10) return false;
        if (me && z > -1.3 && z < 0.5 && Math.abs(me.x - b.x) < 0.85 && Math.abs(me.y + 0.45 - b.y) < 0.95) { on.schmibb(va.set(b.x, b.y, z)); return false; }
        const by = b.y + 0.14 + Math.sin(time * 4 + b.at * 0.6) * 0.11; halos.add(b.x, by, z - 0.2, false); dm.position.set(b.x, by, z); dm.rotation.set(0.3, time * 3 + b.at * 0.4, 0); dm.scale.setScalar(1.25); dm.updateMatrix(); schm.setMatrixAt(n++, dm.matrix); return true;
      });
      schm.count = n; schm.instanceMatrix.needsUpdate = true; halos.end();
    },
  };
}
