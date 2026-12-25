// Everything you're likely to want to personalise lives in this file.
// This repo is public: anything written here can be read by anyone.

export const NAMES = { girl: 'Bug', dog: 'Ms. Bella Squirrel' };

// The game stays locked, with a countdown on wrapping paper, until this moment. The ending is the time zone (-06:00 is US Central).
// Adding ?early to the link skips the wait. Set to null for no countdown. Either way, the paper rips off each time the game is opened.
export const OPENS_AT = '2026-12-25T08:20:00-06:00';

// Sticky notes. Each one turns up after collecting `at` of its `item`, counted across all runs.
export const LOVE_NOTES = [
  { item: 'coffee', at: 1, text: "Merry Christmas, Bug!" },
  { item: 'pasta', at: 2, text: "It's the bug show, its the one and only one!" },
  { item: 'vape', at: 3, text: "To: Pee. From: Wee. XOXO" },
  { item: 'slider', at: 4, text: "Got anymore of them Schmibbs?" },
  { item: 'lamb', at: 5, text: "I think about you every day :)" },
];

export const LOOKS = {
  skin: '#eeb592', hair: '#e2ad56', roots: '#8c6236', brows: '#8a6038', eyes: '#7a4522',
  fur: '#6a554a', furDark: '#4a3a32', furWhite: '#e9e3da', nose: '#2b2021', leash: '#c89f6a',
};

export const ITEMS = {
  coffee: { name: 'Coffee', unlocks: 'time' },
  pasta: { name: 'Pasta', unlocks: 'dog' },
  slider: { name: 'Sloiders', unlocks: 'girl' },
  vape: { name: 'Vape cartridges' },
  bone: { name: 'Giant bone', unlocks: 'toy' },
  ball: { name: 'Tennis ball', unlocks: 'toy' },
  lamb: { name: 'Lamby', unlocks: 'toy' },
  cash: { name: 'Cash stacks' },
};

// What the popsicle twins shout. Every cheer starts with "Go Bug!".
export const CHEERS = [
  'Wow, great job!', 'Look at you go!', "You're a superstar!", 'Hold on tight!', 'So fast! So brave!', 'That was amazing!',
  "We're your biggest fans!", 'Nice grab!', 'You two are the best!', 'Keep it up!', "Nobody's cooler than you!", 'Double thumbs up!',
];

export const UNLOCKS = {
  toy: [
    { id: 'none', name: 'Nothing', at: 0, item: 'ball' },
    { id: 'ball', name: 'Tennis ball', at: 3, item: 'ball' },
    { id: 'bone', name: 'Giant bone', at: 3, item: 'bone' },
    { id: 'lamb', name: 'Lamby', at: 3, item: 'lamb' },
  ],
  time: [
    { id: 'day', name: 'Beach day', at: 0 },
    { id: 'sunset', name: 'Pink sunset', at: 3 },
    { id: 'night', name: 'Neon night', at: 9 },
  ],
  dog: [
    { id: 'classic', name: 'Tan harness', at: 0, harness: '#c39a68', collar: '#12c2b4', spots: '#ffd92e' },
    { id: 'tank', name: 'Tank & shades', at: 6, item: 'cash', harness: '#17181d', tank: true, shades: true, msg: "Unlocked: Bella's tank & shades" },
    { id: 'shades', name: 'Undercover', at: 3, harness: '#17181d', shades: true },
    { id: 'chain', name: 'Gold chain', at: 8, harness: '#5b2a86', chain: true },
    { id: 'flamingo', name: 'Flamingo boss', at: 15, harness: '#ff5fa2', chain: true, shades: true },
  ],
  girl: [
    { id: 'beach', name: 'Sundress', at: 0, dress: true, top: '#7fa6cf', shorts: '#6f97c2', shoes: '#c9b79c' },
    { id: 'tank', name: 'Tank & shades', at: 6, item: 'cash', top: '#ffffff', shorts: '#4f79ad', shoes: '#ffffff', tank: true, shades: true, msg: "Unlocked: Bug's tank & shades" },
    { id: 'tennis', name: 'Tennis club', at: 3, top: '#f7f7ef', shorts: '#2f9e6b', shoes: '#ffffff', visor: '#2f9e6b' },
    { id: 'vice', name: 'Vice night', at: 8, top: '#18c5c0', shorts: '#f4f0ea', shoes: '#ff4fa0', shades: true },
    { id: 'gold', name: 'Schmibb heiress', at: 15, top: '#e5b13a', shorts: '#2a2030', shoes: '#e5b13a', shades: true, visor: '#e5b13a' },
  ],
};

export const TUNING = {
  hearts: 3,
  laneWidth: 1.9,
  startSpeed: 10, maxSpeed: 18, speedUp: 0.0045, // metres per second, and how much faster per metre walked
  gapStart: 1.6, gapEnd: 1.2, rampOver: 2500,   // seconds between obstacles, easing from start to end over this many metres
  jumpHeight: 1.75, jumpTime: 0.68, slideTime: 0.68,
  invulnerable: 2.4,
  christmasEvery: 150, // metres of Miami, then metres of Christmas, and so on
};

// Banners strung across the road, with their two background colors.
// The first one opens every run; the rest take turns after it.
export const BANNERS = [
  ['MERRY CHRISTMAS BUG!', '#c81e2e', '#1f7a43'],
  ['BUG SHOW: COMING SOON!', '#ff4f9a', '#ff9d3c'],
  ['LONGMONT SOCIAL: CLOSED', '#5b3fc4', '#c2408f'],
  ['GO PEEWEE GO PEEWEE GO!', '#0f8f8a', '#2f6fd0'],
];
