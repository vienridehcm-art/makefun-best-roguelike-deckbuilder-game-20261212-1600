// render.js — all canvas art: vault backgrounds, hero/foe silhouettes, cards,
// map, shop, events and end screens. Builds the click hit-box list each frame.
import { GAME_TITLE, GAME_SUB, HEROES, ACTS, MODES, ROOM_KINDS, FEATS, STATUS_INFO } from './config.js';
import { CARDS, CARD_BY_ID, describeCard, cardCost, cardName, RARITY_COLOR, TYPE_COLOR } from './cards.js';
import { ENEMIES, intentText } from './enemies.js';
import { RELICS, RELIC_BY_ID, POTIONS, POTION_BY_ID, EVENTS } from './relics.js';
import { currentMap, potionSlots } from './engine.js';
import { MAP_ROWS } from './mapgen.js';

export const W = 1280, H = 720;
const ELITES_BOSSES = ENEMIES.filter((e) => e.tier !== 'normal').length;
export const DENSITY = `${CARDS.length} cards · ${ENEMIES.length} foes · ${ELITES_BOSSES} elites & bosses · ${RELICS.length} relics · ${EVENTS.length} events`;
export const DENSITY2 = `${POTIONS.length} potions · ${HEROES.length} heroes · 3 acts · 3 bosses × 2 phases · ${FEATS.length} feats · Ascension 1–10`;

