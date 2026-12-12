// engine.js — the whole run: heroes, maps, combat, rewards, shop, rest, events.
// No DOM here: input.js calls these handlers, render.js only draws the state,
// and selftest.js drives the same handlers headlessly through full runs.
import { HEROES, ACTS, FEATS, ascensionMods } from './config.js';
import { CARDS, CARD_BY_ID, cardFx, cardCost, cardName, needsTarget } from './cards.js';
import { ENEMIES, ENEMY_BY_ID, intentText } from './enemies.js';
import { RELICS, RELIC_BY_ID, POTIONS, POTION_BY_ID, EVENTS } from './relics.js';
import { generateActMap } from './mapgen.js';
import { Rng, dailySeed } from './rng.js';

let uidCounter = 1;
export const inst = (id, up = false) => ({ id, up, uid: uidCounter++ });

export function relicSum(run, key) {
  let total = 0;
  for (const id of run.relics) total += RELIC_BY_ID[id].fx[key] || 0;
  return total;
}
export function potionSlots(run) { return 3 + relicSum(run, 'potionSlots'); }

export function createRun(heroId, mode = 'standard', ascension = 0, seedText = null) {
  const hero = HEROES.find((h) => h.id === heroId) || HEROES[0];
  const seed = seedText || (mode === 'daily' ? dailySeed() : `vault-${Math.floor(performanceNow())}-${heroId}`);
  const rng = new Rng(seed);
  const mods = ascensionMods(mode === 'ascension' ? ascension : 0);
  const run = {
    hero, mode, ascension: mode === 'ascension' ? ascension : 0, seed, rng, mods,
    hp: hero.hp - mods.startHpLoss, maxHp: hero.hp, gold: hero.gold,
    deck: hero.deck.map((id) => inst(id)), relics: [], potions: [],
    act: 1, maps: [1, 2, 3].map((a) => generateActMap(new Rng(`${seed}-act${a}`), a)),
    currentNodeId: null, available: [], screen: 'map', combat: null,
    reward: null, shop: null, event: null, eventResult: null, treasure: null,
    removePrice: 75, usedRevives: [], feats: [], log: [], fxEvents: [],
    stats: { rooms: 0, combats: 0, elites: 0, bosses: 0, cardsPlayed: 0, damage: 0,
      goldEarned: 0, events: 0, shops: 0, rests: 0, potionsUsed: 0, maxHit: 0, turns: 0, flawless: 0 },
    result: null, startedAt: performanceNow(),
  };
  run.available = run.maps[0].rows[0].map((n) => n.id);
  addRelic(run, hero.relic);
  run.hp = Math.min(run.maxHp, run.hp);
  log(run, `${hero.name} enters ${ACTS[0].name}. Seed ${seed}.`);
  return run;
}
function performanceNow() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }
export function log(run, text) { run.log.push(text); if (run.log.length > 60) run.log.shift(); }
function fx(run, kind, who, amount, text) { run.fxEvents.push({ kind, who, amount, text }); }

export function addRelic(run, id) {
  if (run.relics.includes(id)) { run.gold += 40; return false; }
  run.relics.push(id);
  const f = RELIC_BY_ID[id].fx;
  if (f.maxHp) { run.maxHp += f.maxHp; if (f.maxHp > 0) run.hp += f.maxHp; run.hp = Math.min(run.hp, run.maxHp); }
  if (f.healNow) run.hp = Math.min(run.maxHp, run.hp + f.healNow);
  log(run, `Relic gained: ${RELIC_BY_ID[id].name}.`);
  updateFeats(run);
  return true;
}
export function randomRelic(run, rarities = null) {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id) && r.rarity !== 'starter' &&
    (!rarities || rarities.includes(r.rarity)));
  return pool.length ? run.rng.pick(pool) : null;
}
export function addPotion(run, id) {
  if (run.potions.length >= potionSlots(run)) { run.gold += 20; return false; }
  run.potions.push(id); return true;
}
export function cardPool(run) {
  return CARDS.filter((c) => c.cls === 'any' || c.cls === run.hero.id);
}
export function randomCard(run) {
  const rarity = run.rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10]]);
  const pool = cardPool(run).filter((c) => c.rarity === rarity);
  return run.rng.pick(pool.length ? pool : cardPool(run));
}

