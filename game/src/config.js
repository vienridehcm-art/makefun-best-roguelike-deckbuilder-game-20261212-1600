// config.js — the catalogue frame: heroes, acts, modes, ascension, feats, room kinds.
export const GAME_TITLE = 'EMBER LEDGER';
export const GAME_SUB = 'Cards of the Sunken Vault';

export const HEROES = [
  { id: 'ember', name: 'Sera, Ember Alchemist', short: 'EMBER', icon: '♨', color: '#ff7a3c', dark: '#33150a',
    hp: 72, gold: 99, relic: 'ember-lens', shape: 'alchemist',
    blurb: 'Burns the vault down page by page. Strength and Burn combos.',
    deck: ['ember-jab','ember-jab','ember-jab','ember-jab','cinder-guard','cinder-guard','cinder-guard','cinder-guard','kindling','stoke-flames'] },
  { id: 'tide', name: 'Maren, Tide Oracle', short: 'TIDE', icon: '≈', color: '#3cc8ff', dark: '#0a2e44',
    hp: 90, gold: 99, relic: 'tide-pearl', shape: 'oracle',
    blurb: 'Draws deep, blocks high, drowns foes in Weak and Poison.',
    deck: ['tide-slash','tide-slash','tide-slash','tide-slash','wave-guard','wave-guard','wave-guard','wave-guard','pearl-insight','undertow'] },
  { id: 'thorn', name: 'Bram, Thorn Warden', short: 'THORN', icon: '❦', color: '#7ddc5a', dark: '#17300f',
    hp: 80, gold: 99, relic: 'thorn-seed', shape: 'warden',
    blurb: 'Poison, thorns and regrowth. Wins the long fight every time.',
    deck: ['thorn-jab','thorn-jab','thorn-jab','thorn-jab','bark-guard','bark-guard','bark-guard','bark-guard','spore-cloud','healing-sap'] },
];

export const ACTS = [
  { name: 'Act I — The Flooded Stacks', sky: ['#0d2b3d', '#123f52', '#1a5a6b'], ground: '#0a1f2b', accent: '#3cc8ff' },
  { name: 'Act II — The Ember Galleries', sky: ['#2b120d', '#4a1e10', '#6b2d14'], ground: '#1f0f0a', accent: '#ff7a3c' },
  { name: 'Act III — The Vault of the Last Page', sky: ['#1c1030', '#2d1850', '#45206b'], ground: '#130a24', accent: '#c89bff' },
];

export const MODES = [
  { id: 'standard', name: 'Standard Run', blurb: 'A fresh seed, three acts, one vault.' },
  { id: 'daily', name: 'Daily Vault', blurb: 'Today’s seed — same vault for everyone.' },
  { id: 'ascension', name: 'Ascension', blurb: 'Pick a level 1–10: meaner foes, richer score.' },
];
export const ASCENSION_MAX = 10;
export function ascensionMods(level) {
  return {
    foeHp: 1 + level * 0.06, foeDmg: Math.floor(level / 3),
    startHpLoss: level >= 5 ? 8 : 0, shopPrice: 1 + level * 0.05,
    scoreMult: 1 + level * 0.25,
  };
}

export const ROOM_KINDS = {
  combat:   { icon: '⚔', label: 'Combat',   color: '#ff6b5a' },
  elite:    { icon: '♛', label: 'Elite',    color: '#ffb03c' },
  event:    { icon: '?', label: 'Event',    color: '#c89bff' },
  shop:     { icon: '$', label: 'Shop',     color: '#ffd94d' },
  rest:     { icon: '☾', label: 'Rest',     color: '#7ddc5a' },
  treasure: { icon: '◆', label: 'Treasure', color: '#3cc8ff' },
  boss:     { icon: '☠', label: 'BOSS',     color: '#ff3c78' },
};

export const FEATS = [
  'First Blood', 'Elite Slayer', 'Boss Breaker', 'Vault Conqueror', 'Rich Reader',
  'Deck Architect', 'Relic Hoarder', 'Potion Master', 'Flawless Fight', 'Pyromancer',
  'Poisoner', 'Iron Wall', 'Speed Reader', 'High Roller', 'Ascendant',
  'Daily Diver', 'Thorn Saint', 'Tide Turner', 'Ember Heart', 'Cartographer',
  'Eventful', 'Shopaholic', 'Well Rested', 'Last Page',
];

export const STATUS_INFO = {
  str:    { icon: '✊', label: 'Strength', color: '#ff9a3c' },
  dex:    { icon: '◈', label: 'Dexterity', color: '#3cc8ff' },
  weak:   { icon: '▽', label: 'Weak', color: '#b8c4d4' },
  vuln:   { icon: '◎', label: 'Vulnerable', color: '#ff6b5a' },
  poison: { icon: '☣', label: 'Poison', color: '#7ddc5a' },
  burn:   { icon: '♨', label: 'Burn', color: '#ff7a3c' },
  regen:  { icon: '✚', label: 'Regen', color: '#5affa0' },
  thorns: { icon: '✸', label: 'Thorns', color: '#c8e64d' },
  block:  { icon: '🛡', label: 'Block', color: '#9fd8ff' },
};
