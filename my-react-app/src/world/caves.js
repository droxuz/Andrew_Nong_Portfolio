// Cave networks. Tunnels follow A* paths between fixed points (where tunnels cross into the
// layers above and below, plus chambers at varied depths), around random barriers that make
// each path wind. Every layer uses the same crossing columns, so caves run down the page unbroken.
import { rng, noise2d } from "./pixel";

export const SHAFT = 2; // half-width, in tiles, of a tunnel where it crosses a layer boundary
const EDGE_ROWS = 2; // rows at a layer's top and bottom that are solid except at crossings
const SHAFT_ROWS = 6; // a crossing runs straight for this many rows before the network takes over

// Columns where tunnels cross each boundary:
// [surface to underground, underground to caverns, caverns to underworld].
export function crossings(biomeId, cols) {
  const rand = rng(4099 + biomeId.length * 977 + biomeId.charCodeAt(0));
  const spread = (n, lo, hi) =>
    Array.from({ length: n }, (_, i) => {
      const slot = (hi - lo) / n;
      const f = lo + slot * (i + 0.2 + rand() * 0.6);
      return Math.max(SHAFT + 2, Math.min(cols - SHAFT - 3, Math.round(f * cols)));
    });
  // The surface mouth stays right of the player, who stands near the left edge.
  return [spread(1, 0.45, 0.85), spread(2, 0.06, 0.94), spread(2, 0.1, 0.9)];
}

// A binary min-heap of cell indexes. Each entry keeps the key it was pushed with, so a cell
// whose cost later drops is pushed again and the stale entry is skipped when it surfaces.
function heap() {
  const keys = [], vals = [];
  const swap = (i, j) => {
    [keys[i], keys[j]] = [keys[j], keys[i]];
    [vals[i], vals[j]] = [vals[j], vals[i]];
  };
  return {
    size: () => vals.length,
    push: (v, k) => {
      keys.push(k); vals.push(v);
      for (let i = vals.length - 1; i > 0;) {
        const p = (i - 1) >> 1;
        if (keys[p] <= keys[i]) break;
        swap(p, i); i = p;
      }
    },
    pop: () => {
      const top = { v: vals[0], k: keys[0] };
      const lk = keys.pop(), lv = vals.pop();
      if (vals.length) {
        keys[0] = lk; vals[0] = lv;
        for (let i = 0; ;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < vals.length && keys[l] < keys[m]) m = l;
          if (r < vals.length && keys[r] < keys[m]) m = r;
          if (m === i) break;
          swap(m, i); i = m;
        }
      }
      return top;
    },
  };
}

