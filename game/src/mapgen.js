// mapgen.js — branching room maps: 3 acts × 15 rows. Every node is reachable from
// the start and every path can reach the act boss (checked by the self-test).
export const MAP_ROWS = 15; // rows 0..13 of rooms + row 14 the boss
export const MAP_COLS = 5;

export function generateActMap(rng, act) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const count = r === 0 ? 4 : rng.range(3, 5);
    const cols = rng.shuffle([0, 1, 2, 3, 4]).slice(0, count).sort((a, b) => a - b);
    rows.push(cols.map((col) => ({ row: r, col, kind: 'combat', next: [], done: false, id: `${act}-${r}-${col}` })));
  }
  const boss = { row: MAP_ROWS - 1, col: 2, kind: 'boss', next: [], done: false, id: `${act}-boss` };
  rows.push([boss]);
  // Edges: each node links to 1-2 nearest nodes in the next row; then guarantee
  // every next-row node has at least one incoming edge.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const cur = rows[r], nxt = rows[r + 1];
    for (const node of cur) {
      const sorted = nxt.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const target of nxt) {
      if (!cur.some((n) => n.next.includes(target.id))) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col))[0];
        nearest.next.push(target.id);
      }
    }
  }
  assignKinds(rng, rows, act);
  const nodes = rows.flat();
  return { act, rows, nodes, byId: Object.fromEntries(nodes.map((n) => [n.id, n])) };
}

function assignKinds(rng, rows, act) {
  // Fixed skeleton so every act offers the full loop, random fill between.
  const setRow = (r, kind, oneOnly = false) => {
    const row = rows[r];
    if (oneOnly) { rng.pick(row).kind = kind; return; }
    for (const n of row) n.kind = kind;
  };
  setRow(0, 'combat');
  setRow(7, 'treasure');            // mid-act treasure row
  setRow(12, 'rest');               // camp before the final push
  setRow(13, 'rest');               // rest right before the boss
  setRow(5, 'elite', true);
  setRow(10, 'elite', true);
  setRow(3, 'shop', true);
  setRow(9, 'shop', true);
  setRow(2, 'event', true);
  setRow(6, 'event', true);
  setRow(11, 'event', true);
  for (let r = 1; r < MAP_ROWS - 1; r++) {
    for (const n of rows[r]) {
      if (n.kind !== 'combat' || [0, 7, 12, 13].includes(r)) continue;
      n.kind = rng.weighted([['combat', 52], ['event', 16], ['elite', 9], ['shop', 8], ['rest', 9], ['treasure', 6]]);
      if (r < 3 && n.kind === 'elite') n.kind = 'combat'; // no early elites
    }
  }
  // Elites planted above may have been overwritten only if their row was refilled;
  // rows 5 and 10 keep at least the planted elite because refill skips non-combat.
  void act;
}

export function reachableFrom(map, startIds) {
  const seen = new Set(startIds);
  const queue = [...startIds];
  while (queue.length) {
    const node = map.byId[queue.shift()];
    for (const id of node.next) if (!seen.has(id)) { seen.add(id); queue.push(id); }
  }
  return seen;
}
export function canReachBoss(map) {
  // reverse BFS from the boss
  const prev = new Map();
  for (const n of map.nodes) for (const id of n.next) {
    if (!prev.has(id)) prev.set(id, []);
    prev.get(id).push(n.id);
  }
  const boss = map.rows[MAP_ROWS - 1][0];
  const seen = new Set([boss.id]);
  const queue = [boss.id];
  while (queue.length) {
    const id = queue.shift();
    for (const p of prev.get(id) || []) if (!seen.has(p)) { seen.add(p); queue.push(p); }
  }
  return seen;
}