let ctx, ui, hits;
function hit(x, y, w, h, action, data = null, label = '') { hits.push({ x, y, w, h, action, data, label }); }
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(x, y, w, h, fill = 'rgba(10,18,30,0.88)', stroke = 'rgba(255,217,77,0.55)') {
  rr(x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}
function text(str, x, y, size = 16, color = '#eef4ff', align = 'left', bold = false) {
  ctx.font = `${bold ? '700 ' : ''}${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrap(str, x, y, maxW, size = 14, color = '#dbe7f5', lh = 18, align = 'left') {
  ctx.font = `${size}px Georgia, serif`;
  const words = String(str).split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { text(line, x, yy, size, color, align); line = word; yy += lh; }
    else line = test;
  }
  if (line) text(line, x, yy, size, color, align);
  return yy + lh;
}
function button(x, y, w, h, label, action, data = null, opts = {}) {
  const hover = ui.hover && ui.hover.x >= x && ui.hover.x <= x + w && ui.hover.y >= y && ui.hover.y <= y + h;
  rr(x, y, w, h, 10);
  ctx.fillStyle = opts.disabled ? '#33404f' : hover ? (opts.hot || '#ffb03c') : (opts.fill || '#1d3a52');
  ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#55606c' : '#ffd94d'; ctx.lineWidth = hover ? 3 : 2; ctx.stroke();
  text(label, x + w / 2, y + h / 2, opts.size || 17, opts.disabled ? '#8a97a5' : hover ? '#20140a' : '#ffe9a8', 'center', true);
  if (!opts.disabled) hit(x, y, w, h, action, data, label);
}
function bar(x, y, w, h, frac, color, label) {
  rr(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  if (frac > 0) { rr(x + 1, y + 1, Math.max(h - 2, (w - 2) * Math.min(1, frac)), h - 2, (h - 2) / 2); ctx.fillStyle = color; ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; rr(x, y, w, h, h / 2); ctx.stroke();
  if (label) text(label, x + w / 2, y + h / 2 + 1, Math.min(14, h - 2), '#ffffff', 'center', true);
}

export function draw(c, state) {
  ctx = c; ui = state; hits = [];
  const run = ui.run;
  drawBackground(run ? run.act : 1);
  if (!run || ui.screen === 'title') drawTitle();
  else {
    drawHud(run);
    if (run.screen === 'map') drawMap(run, false);
    else if (run.screen === 'combat') drawCombat(run);
    else if (run.screen === 'reward') drawReward(run);
    else if (run.screen === 'shop') drawShop(run);
    else if (run.screen === 'rest') drawRest(run);
    else if (run.screen === 'event') drawEvent(run);
    else if (run.screen === 'treasure') drawTreasure(run);
    else if (run.screen === 'end') drawEnd(run);
  }
  if (ui.overlay === 'help') drawHelp();
  if (ui.overlay === 'pause') drawPause();
  if (ui.overlay === 'deck') drawDeckOverlay();
  if (ui.overlay === 'mapview' && run) { panel(90, 60, 1100, 600); drawMap(run, true); button(1130, 76, 44, 36, '✕', 'closeOverlay'); }
  if (ui.overlay === 'upgrade') drawPickCard('Upgrade which card?', 'upgradeCard');
  if (ui.overlay === 'remove') drawPickCard('Remove which card?', 'removeCard');
  drawFloaters();
  if (ui.tooltip) {
    const tw = Math.min(420, ctx.measureText(ui.tooltip).width + 90);
    panel(Math.min(W - tw - 10, ui.hover.x + 14), Math.max(8, ui.hover.y - 46), tw, 38, 'rgba(8,14,24,0.95)');
    text(ui.tooltip, Math.min(W - tw - 10, ui.hover.x + 14) + 12, Math.max(8, ui.hover.y - 46) + 19, 14, '#ffe9a8');
  }
  ui.hits = hits;
}

function drawBackground(act) {
  const a = ACTS[act - 1];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, a.sky[0]); g.addColorStop(0.55, a.sky[1]); g.addColorStop(1, a.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // vault arches + shelves silhouette
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * 215;
    ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x, 190);
    ctx.quadraticCurveTo(x + 75, 90, x + 150, 190); ctx.lineTo(x + 150, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,150,0.10)';
    for (let s = 0; s < 5; s++) for (let b = 0; b < 6; b++) ctx.fillRect(x + 14 + b * 21, 230 + s * 62, 13, 44);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
  }
  // hanging lanterns
  for (let i = 0; i < 5; i++) {
    const x = 150 + i * 250, y = 86 + Math.sin(ui.time / 900 + i) * 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y); ctx.stroke();
    const rg = ctx.createRadialGradient(x, y + 12, 2, x, y + 12, 52);
    rg.addColorStop(0, 'rgba(255,200,90,0.85)'); rg.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y + 12, 52, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x, y + 12, 8, 0, 7); ctx.fill();
  }
  ctx.fillStyle = a.ground; ctx.fillRect(0, 560, W, 160);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, 560, W, 4);
  // drifting embers
  ctx.fillStyle = a.accent;
  for (let i = 0; i < 36; i++) {
    const x = (i * 173 + ui.time / 22) % W, y = 640 - ((i * 97 + ui.time / 14) % 560);
    ctx.globalAlpha = 0.25 + (i % 5) * 0.1;
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------------- title ----------------
function drawTitle() {
  text(GAME_TITLE, W / 2, 66, 64, '#ffd94d', 'center', true);
  text(GAME_SUB, W / 2, 112, 25, '#ffe9a8', 'center');
  panel(190, 132, 900, 64, 'rgba(8,16,28,0.82)');
  text(DENSITY, W / 2, 154, 23, '#ffffff', 'center', true);
  text(DENSITY2, W / 2, 180, 19, '#9fd8ff', 'center', true);
  text('Choose your hero — each has a different deck and starting relic:', W / 2, 222, 18, '#dbe7f5', 'center');
  HEROES.forEach((hero, i) => {
    const x = 110 + i * 370, y = 244, w = 340, h = 252;
    const sel = ui.heroSel === i;
    panel(x, y, w, h, sel ? 'rgba(38,30,14,0.94)' : 'rgba(10,18,30,0.88)', sel ? '#ffd94d' : hero.color);
    drawFigure(hero.shape, x + w / 2, y + 92, 62, hero.color, hero.dark, hero.id);
    text(hero.name, x + w / 2, y + 150, 20, '#ffffff', 'center', true);
    text(`${hero.hp} HP · ${hero.gold} gold · relic: ${RELIC_BY_ID[hero.relic].name}`, x + w / 2, y + 176, 15, '#ffd94d', 'center');
    wrap(hero.blurb, x + w / 2, y + 198, w - 36, 15, '#dbe7f5', 18, 'center');
    if (sel) text('★ SELECTED', x + w / 2, y + h - 13, 15, '#ffd94d', 'center', true);
    hit(x, y, w, h, 'hero', i, hero.name);
  });
  MODES.forEach((mode, i) => {
    const x = 250 + i * 280;
    button(x, 516, 250, 46, mode.name, 'mode', mode.id, { fill: ui.modeSel === mode.id ? '#7a4d12' : '#1d3a52', size: 18 });
  });
  if (ui.modeSel === 'ascension') {
    button(1040, 516, 44, 46, '−', 'asc', -1);
    text(`Lv ${ui.ascSel}`, 1118, 539, 20, '#ffd94d', 'center', true);
    button(1150, 516, 44, 46, '+', 'asc', 1);
  }
  text(MODES.find((m) => m.id === ui.modeSel).blurb, W / 2, 584, 16, '#9fd8ff', 'center');
  button(490, 606, 300, 58, '▶  BEGIN THE RUN', 'start', null, { fill: '#7a2d12', hot: '#ffd94d', size: 22 });
  text('Click a card, then a foe · 1–9 select card · E / Space end turn · M map · H help · P pause', W / 2, 692, 15, '#b8c4d4', 'center');
  button(1160, 16, 104, 38, 'H  Help', 'help');
  if (ui.meta && ui.meta.runs) text(`Runs ${ui.meta.runs} · Wins ${ui.meta.wins} · Best score ${ui.meta.best}`, 24, 34, 15, '#9fd8ff');
}

// ---------------- HUD ----------------
function drawHud(run) {
  panel(0, 0, W, 54, 'rgba(6,12,20,0.92)', 'rgba(255,217,77,0.35)');
  drawFigure(run.hero.shape, 34, 28, 20, run.hero.color, run.hero.dark, run.hero.id);
  text(run.hero.name, 62, 20, 16, '#ffffff', 'left', true);
  bar(62, 32, 190, 16, run.hp / run.maxHp, run.hp / run.maxHp > 0.3 ? '#5affa0' : '#ff6b5a', `♥  ${run.hp} / ${run.maxHp}`);
  text(`$ ${run.gold}`, 272, 27, 19, '#ffd94d', 'left', true);
  text(`▦ Deck ${run.deck.length}`, 352, 27, 16, '#dbe7f5', 'left', true);
  hit(348, 8, 104, 38, 'deck', null, 'View deck');
  // relic row
  run.relics.slice(0, 14).forEach((id, i) => {
    const x = 472 + i * 34;
    const used = run.usedRevives.includes(id);
    rr(x, 10, 30, 34, 7); ctx.fillStyle = used ? '#2a323c' : '#24384e'; ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 1; ctx.stroke();
    text(RELIC_BY_ID[id].icon, x + 15, 28, 17, used ? '#77828e' : '#ffe9a8', 'center');
    hit(x, 10, 30, 34, 'relicInfo', id, `${RELIC_BY_ID[id].name} — ${RELIC_BY_ID[id].desc}`);
  });
  if (run.relics.length > 14) text(`+${run.relics.length - 14}`, 472 + 14 * 34 + 6, 27, 15, '#ffd94d');
  // potions
  for (let i = 0; i < potionSlots(run); i++) {
    const x = 980 + i * 40, id = run.potions[i];
    rr(x, 8, 36, 38, 9); ctx.fillStyle = ui.selectedPotion === i ? '#7a4d12' : '#1d2f42'; ctx.fill();
    ctx.strokeStyle = id ? '#5affa0' : '#44586c'; ctx.lineWidth = ui.selectedPotion === i ? 3 : 1; ctx.stroke();
    text(id ? POTION_BY_ID[id].icon : '·', x + 18, 28, 19, id ? '#a8ffc8' : '#55606c', 'center');
    if (id) hit(x, 8, 36, 38, 'potion', i, `${POTION_BY_ID[id].name} — ${POTION_BY_ID[id].desc} (click, then target)`);
  }
  text(`${ACTS[run.act - 1].name.split('—')[0]}· seed ${run.seed}`, 24, 700, 13, 'rgba(184,196,212,0.8)');
  button(1146, 60, 56, 34, ui.muted ? '🔇' : '🔊', 'mute', null, { size: 15 });
  button(1208, 60, 56, 34, 'H ?', 'help', null, { size: 15 });
}

// ---------------- figures (code-drawn silhouettes) ----------------
export function drawFigure(shape, cx, cy, s, color, dark = '#101820', variant = '') {
  ctx.save(); ctx.translate(cx, cy);
  const bob = Math.sin(ui.time / 420 + cx) * s * 0.03;
  ctx.translate(0, bob);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.95, s * 0.72, s * 0.16, 0, 0, 7); ctx.fill();
  const body = (path) => { ctx.beginPath(); path(); ctx.fillStyle = dark; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, s * 0.045); ctx.stroke(); };
  const eye = (x, y, r = 0.07) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, 7); ctx.fill(); };
  switch (shape) {
    case 'alchemist': case 'oracle': case 'warden': case 'witch': case 'cultist': case 'knight': case 'wraith': {
      body(() => { ctx.moveTo(-0.55 * s, 0.95 * s); ctx.quadraticCurveTo(-0.6 * s, -0.2 * s, -0.28 * s, -0.55 * s);
        ctx.lineTo(0.28 * s, -0.55 * s); ctx.quadraticCurveTo(0.6 * s, -0.2 * s, 0.55 * s, 0.95 * s); ctx.closePath(); });
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(-0.2 * s, -0.5 * s); ctx.lineTo(0.2 * s, -0.5 * s);
      ctx.lineTo(0.34 * s, 0.95 * s); ctx.lineTo(-0.34 * s, 0.95 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = color; ctx.fillRect(-0.42 * s, 0.28 * s, 0.84 * s, 0.09 * s); // belt
      ctx.beginPath(); ctx.arc(0, 0.32 * s, 0.09 * s, 0, 7); ctx.fillStyle = '#ffd94d'; ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, -0.68 * s, 0.34 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, s * 0.04); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -0.66 * s, 0.22 * s, 0, 7); ctx.fill();
      if (shape === 'knight') { ctx.fillStyle = dark; ctx.fillRect(-0.3 * s, -0.78 * s, 0.6 * s, 0.14 * s); }
      if (shape === 'witch' || shape === 'oracle') { ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(-0.45 * s, -0.85 * s); ctx.lineTo(0.1 * s, -1.35 * s); ctx.lineTo(0.45 * s, -0.85 * s); ctx.closePath(); ctx.fill(); }
      if (shape === 'warden') for (let i = -2; i <= 2; i++) { ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(i * 0.16 * s, -0.9 * s); ctx.lineTo(i * 0.24 * s, -1.25 * s); ctx.stroke(); }
      ctx.fillStyle = '#141c28'; ctx.beginPath(); ctx.arc(-0.09 * s, -0.68 * s, 0.045 * s, 0, 7); ctx.arc(0.09 * s, -0.68 * s, 0.045 * s, 0, 7); ctx.fill();
      // weapon / tool differs by role so silhouettes read apart at a glance
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, s * 0.05);
      if (shape === 'knight') { // sword + shield + plume
        ctx.beginPath(); ctx.moveTo(0.5 * s, 0.25 * s); ctx.lineTo(0.95 * s, -0.85 * s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0.38 * s, -0.05 * s); ctx.lineTo(0.62 * s, 0.12 * s); ctx.stroke();
        ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-0.62 * s, 0.25 * s, 0.3 * s, 0.44 * s, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = color; ctx.stroke();
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(-0.62 * s, 0.25 * s, 0.1 * s, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -1.0 * s); ctx.quadraticCurveTo(0.42 * s, -1.28 * s, 0.55 * s, -0.95 * s);
        ctx.quadraticCurveTo(0.25 * s, -1.02 * s, 0, -0.92 * s); ctx.closePath(); ctx.fill();
      } else if (shape === 'cultist') { // horned hood + dagger + brazier staff
        ctx.fillStyle = dark;
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 0.28 * s, -0.88 * s);
          ctx.quadraticCurveTo(d * 0.72 * s, -1.25 * s, d * 0.62 * s, -0.68 * s);
          ctx.quadraticCurveTo(d * 0.42 * s, -0.85 * s, d * 0.2 * s, -0.72 * s); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, s * 0.05);
        ctx.beginPath(); ctx.moveTo(0.48 * s, 0.3 * s); ctx.lineTo(0.82 * s, -0.62 * s); ctx.stroke();
        ctx.fillStyle = '#ffb03c'; ctx.beginPath(); ctx.moveTo(0.82 * s, -0.95 * s);
        ctx.quadraticCurveTo(1.02 * s, -0.66 * s, 0.82 * s, -0.55 * s);
        ctx.quadraticCurveTo(0.62 * s, -0.66 * s, 0.82 * s, -0.95 * s); ctx.fill();
      } else if (shape === 'alchemist') { // bubbling flask
        ctx.beginPath(); ctx.moveTo(0.45 * s, 0.2 * s); ctx.lineTo(0.72 * s, -0.35 * s); ctx.stroke();
        ctx.fillStyle = 'rgba(90,255,160,0.85)'; ctx.beginPath(); ctx.arc(0.82 * s, -0.55 * s, 0.24 * s, 0, 7); ctx.fill();
        ctx.strokeStyle = color; ctx.stroke();
        ctx.fillStyle = '#ffffff';
        for (const [bx, by] of [[0.74, -0.48], [0.9, -0.62], [0.82, -0.4]]) { ctx.beginPath(); ctx.arc(bx * s, by * s, 0.045 * s, 0, 7); ctx.fill(); }
        ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = Math.max(2, s * 0.04);
        ctx.beginPath(); ctx.arc(-0.11 * s, -0.68 * s, 0.11 * s, 0, 7); ctx.arc(0.11 * s, -0.68 * s, 0.11 * s, 0, 7); ctx.stroke();
      } else if (shape === 'oracle') { // crescent staff
        ctx.beginPath(); ctx.moveTo(0.45 * s, 0.3 * s); ctx.lineTo(0.8 * s, -0.7 * s); ctx.stroke();
        ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(0.86 * s, -0.86 * s, 0.2 * s, 0.6, 5.7); ctx.arc(0.97 * s, -0.86 * s, 0.16 * s, 5.5, 0.8, true); ctx.closePath(); ctx.fill();
      } else if (shape === 'warden') { // bow
        ctx.beginPath(); ctx.arc(0.62 * s, -0.1 * s, 0.62 * s, -1.15, 1.15); ctx.stroke();
        ctx.lineWidth = 1.5; ctx.beginPath();
        ctx.moveTo(0.62 * s + Math.cos(-1.15) * 0.62 * s, -0.1 * s + Math.sin(-1.15) * 0.62 * s);
        ctx.lineTo(0.62 * s + Math.cos(1.15) * 0.62 * s, -0.1 * s + Math.sin(1.15) * 0.62 * s); ctx.stroke();
      } else if (shape === 'wraith') { // chains + torn hem
        ctx.strokeStyle = '#b8c4d4'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0.05 * s, 0.5 * s, 0.25, 2.9); ctx.stroke();
        ctx.fillStyle = dark;
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo((i * 0.22 - 0.1) * s, 0.95 * s);
          ctx.lineTo(i * 0.22 * s, 0.72 * s); ctx.lineTo((i * 0.22 + 0.1) * s, 0.95 * s); ctx.closePath(); ctx.fill(); }
      } else { // witch: star wand
        ctx.beginPath(); ctx.moveTo(0.45 * s, 0.2 * s); ctx.lineTo(0.85 * s, -0.75 * s); ctx.stroke();
        ctx.fillStyle = '#ffd94d'; ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 ? 0.09 : 0.2) * s;
          const px = 0.9 * s + Math.cos(a) * rad, py = -0.88 * s + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'golem': case 'mimic': {
      body(() => { rr(-0.62 * s, -0.55 * s, 1.24 * s, 1.45 * s, 0.18 * s); });
      ctx.fillStyle = color; ctx.fillRect(-0.62 * s, -0.1 * s, 1.24 * s, 0.1 * s);
      eye(-0.25, -0.3, 0.1); eye(0.25, -0.3, 0.1);
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(3, s * 0.09);
      ctx.beginPath(); ctx.moveTo(-0.62 * s, 0.1 * s); ctx.lineTo(-0.95 * s, 0.75 * s); ctx.moveTo(0.62 * s, 0.1 * s); ctx.lineTo(0.95 * s, 0.75 * s); ctx.stroke();
      break;
    }
    case 'beast': case 'crab': case 'spider': case 'slug': {
      body(() => { ctx.ellipse(0, 0.25 * s, 0.78 * s, 0.55 * s, 0, 0, 7); });
      ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0.62 * s, -0.05 * s, 0.34 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, s * 0.05); ctx.stroke();
      eye(0.55, -0.12, 0.08); eye(0.78, -0.12, 0.08);
      ctx.fillStyle = dark;
      for (const ex of [0.42, 0.82]) { ctx.beginPath(); ctx.moveTo(ex * s, -0.32 * s); ctx.lineTo((ex + 0.1) * s, -0.62 * s); ctx.lineTo((ex + 0.2) * s, -0.3 * s); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(3, s * 0.07);
      ctx.beginPath(); ctx.moveTo(-0.75 * s, 0.1 * s); ctx.quadraticCurveTo(-1.1 * s, -0.25 * s, -0.95 * s, -0.55 * s); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (let t = 0; t < 3; t++) { ctx.beginPath(); ctx.moveTo((0.62 + t * 0.14) * s, 0.14 * s); ctx.lineTo((0.68 + t * 0.14) * s, 0.3 * s); ctx.lineTo((0.74 + t * 0.14) * s, 0.14 * s); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = color;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo((-0.5 + i * 0.32) * s, 0.65 * s); ctx.lineTo((-0.65 + i * 0.38) * s, 0.98 * s); ctx.stroke(); }
      if (shape === 'crab') { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(1.0 * s, 0.35 * s, 0.24 * s, 0, 7); ctx.arc(-0.95 * s, 0.35 * s, 0.24 * s, 0, 7); ctx.fill(); }
      break;
    }
    case 'serpent': case 'plant': {
      body(() => { ctx.moveTo(-0.6 * s, 0.95 * s); ctx.quadraticCurveTo(0.7 * s, 0.55 * s, -0.1 * s, 0.05 * s);
        ctx.quadraticCurveTo(-0.7 * s, -0.35 * s, 0.15 * s, -0.7 * s); ctx.lineTo(0.45 * s, -0.45 * s);
        ctx.quadraticCurveTo(-0.15 * s, -0.1 * s, 0.35 * s, 0.3 * s); ctx.quadraticCurveTo(0.8 * s, 0.75 * s, 0.55 * s, 0.95 * s); ctx.closePath(); });
      eye(0.22, -0.58, 0.08);
      if (shape === 'plant') for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.55; ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0.3 * s, -0.65 * s); ctx.lineTo((0.3 + Math.cos(a) * 0.5) * s, (-0.65 + Math.sin(a) * 0.5) * s); ctx.stroke(); }
      break;
    }
    case 'bat': case 'imp': {
      body(() => { ctx.ellipse(0, 0.1 * s, 0.42 * s, 0.55 * s, 0, 0, 7); });
      ctx.fillStyle = dark;
      for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dir * 0.3 * s, -0.2 * s);
        ctx.quadraticCurveTo(dir * 1.15 * s, -0.85 * s, dir * 1.05 * s, 0.25 * s);
        ctx.quadraticCurveTo(dir * 0.65 * s, -0.05 * s, dir * 0.35 * s, 0.45 * s); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); }
      eye(-0.14, -0.15, 0.08); eye(0.14, -0.15, 0.08);
      break;
    }
    default: { // orb
      const rg = ctx.createRadialGradient(-0.2 * s, -0.25 * s, 4, 0, 0, s);
      rg.addColorStop(0, color); rg.addColorStop(1, dark);
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 0.72 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = color; ctx.beginPath(); ctx.ellipse(0, 0.1 * s, 1.0 * s, 0.3 * s, -0.35, 0, 7); ctx.stroke();
      eye(0, -0.05, 0.16);
    }
  }
  // per-foe accessories, deterministic from the id: keyword crest + hash pattern,
  // so foes sharing a body family still read as different creatures.
  if (variant) {
    let hash = 0; for (const ch of variant) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const kw = (words) => !['alchemist', 'oracle', 'warden'].includes(shape) && words.some((w) => variant.includes(w));
    ctx.save();
    if (kw(['ember', 'cinder', 'ash', 'pyre', 'furnace', 'magma', 'coal', 'spark', 'candle', 'flame'])) {
      ctx.fillStyle = '#ffb03c'; // flame crest
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo((i * 0.34 - 0.13) * s, -0.78 * s);
        ctx.quadraticCurveTo(i * 0.34 * s, -1.38 * s, (i * 0.34 + 0.13) * s, -0.78 * s); ctx.closePath(); ctx.fill(); }
    } else if (kw(['thorn', 'briar', 'moss', 'reed', 'spore'])) {
      ctx.strokeStyle = '#7ddc5a'; ctx.lineWidth = Math.max(2, s * 0.045); // thorn spikes
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 0.26 * s, -0.72 * s);
        ctx.lineTo(i * 0.34 * s, -1.18 * s); ctx.stroke(); }
    } else if (kw(['void', 'eclipse', 'star', 'dusk', 'hollow', 'grave'])) {
      ctx.strokeStyle = '#c89bff'; ctx.lineWidth = Math.max(2, s * 0.04); // halo ring
      ctx.beginPath(); ctx.ellipse(0, -1.02 * s, 0.42 * s, 0.13 * s, 0, 0, 7); ctx.stroke();
    } else if (kw(['ink', 'drowned', 'flood', 'tide', 'brine', 'silt', 'mirror', 'glass'])) {
      ctx.fillStyle = color; // fin / wave crest
      ctx.beginPath(); ctx.moveTo(-0.4 * s, -0.8 * s);
      ctx.quadraticCurveTo(-0.1 * s, -1.3 * s, 0.15 * s, -0.88 * s);
      ctx.quadraticCurveTo(0.35 * s, -1.22 * s, 0.45 * s, -0.8 * s); ctx.closePath(); ctx.fill();
    } else if (kw(['king', 'queen', 'sovereign', 'matriarch', 'champion', 'bishop', 'archivist', 'warden', 'keeper', 'librarian'])) {
      ctx.fillStyle = '#ffd94d'; // crown
      ctx.beginPath(); ctx.moveTo(-0.34 * s, -0.92 * s); ctx.lineTo(-0.34 * s, -1.22 * s);
      ctx.lineTo(-0.12 * s, -1.0 * s); ctx.lineTo(0, -1.3 * s); ctx.lineTo(0.12 * s, -1.0 * s);
      ctx.lineTo(0.34 * s, -1.22 * s); ctx.lineTo(0.34 * s, -0.92 * s); ctx.closePath(); ctx.fill();
    }
    // hash pattern band across the lower body: stripes / dots / diamonds
    ctx.fillStyle = color; ctx.globalAlpha = 0.75;
    const pat = hash % 3;
    for (let i = -2; i <= 2; i++) {
      const px = i * 0.24 * s, py = 0.62 * s;
      if (pat === 0) ctx.fillRect(px - 0.035 * s, py - 0.14 * s, 0.07 * s, 0.28 * s);
      else if (pat === 1) { ctx.beginPath(); ctx.arc(px, py, 0.055 * s, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(px, py - 0.1 * s); ctx.lineTo(px + 0.08 * s, py);
        ctx.lineTo(px, py + 0.1 * s); ctx.lineTo(px - 0.08 * s, py); ctx.closePath(); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  ctx.restore();
}

// ---------------- cards ----------------
export function drawCard(x, y, w, h, card, opts = {}) {
  const def = CARD_BY_ID[card.id];
  const hover = opts.hover;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h); x = 0; y = 0; }
  ctx.shadowColor = opts.selected ? '#ffd94d' : 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = opts.selected ? 22 : 10;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  const base = def.cls === 'ember' ? ['#4a1e10', '#2b120d'] : def.cls === 'tide' ? ['#114a6b', '#0d2b3d']
    : def.cls === 'thorn' ? ['#2c5a1e', '#17300f'] : ['#2d2a4a', '#191630'];
  g.addColorStop(0, base[0]); g.addColorStop(1, base[1]);
  rr(x, y, w, h, 12); ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.selected ? '#ffd94d' : RARITY_COLOR[def.rarity];
  ctx.lineWidth = opts.selected || hover ? 4 : 2.5; ctx.stroke();
  // art window
  rr(x + 8, y + 34, w - 16, h * 0.34, 8); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
  ctx.strokeStyle = TYPE_COLOR[def.type]; ctx.lineWidth = 1.5; ctx.stroke();
  text(def.icon, x + w / 2, y + 34 + h * 0.17, Math.min(40, w * 0.3), TYPE_COLOR[def.type], 'center', true);
  // cost orb
  ctx.fillStyle = opts.affordable === false ? '#55606c' : '#ffd94d';
  ctx.beginPath(); ctx.arc(x + 17, y + 17, 15, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4d12'; ctx.lineWidth = 2; ctx.stroke();
  text(String(cardCost(card)), x + 17, y + 18, 19, '#20140a', 'center', true);
  // name + type
  text(cardName(card), x + w / 2 + 8, y + 17, w > 140 ? 15.5 : 13.5, '#ffffff', 'center', true);
  text(`${def.type.toUpperCase()} · ${def.rarity}`, x + w / 2, y + 42 + h * 0.34, 11.5, TYPE_COLOR[def.type], 'center', true);
  wrap(describeCard(card), x + w / 2, y + 62 + h * 0.34, w - 20, w > 140 ? 14 : 12.5, '#eef4ff', 17, 'center');
  if (opts.key) text(opts.key, x + w - 13, y + h - 13, 12, 'rgba(255,233,168,0.85)', 'center', true);
  if (opts.affordable === false) { rr(x, y, w, h, 12); ctx.fillStyle = 'rgba(10,14,20,0.45)'; ctx.fill(); }
  ctx.restore();
}
function statusChips(x, y, statuses, alignRight = false) {
  let cx = x;
  const entries = Object.entries(statuses).filter(([, v]) => v > 0);
  if (alignRight) cx = x - entries.length * 52;
  for (const [key, v] of entries) {
    const info = STATUS_INFO[key];
    rr(cx, y, 48, 22, 11); ctx.fillStyle = 'rgba(6,12,20,0.85)'; ctx.fill();
    ctx.strokeStyle = info.color; ctx.lineWidth = 1.2; ctx.stroke();
    text(`${info.icon} ${v}`, cx + 24, y + 12, 13, info.color, 'center', true);
    hit(cx, y, 48, 22, 'none', null, `${info.label} ${v}`);
    cx += 52;
  }
}

// ---------------- combat ----------------
function drawCombat(run) {
  const c = run.combat;
  const node = currentMap(run).byId[run.currentNodeId];
  text(`${ACTS[run.act - 1].name} · ${ROOM_KINDS[node.kind].label} · Turn ${c.turn}`, W / 2, 72, 18, '#ffe9a8', 'center', true);
  text(DENSITY, W / 2, 96, 14.5, 'rgba(159,216,255,0.9)', 'center', true);
  // hero
  drawFigure(run.hero.shape, 205, 335, 92, run.hero.color, run.hero.dark, run.hero.id);
  text(run.hero.name, 205, 444, 17, '#ffffff', 'center', true);
  bar(105, 458, 200, 20, run.hp / run.maxHp, '#5affa0', `♥  ${run.hp} / ${run.maxHp}`);
  if (c.playerBlock > 0) text(`🛡 ${c.playerBlock}`, 316, 469, 19, '#9fd8ff', 'left', true);
  statusChips(105, 479, { str: c.str, dex: c.dex, weak: c.weak, vuln: c.vuln, poison: c.poison, burn: c.burn, regen: c.regen, thorns: c.thorns });
  // foes
  const foes = c.foes;
  foes.forEach((foe, i) => {
    const spacing = foes.length === 1 ? 0 : foes.length === 2 ? 250 : 205;
    const cx = 880 + (i - (foes.length - 1) / 2) * spacing;
    const big = foe.def.tier !== 'normal';
    const s = big ? 118 : 88;
    if (foe.hp <= 0) {
      ctx.globalAlpha = 0.25;
      drawFigure(foe.def.shape, cx, 345, s, '#55606c', '#1a2028', foe.def.id);
      ctx.globalAlpha = 1;
      text('DEFEATED', cx, 345, 18, '#8a97a5', 'center', true);
      return;
    }
    const shake = foe.flash > 0 ? Math.sin(ui.time / 18 + i * 9) * 4 * foe.flash : 0;
    drawFigure(foe.def.shape, cx + shake, 335, s, foe.def.color, '#141c28', foe.def.id);
    // intent bubble — the decision the player must answer
    const label = intentText(foe.intent, foe, run);
    const bw = Math.max(104, label.length * 12.5);
    const pulse = 1 + Math.sin(ui.time / 280) * 0.04;
    panel(cx - bw / 2 * pulse, 128, bw * pulse, 44, 'rgba(60,12,20,0.92)', '#ff6b5a');
    text(label, cx, 146, 21, '#ffffff', 'center', true);
    text('INTENT', cx, 164, 10.5, '#ffb0a0', 'center', true);
    text(foe.name + (big ? ` (${foe.def.tier.toUpperCase()})` : ''), cx, 444, 17, '#ffffff', 'center', true);
    bar(cx - 95, 458, 190, 20, foe.hp / foe.maxHp, '#ff6b5a', `♥  ${foe.hp} / ${foe.maxHp}`);
    if (foe.block > 0) text(`🛡 ${foe.block}`, cx + 104, 469, 18, '#9fd8ff', 'left', true);
    if (foe.def.tier === 'boss') text(foe.phase === 2 ? 'PHASE 2' : 'PHASE 1', cx, 490, 14, foe.phase === 2 ? '#ff3c78' : '#b8c4d4', 'center', true);
    statusChips(cx - 78, 479, { str: foe.str, weak: foe.weak, vuln: foe.vuln, poison: foe.poison, burn: foe.burn });
    hit(cx - 100, 180, 200, 290, 'foe', i, foe.name);
    if (ui.selectedCard != null || ui.selectedPotion != null) {
      ctx.strokeStyle = `rgba(255,217,77,${0.55 + Math.sin(ui.time / 200) * 0.35})`;
      ctx.lineWidth = 3; rr(cx - 102, 178, 204, 294, 16); ctx.stroke();
      text('▼ TARGET', cx, 190, 14, '#ffd94d', 'center', true);
    }
  });
  // energy orb
  const ex = 92, ey = 612;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 52);
  eg.addColorStop(0, '#ffe9a8'); eg.addColorStop(1, '#c86a12');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, 50, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.stroke();
  text(`${c.energy}/${c.maxEnergy + c.energyTurn}`, ex, ey - 6, 30, '#20140a', 'center', true);
  text('ENERGY', ex, ey + 20, 12.5, '#5a3408', 'center', true);
  // piles
  pileBox(24, 216, 'DRAW', c.drawPile.length, '#3cc8ff');
  pileBox(1176, 492, 'DISCARD', c.discard.length, '#b8c4d4');
  if (c.exhaust.length) pileBox(1176, 416, 'EXHAUST', c.exhaust.length, '#c89bff');
  if (c.powers.length) text(`Powers: ${c.powers.map((p) => cardName(p)).join(', ')}`, 640, 548, 14, '#c89bff', 'center');
  // hand
  const hand = c.hand;
  const cw = 156, ch = 208;
  const totalW = Math.min(760, hand.length * 128);
  hand.forEach((card, i) => {
    const cx = W / 2 - totalW / 2 + (hand.length === 1 ? totalW / 2 : i * (totalW / (hand.length - 1 || 1)));
    const hover = ui.hoverCard === i;
    const lift = ui.selectedCard === i ? 44 : hover ? 26 : 0;
    const angle = (i - (hand.length - 1) / 2) * 0.045;
    drawCard(cx - cw / 2, H - ch - 10 - lift, cw, ch, card, {
      angle: hover || ui.selectedCard === i ? 0 : angle,
      selected: ui.selectedCard === i, hover,
      affordable: c.energy >= cardCost(card), key: String(i + 1),
    });
    hit(cx - cw / 2, H - ch - 10 - lift, cw, ch, 'card', i, cardName(card));
  });
  button(1112, 640, 150, 56, 'END TURN ▸', 'endTurn', null, { fill: '#7a2d12', size: 19 });
  text('E / Space', 1187, 628, 12, '#b8c4d4', 'center');
  const hint = ui.selectedCard != null ? 'Now click a foe to strike — or click the card again to cancel.'
    : ui.selectedPotion != null ? 'Now click a foe for the potion — or click it again to cancel.'
    : 'Click a card to play it. Read the red INTENT bubbles first!';
  text(hint, 24, 192, 14.5, '#ffe9a8');
  // recent log
  run.log.slice(-3).forEach((line, i) => text(line, 24, 120 + i * 20, 13.5, 'rgba(219,231,245,0.75)'));
}
function pileBox(x, y, label, count, color) {
  rr(x, y, 92, 64, 10); ctx.fillStyle = 'rgba(10,18,30,0.85)'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  text(String(count), x + 46, y + 24, 26, '#ffffff', 'center', true);
  text(label, x + 46, y + 49, 12.5, color, 'center', true);
}

// ---------------- map ----------------
function nodePos(node, viewOnly) {
  const x0 = viewOnly ? 210 : 150, x1 = viewOnly ? 880 : 820;
  const yTop = viewOnly ? 128 : 142, yBot = viewOnly ? 620 : 648;
  const bossGap = viewOnly ? 46 : 50; // boss sits clear of the rest row below it
  const y = node.row === MAP_ROWS - 1 ? yTop
    : yBot - node.row * ((yBot - yTop - bossGap) / (MAP_ROWS - 2));
  return { x: x0 + (node.col / 4) * (x1 - x0), y };
}
function drawMap(run, viewOnly) {
  const map = currentMap(run);
  if (!viewOnly) {
    text(ACTS[run.act - 1].name, 485, 78, 24, '#ffd94d', 'center', true);
    text('Choose a glowing room — every path ends at the boss ☠', 485, 104, 15.5, '#dbe7f5', 'center');
  } else text(`${ACTS[run.act - 1].name} (view)`, 545, 88, 21, '#ffd94d', 'center', true);
  // paths
  for (const node of map.nodes) {
    const a = nodePos(node, viewOnly);
    for (const id of node.next) {
      const b = nodePos(map.byId[id], viewOnly);
      const traveled = node.done && map.byId[id].done;
      ctx.strokeStyle = traveled ? '#ffd94d' : 'rgba(184,196,212,0.4)';
      ctx.lineWidth = traveled ? 3.5 : 2;
      ctx.setLineDash(traveled ? [] : [5, 5]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of map.nodes) {
    const p = nodePos(node, viewOnly);
    const kind = ROOM_KINDS[node.kind];
    const available = !viewOnly && run.available.includes(node.id);
    const current = run.currentNodeId === node.id;
    const r = node.kind === 'boss' ? (viewOnly ? 21 : 23) : (viewOnly ? 15.5 : 16.5);
    if (available) {
      ctx.fillStyle = `rgba(255,217,77,${0.3 + Math.sin(ui.time / 240) * 0.18})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 9, 0, 7); ctx.fill();
    }
    ctx.fillStyle = node.done ? '#3a4a3a' : current ? '#7a4d12' : '#16283c';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = available ? '#ffd94d' : kind.color;
    ctx.lineWidth = available || current ? 3.5 : 2; ctx.stroke();
    text(node.done ? '✓' : kind.icon, p.x, p.y + 1, node.kind === 'boss' ? 24 : 19, node.done ? '#7ddc5a' : kind.color, 'center', true);
    if (available) hit(p.x - r - 6, p.y - r - 6, (r + 6) * 2, (r + 6) * 2, 'node', node.id, kind.label);
  }
  text('START', nodePos(map.rows[0][1], viewOnly).x, 678, 13, '#9fd8ff', 'center', true);
  // right panel: legend + run summary
  const px = viewOnly ? 930 : 880;
  panel(px, viewOnly ? 108 : 96, 352, 542);
  text('MAP LEGEND', px + 176, (viewOnly ? 108 : 96) + 28, 19, '#ffd94d', 'center', true);
  Object.values(ROOM_KINDS).forEach((kind, i) => {
    const y = (viewOnly ? 108 : 96) + 62 + i * 34;
    ctx.fillStyle = '#16283c'; ctx.beginPath(); ctx.arc(px + 44, y, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = kind.color; ctx.lineWidth = 2; ctx.stroke();
    text(kind.icon, px + 44, y + 1, 16, kind.color, 'center', true);
    text(kind.label, px + 72, y, 17, '#eef4ff');
  });
  const base = (viewOnly ? 108 : 96) + 62 + 7 * 34 + 16;
  text(`Act ${run.act} of 3 · Rooms cleared ${run.stats.rooms}`, px + 24, base, 16, '#9fd8ff', 'left', true);
  ACTS.forEach((act, i) => {
    const y = base + 30 + i * 26;
    text(`${i + 1 < run.act ? '✓' : i + 1 === run.act ? '▶' : '·'} ${act.name}`, px + 24, y, 14.5,
      i + 1 === run.act ? '#ffd94d' : '#b8c4d4');
  });
  text(`Deck ${run.deck.length} · Relics ${run.relics.length} · Feats ${run.feats.length}/${FEATS.length}`, px + 24, base + 116, 15, '#dbe7f5');
  text(DENSITY, px + 24, base + 142, 12.5, 'rgba(159,216,255,0.85)');
  if (!viewOnly) button(px + 24, 584, 150, 42, '▦ View Deck', 'deck');
  if (!viewOnly) button(px + 186, 584, 142, 42, 'H Help', 'help');
}

