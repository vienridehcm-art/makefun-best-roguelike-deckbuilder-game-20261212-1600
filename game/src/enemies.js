// enemies.js — 48 foes: 36 regular (12 per act), 9 elites (3 per act), 3 act bosses.
// moves cycle in order; each move is the telegraphed intent shown before it happens.
// move kinds: atk(v,hits) block buff(str) weak vuln poison burn heal summon(foeId)
const E = (id, name, act, tier, hp, shape, color, moves) => ({ id, name, act, tier, hp, shape, color, moves });
const atk = (v, hits = 1) => ({ kind: 'atk', v, hits });
const blk = (v) => ({ kind: 'block', v });
const buff = (v) => ({ kind: 'buff', v });
const weak = (v) => ({ kind: 'weak', v });
const vuln = (v) => ({ kind: 'vuln', v });
const pois = (v) => ({ kind: 'poison', v });
const burn = (v) => ({ kind: 'burn', v });
const heal = (v) => ({ kind: 'heal', v });
const summon = (id) => ({ kind: 'summon', id });

export const ENEMIES = [
  // ---- Act I regulars (12) ----
  E('silt-crab','Silt Crab',1,'normal',28,'crab','#3cc8ff',[atk(6),blk(8),atk(8)]),
  E('drowned-scribe','Drowned Scribe',1,'normal',24,'wraith','#9fd8ff',[atk(5),weak(1),atk(7)]),
  E('ink-leech','Ink Leech',1,'normal',20,'serpent','#5a7ddc',[pois(3),atk(4),atk(6)]),
  E('moss-golem','Moss Golem',1,'normal',38,'golem','#7ddc5a',[atk(9),atk(9),blk(10)]),
  E('page-bat','Page Bat',1,'normal',18,'bat','#c89bff',[atk(3,2),atk(5),atk(3,2)]),
  E('rust-knight','Rust Knight',1,'normal',34,'knight','#b8c4d4',[atk(8),blk(9),atk(11)]),
  E('flood-spider','Flood Spider',1,'normal',22,'spider','#3c8cff',[atk(5),pois(2),atk(7)]),
  E('candle-imp','Candle Imp',1,'normal',21,'imp','#ffb03c',[burn(3),atk(6),atk(6)]),
  E('tome-mimic','Tome Mimic',1,'normal',30,'mimic','#ff6b5a',[atk(10),atk(6),buff(2)]),
  E('reed-stalker','Reed Stalker',1,'normal',26,'beast','#5affa0',[atk(7),atk(4,2),weak(1)]),
  E('brine-witch','Brine Witch',1,'normal',25,'witch','#3cc8ff',[vuln(1),atk(8),heal(6)]),
  E('shelf-serpent','Shelf Serpent',1,'normal',29,'serpent','#7ddc5a',[atk(6),pois(3),atk(9)]),
  // ---- Act II regulars (12) ----
  E('ember-hound','Ember Hound',2,'normal',36,'beast','#ff7a3c',[atk(9),atk(5,2),burn(2)]),
  E('ash-knight','Ash Knight',2,'normal',48,'knight','#ff9a3c',[atk(11),blk(12),atk(14)]),
  E('coal-golem','Coal Golem',2,'normal',56,'golem','#8a5a3c',[atk(13),blk(14),atk(13)]),
  E('spark-sprite','Spark Sprite',2,'normal',28,'orb','#ffd94d',[atk(4,3),burn(3),atk(8)]),
  E('furnace-cultist','Furnace Cultist',2,'normal',38,'cultist','#ff6b5a',[buff(3),atk(10),atk(12)]),
  E('smoke-wraith','Smoke Wraith',2,'normal',34,'wraith','#b8c4d4',[weak(2),atk(11),atk(7,2)]),
  E('magma-slug','Magma Slug',2,'normal',44,'slug','#ff7a3c',[burn(4),atk(10),blk(10)]),
  E('glass-scorpion','Glass Scorpion',2,'normal',37,'spider','#ffd94d',[pois(4),atk(9),atk(12)]),
  E('bell-ringer','Bell Ringer',2,'normal',42,'cultist','#c89bff',[vuln(2),atk(12),heal(8)]),
  E('cinder-bat','Cinder Bat',2,'normal',30,'bat','#ff9a3c',[atk(5,2),atk(9),burn(2)]),
  E('iron-librarian','Iron Librarian',2,'normal',50,'golem','#9fd8ff',[blk(16),atk(13),buff(2)]),
  E('thorn-revenant','Thorn Revenant',2,'normal',45,'plant','#7ddc5a',[atk(11),pois(4),atk(8,2)]),
  // ---- Act III regulars (12) ----
  E('void-scribe','Void Scribe',3,'normal',52,'wraith','#c89bff',[atk(13),weak(2),atk(9,2)]),
  E('star-knight','Star Knight',3,'normal',64,'knight','#c8e6ff',[atk(15),blk(16),atk(18)]),
  E('eclipse-orb','Eclipse Orb',3,'normal',46,'orb','#8a5aff',[vuln(2),atk(14),buff(3)]),
  E('grave-moth','Grave Moth',3,'normal',42,'bat','#b8c4d4',[pois(5),atk(8,2),weak(1)]),
  E('obsidian-golem','Obsidian Golem',3,'normal',76,'golem','#5a4a7a',[atk(17),blk(18),atk(17)]),
  E('hex-weaver','Hex Weaver',3,'normal',50,'spider','#c89bff',[pois(5),atk(13),heal(10)]),
  E('dusk-serpent','Dusk Serpent',3,'normal',58,'serpent','#7a5aff',[atk(14),burn(4),atk(10,2)]),
  E('hollow-king','Hollow Courtier',3,'normal',60,'cultist','#ffd94d',[buff(3),atk(15),vuln(2)]),
  E('mirror-imp','Mirror Imp',3,'normal',44,'imp','#9fd8ff',[atk(7,3),weak(2),atk(13)]),
  E('thorn-titan','Thorn Titan',3,'normal',70,'plant','#5affa0',[atk(16),pois(5),blk(14)]),
  E('ash-oracle','Ash Oracle',3,'normal',54,'witch','#ff9a3c',[burn(5),atk(14),heal(10)]),
  E('last-bookworm','Last Bookworm',3,'normal',48,'slug','#c8e64d',[atk(12),atk(6,3),buff(2)]),
  // ---- Elites (9, three per act) ----
  E('floodgate-warden','Floodgate Warden',1,'elite',78,'golem','#3cc8ff',[atk(12),blk(14),atk(7,2),buff(2)]),
  E('ink-queen','Ink Queen',1,'elite',70,'witch','#5a7ddc',[summon('ink-leech'),atk(11),weak(2),atk(14)]),
  E('rust-champion','Rust Champion',1,'elite',84,'knight','#ffb03c',[atk(14),atk(8,2),blk(12),buff(2)]),
  E('pyre-bishop','Pyre Bishop',2,'elite',105,'cultist','#ff7a3c',[burn(5),atk(16),heal(12),atk(10,2)]),
  E('slag-titan','Slag Titan',2,'elite',125,'golem','#ff6b5a',[atk(18),blk(18),atk(12,2),buff(3)]),
  E('ember-duelist','Ember Duelist',2,'elite',98,'knight','#ffd94d',[atk(9,3),weak(2),atk(18),blk(14)]),
  E('void-archivist','Void Archivist',3,'elite',140,'wraith','#c89bff',[summon('page-bat'),atk(18),vuln(2),atk(12,2)]),
  E('eclipse-knight','Eclipse Knight',3,'elite',150,'knight','#8a5aff',[atk(20),blk(20),atk(11,3),buff(3)]),
  E('thorn-matriarch','Thorn Matriarch',3,'elite',135,'plant','#7ddc5a',[pois(7),atk(17),heal(14),atk(10,2)]),
  // ---- Bosses (3, one per act) ----
  E('keeper-of-tides','Keeper of Tides',1,'boss',150,'serpent','#3cc8ff',[atk(14),summon('page-bat'),atk(9,2),weak(2),atk(18),blk(16)]),
  E('furnace-sovereign','Furnace Sovereign',2,'boss',210,'golem','#ff7a3c',[atk(18),burn(5),atk(11,2),buff(3),atk(24),blk(20)]),
  E('the-last-page','THE LAST PAGE',3,'boss',280,'orb','#ff3c78',[atk(20),summon('void-scribe'),vuln(2),atk(13,3),buff(3),atk(28),heal(16)]),
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));
export const INTENT_ICON = { atk: '⚔', block: '🛡', buff: '✊', weak: '▽', vuln: '◎', poison: '☣', burn: '♨', heal: '✚', summon: '✦' };
// Exact per-hit damage the player will take before Block: base + foe STR +
// Ascension foeDmg, floored ×0.75 if the foe is Weak (executeMove), then
// rounded ×1.5 if the player is Vulnerable (hurtPlayer). ctx is the run
// ({mods, combat}) or null for a context-free label.
export function intentDamage(move, foe, ctx = null) {
  let per = move.v + (foe ? (foe.str || 0) : 0) + (ctx && ctx.mods ? ctx.mods.foeDmg : 0);
  if (foe && foe.weak > 0) per = Math.floor(per * 0.75);
  if (ctx && ctx.combat && ctx.combat.vuln > 0) per = Math.round(per * 1.5);
  return per;
}
export function intentText(move, foe, ctx = null) {
  switch (move.kind) {
    case 'atk': return `⚔ ${intentDamage(move, foe, ctx)}${move.hits > 1 ? `×${move.hits}` : ''}`;
    case 'block': return `🛡 ${move.v}`;
    case 'buff': return `✊ +${move.v} STR`;
    case 'weak': return `▽ Weak ${move.v}`;
    case 'vuln': return `◎ Vuln ${move.v}`;
    case 'poison': return `☣ Poison ${move.v}`;
    case 'burn': return `♨ Burn ${move.v}`;
    case 'heal': return `✚ Heal ${move.v}`;
    case 'summon': return '✦ Summon';
    default: return move.kind;
  }
}