// ---------------- map flow ----------------
export function currentMap(run) { return run.maps[run.act - 1]; }
export function enterNode(run, nodeId) {
  if (!run.available.includes(nodeId)) return false;
  const node = currentMap(run).byId[nodeId];
  run.currentNodeId = nodeId;
  run.stats.rooms++;
  log(run, `Entered ${node.kind} room (Act ${run.act}, row ${node.row + 1}).`);
  if (node.kind === 'combat' || node.kind === 'elite' || node.kind === 'boss') startCombat(run, node);
  else if (node.kind === 'shop') { run.shop = makeShop(run); run.screen = 'shop'; run.stats.shops++; }
  else if (node.kind === 'rest') { run.screen = 'rest'; run.stats.rests++; }
  else if (node.kind === 'event') {
    run.event = run.rng.pick(EVENTS); run.eventResult = null; run.screen = 'event'; run.stats.events++;
  } else if (node.kind === 'treasure') {
    const relic = randomRelic(run);
    run.treasure = { relic: relic ? relic.id : null, gold: run.rng.range(45, 85) };
    run.screen = 'treasure';
  }
  updateFeats(run);
  return true;
}
export function completeNode(run) {
  const node = currentMap(run).byId[run.currentNodeId];
  if (node) { node.done = true; run.available = node.next.slice(); }
  run.combat = null; run.reward = null; run.shop = null; run.event = null; run.treasure = null;
  if (node && node.kind === 'boss') {
    if (run.act >= 3) { finishRun(run, true); return; }
    run.act++;
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
    run.currentNodeId = null;
    run.available = currentMap(run).rows[0].map((n) => n.id);
    log(run, `Boss down. ${ACTS[run.act - 1].name} — healed 30%.`);
    fx(run, 'win', 'player', 0, 'ACT CLEAR');
  }
  run.screen = 'map';
  updateFeats(run);
}
export function finishRun(run, won) {
  run.screen = 'end';
  run.result = { won, score: computeScore(run, won), seconds: Math.round((performanceNow() - run.startedAt) / 1000) };
  if (won) unlockFeat(run, 'Vault Conqueror');
  fx(run, won ? 'win' : 'lose', 'player', 0, won ? 'VAULT CONQUERED' : 'THE LEDGER CLOSES');
}
export function computeScore(run, won) {
  const s = run.stats;
  const base = s.rooms * 25 + s.combats * 40 + s.elites * 150 + s.bosses * 400 +
    run.deck.length * 10 + run.relics.length * 60 + run.gold + (won ? 1500 : 0) +
    Math.max(0, run.hp) * 5 + run.feats.length * 50;
  return Math.round(base * run.mods.scoreMult);
}

