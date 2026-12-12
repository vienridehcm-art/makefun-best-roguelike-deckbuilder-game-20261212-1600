// selftest.js — drives the real engine handlers through whole runs with a bot:
// hero pick, map choices, combat, rewards, shop, rest, events, treasure, bosses.
// Run in the browser with ?selftest=1 or headless: node game/src/selftest.js
import * as E from './engine.js';
import { CARDS, CARD_BY_ID, cardFx, cardCost, needsTarget } from './cards.js';
import { ENEMIES, ENEMY_BY_ID, intentText } from './enemies.js';
import { RELICS, POTIONS, EVENTS } from './relics.js';
import { HEROES, FEATS } from './config.js';
import { reachableFrom, canReachBoss, MAP_ROWS } from './mapgen.js';

function assert(cond, msg) { if (!cond) throw new Error(msg); }

function botCombat(run, seen) {
  let guard = 0;
  while (run.screen === 'combat' && guard++ < 300) {
    const c = run.combat;
    // conservation: every deck card is in exactly one pile
    const total = c.hand.length + c.drawPile.length + c.discard.length + c.exhaust.length + c.powers.length;
    assert(total === run.deck.length, `card conservation broken: ${total} vs deck ${run.deck.length}`);
    assert(c.energy >= 0, 'negative energy');
    assert(c.hand.length <= 10, 'hand over 10');
    // potion: heal when hurt, bomb when it finishes foes
    const healIdx = run.potions.indexOf('heal-potion');
    if (healIdx >= 0 && run.hp < run.maxHp * 0.4) { E.usePotion(run, healIdx, null); seen.potions++; continue; }
    // play the best affordable card repeatedly
    let played = true, inner = 0;
    while (played && run.screen === 'combat' && inner++ < 30) {
      played = false;
      const incoming = c.foes.filter((f) => f.hp > 0 && f.intent.kind === 'atk')
        .reduce((sum, f) => sum + (f.intent.v + f.str) * (f.intent.hits || 1), 0);
      let best = -1, bestScore = -1;
      c.hand.forEach((card, i) => {
        if (c.energy < cardCost(card)) return;
        const fx = cardFx(card), def = CARD_BY_ID[card.id];
        let score = 1;
        if (fx.energy || fx.draw) score += 40;
        if (def.type === 'power') score += 35;
        if (fx.dmg) score += fx.dmg * (fx.hits || 1) * (fx.aoe ? 1.8 : 1);
        if (fx.poison || fx.burn) score += (fx.poison || 0) * 2 + (fx.burn || 0) * 2;
        if (fx.block) score += incoming > c.playerBlock ? fx.block * 1.6 : fx.block * 0.25;
        if (fx.heal) score += run.hp < run.maxHp * 0.7 ? fx.heal * 1.5 : -5;
        if (fx.weak || fx.vuln) score += 9;
        if (fx.self && run.hp <= fx.self + 4) score = -99;
        if (score > bestScore) { bestScore = score; best = i; }
      });
      if (best >= 0 && bestScore > 0) {
        const card = c.hand[best];
        let target = null;
        if (needsTarget(card)) {
          const alive = c.foes.map((f, i) => [f, i]).filter(([f]) => f.hp > 0);
          alive.sort((a, b) => a[0].hp - b[0].hp);
          target = alive[0][1];
        }
        assert(E.playCard(run, best, target), `bot could not play ${card.id}`);
        seen.cards++;
        played = true;
      }
    }
    if (run.screen !== 'combat') break;
    // intent honesty: what foes announced is what they do
    const announced = c.foes.map((f) => (f.hp > 0 ? f.intent.kind : null));
    E.endTurn(run);
    for (const action of c.lastEnemyActions) {
      assert(announced[action.foeIndex] === action.kind,
        `intent mismatch: announced ${announced[action.foeIndex]}, did ${action.kind}`);
      seen.intents++;
    }
  }
  assert(guard < 300, 'combat did not terminate');
}

