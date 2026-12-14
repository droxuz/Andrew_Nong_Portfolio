// Underground, caverns and underworld scenes.
import { BIOMES } from "./model";
import { T, rng, offscreen, makeGrid, at, put, paintGrid, noise1d } from "./pixel";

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

function noise2d(rand, cols, rows, scale) {
  const lc = Math.ceil(cols / scale) + 2, lr = Math.ceil(rows / scale) + 2;
  const lat = Array.from({ length: lc * lr }, rand);
  return (c, r) => {
    const x = c / scale, y = r / scale;
    const i = Math.floor(x), j = Math.floor(y);
    const fx = x - i, fy = y - j;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const v = (a, b) => lat[b * lc + a];
    const top = v(i, j) * (1 - sx) + v(i + 1, j) * sx;
    const bot = v(i, j + 1) * (1 - sx) + v(i + 1, j + 1) * sx;
    return top * (1 - sy) + bot * sy;
  };
}

// Darken toward the bottom so each layer meets the next at the same brightness.
function shadeByDepth(ctx, w, h, from, to) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(0,0,0,${from})`);
  g.addColorStop(1, `rgba(0,0,0,${to})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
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

export function buildUnderground(w, h, biomeId) {
  const b = BIOMES[biomeId];
  const rand = rng(301 + biomeId.length);
  const g = makeGrid(Math.ceil(w / T) + 1, Math.ceil(h / T) + 1);
  const n = noise2d(rand, g.cols, g.rows, 7);
  for (let r = 0; r < g.rows; r++)
    for (let c = 0; c < g.cols; c++) {
      const depth = r / g.rows;
      put(g, c, r, n(c, r) > 0.62 - depth * 0.25 ? 2 : 1);
    }
  // Worm tunnels, kept away from the very top so the surface reads as solid ground.
  for (let k = 0; k < Math.max(3, g.cols / 14); k++) {
    let c = rand() * g.cols, r = 6 + rand() * (g.rows - 8), a = rand() * Math.PI * 2;
    for (let i = 0; i < 70; i++) {
      for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 0; dr++) put(g, Math.round(c) + dc, Math.round(r) + dr, 0);
      a += (rand() - 0.5) * 0.7; c += Math.cos(a); r += Math.sin(a) * 0.5;
      if (r < 6) r = 6;
    }
  }
  sprinkleOre(g, rand, (m) => m === 1 || m === 2, [3, 4], Math.round((g.cols * g.rows) / 70));
  const [c, ctx] = offscreen(w, h);
  paintGrid(ctx, g, [null, b.soil, b.stone, ORE.copper, ORE.iron], b.soilWall, 41);
  shadeByDepth(ctx, w, h, 0, 0.32);
  return { base: c };
}

export function buildCaverns(w, h, biomeId) {
  const b = BIOMES[biomeId];
  const rand = rng(911 + biomeId.length);
  const g = makeGrid(Math.ceil(w / T) + 1, Math.ceil(h / T) + 1);
  for (let i = 0; i < g.cells.length; i++) g.cells[i] = rand() < 0.5 ? 1 : 0;
  for (let it = 0; it < 5; it++) {
    const next = new Uint8Array(g.cells.length);
    for (let r = 0; r < g.rows; r++)
      for (let c = 0; c < g.cols; c++) {
        let n = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (at(g, c + dc, r + dr) !== 0) n++;
        next[r * g.cols + c] = n >= 5 ? 1 : 0;
      }
    g.cells = next;
  }
  for (let c = 0; c < g.cols; c++) for (let r = 0; r < 3; r++) put(g, c, r, 1);
  sprinkleOre(g, rand, (m) => m === 1, [2, 3, 4, 5], Math.round((g.cols * g.rows) / 60));

  const [base, ctx] = offscreen(w, h);
  paintGrid(ctx, g, [null, b.cave, ORE.silver, ORE.gold, ORE.ruby, ORE.sapphire], b.caveWall, 77);

  const torches = [];
  for (let r = 1; r < g.rows - 1; r++)
    for (let c = 0; c < g.cols; c++) {
      const air = at(g, c, r) === 0;
      if (air && at(g, c, r + 1) > 0 && at(g, c, r - 1) === 0 && rand() < 0.05) torches.push({ x: c * T + 3, y: (r + 1) * T, p: rand() * 6 });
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

export function buildUnderworld(w, h) {
  const rand = rng(666);
  const [sky, sctx] = offscreen(1, h);
  for (let y = 0; y < h; y++) {
    const k = y / h;
    const r = Math.round(26 + k * 150), gg = Math.round(6 + k * 40), bb = Math.round(8 + k * 6);
    sctx.fillStyle = `rgb(${r},${gg},${bb})`;
    sctx.fillRect(0, y, 1, 1);
  }
  const g = makeGrid(Math.ceil(w / T) + 1, Math.ceil(h / T) + 1);
  const ceil = noise1d(rand, g.cols, 6);
  for (let c = 0; c < g.cols; c++) {
    const depth = 3 + Math.round(ceil[c] * 6);
    for (let r = 0; r < depth; r++) put(g, c, r, 1);
  }
  // Ash islands hang in the lower third, clear of the content column's middle.
  for (let k = 0; k < Math.max(2, g.cols / 22); k++) {
    const cx = Math.floor(rand() * g.cols), cy = Math.floor(g.rows * (0.55 + rand() * 0.2));
    const half = 3 + Math.floor(rand() * 5);
    for (let dc = -half; dc <= half; dc++) {
      const depth = Math.max(1, Math.round((half - Math.abs(dc)) * 0.6));
      for (let dr = 0; dr < depth; dr++) put(g, cx + dc, cy + dr, 1);
    }
  }
  sprinkleOre(g, rand, (m) => m === 1, [2], Math.round(g.cols / 2));
  const [land, lctx] = offscreen(w, h);
  paintGrid(lctx, g, [null, ORE.ash, ORE.hellstone], null, 13);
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
