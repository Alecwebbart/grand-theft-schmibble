import { UNLOCKS, LOVE_NOTES } from './config.js';
const KEY = 'grand-theft-schmibble-v1';
const fresh = () => ({ best: 0, schmibbs: 0, items: { coffee: 0, pasta: 0, slider: 0, vape: 0, bone: 0, ball: 0, lamb: 0, cash: 0 }, on: { time: 'day', dog: 'classic', girl: 'beach', toy: 'none' }, muted: false, taught: false });
let data = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'), f = fresh(); data = { ...f, ...d, items: { ...f.items, ...d.items }, on: { ...f.on, ...d.on } }; } catch { /* private browsing: play without saving */ }
export const save = data;
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ } };
export const FROM = { time: 'coffee', dog: 'pasta', girl: 'slider' };
export const list = (cat) => (cat === 'notes' ? LOVE_NOTES.map((n, i) => ({ ...n, id: 'note' + i, name: 'Sticky note ' + (i + 1), msg: 'You found a sticky note!' })) : UNLOCKS[cat]);
const source = (cat, u) => u.item ?? FROM[cat]; // each toy and note counts toward its own unlock
export const has = (cat, u) => save.items[source(cat, u)] >= u.at;
export const nextFor = (cat, item) => list(cat).find(u => !has(cat, u) && (!item || source(cat, u) === item));
// Everything one kind of pickup can unlock, soonest first.
export const goals = (k) => [...Object.keys(UNLOCKS), 'notes'].flatMap(cat => list(cat).filter(u => u.at && source(cat, u) === k)).sort((a, b) => a.at - b.at);
export const worn = (cat) => UNLOCKS[cat].find(u => u.id === save.on[cat] && has(cat, u)) || UNLOCKS[cat][0];
