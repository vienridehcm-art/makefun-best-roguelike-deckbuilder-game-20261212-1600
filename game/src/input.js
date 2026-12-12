// input.js — mouse + keyboard. Every click/key routes to the same engine
// handlers the self-test drives, so what is tested is what is played.
import { HEROES } from './config.js';
import { needsTarget, cardCost } from './cards.js';
import { POTION_BY_ID } from './relics.js';
import * as E from './engine.js';
import { sfx, setMuted } from './sounds.js';

export function createUi() {
  return {
    screen: 'title', run: null, heroSel: 0, modeSel: 'standard', ascSel: 1,
    hover: { x: -99, y: -99 }, hoverCard: null, hoverReward: null, tooltip: null,
    selectedCard: null, selectedPotion: null, overlay: null, hits: [],
    floaters: [], time: 0, muted: false, meta: loadMeta(), selftestLines: null,
  };
}
function loadMeta() {
  try { return JSON.parse(localStorage.getItem('ember-ledger-meta')) || { runs: 0, wins: 0, best: 0 }; }
  catch { return { runs: 0, wins: 0, best: 0 }; }
}
export function saveMeta(ui) {
  try { localStorage.setItem('ember-ledger-meta', JSON.stringify(ui.meta)); } catch { /* private mode */ }
}

export function startRun(ui, seedText = null) {
  ui.run = E.createRun(HEROES[ui.heroSel].id, ui.modeSel, ui.ascSel, seedText);
  ui.screen = 'game';
  ui.selectedCard = ui.selectedPotion = null;
  ui.overlay = null;
  ui.meta.runs++; saveMeta(ui);
  sfx.win();
}

export function handleAction(ui, action, data) {
  const run = ui.run;
  switch (action) {
    case 'hero': ui.heroSel = data; sfx.click(); break;
    case 'mode': ui.modeSel = data; sfx.click(); break;
    case 'asc': ui.ascSel = Math.min(10, Math.max(1, ui.ascSel + data)); sfx.click(); break;
    case 'start': startRun(ui); break;
    case 'title': ui.screen = 'title'; ui.run = null; ui.overlay = null; break;
    case 'help': ui.overlay = ui.overlay === 'help' ? null : 'help'; break;
    case 'pause': ui.overlay = ui.overlay === 'pause' ? null : 'pause'; break;
    case 'deck': if (run) ui.overlay = ui.overlay === 'deck' ? null : 'deck'; break;
    case 'mapview': if (run) ui.overlay = ui.overlay === 'mapview' ? null : 'mapview'; break;
    case 'closeOverlay': ui.overlay = null; break;
    case 'mute': ui.muted = !ui.muted; setMuted(ui.muted); break;
    case 'node': if (E.enterNode(run, data)) sfx.click(); break;
    case 'card': clickCard(ui, data); break;
    case 'foe': clickFoe(ui, data); break;
    case 'potion': clickPotion(ui, data); break;
    case 'endTurn': ui.selectedCard = ui.selectedPotion = null; E.endTurn(run); break;
    case 'reward': E.chooseReward(run, data); sfx.gold(); break;
    case 'claim': E.claimTreasure(run); sfx.gold(); break;
    case 'shopCard': if (E.shopBuy(run, 'cards', data)) sfx.gold(); break;
    case 'shopRelic': if (E.shopBuy(run, 'relics', data)) sfx.gold(); break;
    case 'shopPotion': if (E.shopBuy(run, 'potions', data)) sfx.gold(); break;
    case 'removeOpen': ui.overlay = 'remove'; break;
    case 'removeCard': if (E.shopRemove(run, data)) { ui.overlay = null; sfx.click(); } break;
    case 'leaveShop': E.leaveShop(run); break;
    case 'restHeal': E.restHeal(run); sfx.heal(); break;
    case 'upgradeOpen': ui.overlay = 'upgrade'; break;
    case 'upgradeCard': if (E.restUpgrade(run, data)) { ui.overlay = null; sfx.buff(); } break;
    case 'event': if (E.chooseEvent(run, data)) sfx.click(); break;
    case 'leaveEvent': E.leaveEvent(run); break;
    default: break;
  }
  if (run && run.screen === 'end' && run.result && !run.result.recorded) {
    run.result.recorded = true;
    if (run.result.won) ui.meta.wins++;
    ui.meta.best = Math.max(ui.meta.best, run.result.score);
    saveMeta(ui);
  }
}
function clickCard(ui, idx) {
  const run = ui.run, c = run.combat;
  if (!c) return;
  const card = c.hand[idx];
  if (!card || c.energy < cardCost(card)) { sfx.debuff(); return; }
  ui.selectedPotion = null;
  if (!needsTarget(card)) { ui.selectedCard = null; E.playCard(run, idx, null); return; }
  const alive = c.foes.map((f, i) => (f.hp > 0 ? i : -1)).filter((i) => i >= 0);
  if (alive.length === 1) { ui.selectedCard = null; E.playCard(run, idx, alive[0]); return; }
  ui.selectedCard = ui.selectedCard === idx ? null : idx;
  sfx.click();
}
function clickPotion(ui, idx) {
  const run = ui.run;
  if (!run.combat || run.screen !== 'combat') return;
  const potion = POTION_BY_ID[run.potions[idx]];
  if (!potion) return;
  ui.selectedCard = null;
  if (!potion.fx.tgt) { ui.selectedPotion = null; E.usePotion(run, idx, null); return; }
  const alive = run.combat.foes.map((f, i) => (f.hp > 0 ? i : -1)).filter((i) => i >= 0);
  if (alive.length === 1) { ui.selectedPotion = null; E.usePotion(run, idx, alive[0]); return; }
  ui.selectedPotion = ui.selectedPotion === idx ? null : idx;
  sfx.click();
}
function clickFoe(ui, foeIdx) {
  const run = ui.run;
  if (ui.selectedCard != null) {
    if (E.playCard(run, ui.selectedCard, foeIdx)) ui.selectedCard = null;
  } else if (ui.selectedPotion != null) {
    if (E.usePotion(run, ui.selectedPotion, foeIdx)) ui.selectedPotion = null;
  }
}