// ---------------- combat ----------------
function pickFoes(run, node) {
  const act = run.act;
  if (node.kind === 'boss') return [ENEMIES.find((e) => e.act === act && e.tier === 'boss')];
  if (node.kind === 'elite') {
    const elite = run.rng.pick(ENEMIES.filter((e) => e.act === act && e.tier === 'elite'));
    return run.rng.chance(0.35) ? [elite, run.rng.pick(ENEMIES.filter((e) => e.act === act && e.tier === 'normal'))] : [elite];
  }
  const normals = ENEMIES.filter((e) => e.act === act && e.tier === 'normal');
  const count = node.row === 0 ? run.rng.range(1, 2) : run.rng.weighted([[1, 25], [2, 50], [3, 25]]);
  const foes = [];
  for (let i = 0; i < count; i++) foes.push(run.rng.pick(normals));
  return foes;
}
export function makeFoe(run, def) {
  const hp = Math.round(def.hp * run.mods.foeHp);
  return { def, id: def.id, name: def.name, hp, maxHp: hp, block: 0, str: 0,
    weak: 0, vuln: 0, poison: 0, burn: 0, moveIdx: 0, intent: def.moves[0], flash: 0, phase: 1 };
}
export function startCombat(run, node) {
  const foes = pickFoes(run, node).map((d) => makeFoe(run, d));
  run.combat = {
    kind: node.kind, foes, hand: [], drawPile: run.rng.shuffle(run.deck.slice()),
    discard: [], exhaust: [], powers: [], energy: 0, maxEnergy: 3 + relicSum(run, 'energy'),
    turn: 0, playerBlock: relicSum(run, 'startBlock'), str: relicSum(run, 'startStr'),
    dex: relicSum(run, 'startDex'), weak: 0, vuln: 0, poison: 0, burn: 0,
    regen: relicSum(run, 'regen'), thorns: relicSum(run, 'thorns'),
    phoenix: 0, drawTurn: relicSum(run, 'drawTurn'), energyTurn: 0, burnAll: 0,
    firstAtkUsed: false, hpAtStart: run.hp, lastEnemyActions: [],
  };
  for (const foe of foes) {
    if (relicSum(run, 'startBurnAll')) foe.burn += relicSum(run, 'startBurnAll');
    if (relicSum(run, 'startPoisonAll')) foe.poison += relicSum(run, 'startPoisonAll');
  }
  run.screen = 'combat';
  run.stats.combats++;
  // elites/bosses stats + feats count on the kill (damageFoe), not on entry
  log(run, `Combat: ${foes.map((f) => f.name).join(', ')}.`);
  beginPlayerTurn(run, true);
}
function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = run.rng.shuffle(c.discard); c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discard.push(c.drawPile.pop());
  }
}
function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++; run.stats.turns++;
  if (!first) {
    c.playerBlock = 0;
    if (c.poison > 0) { hurtPlayer(run, c.poison, true); c.poison--; }
    if (c.burn > 0) { hurtPlayer(run, c.burn, true); c.burn = Math.max(0, c.burn - 2); }
    if (run.screen !== 'combat') return;
  }
  if (!first) for (const foe of c.foes) { // boss phase 2: announced a full turn ahead
    if (foe.def.tier === 'boss' && foe.phase === 1 && foe.hp > 0 && foe.hp <= foe.maxHp / 2) {
      foe.phase = 2; foe.str += 3;
      const atks = foe.def.moves.map((m, i) => [m, i]).filter(([m]) => m.kind === 'atk');
      atks.sort((a, b) => (b[0].v * (b[0].hits || 1) - a[0].v * (a[0].hits || 1)) || (b[0].v - a[0].v));
      foe.moveIdx = atks[0][1]; foe.intent = atks[0][0];
      log(run, `${foe.name} enters PHASE 2 (+3 STR, biggest attack next)!`);
      fx(run, 'buff', `foe${c.foes.indexOf(foe)}`, 3, 'PHASE 2');
    }
  }
  if (c.regen > 0) healPlayer(run, c.regen);
  c.energy = c.maxEnergy + c.energyTurn + (first ? relicSum(run, 'firstEnergy') : 0);
  if (c.burnAll > 0) for (const f of c.foes) if (f.hp > 0) f.burn += c.burnAll;
  drawCards(run, 5 + c.drawTurn + (first ? relicSum(run, 'firstDraw') : 0));
  log(run, `Turn ${c.turn}: ${c.energy} energy, hand of ${c.hand.length}.`);
}
export function aliveFoes(run) { return run.combat.foes.filter((f) => f.hp > 0); }

