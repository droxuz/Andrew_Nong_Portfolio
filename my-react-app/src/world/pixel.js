// Pixel-art drawing helpers. Everything is drawn in "art pixels" on a small canvas
// that CSS scales up by PX with image-rendering: pixelated.

export const PX = 2; // CSS px per art pixel
export const T = 8; // art px per tile

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function noise1d(rand, n, scale) {
  const pts = Array.from({ length: Math.ceil(n / scale) + 2 }, rand);
  return Array.from({ length: n }, (_, i) => {
    const x = i / scale;
    const k = Math.floor(x);
    const f = x - k;
    const s = f * f * (3 - 2 * f);
    return pts[k] * (1 - s) + pts[k + 1] * s;
  });
}

export function noise2d(rand, cols, rows, scale) {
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

export function offscreen(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function darker(hexColor, k) {
  const n = parseInt(hexColor.slice(1), 16);
  const f = (v) => Math.max(0, Math.round(v * (1 - k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// A tile grid: Uint8Array of material indexes, 0 = air.
export function makeGrid(cols, rows) {
  return { cols, rows, cells: new Uint8Array(cols * rows) };
}
export const at = (g, c, r) => (c < 0 || r < 0 || c >= g.cols || r >= g.rows ? -1 : g.cells[r * g.cols + c]);
export const put = (g, c, r, m) => { if (c >= 0 && r >= 0 && c < g.cols && r < g.rows) g.cells[r * g.cols + c] = m; };

// Paint a grid. mats[i] = [base, speck, speck]; wall = colour behind air, a function of the row, or null.
// Out-of-bounds counts as solid, except above the grid when openTop is set.
export function paintGrid(ctx, g, mats, wall, seed, openTop = false) {
  const rand = rng(seed);
  const wallAt = typeof wall === "function" ? wall : () => wall;
  for (let r = 0; r < g.rows; r++) {
    const rowWall = wallAt(r);
    for (let c = 0; c < g.cols; c++) {
      const m = at(g, c, r);
      const x = c * T, y = r * T;
      if (m === 0) {
        if (rowWall) {
          ctx.fillStyle = rowWall;
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = darker(rowWall, 0.18);
          ctx.fillRect(x + Math.floor(rand() * 6), y + Math.floor(rand() * 6), 2, 1);
        }
        continue;
      }
      const shades = mats[m];
      ctx.fillStyle = shades[0];
      ctx.fillRect(x, y, T, T);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = shades[1 + (i % (shades.length - 1))];
        ctx.fillRect(x + Math.floor(rand() * 7), y + Math.floor(rand() * 7), rand() < 0.5 ? 2 : 1, 1);
      }
      const air = (dc, dr) => {
        const n = at(g, c + dc, r + dr);
        return n === 0 || (n === -1 && openTop && r + dr < 0);
      };
      const edge = darker(shades[0], 0.42);
      const up = air(0, -1), dn = air(0, 1), lf = air(-1, 0), rt = air(1, 0);
      ctx.fillStyle = edge;
      if (up) ctx.fillRect(x, y, T, 1);
      if (dn) ctx.fillRect(x, y + T - 1, T, 1);
      if (lf) ctx.fillRect(x, y, 1, T);
      if (rt) ctx.fillRect(x + T - 1, y, 1, T);
      const clear = (cx, cy) => {
        if (rowWall) { ctx.fillStyle = rowWall; ctx.fillRect(cx, cy, 2, 2); } else ctx.clearRect(cx, cy, 2, 2);
        ctx.fillStyle = edge;
      };
      if (up && lf) clear(x, y);
      if (up && rt) clear(x + T - 2, y);
      if (dn && lf) clear(x, y + T - 2);
      if (dn && rt) clear(x + T - 2, y + T - 2);
    }
  }
}

// Draw a shaded, outlined blob from a membership test. Used for canopies, clouds and cacti.
function blob(w, h, inside, pal, shade) {
  const [c, ctx] = offscreen(w, h);
  const img = ctx.createImageData(w, h);
  const rgb = (hx) => { const n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const P = { o: rgb(pal.outline), d: rgb(pal.dark), m: rgb(pal.mid), l: rgb(pal.light), s: pal.snow ? rgb(pal.snow) : null };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      const tone = edge ? "o" : shade(x, y, inside);
      const [r, g, b] = P[tone];
      const i = (y * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const inDiscs = (discs) => (x, y) => discs.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);

function discShade(discs) {
  return (x, y, inside) => {
    if (!inside(x + 2, y + 2) || !inside(x + 1, y + 3)) return "d";
    if (!inside(x - 2, y - 2) && inside(x + 2, y + 2)) return "l";
    return "m";
  };
}

const CANOPY = {
  oak: { outline: "#1D4F1D", dark: "#2C7A2A", mid: "#3D9A35", light: "#62BE48" },
  pine: { outline: "#173B33", dark: "#24584B", mid: "#2F6E5D", light: "#41887A", snow: "#F2F7FD" },
  mahogany: { outline: "#13361A", dark: "#1F5A26", mid: "#2D7731", light: "#4A9B3D" },
};

// A tree is a static trunk drawn into the terrain plus a canopy sprite that sways.
export function makeTree(kind, rand) {
  if (kind === "pine") {
    const h = 30 + Math.floor(rand() * 16);
    const w = 22;
    const tiers = 4;
    const inside = (x, y) => {
      if (y < 0 || y >= h || x < 0 || x >= w) return false;
      const tierH = h / tiers;
      const local = (y % tierH) / tierH;
      const tier = Math.floor(y / tierH);
      const half = 2 + (tier + local) * ((w / 2 - 2) / tiers) * 1.1;
      return Math.abs(x - w / 2 + 0.5) <= half;
    };
    const shade = (x, y, ins) => {
      if (!ins(x, y - 2) || !ins(x, y - 3)) return "s";
      return x < w / 2 - 1 ? "l" : x > w / 2 + 2 ? "d" : "m";
    };
    return { canopy: blob(w, h, inside, CANOPY.pine, shade), trunkH: 6, trunkW: 3, overlap: 2, sway: 1 };
  }
  if (kind === "mahogany") {
    const w = 44 + Math.floor(rand() * 10), h = 20;
    const discs = [];
    for (let i = 0; i < 6; i++) discs.push([7 + (i * (w - 14)) / 5, 9 + rand() * 3, 6 + rand() * 3]);
    const c = blob(w, h + 14, inDiscs(discs), CANOPY.mahogany, discShade(discs));
    const ctx = c.getContext("2d");
    for (let i = 0; i < 6; i++) {
      const vx = 4 + Math.floor(rand() * (w - 8));
      const len = 4 + Math.floor(rand() * 12);
      ctx.fillStyle = "#3E8F2E";
      ctx.fillRect(vx, 15, 1, len);
      ctx.fillStyle = "#6CC04A";
      ctx.fillRect(vx, 15 + len - 1, 1, 1);
    }
    return { canopy: c, trunkH: 44 + Math.floor(rand() * 24), trunkW: 5, overlap: 20, sway: 1 };
  }
  const r = 9 + Math.floor(rand() * 3);
  const w = r * 2 + 10, h = r * 2 + 6;
  const discs = [[w / 2, r + 1, r], [w / 2 - r * 0.7, r + 5, r * 0.7], [w / 2 + r * 0.7, r + 5, r * 0.7]];
  return { canopy: blob(w, h, inDiscs(discs), CANOPY.oak, discShade(discs)), trunkH: 16 + Math.floor(rand() * 18), trunkW: 4, overlap: 6, sway: 2 };
}

export function drawTrunk(ctx, x, groundY, tree, kind) {
  const col = kind === "pine" ? ["#4B3527", "#3A281D"] : kind === "mahogany" ? ["#5B3B2A", "#462C1F"] : ["#7A5236", "#5E3E28"];
  const top = groundY - tree.trunkH;
  ctx.fillStyle = col[0];
  ctx.fillRect(x - Math.floor(tree.trunkW / 2), top, tree.trunkW, tree.trunkH);
  ctx.fillStyle = col[1];
  ctx.fillRect(x + Math.ceil(tree.trunkW / 2) - 1, top, 1, tree.trunkH);
  for (let y = top + 3; y < groundY - 2; y += 5) ctx.fillRect(x - 1, y, 1, 2);
  ctx.fillRect(x - Math.floor(tree.trunkW / 2) - 1, groundY - 2, tree.trunkW + 2, 2);
}

export function drawCactus(ctx, x, groundY, rand) {
  const h = 18 + Math.floor(rand() * 14);
  const pal = { outline: "#244F1F", dark: "#3A7A2E", mid: "#4E9A3A", light: "#71BD52" };
  const armL = 6 + Math.floor(rand() * 6), armR = 4 + Math.floor(rand() * 8);
  const w = 18;
  const inside = (px, py) => {
    if (px < 0 || py < 0 || px >= w || py >= h) return false;
    if (px >= 6 && px <= 11) return py >= (px === 6 || px === 11 ? 1 : 0);
    if (px >= 1 && px <= 4 && py >= h - armL - 8 && py <= h - armL) return py >= h - armL - 8 + (px === 1 || px === 4 ? 1 : 0);
    if (px === 5 && py >= h - armL - 2 && py <= h - armL) return true;
    if (px >= 13 && px <= 16 && py >= h - armR - 10 && py <= h - armR) return true;
    if (px === 12 && py >= h - armR - 2 && py <= h - armR) return true;
    return false;
  };
  const sprite = blob(w, h, inside, pal, (px) => (px === 8 || px === 2 || px === 14 ? "l" : px === 10 || px === 16 ? "d" : "m"));
  ctx.drawImage(sprite, x - 9, groundY - h);
}

const CLOUD = {
  light: { outline: "#B9C9E0", dark: "#D7E2F2", mid: "#EEF3FB", light: "#FFFFFF" },
  grey: { outline: "#5F6878", dark: "#747E8F", mid: "#8B95A5", light: "#A5AEBB" },
};

export function makeCloud(rand, grey) {
  const n = 3 + Math.floor(rand() * 4);
  const discs = [];
  let x = 8;
  for (let i = 0; i < n; i++) {
    const r = 5 + rand() * 6;
    discs.push([x + r, 14 + rand() * 4 - (i > 0 && i < n - 1 ? 3 : 0), r]);
    x += r * 1.3;
  }
  const w = Math.ceil(x + 14);
  const flatBottom = (px, py) => py <= 20 && inDiscs(discs)(px, py);
  return blob(w, 26, flatBottom, grey ? CLOUD.grey : CLOUD.light, discShade(discs));
}

export function drawSun(ctx, cx, cy) {
  const glow = ["rgba(255,236,150,0.10)", "rgba(255,236,150,0.16)", "rgba(255,240,170,0.26)"];
  [26, 20, 15].forEach((r, i) => fillDisc(ctx, cx, cy, r, glow[i]));
  fillDisc(ctx, cx, cy, 11, "#F2B630");
  fillDisc(ctx, cx, cy, 10, "#FFD94A");
  fillDisc(ctx, cx - 2, cy - 2, 7, "#FFF4B0");
}

export function drawMoon(ctx, cx, cy, phase) {
  [20, 15].forEach((r, i) => fillDisc(ctx, cx, cy, r, i ? "rgba(220,230,255,0.07)" : "rgba(220,230,255,0.04)"));
  const r = 10;
  const k = Math.cos(2 * Math.PI * phase);
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r) continue;
      const xn = x / r, yn = y / r;
      const limb = Math.sqrt(Math.max(0, 1 - yn * yn));
      const lit = phase < 0.5 ? xn > k * limb : xn < -k * limb;
      const crater = (x - 3) ** 2 + (y + 2) ** 2 <= 4 || (x + 3) ** 2 + (y - 3) ** 2 <= 2 || (x + 1) ** 2 + (y + 5) ** 2 <= 1;
      ctx.fillStyle = lit ? (crater ? "#C9D0DE" : "#ECF0F8") : "rgba(70,80,120,0.6)";
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
}

export function fillDisc(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    ctx.fillRect(cx - half, cy + y, half * 2 + 1, 1);
  }
}
