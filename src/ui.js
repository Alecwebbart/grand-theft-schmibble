import { ITEMS, NAMES, TUNING, CHEERS, OPENS_AT } from './config.js';
import { save, persist, list, has, nextFor, worn, FROM } from './save.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const TITLES = { time: 'Time of day', dog: NAMES.dog, girl: NAMES.girl, notes: 'Sticky notes', toy: 'Toy box' };
let icons = {}, cheerT = 0, lastCheer = -1, lastSpot = '';
const rand = (a, b) => a + Math.random() * (b - a);
const icon = (k) => { const i = el('img', 'icon'); i.src = icons[k]; i.alt = ITEMS[k]?.name ?? 'Schmibbs'; return i; };

export const ui = {
  init(ic, h) {
    icons = ic;
    document.querySelectorAll('[data-icon]').forEach(e => e.replaceWith(icon(e.dataset.icon)));
    for (const [id, f] of [['#play', () => (save.taught ? h.play() : this.teach())], ['#go', () => { save.taught = true; persist(); h.play(); }], ['#again', h.play], ['#resume', h.resume], ['#pauseBtn', h.pause], ['#quit', h.menu], ['#home', h.menu]]) $(id).onclick = f;
    document.querySelectorAll('.openStash').forEach(b => { b.onclick = () => { this.stash(h.wear); $('#stash').hidden = false; $('#stash .close').focus(); }; });
    $('#stash .close').onclick = () => { $('#stash').hidden = true; };
    document.querySelectorAll('.mute').forEach(b => { b.onclick = () => { h.mute(); this.mute(); }; }); this.mute();
    this.countdown();
    $('#noteView').onclick = () => { $('#noteView').hidden = true; };
  },
  mute() { document.querySelectorAll('.mute').forEach(b => { b.textContent = save.muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', !save.muted); }); },
  screen(name) { document.body.dataset.screen = name; $('#stash').hidden = $('#tutor').hidden = true; if (name === 'menu') $('#best').textContent = save.best ? `Best walk: ${save.best.toLocaleString()} m` : ''; },
  hud(m, s, hearts) {
    $('#dist').textContent = m.toLocaleString() + ' m'; $('#count').textContent = s;
    const H = $('#hearts'); if (+H.dataset.n !== hearts) { H.dataset.n = hearts; H.setAttribute('aria-label', `${hearts} hearts left`); H.replaceChildren(...Array.from({ length: TUNING.hearts }, (_, i) => el('i', i < hearts ? 'on' : 'off'))); }
  },
  // The popsicle twins lean in from a random edge, at a random tilt, clear of the middle of the road.
  cheer(k, sub, unlocked) {
    const spots = ['left', 'right', 'top', 'bottomleft', 'bottomright'].filter(s => s !== lastSpot), spot = lastSpot = spots[Math.floor(Math.random() * spots.length)];
    let i; do i = Math.floor(Math.random() * CHEERS.length); while (i === lastCheer); lastCheer = i;
    const [y, tilt] = { left: [rand(10, 17), rand(18, 58)], right: [rand(10, 17), -rand(18, 58)], top: [0, rand(152, 208)], bottomleft: [0, rand(4, 30)], bottomright: [0, -rand(4, 30)] }[spot];
    const c = $('#cheer'), note = el('small'); note.append(icon(k), el('span', '', sub)); if (unlocked) note.className = 'new';
    c.className = spot; c.style.setProperty('--y', y + '%'); c.style.setProperty('--tilt', tilt + 'deg');
    $('#cheer .say').replaceChildren(el('b', '', `Go ${NAMES.girl}!`), el('span', '', CHEERS[i]), note);
    void c.offsetWidth; c.classList.add('show'); clearTimeout(cheerT); cheerT = setTimeout(() => c.classList.remove('show'), 3000);
  },
  flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
  // Hold the start button back until the big moment. Safe to leave open: it unlocks by itself.
  countdown() {
    const opens = OPENS_AT ? Date.parse(OPENS_AT) : 0; if (new URLSearchParams(location.search).has('early')) return;
    const parts = [...document.querySelectorAll('#wait b')], wrap = $('#wrap'); let timer, was = false;
    $('#wait .until').textContent = `Don't open until ${new Date(opens).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}!`;
    const tick = () => {
      const s = Math.ceil((opens - Date.now()) / 1000), locked = s > 0;
      document.body.classList.toggle('locked', locked); $('#wait').hidden = !locked;
      if (locked) { was = true; wrap.hidden = false; [s / 3600, s / 60 % 60, s % 60].forEach((n, i) => { parts[i].textContent = String(Math.floor(n)).padStart(2, '0'); }); return; }
      clearInterval(timer); if (was) { wrap.classList.add('open'); setTimeout(() => { wrap.hidden = true; }, 1800); } // the paper comes off
    };
    timer = setInterval(tick, 250); tick();
  },
  teach() { $('#tutor').hidden = false; $('#go').focus({ preventScroll: true }); }, // shown once, before the very first run
  over({ m, s, got, best, unlocked }) {
    $('#overTitle').textContent = best ? 'New best walk!' : 'Busted!'; $('#rDist').textContent = m.toLocaleString() + ' m'; $('#rCount').textContent = s;
    $('#rItems').replaceChildren(...Object.keys(ITEMS).map(k => { const d = el('div', 'got' + (got[k] ? '' : ' none')); d.append(icon(k), el('span', '', '×' + (got[k] || 0))); return d; }));
    $('#rUnlock').replaceChildren(...unlocked.map(u => el('p', '', u.msg ?? `Unlocked: ${u.name}`)));
  },
  stash(wear) {
    const body = $('#stashBody'); body.replaceChildren();
    for (const cat of ['time', 'dog', 'toy', 'girl', 'notes']) {
      const k = FROM[cat], sec = el('section'), h = el('h3', '', TITLES[cat]), n = nextFor(cat), toys = cat === 'toy', notes = cat === 'notes', row = el('div', 'opts');
      const p = el('p', 'prog'); if (toys) for (const t of ['ball', 'bone', 'lamb']) p.append(icon(t), el('span', '', '×' + save.items[t])); else if (notes) p.append(el('span', '', `${list(cat).filter(u => has(cat, u)).length} of ${list(cat).length} found`)); else p.append(icon(k), el('span', '', `${save.items[k]} collected` + (n ? `. Next unlock at ${n.at}.` : '. All unlocked!')));
      for (const u of list(cat)) {
        const ok = has(cat, u), b = el('button', 'opt', ok ? u.name : toys || notes ? `${ITEMS[u.item].name}: get ${u.at}` : `${u.at} to unlock`); b.disabled = !ok;
        if (cat !== 'notes' && worn(cat).id === u.id) { b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); }
        b.onclick = () => { if (cat === 'notes') { $('#noteText').textContent = u.text; $('#noteView').hidden = false; } else { save.on[cat] = u.id; persist(); wear(); this.stash(wear); } };
        row.append(b);
      }
      sec.append(h, p, row); body.append(sec);
    }
  },
};