export function damageFoe(run, foe, amount, opts = {}) {
  if (foe.hp <= 0) return 0;
  // Poison/Burn ticks pass {dot:true}: they ignore Block and Vulnerable,
  // exactly like poison/burn on the player.
  let dmg = Math.max(0, Math.round(amount * (!opts.dot && foe.vuln > 0 ? 1.5 : 1)));
  if (!opts.dot) { const blocked = Math.min(foe.block, dmg); foe.block -= blocked; dmg -= blocked; }
  foe.hp -= dmg; foe.flash = 1;
  run.stats.damage += dmg;
  run.stats.maxHit = Math.max(run.stats.maxHit, dmg);
  fx(run, 'hit', `foe${run.combat.foes.indexOf(foe)}`, dmg, dmg > 0 ? `-${dmg}` : 'BLOCKED');
  if (foe.hp <= 0) {
    log(run, `${foe.name} is defeated.`); fx(run, 'kill', `foe${run.combat.foes.indexOf(foe)}`, 0, 'DEFEATED');
    if (foe.def.tier === 'elite') { run.stats.elites++; unlockFeat(run, 'Elite Slayer'); }
    if (foe.def.tier === 'boss') { run.stats.bosses++; unlockFeat(run, 'Boss Breaker'); }
  }
  return dmg;
}
export function hurtPlayer(run, amount, ignoreBlock = false) {
  const c = run.combat;
  let dmg = Math.max(0, Math.round(amount * (c && c.vuln > 0 && !ignoreBlock ? 1.5 : 1)));
  if (c && !ignoreBlock) { const b = Math.min(c.playerBlock, dmg); c.playerBlock -= b; dmg -= b; }
  run.hp -= dmg;
  fx(run, 'hurt', 'player', dmg, dmg > 0 ? `-${dmg}` : 'BLOCKED');
  if (run.hp <= 0) tryReviveOrDie(run);
  return dmg;
}
function tryReviveOrDie(run) {
  const c = run.combat;
  if (c && c.phoenix > 0) {
    c.phoenix--; run.hp = Math.round(run.maxHp * 0.3);
    log(run, 'Phoenix Draft burns — you rise at 30% HP.');
    fx(run, 'heal', 'player', run.hp, 'PHOENIX');
    return;
  }
  for (const id of run.relics) {
    const revive = RELIC_BY_ID[id].fx.revive;
    if (revive && !run.usedRevives.includes(id)) {
      run.usedRevives.push(id);
      run.hp = Math.round(run.maxHp * revive / 100);
      log(run, `${RELIC_BY_ID[id].name} saves you at ${revive}% HP.`);
      fx(run, 'heal', 'player', run.hp, 'REVIVED');
      return;
    }
  }
  run.hp = 0;
  finishRun(run, false);
}
export function healPlayer(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  if (run.hp > before) fx(run, 'heal', 'player', run.hp - before, `+${run.hp - before}`);
  return run.hp - before;
}