// ---------------- reward / treasure ----------------
function drawReward(run) {
  const r = run.reward;
  panel(240, 92, 800, 520);
  text(r.kind === 'boss' ? '☠ BOSS DEFEATED!' : r.kind === 'elite' ? '♛ ELITE DEFEATED!' : '⚔ VICTORY!', W / 2, 140, 38, '#ffd94d', 'center', true);
  text(`+${r.gold} gold${r.relic ? ` · Relic: ${RELIC_BY_ID[r.relic].name}` : ''}${r.potion ? ` · Potion: ${POTION_BY_ID[r.potion].name}` : ''} · HP ${run.hp}/${run.maxHp}`,
    W / 2, 182, 18, '#dbe7f5', 'center');
  text('Choose 1 card for your deck:', W / 2, 218, 19, '#ffffff', 'center', true);
  r.cards.forEach((card, i) => {
    const x = W / 2 - r.cards.length * 92 + i * 184;
    drawCard(x, 244, 168, 232, card, { hover: ui.hoverReward === i });
    hit(x, 244, 168, 232, 'reward', i, cardName(card));
  });
  button(565, 512, 150, 48, 'Skip card', 'reward', -1);
  text(`Deck will grow to ${run.deck.length + 1} cards · Relics ${run.relics.length}`, W / 2, 588, 15, '#9fd8ff', 'center');
}
function drawTreasure(run) {
  panel(340, 150, 600, 400);
  text('◆ TREASURE ◆', W / 2, 210, 38, '#3cc8ff', 'center', true);
  text('◆', W / 2, 300, 90, '#ffd94d', 'center', true);
  const t = run.treasure;
  text(`+${t.gold} gold${t.relic ? ` and the relic ${RELIC_BY_ID[t.relic].name}` : ''}`, W / 2, 380, 20, '#ffffff', 'center', true);
  if (t.relic) text(RELIC_BY_ID[t.relic].desc, W / 2, 412, 16, '#9fd8ff', 'center');
  button(540, 452, 200, 54, 'Take it ▸', 'claim');
}

