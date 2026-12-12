// shots.js — screenshot staging. Each shot is a real game state built through
// the engine (real run, real combat, real map), then left for render.js to draw.
import * as E from './engine.js';
import { ENEMY_BY_ID } from './enemies.js';
import { inst } from './engine.js';

function enrichDeck(run, ids) {
  for (const [id, up] of ids) run.deck.push(inst(id, !!up));
}
export function setupShot(ui, name, seed = 'ember-ledger-1') {
  ui.screen = 'game'; ui.overlay = null; ui.selectedCard = ui.selectedPotion = null;
  if (name === 'play') { // title / hero select with the full density line
    ui.screen = 'title'; ui.run = null; ui.heroSel = 0; ui.modeSel = 'ascension'; ui.ascSel = 3;
    ui.meta = { runs: 12, wins: 3, best: 8420 };
    return;
  }
  if (name === 'start') { // mid-combat cover: Act II, three foes, intents up
    const run = E.createRun('ember', 'standard', 0, seed);
    ui.run = run;
    enrichDeck(run, [['cinder-comet',1],['wildfire',0],['focused-mind',0],['iron-bookmark',1],
      ['ember-ink',0],['twin-strokes',1],['healing-verse',0],['ash-storm',0],['coal-skin',0],['spark-chain',1]]);
    for (const id of ['wax-seal','iron-quill','coin-purse','thorn-brooch','candle-stub','lucky-die','storm-compass']) E.addRelic(run, id);
    run.potions = ['fire-potion', 'block-potion', 'energy-potion'];
    run.gold = 186; run.act = 2; run.hp = 54;
    run.stats.rooms = 19; run.stats.combats = 11; run.stats.elites = 2; run.stats.bosses = 1;
    const map = E.currentMap(run);
    const node = map.rows[6].find((n) => n.kind === 'combat') || map.rows[6][0];
    run.available = [node.id];
    E.enterNode(run, node.id);
    const c = run.combat;
    c.foes = ['ash-knight', 'ember-hound', 'furnace-cultist'].map((id) => E.makeFoe(run, ENEMY_BY_ID[id]));
    c.foes[0].hp = 31; c.foes[0].block = 12; c.foes[0].burn = 4; c.foes[0].intent = c.foes[0].def.moves[2];
    c.foes[1].hp = 22; c.foes[1].weak = 2; c.foes[1].intent = c.foes[1].def.moves[1];
    c.foes[2].hp = 38; c.foes[2].str = 3; c.foes[2].vuln = 2; c.foes[2].intent = c.foes[2].def.moves[1];
    c.hand = [inst('cinder-comet', true), inst('ember-jab'), inst('cinder-guard', true),
      inst('wildfire'), inst('kindling')];
    c.energy = 3; c.playerBlock = 9; c.str = 2; c.thorns = 2; c.turn = 4;
    c.drawPile = run.deck.slice(0, 9); c.discard = run.deck.slice(9, 14); c.exhaust = [inst('kindling')];
    run.log = ['Turn 4: 3 energy, hand of 5.', 'Ash Knight intends ⚔ 14 — block or burn it down.',
      'Furnace Cultist is Vulnerable: hits land +50%.'];
    return;
  }
  if (name === 'map') { // Act II map, path traveled, legend + acts panel
    const run = E.createRun('thorn', 'standard', 0, seed);
    ui.run = run;
    enrichDeck(run, [['venom-bloom',1],['thorn-volley',0],['briar-maze',0],['ironwood-strike',1],
      ['spore-cloud',0],['ancient-oak',0],['vine-lash',1],['grow-stronger',0]]);
    for (const id of ['brass-key','healing-flask','venom-vial','merchant-badge','regen-root']) E.addRelic(run, id);
    run.potions = ['heal-potion', 'poison-potion'];
    run.gold = 214; run.act = 2; run.hp = 71;
    run.stats.rooms = 21; run.stats.combats = 12; run.stats.elites = 2; run.stats.bosses = 1;
    run.feats = ['First Blood', 'Elite Slayer', 'Boss Breaker', 'Flawless Fight', 'Cartographer'];
    const map = E.currentMap(run);
    // walk a real path: always follow an actual edge
    let node = map.rows[0][1];
    for (let step = 0; step < 8 && node.next.length; step++) {
      node.done = true;
      const nexts = node.next.map((id) => map.byId[id]);
      node = nexts.find((n) => n.kind === 'elite') || nexts[Math.min(1, nexts.length - 1)];
    }
    run.currentNodeId = null;
    run.available = [node.id, ...map.rows[node.row].filter((n) => n.id !== node.id).slice(0, 1).map((n) => n.id)];
    run.screen = 'map';
    return;
  }
  if (name === 'end') { // victory: final deck, relics, stats, score, feats
    const run = E.createRun('tide', 'ascension', 3, seed);
    ui.run = run;
    enrichDeck(run, [['riptide',1],['tsunami-page',0],['mirror-lake',1],['deep-current',0],
      ['venom-tide',1],['drowning-verse',0],['ebb-and-flow',0],['salt-ward',1],
      ['archive-slam',0],['focused-mind',1],['iron-bookmark',0],['second-reading',1],
      ['abyssal-maw',0],['sirens-call',0]]);
    for (const id of ['brass-key','wax-seal','coin-purse','lucky-die','energy-orb','merchant-badge',
      'storm-compass','blood-ruby','scholar-cap']) E.addRelic(run, id);
    run.potions = ['heal-potion'];
    run.gold = 342; run.act = 3; run.hp = 47;
    Object.assign(run.stats, { rooms: 44, combats: 27, elites: 6, bosses: 3, cardsPlayed: 186,
      damage: 2140, goldEarned: 1680, events: 7, shops: 5, rests: 6, potionsUsed: 9, maxHit: 58, turns: 96, flawless: 5 });
    run.feats = ['First Blood','Elite Slayer','Boss Breaker','Rich Reader','Deck Architect','Relic Hoarder',
      'Potion Master','Flawless Fight','Poisoner','Iron Wall','Ascendant','Tide Turner','Cartographer','Last Page'];
    run.startedAt = performance.now() - 38 * 60 * 1000 - 12000;
    E.finishRun(run, true);
    run.fxEvents = []; // no victory floater behind the panel in the still
    return;
  }
  // default: fresh title
  ui.screen = 'title'; ui.run = null;
}