function applyFx(run, f, targetIdx, isCard) {
  const c = run.combat;
  const target = targetIdx != null ? c.foes[targetIdx] : aliveFoes(run)[0];
  const targets = f.aoe ? aliveFoes(run) : (target && target.hp > 0 ? [target] : []);
  if (f.dmg) {
    // Storm Compass: +firstAtk ONCE — first hit on the first target only.
    const bonus = isCard && !c.firstAtkUsed ? relicSum(run, 'firstAtk') : 0;
    if (isCard) c.firstAtkUsed = true;
    const perHit = (extra) => {
      let per = f.dmg + (isCard ? c.str : 0) + extra;
      if (c.weak > 0 && isCard) per = Math.floor(per * 0.75);
      return per;
    };
    targets.forEach((foe, ti) => {
      for (let h = 0; h < (f.hits || 1); h++) damageFoe(run, foe, perHit(ti === 0 && h === 0 ? bonus : 0));
    });
  }
  for (const foe of targets) {
    if (f.poison) foe.poison += f.poison + (isCard ? relicSum(run, 'poisonPlus') : 0);
    if (f.burn) foe.burn += f.burn + (isCard ? relicSum(run, 'burnPlus') : 0);
    if (f.weak) foe.weak += f.weak;
    if (f.vuln) foe.vuln += f.vuln;
  }
  if (f.block) c.playerBlock += f.block + (isCard ? c.dex : 0);
  if (f.str) c.str += f.str;
  if (f.dex) c.dex += f.dex;
  if (f.draw) drawCards(run, f.draw);
  if (f.energy) c.energy += f.energy;
  if (f.heal) healPlayer(run, f.heal);
  if (f.gold) { run.gold += f.gold; run.stats.goldEarned += f.gold; fx(run, 'gold', 'player', f.gold, `+${f.gold}g`); }
  if (f.self) hurtPlayer(run, f.self, true);
  if (f.power) {
    const p = f.power;
    if (p.str) c.str += p.str;
    if (p.dex) c.dex += p.dex;
    if (p.regen) c.regen += p.regen;
    if (p.thorns) c.thorns += p.thorns;
    if (p.burnAll) c.burnAll += p.burnAll;
    if (p.drawTurn) c.drawTurn += p.drawTurn;
    if (p.energyTurn) c.energyTurn += p.energyTurn;
    if (p.phoenix) c.phoenix += p.phoenix;
  }
}

