// sounds.js — WebAudio oscillator effects only. No files, no network.
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
function ensure() {
  if (!ctx) {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.06),
  play: () => { tone(440, 0.1, 'triangle', 0.1, 880); },
  hit: () => tone(160, 0.14, 'sawtooth', 0.12, 60),
  hurt: () => tone(220, 0.18, 'square', 0.09, 90),
  block: () => tone(320, 0.1, 'triangle', 0.1, 240),
  heal: () => { tone(523, 0.14, 'sine', 0.09); tone(784, 0.18, 'sine', 0.09, null, 0.09); },
  gold: () => { tone(988, 0.08, 'triangle', 0.08); tone(1319, 0.12, 'triangle', 0.08, null, 0.07); },
  kill: () => tone(300, 0.3, 'sawtooth', 0.1, 40),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.11)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, null, i * 0.14)),
  debuff: () => tone(500, 0.16, 'sine', 0.08, 250),
  summon: () => tone(200, 0.25, 'sine', 0.1, 600),
  buff: () => tone(400, 0.16, 'triangle', 0.09, 800),
};
export function playFxSound(kind) {
  if (sfx[kind]) sfx[kind]();
  else if (kind === 'play') sfx.play();
}