export function botRun(heroId, seed, mode = 'standard', asc = 0) {
  const run = E.createRun(heroId, mode, asc, seed);
  const seen = { cards: 0, intents: 0, potions: 0, kinds: new Set() };
  let guard = 0;
  while (run.screen !== 'end' && guard++ < 120) {
    if (run.screen === 'map') {
      const map = E.currentMap(run);
      const options = run.available.map((id) => map.byId[id]);
      assert(options.length > 0, 'map dead end: no available rooms');
      const hpFrac = run.hp / run.maxHp;
      const pick = options.find((n) => n.kind === 'boss')
        || (hpFrac < 0.5 && options.find((n) => n.kind === 'rest'))
        || options.find((n) => n.kind === 'treasure')
        || (run.gold > 130 && options.find((n) => n.kind === 'shop'))
        || (hpFrac > 0.72 && options.find((n) => n.kind === 'elite'))
        || options.find((n) => n.kind === 'event' && !seen.kinds.has('event'))
        || options.find((n) => n.kind === 'combat')
        || options[0];
      seen.kinds.add(pick.kind);
      assert(E.enterNode(run, pick.id), `could not enter ${pick.kind}`);
    } else if (run.screen === 'combat') botCombat(run, seen);
    else if (run.screen === 'reward') {
      let best = 0, bestScore = -1;
      run.reward.cards.forEach((card, i) => {
        const fx = cardFx(card);
        const score = (fx.dmg || 0) * (fx.hits || 1) + (fx.block || 0) + (CARD_BY_ID[card.id].rarity === 'rare' ? 12 : 0);
        if (score > bestScore) { bestScore = score; best = i; }
      });
      E.chooseReward(run, best);
    } else if (run.screen === 'shop') {
      let bought = true, inner = 0;
      while (bought && inner++ < 8) {
        bought = false;
        const ri = run.shop.relics.findIndex((r) => !r.sold && run.gold >= r.price + 40);
        if (ri >= 0) bought = E.shopBuy(run, 'relics', ri);
        else {
          const ci = run.shop.cards.findIndex((r) => !r.sold && run.gold >= r.price + 60);
          if (ci >= 0) bought = E.shopBuy(run, 'cards', ci);
        }
      }
      const basic = run.deck.findIndex((c) => !c.up && CARD_BY_ID[c.id].rarity === 'common' && run.deck.length > 12);
      if (basic >= 0 && run.gold >= run.shop.removePrice + 80) E.shopRemove(run, basic);
      E.leaveShop(run);
    } else if (run.screen === 'rest') {
      const upIdx = run.deck.findIndex((c) => !c.up);
      if (run.hp < run.maxHp * 0.62 || upIdx < 0) E.restHeal(run);
      else E.restUpgrade(run, upIdx);
    } else if (run.screen === 'event') {
      let done = false;
      for (let i = 0; i < run.event.choices.length && !done; i++) done = E.chooseEvent(run, i);
      assert(done, 'no event choice worked');
      E.leaveEvent(run);
    } else if (run.screen === 'treasure') E.claimTreasure(run);
    else throw new Error(`unknown screen ${run.screen}`);
  }
  assert(run.screen === 'end', `run did not end (screen ${run.screen})`);
  return { run, seen };
}