export function playCard(run, handIdx, targetIdx = null) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return false;
  const card = c.hand[handIdx];
  if (!card) return false;
  const cost = cardCost(card);
  if (c.energy < cost) { log(run, `Not enough energy for ${cardName(card)}.`); return false; }
  if (needsTarget(card) && (targetIdx == null || !c.foes[targetIdx] || c.foes[targetIdx].hp <= 0)) return false;
  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  run.stats.cardsPlayed++;
  fx(run, 'play', 'player', cost, cardName(card));
  log(run, `Played ${cardName(card)}${targetIdx != null && c.foes[targetIdx] ? ` on ${c.foes[targetIdx].name}` : ''}.`);
  applyFx(run, cardFx(card), targetIdx, true);
  const def = CARD_BY_ID[card.id];
  if (def.type === 'power') c.powers.push(card);
  else if (cardFx(card).exhaust) c.exhaust.push(card);
  else c.discard.push(card);
  updateFeats(run);
  checkCombatEnd(run);
  return true;
}
export function usePotion(run, potionIdx, targetIdx = null) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return false;
  const id = run.potions[potionIdx];
  if (!id) return false;
  const potion = POTION_BY_ID[id];
  if (potion.fx.tgt && (targetIdx == null || !c.foes[targetIdx] || c.foes[targetIdx].hp <= 0)) return false;
  run.potions.splice(potionIdx, 1);
  run.stats.potionsUsed++;
  fx(run, 'play', 'player', 0, potion.name);
  log(run, `Drank ${potion.name}.`);
  applyFx(run, potion.fx, targetIdx, false);
  updateFeats(run);
  checkCombatEnd(run);
  return true;
}
export function endTurn(run) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return false;
  for (const card of c.hand) (cardFx(card).ethereal ? c.exhaust : c.discard).push(card);
  c.hand = [];
  c.lastEnemyActions = [];
  for (const foe of c.foes.slice()) { // snapshot: summoned foes wait until next turn
    if (foe.hp <= 0) continue;
    if (foe.poison > 0) { damageFoe(run, foe, foe.poison, { dot: true }); foe.poison--; if (foe.hp <= 0) continue; }
    if (foe.burn > 0) { damageFoe(run, foe, foe.burn, { dot: true }); foe.burn = Math.max(0, foe.burn - 2); if (foe.hp <= 0) continue; }
    foe.block = 0;
    const move = foe.intent;
    c.lastEnemyActions.push({ foe: foe.name, foeIndex: c.foes.indexOf(foe), kind: move.kind, text: intentText(move, foe, run) });
    executeMove(run, foe, move);
    if (run.screen !== 'combat') return true;
    if (foe.weak > 0) foe.weak--;
    if (foe.vuln > 0) foe.vuln--;
    foe.moveIdx = (foe.moveIdx + 1) % foe.def.moves.length;
    foe.intent = foe.def.moves[foe.moveIdx];
  }
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  if (checkCombatEnd(run)) return true;
  beginPlayerTurn(run);
  return true;
}
function executeMove(run, foe, move) {
  const c = run.combat;
  log(run, `${foe.name}: ${intentText(move, foe, run)}.`);
  switch (move.kind) {
    case 'atk': {
      let per = move.v + foe.str + run.mods.foeDmg;
      if (foe.weak > 0) per = Math.floor(per * 0.75);
      for (let h = 0; h < (move.hits || 1); h++) {
        if (foe.hp <= 0) break; // thorns killed it mid-multi-hit: no more hits
        hurtPlayer(run, per);
        if (c.thorns > 0 && foe.hp > 0) damageFoe(run, foe, c.thorns);
        if (run.screen !== 'combat') return;
      }
      break;
    }
    case 'block': foe.block += move.v; fx(run, 'block', `foe${c.foes.indexOf(foe)}`, move.v, `+${move.v}🛡`); break;
    case 'buff': foe.str += move.v; fx(run, 'buff', `foe${c.foes.indexOf(foe)}`, move.v, `+${move.v} STR`); break;
    case 'weak': c.weak += move.v; fx(run, 'debuff', 'player', move.v, `Weak ${move.v}`); break;
    case 'vuln': c.vuln += move.v; fx(run, 'debuff', 'player', move.v, `Vuln ${move.v}`); break;
    case 'poison': c.poison += move.v; fx(run, 'debuff', 'player', move.v, `Poison ${move.v}`); break;
    case 'burn': c.burn += move.v; fx(run, 'debuff', 'player', move.v, `Burn ${move.v}`); break;
    case 'heal': foe.hp = Math.min(foe.maxHp, foe.hp + move.v); fx(run, 'heal', `foe${c.foes.indexOf(foe)}`, move.v, `+${move.v}`); break;
    case 'summon': {
      if (aliveFoes(run).length < 4) {
        const minion = makeFoe(run, ENEMY_BY_ID[move.id]);
        c.foes.push(minion);
        log(run, `${foe.name} summons ${minion.name}.`);
        fx(run, 'summon', `foe${c.foes.length - 1}`, 0, 'SUMMONED');
      }
      break;
    }
  }
}
export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return false;
  if (aliveFoes(run).length > 0) return false;
  const node = currentMap(run).byId[run.currentNodeId];
  if (run.hp >= c.hpAtStart) run.stats.flawless++;
  const baseGold = node.kind === 'boss' ? run.rng.range(90, 130)
    : node.kind === 'elite' ? run.rng.range(55, 85) : run.rng.range(18, 38);
  const gold = Math.round(baseGold * (1 + relicSum(run, 'goldPct') / 100));
  run.gold += gold; run.stats.goldEarned += gold;
  const choices = 3 + relicSum(run, 'rewardChoices');
  const cards = [];
  const seen = new Set();
  while (cards.length < choices) {
    const card = randomCard(run);
    if (!seen.has(card.id)) { seen.add(card.id); cards.push(inst(card.id)); }
  }
  const relic = (node.kind === 'elite' || node.kind === 'boss') ? randomRelic(run) : null;
  const potion = run.rng.chance(node.kind === 'combat' ? 0.35 : 0.6) ? run.rng.pick(POTIONS).id : null;
  run.reward = { gold, cards, relic: relic ? relic.id : null, potion, kind: node.kind };
  if (relic) addRelic(run, relic.id);
  if (potion) addPotion(run, potion);
  const healAfter = relicSum(run, 'healAfter');
  if (healAfter) healPlayer(run, healAfter);
  run.screen = 'reward';
  fx(run, 'win', 'player', gold, `VICTORY +${gold}g`);
  log(run, `Victory. +${gold} gold. Choose a card.`);
  updateFeats(run);
  return true;
}
export function chooseReward(run, idx) {
  if (run.screen !== 'reward') return false;
  if (idx >= 0 && run.reward.cards[idx]) {
    run.deck.push(run.reward.cards[idx]);
    log(run, `Added ${cardName(run.reward.cards[idx])} to the deck (${run.deck.length} cards).`);
  } else log(run, 'Skipped the card reward.');
  completeNode(run);
  return true;
}