export function attachInput(canvas, ui, toLogical) {
  canvas.addEventListener('mousemove', (ev) => {
    ui.hover = toLogical(ev);
    ui.hoverCard = null; ui.hoverReward = null; ui.tooltip = null;
    for (let i = ui.hits.length - 1; i >= 0; i--) {
      const h = ui.hits[i];
      if (ui.hover.x >= h.x && ui.hover.x <= h.x + h.w && ui.hover.y >= h.y && ui.hover.y <= h.y + h.h) {
        if (h.action === 'card') ui.hoverCard = h.data;
        if (h.action === 'reward') ui.hoverReward = h.data;
        if (['relicInfo', 'potion', 'none', 'node'].includes(h.action) && h.label) ui.tooltip = h.label;
        break;
      }
    }
  });
  canvas.addEventListener('click', (ev) => {
    const p = toLogical(ev);
    for (let i = ui.hits.length - 1; i >= 0; i--) {
      const h = ui.hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        handleAction(ui, h.action, h.data);
        return;
      }
    }
    ui.selectedCard = ui.selectedPotion = null;
  });
  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    if (key === 'escape') { ui.overlay = null; ui.selectedCard = ui.selectedPotion = null; return; }
    if (key === 'h') return handleAction(ui, 'help');
    if (key === 'p') return handleAction(ui, 'pause');
    if (key === 'm' && ui.run) return handleAction(ui, 'mapview');
    if (key === 'd' && ui.run) return handleAction(ui, 'deck');
    if (!ui.run) {
      if (key === 'enter' || key === ' ') { ev.preventDefault(); handleAction(ui, 'start'); }
      if (key >= '1' && key <= '3') handleAction(ui, 'hero', Number(key) - 1);
      return;
    }
    if (ui.run.screen === 'combat' && !ui.overlay) {
      if (key === 'e' || key === ' ') { ev.preventDefault(); handleAction(ui, 'endTurn'); }
      else if (key >= '1' && key <= '9') clickCard(ui, Number(key) - 1);
    }
  });
}