// A* from `start` to any cell of `goal` (a mask). The heuristic aims at the nearest of `targets`,
// points known to lie in the goal set, and the search stops at whichever goal cell it reaches first,
// so a new tunnel joins the network wherever it meets it. The heuristic is weighted by
// HEURISTIC_WEIGHT (weighted A*): paths still bend along cheap valleys, but the search no longer
// floods the whole layer, which kept tall layers from building in time.
const HEURISTIC_WEIGHT = 3;
function astar(cols, rows, cost, start, goal, targets) {
  const n = cols * rows;
  const g = new Float64Array(n).fill(Infinity); // 64-bit, so the stale check compares exactly
  const from = new Int32Array(n).fill(-1);
  const h = (i) => {
    const c = i % cols, r = (i / cols) | 0;
    let best = Infinity;
    for (const t of targets) {
      const dx = Math.abs(t.c - c), dy = Math.abs(t.r - r);
      best = Math.min(best, Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy));
    }
    return best * HEURISTIC_WEIGHT;
  };
  const open = heap();
  const s = start.r * cols + start.c;
  g[s] = 0; open.push(s, h(s));
  while (open.size()) {
    const { v: i, k } = open.pop();
    if (k > g[i] + h(i)) continue; // stale: this cell was reached more cheaply since
    if (goal[i]) {
      const path = [];
      for (let k = i; k !== -1; k = from[k]) path.push({ c: k % cols, r: (k / cols) | 0 });
      return path.reverse();
    }
    const c = i % cols, r = (i / cols) | 0;
    for (const [dc, dr] of STEPS) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const j = nr * cols + nc;
      if (cost[j] === Infinity) continue;
      const ng = g[i] + cost[j] * (dc && dr ? Math.SQRT2 : 1);
      if (ng < g[j]) { g[j] = ng; from[j] = i; open.push(j, ng + h(j)); }
    }
  }
  return null;
}

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// Carve one layer's network. Returns `open` (1 = air) and the chambers it dug.
// entries/exits are crossing columns at the top and bottom; bottomRow is the row the layer's
// visible bottom edge falls on, since the grid runs a little past the canvas.
export function carveNetwork({ cols, rows, bottomRow, seed, entries, exits, chambers, tunnel, room, barriers }) {
  const rand = rng(seed);
  const idx = (c, r) => r * cols + c;
  const inside = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;
  const firstRow = EDGE_ROWS + SHAFT_ROWS, lastRow = bottomRow - EDGE_ROWS - SHAFT_ROWS;

  // Set points: the foot of each entry shaft, the head of each exit shaft, and chambers spread
  // across the width at varied depths.
  const tops = entries.map((c) => ({ c, r: firstRow }));
  const bottoms = exits.map((c) => ({ c, r: lastRow }));
  const rooms = Array.from({ length: chambers }, (_, i) => ({
    c: Math.round(((i + 0.15 + rand() * 0.7) / chambers) * (cols - 8)) + 4,
    r: Math.round(firstRow + (lastRow - firstRow) * (0.15 + rand() * 0.7)),
    size: room[0] + rand() * (room[1] - room[0]),
  }));
  const points = [...tops, ...bottoms, ...rooms];

  // Pathfinding runs on cells of K x K tiles: a quarter of the nodes, and every tunnel is wider
  // than a cell anyway. Paths are scaled back up to tiles before carving.
  const K = 2;
  const kc = Math.ceil(cols / K), kr = Math.ceil(rows / K);
  const kFirst = Math.ceil(firstRow / K), kLast = Math.floor(lastRow / K);
  const cell = (p) => ({ c: Math.min(kc - 1, Math.round(p.c / K)), r: Math.max(kFirst, Math.min(kLast, Math.round(p.r / K))) });

  // Cost field: squared noise makes cheap winding valleys that paths follow; barriers are
  // random blobs no path may cross.
  const broad = noise2d(rand, kc, kr, 4), fine = noise2d(rand, cols, rows, 3);
  const cost = new Float32Array(kc * kr);
  for (let r = 0; r < kr; r++)
    for (let c = 0; c < kc; c++)
      cost[r * kc + c] = r < kFirst || r > kLast ? Infinity : 1 + broad(c, r) ** 2 * 28 + fine(c * K, r * K) * 4;
  const walls = new Float32Array(cost);
  const cells = points.map(cell);
  for (let k = 0; k < barriers; k++) {
    const bc = rand() * kc, br = kFirst + rand() * (kLast - kFirst);
    const rx = 1.5 + rand() * 3.5, ry = 1 + rand() * 2;
    if (cells.some((p) => Math.abs(p.c - bc) < rx + 2 && Math.abs(p.r - br) < ry + 2)) continue;
    for (let r = Math.max(0, Math.floor(br - ry)); r <= Math.min(kr - 1, br + ry); r++)
      for (let c = Math.max(0, Math.floor(bc - rx)); c <= Math.min(kc - 1, bc + rx); c++)
        if (((c - bc) / rx) ** 2 + ((r - br) / ry) ** 2 <= 1) walls[r * kc + c] = Infinity;
  }

  const net = new Uint8Array(kc * kr); // path spines, which later paths join onto
  const targets = tops.map(cell);
  targets.forEach((p) => { net[p.r * kc + p.c] = 1; });
  const paths = [];
  // Shallow points connect first, so deeper ones branch off an existing tunnel; exits come last.
  // If barriers wall a point off completely, it connects through them instead.
  [...rooms, ...bottoms].sort((a, b) => a.r - b.r).forEach((p) => {
    const start = cell(p);
    const path = astar(kc, kr, walls, start, net, targets) ?? astar(kc, kr, cost, start, net, targets);
    if (!path) return;
    path.forEach((q) => { net[q.r * kc + q.c] = 1; });
    targets.push(start);
    // Back to tiles, with a point between each pair of cells so the tunnel has no gaps.
    paths.push(path.flatMap((q, i) => {
      const next = path[i + 1] ?? q;
      return [{ c: q.c * K, r: q.r * K }, { c: q.c * K + ((next.c - q.c) * K) / 2, r: q.r * K + ((next.r - q.r) * K) / 2 }];
    }));
  });

  const open = new Uint8Array(cols * rows);
  const disc = (cx, cy, rad, rough) => {
    for (let r = Math.floor(cy - rad - rough); r <= cy + rad + rough; r++)
      for (let c = Math.floor(cx - rad - rough); c <= cx + rad + rough; c++) {
        const edge = Math.max(1, rad + (fine(c, r) - 0.5) * 2 * rough); // at least 1, so diagonal steps stay joined
        if (inside(c, r) && (c - cx) ** 2 + (r - cy) ** 2 <= edge * edge) open[idx(c, r)] = 1;
      }
  };
  paths.forEach((path) => {
    const phase = rand() * 10;
    path.forEach((q, i) => disc(q.c, q.r, tunnel[0] + (tunnel[1] - tunnel[0]) * (0.5 + 0.5 * Math.sin(i * 0.15 + phase)), 0.9));
  });
  rooms.forEach((p) => disc(p.c, p.r, p.size, p.size * 0.35));

  // Crossings are straight shafts through the boundary band, solid around them, so
  // neighbouring layers line up exactly.
  const band = (from, to, cols0) => {
    for (let r = Math.max(0, from); r <= Math.min(rows - 1, to); r++)
      for (let c = 0; c < cols; c++) {
        const shaft = cols0.some((x) => Math.abs(c - x) <= SHAFT);
        if (shaft || r < EDGE_ROWS || r > bottomRow - EDGE_ROWS) open[idx(c, r)] = shaft ? 1 : 0;
      }
  };
  band(0, firstRow, entries);
  band(lastRow, rows - 1, exits);

  return { open, rooms };
}