// ---------------- shop / rest / event / treasure ----------------
function priceFor(run, base) {
  return Math.round(base * run.mods.shopPrice * (1 - relicSum(run, 'shopOff') / 100));
}
export function makeShop(run) {
  const cards = [];
  const seen = new Set();
  while (cards.length < 5) {
    const card = randomCard(run);
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    const base = card.rarity === 'rare' ? 150 : card.rarity === 'uncommon' ? 85 : 50;
    cards.push({ card: inst(card.id), price: priceFor(run, base + run.rng.range(-8, 12)), sold: false });
  }
  const relics = [];
  while (relics.length < 2) {
    const r = randomRelic(run);
    if (!r || relics.some((x) => x.id === r.id)) break;
    relics.push({ id: r.id, price: priceFor(run, r.rarity === 'rare' ? 240 : 160), sold: false });
  }
  const potions = [0, 1].map(() => {
    const p = run.rng.pick(POTIONS);
    return { id: p.id, price: priceFor(run, p.price), sold: false };
  });
  return { cards, relics, potions, removePrice: priceFor(run, run.removePrice), removed: false };
}
export function shopBuy(run, kind, idx) {
  const shop = run.shop;
  if (!shop || run.screen !== 'shop') return false;
  const item = shop[kind] && shop[kind][idx];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  if (kind === 'cards') { run.deck.push(item.card); log(run, `Bought ${cardName(item.card)}.`); }
  if (kind === 'relics') addRelic(run, item.id);
  if (kind === 'potions') addPotion(run, item.id);
  fx(run, 'gold', 'player', -item.price, `-${item.price}g`);
  updateFeats(run);
  return true;
}
export function shopRemove(run, deckIdx) {
  const shop = run.shop;
  if (!shop || shop.removed || run.gold < shop.removePrice || !run.deck[deckIdx]) return false;
  run.gold -= shop.removePrice; shop.removed = true; run.removePrice += 25;
  log(run, `Removed ${cardName(run.deck[deckIdx])} from the deck.`);
  run.deck.splice(deckIdx, 1);
  return true;
}
export function leaveShop(run) { if (run.screen === 'shop') completeNode(run); return true; }
export function restHeal(run) {
  if (run.screen !== 'rest') return false;
  const pct = 30 + relicSum(run, 'restBonus');
  healPlayer(run, Math.round(run.maxHp * pct / 100));
  log(run, `Rested. Healed ${pct}% of max HP.`);
  completeNode(run);
  return true;
}
export function restUpgrade(run, deckIdx) {
  if (run.screen !== 'rest' || !run.deck[deckIdx] || run.deck[deckIdx].up) return false;
  run.deck[deckIdx].up = true;
  log(run, `Upgraded ${cardName(run.deck[deckIdx])}.`);
  completeNode(run);
  return true;
}
export function chooseEvent(run, idx) {
  if (run.screen !== 'event' || run.eventResult) return false;
  const choice = run.event.choices[idx];
  if (!choice) return false;
  const f = choice.fx;
  if (f.gold && f.gold < 0 && run.gold < -f.gold) return false;
  const notes = [];
  if (f.gold) { run.gold += f.gold; if (f.gold > 0) run.stats.goldEarned += f.gold; notes.push(`${f.gold > 0 ? '+' : ''}${f.gold} gold`); }
  if (f.maxHp) { run.maxHp += f.maxHp; run.hp += f.maxHp; notes.push(`+${f.maxHp} max HP`); }
  if (f.healPct) { healPlayer(run, Math.round(run.maxHp * f.healPct / 100)); notes.push(`healed ${f.healPct}%`); }
  if (f.hp) { run.hp += f.hp; notes.push(`${f.hp} HP`); if (run.hp <= 0) { run.hp = 1; notes.push('(barely alive)'); } }
  if (f.relic) { const r = randomRelic(run); if (r) { addRelic(run, r.id); notes.push(`relic: ${r.name}`); } }
  if (f.potion) { const p = run.rng.pick(POTIONS); addPotion(run, p.id); notes.push(`potion: ${p.name}`); }
  if (f.card) { const c = randomCard(run); run.deck.push(inst(c.id)); notes.push(`card: ${c.name}`); }
  if (f.remove && run.deck.length > 5) {
    const i = run.rng.int(run.deck.length);
    notes.push(`removed ${cardName(run.deck[i])}`); run.deck.splice(i, 1);
  }
  if (f.upgrade) for (let i = 0; i < f.upgrade; i++) {
    const upgradable = run.deck.filter((c) => !c.up);
    if (upgradable.length) { const c = run.rng.pick(upgradable); c.up = true; notes.push(`upgraded ${cardName(c)}`); }
  }
  run.eventResult = notes.length ? notes.join(' · ') : 'Nothing happens. The vault keeps its secrets.';
  log(run, `${run.event.title}: ${run.eventResult}.`);
  updateFeats(run);
  return true;
}
export function leaveEvent(run) { if (run.screen === 'event' && run.eventResult) completeNode(run); return true; }
export function claimTreasure(run) {
  if (run.screen !== 'treasure') return false;
  run.gold += run.treasure.gold; run.stats.goldEarned += run.treasure.gold;
  if (run.treasure.relic) addRelic(run, run.treasure.relic);
  log(run, `Treasure: +${run.treasure.gold} gold${run.treasure.relic ? ` and ${RELIC_BY_ID[run.treasure.relic].name}` : ''}.`);
  completeNode(run);
  return true;
}

