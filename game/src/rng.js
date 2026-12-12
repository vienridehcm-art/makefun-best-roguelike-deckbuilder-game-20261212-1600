// rng.js — seeded randomness. Every run is reproducible from its seed string:
// the same seed always deals the same maps, foes, rewards and shuffles.
export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export class Rng {
  constructor(seedText) { this.state = hashSeed(seedText) || 1; this.seedText = String(seedText); }
  next() { // mulberry32
    this.state = (this.state + 0x6D2B79F5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.next() * n); }
  range(a, b) { return a + this.int(b - a + 1); }
  pick(list) { return list[this.int(list.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  weighted(pairs) { // [[value, weight], ...]
    let total = 0; for (const [, w] of pairs) total += w;
    let roll = this.next() * total;
    for (const [v, w] of pairs) { roll -= w; if (roll <= 0) return v; }
    return pairs[pairs.length - 1][0];
  }
}
export function dailySeed(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `daily-${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}`;
}
