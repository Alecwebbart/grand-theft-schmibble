import { ITEMS, NAMES, TUNING } from './config.js';
import { save, persist, list, has, nextFor, worn, FROM } from './save.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const TITLES = { time: 'Time of day', dog: NAMES.dog, girl: NAMES.girl, notes: 'Love notes' };
let icons = {}, toastT = 0;
const icon = (k) => { const i = el('img', 'icon'); i.src = icons[k]; i.alt = ITEMS[k]?.name ?? 'Schmibbs'; return i; };

export const ui = {
  init(ic, h) {
    icons = ic;
    document.querySelectorAll('[data-icon]').forEach(e => e.replaceWith(icon(e.dataset.icon)));
    for (const [id, f] of [['#play', h.play], ['#again', h.play], ['#resume', h.resume], ['#pauseBtn', h.pause], ['#quit', h.menu], ['#home', h.menu]]) $(id).onclick = f;
    document.querySelectorAll('.openStash').forEach(b => { b.onclick = () => { this.stash(h.wear); $('#stash').hidden = false; $('#stash .close').focus(); }; });
    $('#stash .close').onclick = () => { $('#stash').hidden = true; };
    document.querySelectorAll('.mute').forEach(b => { b.onclick = () => { h.mute(); this.mute(); }; }); this.mute();
    $('#noteView').onclick = () => { $('#noteView').hidden = true; };
  },
  mute() { document.querySelectorAll('.mute').forEach(b => { b.textContent = save.muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', !save.muted); }); },
  screen(name) { document.body.dataset.screen = name; $('#stash').hidden = true; if (name === 'menu') $('#best').textContent = save.best ? `Best walk: ${save.best.toLocaleString()} m` : ''; },
  hud(m, s, hearts) {
    $('#dist').textContent = m.toLocaleString() + ' m'; $('#count').textContent = s;
    const H = $('#hearts'); if (+H.dataset.n !== hearts) { H.dataset.n = hearts; H.setAttribute('aria-label', `${hearts} hearts left`); H.replaceChildren(...Array.from({ length: TUNING.hearts }, (_, i) => el('i', i < hearts ? 'on' : 'off'))); }
  },
  toast(k, title, sub) { const t = $('#toast'); t.replaceChildren(icon(k), el('b', '', title), el('span', '', sub)); t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1900); },
  flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
  hint(on) { $('#hint').classList.toggle('show', on); },
  over({ m, s, got, best, unlocked }) {
    $('#overTitle').textContent = best ? 'New best walk!' : 'Busted!'; $('#rDist').textContent = m.toLocaleString() + ' m'; $('#rCount').textContent = s;
    $('#rItems').replaceChildren(...Object.keys(ITEMS).map(k => { const d = el('div', 'got' + (got[k] ? '' : ' none')); d.append(icon(k), el('span', '', '×' + (got[k] || 0))); return d; }));
    $('#rUnlock').replaceChildren(...unlocked.map(u => el('p', '', `Unlocked: ${u.name}`)));
  },
  stash(wear) {
    const body = $('#stashBody'); body.replaceChildren();
    for (const cat of ['time', 'dog', 'girl', 'notes']) {
      const k = FROM[cat], sec = el('section'), h = el('h3', '', TITLES[cat]), n = nextFor(cat), row = el('div', 'opts');
      const p = el('p', 'prog'); p.append(icon(k), el('span', '', `${save.items[k]} collected` + (n ? `. Next unlock at ${n.at}.` : '. All unlocked!')));
      for (const u of list(cat)) {
        const ok = has(cat, u), b = el('button', 'opt', ok ? u.name : `${u.at} to unlock`); b.disabled = !ok;
        if (cat !== 'notes' && worn(cat).id === u.id) { b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); }
        b.onclick = () => { if (cat === 'notes') { $('#noteText').textContent = u.text; $('#noteView').hidden = false; } else { save.on[cat] = u.id; persist(); wear(); this.stash(wear); } };
        row.append(b);
      }
      sec.append(h, p, row); body.append(sec);
    }
  },
};
