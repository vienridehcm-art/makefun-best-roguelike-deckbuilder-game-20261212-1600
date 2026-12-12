// main.js — bootstrap: canvas, frame loop, floaters/sound from engine events,
// and the ?shot= / ?selftest=1 entry points used for screenshots and testing.
import { draw, W, H } from './render.js';
import { createUi, attachInput } from './input.js';
import { setupShot } from './shots.js';
import { runSelftest } from './selftest.js';
import { playFxSound } from './sounds.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const ui = createUi();
window.__emberLedger = ui;

const params = new URLSearchParams(location.search);
if (params.has('shot')) setupShot(ui, params.get('shot'), params.get('seed') || 'ember-ledger-1');
if (params.has('selftest')) {
  try {
    const lines = runSelftest();
    ui.selftestLines = lines;
    console.log(lines.join('\n'));
  } catch (err) {
    ui.selftestLines = [`SELFTEST FAIL: ${err.message}`];
    console.error(err);
  }
}

let scale = 1, offsetX = 0, offsetY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  offsetX = (canvas.width - W * scale) / 2;
  offsetY = (canvas.height - H * scale) / 2;
}
addEventListener('resize', resize);
resize();
attachInput(canvas, ui, (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
});

const FX_COLOR = { hit: '#ffd94d', hurt: '#ff6b5a', heal: '#5affa0', gold: '#ffd94d',
  kill: '#ff3c78', win: '#ffd94d', lose: '#ff6b5a', block: '#9fd8ff', buff: '#ffb03c',
  debuff: '#c89bff', summon: '#c89bff', play: '#ffe9a8' };
function drainFx() {
  const run = ui.run;
  if (!run) return;
  for (const e of run.fxEvents.splice(0)) {
    let x = 205, y = 300;
    if (e.who && e.who.startsWith('foe') && run.combat) {
      const i = Number(e.who.slice(3)), n = run.combat.foes.length;
      const spacing = n === 1 ? 0 : n === 2 ? 250 : 205;
      x = 880 + (i - (n - 1) / 2) * spacing; y = 280;
    }
    if (e.text) ui.floaters.push({ text: e.text, x: x + (ui.floaters.length % 3 - 1) * 26, y,
      age: 0, color: FX_COLOR[e.kind] || '#ffffff', big: e.kind === 'win' || e.kind === 'kill' });
    playFxSound(e.kind);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  ui.time = now;
  drainFx();
  for (const f of ui.floaters) f.age += dt;
  ui.floaters = ui.floaters.filter((f) => f.age < 1150);
  if (ui.run && ui.run.combat) for (const foe of ui.run.combat.foes) foe.flash = Math.max(0, foe.flash - dt / 260);
  ctx.fillStyle = '#060c14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  draw(ctx, ui);
  if (ui.selftestLines) {
    ctx.fillStyle = 'rgba(4,10,8,0.92)'; ctx.fillRect(90, 90, 1100, 120 + ui.selftestLines.length * 30);
    ctx.strokeStyle = '#5affa0'; ctx.lineWidth = 2; ctx.strokeRect(90, 90, 1100, 120 + ui.selftestLines.length * 30);
    ctx.font = '700 24px monospace'; ctx.fillStyle = '#5affa0'; ctx.textAlign = 'left';
    ui.selftestLines.forEach((line, i) => ctx.fillText(line, 120, 145 + i * 32));
  }
  ctx.restore();
  const status = document.getElementById('status');
  if (status && ui.run) {
    const r = ui.run;
    status.textContent = `${r.hero.name}, HP ${r.hp}/${r.maxHp}, gold ${r.gold}, deck ${r.deck.length}, screen ${r.screen}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