// ---------------- feats ----------------
export function unlockFeat(run, name) {
  if (!run.feats.includes(name)) { run.feats.push(name); log(run, `Feat unlocked: ${name} (${run.feats.length}/${FEATS.length}).`); }
}
export function updateFeats(run) {
  const s = run.stats;
  const checks = [
    ['First Blood', s.combats >= 1], ['Elite Slayer', s.elites >= 1],
    ['Boss Breaker', s.bosses >= 1], ['Rich Reader', run.gold >= 300],
    ['Deck Architect', run.deck.length >= 20], ['Relic Hoarder', run.relics.length >= 8],
    ['Potion Master', s.potionsUsed >= 5], ['Flawless Fight', s.flawless >= 1],
    ['Pyromancer', run.hero.id === 'ember' && s.cardsPlayed >= 30],
    ['Poisoner', s.damage >= 500], ['Iron Wall', s.combats >= 10],
    ['Speed Reader', s.turns >= 1 && s.combats >= 5], ['High Roller', s.goldEarned >= 800],
    ['Ascendant', run.ascension >= 1], ['Daily Diver', run.mode === 'daily'],
    ['Thorn Saint', run.hero.id === 'thorn' && s.combats >= 5],
    ['Tide Turner', run.hero.id === 'tide' && s.combats >= 5],
    ['Ember Heart', run.hero.id === 'ember' && s.combats >= 5],
    ['Cartographer', s.rooms >= 20], ['Eventful', s.events >= 3],
    ['Shopaholic', s.shops >= 3], ['Well Rested', s.rests >= 3],
    ['Last Page', run.act >= 3],
  ];
  for (const [name, ok] of checks) if (ok) unlockFeat(run, name);
}
export { intentText, needsTarget };
