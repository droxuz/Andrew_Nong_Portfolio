// Underground, caverns and underworld scenes. All three share one material table, so the
// tiles near a boundary can take on the neighbouring layer's materials and the layers blend.
import { BIOMES, mix } from "./model";
import { T, rng, offscreen, makeGrid, at, put, paintGrid, noise1d, noise2d } from "./pixel";
import { carveNetwork, crossings, SHAFT } from "./caves";

const ORE = {
  copper: ["#C8763F", "#E59A5E", "#9A5A2E"],
  iron: ["#A39B8F", "#C4BCAF", "#7E776D"],
  silver: ["#C9D3DA", "#EDF2F5", "#9AA6AE"],
  gold: ["#E2B53A", "#FFDA6A", "#B38A26"],
  ruby: ["#C9304A", "#FF6E84", "#8E1C30"],
  sapphire: ["#3466CF", "#78A6FF", "#22468F"],
  ash: ["#4A4048", "#5A4E58", "#3A3139"],
  hellstone: ["#B33E28", "#F07040", "#7A2418"],
};

const M = { air: 0, soil: 1, stone: 2, cave: 3, copper: 4, iron: 5, silver: 6, gold: 7, ruby: 8, sapphire: 9, ash: 10, hellstone: 11 };
const materials = (b) => [null, b.soil, b.stone, b.cave, ORE.copper, ORE.iron, ORE.silver, ORE.gold, ORE.ruby, ORE.sapphire, ORE.ash, ORE.hellstone];

const BLEND_ROWS = 8; // rows on each side of a boundary where the two layers mix
const HELL_WALL = "#1A0608"; // the underworld sky's darkest colour, behind tunnels that reach it

// A grid one tile wider and taller than the canvas, plus the last row the canvas shows.
function layerGrid(w, h) {
  return { ...makeGrid(Math.ceil(w / T) + 1, Math.ceil(h / T) + 1), bottomRow: Math.ceil(h / T) - 1 };
}

// 0 above the bottom blend band, rising to 1 at the layer's bottom edge.
const towardBottom = (g, r) => Math.max(0, Math.min(1, (r - (g.bottomRow - BLEND_ROWS)) / BLEND_ROWS));

// Darken toward `span` px down so each layer meets the next at the same brightness.
// With `atop`, only drawn pixels darken, for layers that leave the sky showing.
function shadeByDepth(ctx, w, h, from, to, span = h, atop = false) {
  const g = ctx.createLinearGradient(0, 0, 0, span);
  g.addColorStop(0, `rgba(0,0,0,${from})`);
  g.addColorStop(1, `rgba(0,0,0,${to})`);
  if (atop) ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
}

function sprinkleOre(g, rand, solid, ores, clusters) {
  for (let k = 0; k < clusters; k++) {
    const m = ores[Math.floor(rand() * ores.length)];
    let c = Math.floor(rand() * g.cols), r = Math.floor(rand() * g.rows);
    for (let i = 0, n = 3 + Math.floor(rand() * 5); i < n; i++) {
      if (solid(at(g, c, r))) put(g, c, r, m);
      c += Math.round(rand() * 2 - 1); r += Math.round(rand() * 2 - 1);
    }
  }
}

// Near a layer's top or bottom edge, swap solid tiles for the neighbouring layer's materials
// in noisy clumps: about half of them at the edge, thinning to none `band` rows in. The layer
// across the boundary does the same in reverse, so the two fade into each other.
function blendEdge(g, rand, edge, band, pick) {
  const n = noise2d(rand, g.cols, g.rows, 3);
  for (let r = 0; r < g.rows; r++) {
    const d = Math.max(0, edge === "top" ? r : g.bottomRow - r);
    if (d >= band) continue;
    const p = 0.5 * (1 - d / band);
    for (let c = 0; c < g.cols; c++) if (at(g, c, r) > 0 && n(c, r) * 0.75 + rand() * 0.25 < p) put(g, c, r, pick());
  }
}

function carve(g, plan) {
  const { open, rooms } = carveNetwork({ cols: g.cols, rows: g.rows, bottomRow: g.bottomRow, ...plan });
  open.forEach((v, i) => { if (v) g.cells[i] = M.air; });
  return rooms;
}