// ---------------- shop / rest / event ----------------
function drawShop(run) {
  const shop = run.shop;
  panel(70, 76, 1140, 580);
  text('$ THE VAULT MERCHANT $', W / 2, 112, 32, '#ffd94d', 'center', true);
  text(`You have $ ${run.gold} · prices include relic discounts · deck ${run.deck.length} cards`, W / 2, 144, 16, '#dbe7f5', 'center');
  shop.cards.forEach((item, i) => {
    const x = 104 + i * 182;
    if (item.sold) { panel(x, 168, 164, 226, 'rgba(20,28,38,0.7)'); text('SOLD', x + 82, 281, 24, '#77828e', 'center', true); }
    else {
      drawCard(x, 168, 164, 226, item.card, { affordable: run.gold >= item.price });
      button(x + 22, 404, 120, 40, `$ ${item.price}`, 'shopCard', i, { disabled: run.gold < item.price, size: 17 });
    }
  });
  shop.relics.forEach((item, i) => {
    const x = 104 + i * 300, y = 472;
    panel(x, y, 280, 86, 'rgba(20,34,52,0.9)');
    if (item.sold) text('SOLD', x + 140, y + 43, 20, '#77828e', 'center', true);
    else {
      text(`${RELIC_BY_ID[item.id].icon} ${RELIC_BY_ID[item.id].name}`, x + 18, y + 24, 17, '#ffe9a8', 'left', true);
      wrap(RELIC_BY_ID[item.id].desc, x + 18, y + 50, 160, 13.5, '#dbe7f5', 16);
      button(x + 186, y + 22, 82, 42, `$ ${item.price}`, 'shopRelic', i, { disabled: run.gold < item.price, size: 16 });
    }
  });
  shop.potions.forEach((item, i) => {
    const x = 104 + 600 + i * 160, y = 472;
    panel(x, y, 148, 86, 'rgba(20,34,52,0.9)');
    if (item.sold) text('SOLD', x + 74, y + 43, 18, '#77828e', 'center', true);
    else {
      text(`${POTION_BY_ID[item.id].icon} ${POTION_BY_ID[item.id].name}`, x + 74, y + 22, 14.5, '#a8ffc8', 'center', true);
      button(x + 34, y + 40, 80, 36, `$ ${item.price}`, 'shopPotion', i, { disabled: run.gold < item.price, size: 15 });
    }
  });
  button(104, 580, 300, 48, shop.removed ? 'Card removed ✓' : `✂ Remove a card — $ ${shop.removePrice}`, 'removeOpen', null,
    { disabled: shop.removed || run.gold < shop.removePrice, size: 16 });
  button(1010, 580, 170, 48, 'Leave shop ▸', 'leaveShop', null, { fill: '#7a2d12' });
}
function drawRest(run) {
  panel(290, 110, 700, 470);
  text('☾ REST SITE ☾', W / 2, 170, 38, '#7ddc5a', 'center', true);
  text('A quiet alcove. The vault holds its breath.', W / 2, 214, 18, '#dbe7f5', 'center');
  text(`HP ${run.hp}/${run.maxHp} · Deck ${run.deck.length} cards (${run.deck.filter((c) => c.up).length} upgraded)`, W / 2, 252, 17, '#9fd8ff', 'center');
  button(390, 300, 500, 64, `✚ Rest — heal 30% of max HP`, 'restHeal', null, { size: 20 });
  button(390, 384, 500, 64, '✎ Smith — upgrade a card (+)', 'upgradeOpen', null, { size: 20 });
  text('Upgraded cards hit harder, block more, and 3-cost cards get cheaper.', W / 2, 492, 15, '#b8c4d4', 'center');
  text(DENSITY2, W / 2, 532, 14, 'rgba(159,216,255,0.8)', 'center');
}
function drawEvent(run) {
  const ev = run.event;
  panel(290, 96, 700, 510);
  text(ev.icon, W / 2, 168, 64, '#c89bff', 'center', true);
  text(ev.title, W / 2, 228, 32, '#ffd94d', 'center', true);
  wrap(ev.text, W / 2, 272, 600, 18, '#eef4ff', 24, 'center');
  if (!run.eventResult) {
    ev.choices.forEach((choice, i) => {
      const cost = choice.fx.gold && choice.fx.gold < 0 ? -choice.fx.gold : 0;
      button(390, 330 + i * 72, 500, 56, choice.label, 'event', i,
        { disabled: run.gold < cost, size: 17 });
    });
  } else {
    panel(390, 340, 500, 84, 'rgba(20,40,28,0.9)', '#7ddc5a');
    wrap(run.eventResult, W / 2, 372, 460, 18, '#a8ffc8', 23, 'center');
    button(540, 470, 200, 54, 'Continue ▸', 'leaveEvent', null, { fill: '#7a2d12' });
  }
  text(`HP ${run.hp}/${run.maxHp} · $ ${run.gold} · Deck ${run.deck.length} · Relics ${run.relics.length}`, W / 2, 572, 15, '#9fd8ff', 'center');
}

