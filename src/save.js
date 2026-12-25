import { UNLOCKS, LOVE_NOTES } from './config.js';
const KEY = 'grand-theft-schmibble-v1';
const fresh = () => ({ best: 0, schmibbs: 0, items: { coffee: 0, pasta: 0, slider: 0, vape: 0 }, on: { time: 'day', dog: 'classic', girl: 'beach' }, muted: false, seen: false });
let data = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'), f = fresh(); data = { ...f, ...d, items: { ...f.items, ...d.items }, on: { ...f.on, ...d.on } }; } catch { /* private browsing: play without saving */ }
export const save = data;
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ } };
export const FROM = { time: 'coffee', dog: 'pasta', girl: 'slider', notes: 'vape' };
export const list = (cat) => (cat === 'notes' ? LOVE_NOTES.map((n, i) => ({ ...n, id: 'note' + i, name: 'Love note ' + (i + 1) })) : UNLOCKS[cat]);
export const has = (cat, u) => save.items[FROM[cat]] >= u.at;
export const nextFor = (cat) => list(cat).find(u => !has(cat, u));
export const worn = (cat) => UNLOCKS[cat].find(u => u.id === save.on[cat] && has(cat, u)) || UNLOCKS[cat][0];