export function buildUnderground(w, h, biomeId) {
  const b = BIOMES[biomeId];
  const rand = rng(301 + biomeId.length);
  const g = layerGrid(w, h);
  const [mouth, deep] = crossings(biomeId, g.cols);
  const n = noise2d(rand, g.cols, g.rows, 7);
  for (let r = 0; r < g.rows; r++)
    for (let c = 0; c < g.cols; c++) put(g, c, r, n(c, r) > 0.62 - (r / g.rows) * 0.25 ? M.stone : M.soil);
  carve(g, {
    seed: 302 + biomeId.length, entries: mouth, exits: deep,
    chambers: Math.max(2, Math.round(g.cols / 45)), tunnel: [1.2, 2.3], room: [3.5, 5.5], barriers: Math.round(g.cols / 6),
  });
  blendEdge(g, rand, "bottom", BLEND_ROWS, () => M.cave);
  sprinkleOre(g, rand, (m) => m === M.soil || m === M.stone, [M.copper, M.iron], Math.round((g.cols * g.rows) / 70));
  const [c, ctx] = offscreen(w, h);
  paintGrid(ctx, g, materials(b), (r) => mix(b.soilWall, b.caveWall, towardBottom(g, r)), 41);
  shadeByDepth(ctx, w, h, 0, 0.32);
  return { base: c };
}

export function buildCaverns(w, h, biomeId) {
  const b = BIOMES[biomeId];
  const rand = rng(911 + biomeId.length);
  const g = layerGrid(w, h);
  const [, deep, vents] = crossings(biomeId, g.cols);
  g.cells.fill(M.cave);
  carve(g, {
    seed: 912 + biomeId.length, entries: deep, exits: vents,
    chambers: Math.max(4, Math.round(g.cols / 18)), tunnel: [1.8, 3.6], room: [5, 9], barriers: Math.round(g.cols / 4),
  });
  blendEdge(g, rand, "top", BLEND_ROWS, () => (rand() < 0.7 ? M.stone : M.soil));
  blendEdge(g, rand, "bottom", BLEND_ROWS, () => (rand() < 0.88 ? M.ash : M.hellstone));
  sprinkleOre(g, rand, (m) => m === M.cave, [M.silver, M.gold, M.ruby, M.sapphire], Math.round((g.cols * g.rows) / 60));

  const [base, ctx] = offscreen(w, h);
  paintGrid(ctx, g, materials(b), (r) => mix(b.caveWall, HELL_WALL, towardBottom(g, r)), 77);

  const torches = [];
  for (let r = 1; r < g.rows - 1; r++)
    for (let c = 0; c < g.cols; c++) {
      const air = at(g, c, r) === 0;
      if (air && at(g, c, r + 1) > 0 && at(g, c, r - 1) === 0 && rand() < 0.06) torches.push({ x: c * T + 3, y: (r + 1) * T, p: rand() * 6 });
      // Hanging growth from cave ceilings.
      if (air && at(g, c, r - 1) > 0 && rand() < 0.35) {
        if (biomeId === "jungle") {
          ctx.fillStyle = "#3E8F2E";
          ctx.fillRect(c * T + Math.floor(rand() * 6), r * T, 1, 3 + Math.floor(rand() * 10));
        } else if (biomeId === "snow") {
          const x = c * T + Math.floor(rand() * 5), len = 2 + Math.floor(rand() * 5);
          ctx.fillStyle = "#CBEBFC";
          for (let i = 0; i < len; i++) ctx.fillRect(x + (i > len / 2 ? 1 : 0), r * T + i, i > len / 2 ? 1 : 2, 1);
        }
      }
    }
  shadeByDepth(ctx, w, h, 0.32, 0.5);
  return { base, torches };
}

export function frameCaverns(ctx, s, t) {
  ctx.drawImage(s.base, 0, 0);
  s.torches.forEach((tc) => {
    const flick = 0.75 + 0.25 * Math.sin(t * 9 + tc.p) * Math.sin(t * 5.3 + tc.p * 2);
    const glow = ctx.createRadialGradient(tc.x, tc.y - 6, 1, tc.x, tc.y - 6, 26 * flick);
    glow.addColorStop(0, "rgba(255,190,90,0.35)");
    glow.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(tc.x - 28, tc.y - 34, 56, 56);
    ctx.fillStyle = "#6B4A2E";
    ctx.fillRect(tc.x, tc.y - 5, 1, 5);
    ctx.fillStyle = flick > 0.8 ? "#FFE27A" : "#FFB347";
    ctx.fillRect(tc.x - 1, tc.y - 8, 3, 3);
    ctx.fillStyle = "#FF7A2A";
    ctx.fillRect(tc.x, tc.y - 9 - (flick > 0.85 ? 1 : 0), 1, 1);
  });
}