// ---------------- end ----------------
function drawEnd(run) {
  const won = run.result.won, s = run.stats;
  panel(120, 66, 1040, 590);
  text(won ? '★ THE VAULT IS YOURS ★' : '☠ THE LEDGER CLOSES', W / 2, 118, 42, won ? '#ffd94d' : '#ff6b5a', 'center', true);
  text(won ? `${run.hero.name} reads the Last Page — and lives to shelve it.`
           : `${run.hero.name} falls in ${ACTS[run.act - 1].name}. The vault keeps the deck.`,
    W / 2, 156, 18, '#dbe7f5', 'center');
  text(`SCORE ${run.result.score} · ${run.mode === 'ascension' ? `Ascension ${run.ascension}` : run.mode === 'daily' ? 'Daily Vault' : 'Standard'} · seed ${run.seed} · ${Math.floor(run.result.seconds / 60)}m ${run.result.seconds % 60}s`,
    W / 2, 190, 20, '#ffffff', 'center', true);
  const stats = [
    [`Rooms ${s.rooms}`, `Combats ${s.combats}`, `Elites ${s.elites}`, `Bosses ${s.bosses}`],
    [`Cards played ${s.cardsPlayed}`, `Damage ${s.damage}`, `Biggest hit ${s.maxHit}`, `Gold earned ${s.goldEarned}`],
    [`Deck ${run.deck.length} cards`, `Relics ${run.relics.length}`, `Feats ${run.feats.length}/${FEATS.length}`, `HP left ${Math.max(0, run.hp)}/${run.maxHp}`],
  ];
  stats.forEach((row, r) => row.forEach((cell, i) => {
    panel(170 + i * 250, 216 + r * 52, 230, 42, 'rgba(20,34,52,0.9)');
    text(cell, 285 + i * 250, 237 + r * 52, 17, '#ffe9a8', 'center', true);
  }));
  text('FINAL DECK', 190, 392, 16, '#ffd94d', 'left', true);
  const names = run.deck.map((c) => cardName(c));
  for (let col = 0; col < 4; col++) {
    names.slice(col * 8, col * 8 + 8).forEach((name, i) =>
      text(`• ${name}`, 190 + col * 250, 418 + i * 21, 14.5, '#dbe7f5'));
  }
  wrap(`RELICS: ${run.relics.map((id) => `${RELIC_BY_ID[id].icon} ${RELIC_BY_ID[id].name}`).join(' · ') || 'none'}`,
    W / 2, 592, 980, 14, '#9fd8ff', 18, 'center');
  button(520, 616, 240, 40, '↻ Play Again', 'title', null, { fill: '#7a2d12', size: 19 });
}