export function runSelftest() {
  // catalogue counts match the title-screen claims
  assert(CARDS.length === 90, `cards ${CARDS.length} != 90`);
  assert(ENEMIES.length === 48, `foes ${ENEMIES.length} != 48`);
  assert(ENEMIES.filter((e) => e.tier === 'normal').length === 36, 'normal foes != 36');
  assert(ENEMIES.filter((e) => e.tier === 'elite').length === 9, 'elites != 9');
  assert(ENEMIES.filter((e) => e.tier === 'boss').length === 3, 'bosses != 3');
  assert(RELICS.length === 42, `relics ${RELICS.length} != 42`);
  assert(POTIONS.length === 12, 'potions != 12');
  assert(EVENTS.length === 14, 'events != 14');
  assert(HEROES.length === 3 && FEATS.length === 24, 'heroes/feats count');
  for (const hero of HEROES) {
    assert(hero.deck.length === 10, `${hero.id} starter deck`);
    for (const id of hero.deck) assert(CARD_BY_ID[id], `starter card ${id} missing`);
  }
  // maps: every node reachable from start, every node can reach the boss
  let mapNodes = 0;
  for (const seed of ['alpha', 'beta', 'gamma']) {
    const run = E.createRun('ember', 'standard', 0, seed);
    for (const map of run.maps) {
      assert(map.rows.length === MAP_ROWS, 'map rows');
      const fromStart = reachableFrom(map, map.rows[0].map((n) => n.id));
      const toBoss = canReachBoss(map);
      for (const node of map.nodes) {
        assert(fromStart.has(node.id), `node ${node.id} unreachable from start`);
        assert(toBoss.has(node.id), `node ${node.id} cannot reach boss`);
        mapNodes++;
      }
      const kinds = new Set(map.nodes.map((n) => n.kind));
      for (const k of ['combat', 'elite', 'event', 'shop', 'rest', 'treasure', 'boss'])
        assert(kinds.has(k), `act map missing ${k}`);
    }
  }
  // determinism: same seed, same first map and same first combat foes
  const a = E.createRun('tide', 'standard', 0, 'deterministic-7');
  const b = E.createRun('tide', 'standard', 0, 'deterministic-7');
  assert(JSON.stringify(a.maps[0].nodes.map((n) => n.kind)) === JSON.stringify(b.maps[0].nodes.map((n) => n.kind)), 'map determinism');
  E.enterNode(a, a.available[0]); E.enterNode(b, b.available[0]);
  assert(a.combat.foes.map((f) => f.id).join() === b.combat.foes.map((f) => f.id).join(), 'combat determinism');
  assert(a.combat.hand.map((c) => c.id).join() === b.combat.hand.map((c) => c.id).join(), 'hand determinism');
  // full bot runs across heroes/seeds until a win; all room kinds visited overall
  const allKinds = new Set();
  let wins = 0, attempts = 0, totalCards = 0, totalIntents = 0, bestRun = null;
  for (const hero of HEROES) {
    for (let s = 0; s < 14 && wins === 0; s++) {
      attempts++;
      const { run, seen } = botRun(hero.id, `selftest-${hero.id}-${s}`);
      seen.kinds.forEach((k) => allKinds.add(k));
      totalCards += seen.cards; totalIntents += seen.intents;
      if (run.result.won) { wins++; bestRun = run; }
    }
    if (wins) break;
  }
  assert(wins >= 1, `bot never won in ${attempts} attempts`);
  for (const k of ['combat', 'elite', 'event', 'shop', 'rest', 'treasure', 'boss'])
    assert(allKinds.has(k), `bot never visited ${k}`);
  assert(bestRun.stats.bosses === 3, `winning run bosses ${bestRun.stats.bosses}`);
  assert(bestRun.act === 3, 'winning run reached act 3');
  // intent NUMBERS: displayed per-hit damage == HP actually lost (no Block),
  // across Weak foe / Vulnerable player / Ascension foeDmg / multi-hit / STR.
  let intentCases = 0;
  const intentCase = (label, setup) => {
    const run = E.createRun(setup.hero || 'ember', setup.mode || 'standard', setup.asc || 0, `intent-${label}`);
    E.enterNode(run, run.available[0]);
    const c = run.combat;
    const foe = E.makeFoe(run, ENEMY_BY_ID['rust-knight']);
    foe.hp = foe.maxHp = 500; foe.str = setup.str || 0; foe.weak = setup.weak || 0;
    foe.intent = { kind: 'atk', v: setup.v, hits: setup.hits || 1 };
    c.foes = [foe]; c.playerBlock = 0; c.vuln = setup.vuln || 0; c.thorns = 0; c.regen = 0;
    run.hp = run.maxHp = 500;
    const shown = Number(intentText(foe.intent, foe, run).match(/\d+/)[0]);
    const before = run.hp;
    E.endTurn(run);
    const lost = before - run.hp;
    assert(lost === shown * (setup.hits || 1),
      `intent ${label}: shown ${shown}x${setup.hits || 1} but lost ${lost}`);
    intentCases++;
  };
  intentCase('base', { v: 8 });
  intentCase('weak-foe', { v: 8, weak: 2 });            // 8 -> 6
  intentCase('vuln-player', { v: 8, vuln: 2 });         // 8 -> 12
  intentCase('weak-and-vuln', { v: 8, weak: 1, vuln: 1 }); // floor(6)*1.5 = 9
  intentCase('asc9', { v: 8, mode: 'ascension', asc: 9 }); // +3 foeDmg -> 11
  intentCase('asc9-weak-vuln', { v: 8, weak: 1, vuln: 1, mode: 'ascension', asc: 9 });
  intentCase('multi-hit-weak', { v: 5, hits: 2, weak: 2 }); // cover shot: 3x2
  intentCase('str-and-weak', { v: 10, str: 3, weak: 1 });
  // thorns kill mid-multi-hit stops the remaining hits
  {
    const run = E.createRun('thorn', 'standard', 0, 'thorns-break');
    E.enterNode(run, run.available[0]);
    const foe = E.makeFoe(run, ENEMY_BY_ID['rust-knight']);
    foe.hp = 2; foe.intent = { kind: 'atk', v: 5, hits: 3 };
    run.combat.foes = [foe]; run.combat.playerBlock = 0; run.combat.thorns = 5; run.combat.regen = 0;
    run.maxHp = 100; run.hp = 90; // thorn-seed heals 6 after combat: 90-5+6=91
    E.endTurn(run);
    assert(run.hp === 91, `thorns break: hp ${run.hp} != 91 (only first hit lands)`);
  }
  // poison/burn on foes ignore Block and Vulnerable
  {
    const run = E.createRun('thorn', 'standard', 0, 'dot-bypass');
    E.enterNode(run, run.available[0]);
    const foe = E.makeFoe(run, ENEMY_BY_ID['rust-knight']);
    foe.hp = foe.maxHp = 100; foe.block = 20; foe.vuln = 2; foe.poison = 6; foe.burn = 4;
    foe.intent = { kind: 'block', v: 5 };
    run.combat.foes = [foe]; run.combat.regen = 0;
    E.endTurn(run);
    assert(foe.hp === 90, `dot bypass: foe hp ${foe.hp} != 90 (6 poison + 4 burn, no block/vuln)`);
  }
  // Storm Compass: +8 once (first hit, first target), not per hit / per target
  {
    const run = E.createRun('ember', 'standard', 0, 'storm-once');
    E.addRelic(run, 'storm-compass');
    E.enterNode(run, run.available[0]);
    const c = run.combat;
    const f1 = E.makeFoe(run, ENEMY_BY_ID['rust-knight']); f1.hp = f1.maxHp = 200;
    const f2 = E.makeFoe(run, ENEMY_BY_ID['rust-knight']); f2.hp = f2.maxHp = 200;
    c.foes = [f1, f2]; c.str = 0; c.weak = 0; c.energy = 9;
    c.hand = [E.inst('twin-strokes')]; // 4x2 -> (4+8)+4 = 16
    assert(E.playCard(run, 0, 0), 'storm twin-strokes play');
    assert(f1.hp === 184, `storm multi-hit: foe hp ${f1.hp} != 184`);
    const run2 = E.createRun('ember', 'standard', 0, 'storm-aoe');
    E.addRelic(run2, 'storm-compass');
    E.enterNode(run2, run2.available[0]);
    const g1 = E.makeFoe(run2, ENEMY_BY_ID['rust-knight']); g1.hp = g1.maxHp = 200;
    const g2 = E.makeFoe(run2, ENEMY_BY_ID['rust-knight']); g2.hp = g2.maxHp = 200;
    run2.combat.foes = [g1, g2]; run2.combat.str = 0; run2.combat.weak = 0; run2.combat.energy = 9;
    run2.combat.hand = [E.inst('sweeping-prose')]; // 5 to ALL -> 13 + 5
    assert(E.playCard(run2, 0, null), 'storm aoe play');
    assert(g1.hp === 187 && g2.hp === 195, `storm aoe: ${g1.hp}/${g2.hp} != 187/195`);
  }
  // elite/boss feats unlock on the kill, not on entering the room
  {
    const run = E.createRun('ember', 'standard', 0, 'feat-kill');
    const eliteNode = run.maps[0].nodes.find((n) => n.kind === 'elite');
    run.available = [eliteNode.id];
    E.enterNode(run, eliteNode.id);
    assert(!run.feats.includes('Elite Slayer') && run.stats.elites === 0, 'elite feat on entry');
    const elite = run.combat.foes.find((f) => f.def.tier === 'elite');
    E.damageFoe(run, elite, 9999);
    assert(run.feats.includes('Elite Slayer') && run.stats.elites === 1, 'elite feat on kill');
    const boss = E.makeFoe(run, ENEMY_BY_ID['keeper-of-tides']);
    run.combat.foes.push(boss);
    assert(!run.feats.includes('Boss Breaker'), 'boss feat before kill');
    E.damageFoe(run, boss, 9999);
    assert(run.feats.includes('Boss Breaker') && run.stats.bosses === 1, 'boss feat on kill');
  }
  // boss phase 2 below 50% HP: +3 STR, biggest attack telegraphed next turn
  {
    const run = E.createRun('ember', 'standard', 0, 'boss-phase');
    E.enterNode(run, run.available[0]);
    const boss = E.makeFoe(run, ENEMY_BY_ID['keeper-of-tides']);
    boss.hp = Math.floor(boss.maxHp * 0.4); boss.intent = { kind: 'block', v: 5 };
    run.combat.foes = [boss]; run.combat.regen = 0; run.hp = run.maxHp = 200;
    E.endTurn(run);
    assert(boss.phase === 2 && boss.str === 3, `boss phase: phase ${boss.phase} str ${boss.str}`);
    assert(boss.intent.kind === 'atk' && boss.intent.v === 18, 'boss phase intent = biggest atk');
  }
  // Clock Vault label matches its fx (random relic, not a potion slot)
  const clock = EVENTS.find((e) => e.id === 'clock-vault');
  assert(clock.choices[0].fx.relic === 1 && !clock.choices[0].label.includes('potion slot'), 'clock vault label');
  // modes construct cleanly
  const daily = E.createRun('thorn', 'daily', 0);
  assert(daily.seed.startsWith('daily-'), 'daily seed');
  const asc = E.createRun('ember', 'ascension', 10, 'asc-test');
  assert(asc.mods.foeHp > 1.5, 'ascension scaling');
  const lines = [
    `SELFTEST PASS (90 cards, 48 foes = 36 normal + 9 elites + 3 bosses, 42 relics, 14 events, 12 potions,`,
    ` 3 heroes, 3 acts × ${MAP_ROWS} rows, ${mapNodes} map nodes reachable, bot won in ${attempts} attempt(s):`,
    ` deck ${bestRun.deck.length}, relics ${bestRun.relics.length}, score ${bestRun.result.score},`,
    ` ${totalCards} cards played, ${totalIntents} intents verified + ${intentCases} numeric intent cases, all 7 room kinds visited)`,
  ];
  return lines;
}

if (typeof window === 'undefined') {
  try { console.log(runSelftest().join('\n')); }
  catch (err) { console.error(`SELFTEST FAIL: ${err.message}`); process.exit(1); }
}