export function buildUnderworld(w, h, biomeId) {
  const b = BIOMES[biomeId];
  const rand = rng(666);
  const [sky, sctx] = offscreen(1, h);
  for (let y = 0; y < h; y++) {
    const k = y / h;
    const r = Math.round(26 + k * 150), gg = Math.round(6 + k * 40), bb = Math.round(8 + k * 6);
    sctx.fillStyle = `rgb(${r},${gg},${bb})`;
    sctx.fillRect(0, y, 1, 1);
  }
  const g = layerGrid(w, h);
  const [, , vents] = crossings(biomeId, g.cols);
  const ceil = noise1d(rand, g.cols, 6);
  const ceilingRows = (c) => 3 + Math.round(ceil[c] * 6);
  for (let c = 0; c < g.cols; c++) for (let r = 0; r < ceilingRows(c); r++) put(g, c, r, M.ash);
  // Tunnels from the caverns break through the ceiling, flaring where they open into the sky.
  vents.forEach((x) => {
    for (let c = x - SHAFT - 2; c <= x + SHAFT + 2; c++) {
      if (c < 0 || c >= g.cols) continue;
      const flare = Math.abs(c - x) - SHAFT;
      for (let r = flare <= 0 ? 0 : ceilingRows(c) - flare * 2; r < ceilingRows(c); r++) put(g, c, r, M.air);
    }
  });
  // Ash islands hang in the lower third, clear of the content column's middle.
  for (let k = 0; k < Math.max(2, g.cols / 22); k++) {
    const cx = Math.floor(rand() * g.cols), cy = Math.floor(g.rows * (0.55 + rand() * 0.2));
    const half = 3 + Math.floor(rand() * 5);
    for (let dc = -half; dc <= half; dc++) {
      const depth = Math.max(1, Math.round((half - Math.abs(dc)) * 0.6));
      for (let dr = 0; dr < depth; dr++) put(g, cx + dc, cy + dr, M.ash);
    }
  }
  blendEdge(g, rand, "top", 5, () => M.cave);
  sprinkleOre(g, rand, (m) => m === M.ash, [M.hellstone], Math.round(g.cols / 2));
  const [land, lctx] = offscreen(w, h);
  paintGrid(lctx, g, materials(b), null, 13);
  // The ceiling starts as dark as the caverns end, and brightens toward the lava glow.
  shadeByDepth(lctx, w, h, 0.5, 0, 10 * T, true);
  const embers = Array.from({ length: Math.round(w * 0.12) }, () => ({ x: rand() * w, y: rand() * h, v: 0.5 + rand(), p: rand() * 6 }));
  return { sky, land, embers, lavaTop: h - 5 * T, last: 0 };
}

export function frameUnderworld(ctx, s, t, w, h) {
  const dt = s.last ? Math.min(0.1, t - s.last) : 0;
  s.last = t;
  ctx.drawImage(s.sky, 0, 0, w, h);
  ctx.drawImage(s.land, 0, 0);
  const glow = ctx.createLinearGradient(0, s.lavaTop - 80, 0, s.lavaTop);
  glow.addColorStop(0, "rgba(255,120,30,0)");
  glow.addColorStop(1, "rgba(255,120,30,0.35)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, s.lavaTop - 80, w, 80);
  for (let x = 0; x < w; x++) {
    const y = s.lavaTop + Math.round(Math.sin(x * 0.09 + t * 1.6) * 1.5 + Math.sin(x * 0.023 - t * 0.7) * 2);
    ctx.fillStyle = "#FF6A00";
    ctx.fillRect(x, y, 1, h - y);
    ctx.fillStyle = "#FFC23A";
    ctx.fillRect(x, y, 1, 2);
    if ((x * 7 + Math.floor(t * 3)) % 29 === 0) { ctx.fillStyle = "#FFE48A"; ctx.fillRect(x, y + 4 + (x % 9), 2, 1); }
  }
  s.embers.forEach((e) => {
    e.y -= dt * 18 * e.v; e.x += Math.sin(t + e.p) * 0.2;
    if (e.y < 0) { e.y = s.lavaTop; e.x = Math.random() * w; }
    const life = e.y / s.lavaTop;
    ctx.fillStyle = `rgba(255,${Math.round(120 + life * 80)},60,${(0.2 + life * 0.7).toFixed(2)})`;
    ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
  });
}