// ---------------- overlays ----------------
function drawHelp() {
  panel(240, 70, 800, 580);
  text('HOW TO PLAY — EMBER LEDGER', W / 2, 116, 30, '#ffd94d', 'center', true);
  const lines = [
    DENSITY, DENSITY2, '',
    '• Pick a hero, then click a glowing room. Clear 3 acts; each ends with a 2-phase boss',
    '  (below 50% HP: PHASE 2, +3 Strength, biggest attack — announced a full turn ahead).',
    '• Combat: 3 Energy per turn, draw 5 cards (Tide Oracle draws 6 on turn 1: Tide Pearl).',
    '• Red INTENT bubbles show exactly what each foe will do next — block, kill, or debuff first!',
    '• Block absorbs damage and resets each turn. Weak = −25% damage dealt. Vulnerable = +50% taken.',
    '• Poison/Burn tick each turn (Burn fades by 2) and ignore Block and Vulnerable, both ways.',
    '• Win fights to draft 1 of 3 cards. Elites and bosses drop relics. Shops sell cards/relics/potions',
    '  and remove cards. Rest sites heal or upgrade. Events are gambles. Treasure is free.',
    '• Keys: 1–9 select card · E/Space end turn · M map · D deck · H help · P pause · Esc close.',
    '• Modes: Standard, Daily Vault (date seed), Ascension 1–10 (harder, richer score).',
    '• Same seed = same vault: maps, foes, rewards and shuffles are all seeded.',
  ];
  lines.forEach((line, i) => text(line, 300, 156 + i * 30, i < 2 ? 17 : 15.5, i < 2 ? '#9fd8ff' : '#eef4ff', 'left', i < 2));
  button(560, 580, 160, 48, 'Close (Esc)', 'closeOverlay');
}
function drawPause() {
  panel(440, 220, 400, 280);
  text('❚❚ PAUSED', W / 2, 280, 36, '#ffd94d', 'center', true);
  button(540, 330, 200, 50, 'Resume (P)', 'closeOverlay');
  button(540, 396, 200, 50, 'Abandon run', 'title', null, { fill: '#5a1e1e' });
}
function drawDeckOverlay() {
  const run = ui.run;
  panel(90, 60, 1100, 600);
  text(`YOUR DECK — ${run.deck.length} card${run.deck.length === 1 ? '' : 's'} · ${run.relics.length} relic${run.relics.length === 1 ? '' : 's'}`, W / 2, 98, 26, '#ffd94d', 'center', true);
  run.deck.slice(0, 24).forEach((card, i) => {
    const x = 130 + (i % 8) * 132, y = 130 + Math.floor(i / 8) * 168;
    drawCard(x, y, 120, 156, card, {});
  });
  if (run.deck.length > 24) text(`…and ${run.deck.length - 24} more`, W / 2, 640, 15, '#9fd8ff', 'center');
  button(1130, 76, 44, 36, '✕', 'closeOverlay');
}
function drawPickCard(title, action) {
  const run = ui.run;
  panel(90, 60, 1100, 600);
  text(title, W / 2, 98, 27, '#ffd94d', 'center', true);
  run.deck.slice(0, 24).forEach((card, i) => {
    const x = 130 + (i % 8) * 132, y = 130 + Math.floor(i / 8) * 168;
    const disabled = action === 'upgradeCard' && card.up;
    drawCard(x, y, 120, 156, card, { affordable: !disabled });
    if (!disabled) hit(x, y, 120, 156, action, i, cardName(card));
  });
  button(1130, 76, 44, 36, '✕', 'closeOverlay');
}
function drawFloaters() {
  for (const f of ui.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    text(f.text, f.x, f.y - f.age / 22, f.big ? 30 : 23, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;
}
