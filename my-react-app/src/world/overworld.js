// The sky and the surface: one tall canvas, so the sky runs unbroken down to the ground.
import { BIOMES, mix } from "./model";
import {
  T, rng, noise1d, offscreen, makeGrid, at, put, paintGrid,
  makeTree, drawTrunk, drawCactus, makeCloud, drawSun, drawMoon,
} from "./pixel";
import { crossings, SHAFT } from "./caves";

export const GROUND_ROWS = 14; // tiles of terrain at the bottom of the overworld
export const SPAWN_ROWS = 9; // ground height under the player, in tiles

const PARTICLES = { rain: 320, snow: 240, sand: 140, leaves: 26, fireflies: 34 };
const MOUTH_DEPTH = 3; // tiles that rain and snow fall into the cave mouth before vanishing

export function buildOverworld(w, h, biomeId, heroH) {
  const biome = BIOMES[biomeId];
  const rand = rng(7 + biomeId.length * 131);
  const cols = Math.ceil(w / T) + 1;
  const gridTop = h - GROUND_ROWS * T;
  const spawnCol = Math.max(4, Math.round(cols * 0.12));

  // Terrain heights, flattened around the spawn point so the player stands level.
  const n = noise1d(rand, cols, biomeId === "desert" ? 14 : 9);
  const lift = n.map((v, c) => (Math.abs(c - spawnCol) <= 3 ? 0 : Math.round(v * 5)));
  const surfaceRow = lift.map((l) => GROUND_ROWS - SPAWN_ROWS - l);

  const g = makeGrid(cols, GROUND_ROWS);
  const deep = noise1d(rand, cols, 5);
  for (let c = 0; c < cols; c++) {
    for (let r = surfaceRow[c]; r < GROUND_ROWS; r++) {
      const depth = r - surfaceRow[c];
      let m = depth === 0 ? 1 : 2;
      if (depth > 3 && deep[c] > 0.55 && rand() < 0.5 + depth * 0.04) m = 3;
      put(g, c, r, m);
    }
  }
  // The cave mouth: a shaft down to the underground, flared at the lip, at the column where
  // the underground's network starts.
  const mouth = crossings(biomeId, cols)[0][0];
  for (let c = mouth - SHAFT - 1; c <= mouth + SHAFT + 1; c++) {
    const lip = Math.abs(c - mouth) > SHAFT;
    for (let r = surfaceRow[c]; r < (lip ? surfaceRow[c] + 2 : GROUND_ROWS); r++) put(g, c, r, 0);
  }
  const groundRow = surfaceRow.map((top, c) => {
    let r = top;
    while (r < GROUND_ROWS && !at(g, c, r)) r++;
    return r;
  });
  const isOpen = (c) => groundRow[c] !== surfaceRow[c];

  const [terrain, tctx] = offscreen(w, GROUND_ROWS * T);
  paintGrid(tctx, g, [null, biome.top, biome.soil, biome.stone], null, 11, true);
  // Below the natural surface the shaft shows a dirt wall, not the sky behind the hills.
  tctx.globalCompositeOperation = "destination-over";
  tctx.fillStyle = biome.soilWall;
  for (let c = mouth - SHAFT - 1; c <= mouth + SHAFT + 1; c++) tctx.fillRect(c * T, (surfaceRow[c] + 1) * T, T, GROUND_ROWS * T);
  tctx.globalCompositeOperation = "source-over";

  // The ground border: weather lands on the first solid tile of each column, and is clipped to the
  // sky above it, so nothing falls through the terrain. Into the mouth it falls a few tiles further.
  const floor = groundRow.map((r, c) => gridTop + Math.min(r, surfaceRow[c] + MOUTH_DEPTH) * T);
  const skyClip = new Path2D();
  skyClip.moveTo(0, 0);
  skyClip.lineTo(w, 0);
  for (let c = cols - 1; c >= 0; c--) {
    skyClip.lineTo(Math.min(w, (c + 1) * T), floor[c]);
    skyClip.lineTo(c * T, floor[c]);
  }
  skyClip.closePath();

  // Grass blades hang over the edge of top tiles in green biomes.
  const tufts = [];
  const flowers = biomeId === "forest" ? ["#F2D04A", "#E8687A", "#9C7CF0", "#FFFFFF"] : null;
  if (biomeId === "forest" || biomeId === "jungle") {
    for (let x = 0; x < w; x++) {
      const c = Math.floor(x / T);
      if (isOpen(c)) continue;
      if (rand() < 0.45) {
        const tall = biomeId === "jungle" ? 2 + Math.floor(rand() * 6) : 1 + Math.floor(rand() * 3);
        tufts.push({ x, y: surfaceRow[c] * T, h: tall, color: rand() < 0.5 ? biome.top[2] : biome.top[1], phase: rand() * 6 });
      }
      if (flowers && rand() < 0.02) {
        tctx.fillStyle = "#3E8F2E";
        tctx.fillRect(x, surfaceRow[c] * T - 3, 1, 3);
        tctx.fillStyle = flowers[Math.floor(rand() * flowers.length)];
        tctx.fillRect(x - 1, surfaceRow[c] * T - 4, 3, 1);
        tctx.fillRect(x, surfaceRow[c] * T - 5, 1, 3);
      }
    }
  }
  if (biomeId === "desert") {
    for (let x = 6; x < w; x += 9 + Math.floor(rand() * 30)) {
      if (isOpen(Math.floor(x / T))) continue;
      const y = surfaceRow[Math.floor(x / T)] * T;
      tctx.fillStyle = "#9C7A3E";
      tctx.fillRect(x, y - 2, 1, 2); tctx.fillRect(x - 1, y - 3, 1, 1); tctx.fillRect(x + 1, y - 4, 1, 2);
    }
  }

  // Two ranges of background hills, drawn once.
  const [hills, hctx] = offscreen(w, h);
  const range = (color, base, amp, scale, sharp) => {
    const hn = noise1d(rand, w + 1, scale);
    hctx.fillStyle = color;
    for (let px = 0; px < w; px++) {
      let v = hn[px];
      if (sharp) v = 1 - Math.abs(v * 2 - 1);
      const top = Math.round(base - v * amp);
      hctx.fillRect(px, top, 1, h - top);
      if (sharp && v > 0.7) { hctx.fillStyle = "#F4F8FC"; hctx.fillRect(px, top, 1, 3); hctx.fillStyle = color; }
    }
  };
  const sharp = biomeId === "snow";
  range(biome.hills[0], gridTop + 10, 70, biomeId === "desert" ? 120 : 60, sharp);
  range(biome.hills[1], gridTop + 26, 40, biomeId === "desert" ? 80 : 34, sharp);

  // Trunks and cacti go on the full-height hills layer so tall trunks are not clipped; canopies sway every frame.
  const trees = [];
  let x = 10 + Math.floor(rand() * 20);
  const gap = biomeId === "jungle" ? 26 : biomeId === "desert" ? 54 : 30;
  while (x < w - 6) {
    const c = Math.floor(x / T);
    if (Math.abs(c - spawnCol) > 5 && Math.abs(c - mouth) > SHAFT + 3) {
      const groundY = surfaceRow[c] * T;
      if (biome.tree === "cactus") drawCactus(hctx, x, gridTop + groundY, rand);
      else {
        const tree = makeTree(biome.tree, rand);
        drawTrunk(hctx, x, gridTop + groundY, tree, biome.tree);
        trees.push({ ...tree, x, top: gridTop + groundY - tree.trunkH + tree.overlap, phase: rand() * 6 });
      }
    }
    x += gap + Math.floor(rand() * gap);
  }

  const clouds = Array.from({ length: 12 }, (_, i) => ({
    light: makeCloud(rand, false),
    grey: makeCloud(rand, true),
    x: rand() * w,
    y: 10 + rand() * heroH * 0.55,
    speed: 0.6 + rand() * 0.8,
    order: i,
  }));
  const stars = Array.from({ length: Math.round(w * 0.22) }, () => ({
    x: Math.floor(rand() * w), y: Math.floor(rand() * heroH * 0.9), phase: rand() * 6, big: rand() < 0.12,
  }));
  const parts = {};
  Object.entries(PARTICLES).forEach(([k, count]) => {
    parts[k] = Array.from({ length: Math.round((count * w) / 720) }, () => {
      const x = rand() * w;
      return { x, y: rand() * floor[Math.floor(x / T)], v: 0.6 + rand() * 0.8, p: rand() * 6 };
    });
  });

  return {
    w, h, heroH, gridTop, terrain, hills, land: offscreen(w, h)[1], trees, tufts, clouds, stars, parts, biomeId,
    floor, skyClip, splashes: [], settled: [], skyKey: "", sky: null, last: 0, flash: 0,
  };
}

function skyLayer(s, top, bottom) {
  const key = top + bottom;
  if (s.skyKey === key) return s.sky;
  const [c, ctx] = offscreen(1, s.h);
  for (let y = 0; y < s.h; y += 2) {
    // The colour reaches the horizon colour at the hills and stays there.
    ctx.fillStyle = mix(top, bottom, Math.min(1, y / (s.gridTop * 0.95)));
    ctx.fillRect(0, y, 1, 2);
  }
  s.skyKey = key;
  s.sky = c;
  return c;
}

export function frameOverworld(ctx, s, t, world) {
  const { sky, weather, moonPhase } = world;
  const dt = s.last ? Math.min(0.1, t - s.last) : 0;
  s.last = t;
  const wind = Math.max(0.08, Math.min(1, weather.windKmh / 35));
  const { w, h, heroH } = s;

  ctx.drawImage(skyLayer(s, sky.top, sky.bottom), 0, 0, w, h);

  if (sky.darkness > 0.3) {
    const a = (sky.darkness - 0.3) / 0.7;
    s.stars.forEach((st) => {
      const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + st.phase);
      ctx.fillStyle = `rgba(255,255,240,${(a * tw).toFixed(2)})`;
      ctx.fillRect(st.x, st.y, 1, 1);
      if (st.big) { ctx.fillRect(st.x - 1, st.y, 3, 1); ctx.fillRect(st.x, st.y - 1, 1, 3); }
    });
  }

  const arc = (p) => [Math.round(w * 0.08 + p * w * 0.84), Math.round(heroH * 0.86 - Math.sin(p * Math.PI) * heroH * 0.66)];
  if (sky.sun != null) { const [x, y] = arc(sky.sun); drawSun(ctx, x, y); }
  if (sky.moon != null) { const [x, y] = arc(sky.moon); drawMoon(ctx, x, y, moonPhase); }

  const cloudCount = { clear: 4, cloudy: 9, rain: 12, snow: 11, storm: 12 }[weather.kind];
  const grey = weather.kind === "rain" || weather.kind === "storm" || weather.kind === "snow";
  s.clouds.slice(0, cloudCount).forEach((c) => {
    const sprite = grey ? c.grey : c.light;
    c.x += dt * c.speed * (2 + weather.windKmh * 0.35);
    if (c.x > w + 10) c.x = -sprite.width;
    ctx.globalAlpha = sky.darkness > 0.6 ? 0.55 : 1;
    ctx.drawImage(sprite, Math.round(c.x), Math.round(c.y));
    ctx.globalAlpha = 1;
  });

  // The land is drawn on its own layer so night can tint it without tinting the sky.
  const land = s.land;
  land.clearRect(0, 0, w, h);
  land.drawImage(s.hills, 0, 0);
  land.drawImage(s.terrain, 0, s.gridTop);
  const swayAt = (phase, amp) => Math.round(Math.sin(t * (1.2 + wind * 2.4) + phase) * amp * (0.35 + wind));
  s.trees.forEach((tr) => {
    land.drawImage(tr.canopy, tr.x - Math.floor(tr.canopy.width / 2) + swayAt(tr.phase, tr.sway), tr.top - tr.canopy.height);
  });
  s.tufts.forEach((tf) => {
    const lean = swayAt(tf.phase + tf.x * 0.05, 1);
    land.fillStyle = tf.color;
    for (let i = 0; i < tf.h; i++) land.fillRect(tf.x + (i >= tf.h - 1 ? lean : 0), s.gridTop + tf.y - 1 - i, 1, 1);
  });
  if (sky.darkness > 0) {
    // Night fades out with depth, so the ground meets the underground at the same brightness.
    const a = (sky.darkness * 0.5).toFixed(2);
    const tint = land.createLinearGradient(0, s.gridTop, 0, h);
    tint.addColorStop(0, `rgba(8,10,34,${a})`);
    tint.addColorStop(1, "rgba(8,10,34,0)");
    land.globalCompositeOperation = "source-atop";
    land.fillStyle = `rgba(8,10,34,${a})`;
    land.fillRect(0, 0, w, s.gridTop);
    land.fillStyle = tint;
    land.fillRect(0, s.gridTop, w, h - s.gridTop);
    land.globalCompositeOperation = "source-over";
  }
  ctx.drawImage(land.canvas, 0, 0);

  // Weather lives above the ground border: particles that reach it land, and the clip keeps
  // streaks and drifting bits from drawing over the terrain.
  const P = s.parts;
  const floorAt = (x) => s.floor[Math.max(0, Math.min(s.floor.length - 1, Math.floor(x / T)))];
  ctx.save();
  ctx.clip(s.skyClip);
  if (weather.kind === "rain" || weather.kind === "storm") {
    const slant = wind * 0.7;
    ctx.fillStyle = "rgba(170,200,255,0.65)";
    P.rain.forEach((d) => {
      d.y += dt * 230 * d.v; d.x += dt * 230 * d.v * slant;
      if (d.x > w) d.x -= w;
      const ground = floorAt(d.x);
      if (d.y >= ground) {
        if (s.splashes.length < 200) s.splashes.push({ x: Math.round(d.x), y: ground, age: 0 });
        d.y = -4 - Math.random() * 30; d.x = Math.random() * w;
      }
      for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(d.x - i * slant), Math.round(d.y - i), 1, 1);
    });
    // Each drop that lands throws two droplets up and out for a moment.
    ctx.fillStyle = "rgba(190,215,255,0.8)";
    s.splashes = s.splashes.filter((sp) => (sp.age += dt) < 0.28);
    s.splashes.forEach((sp) => {
      const k = sp.age / 0.28, rise = Math.round(Math.sin(k * Math.PI) * 3), out = 1 + Math.round(k * 3);
      ctx.fillRect(sp.x - out, sp.y - 1 - rise, 1, 1);
      ctx.fillRect(sp.x + out, sp.y - 1 - rise, 1, 1);
    });
  }
  if (weather.kind === "snow") {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    P.snow.forEach((f) => {
      f.y += dt * 20 * f.v; f.x += dt * (wind * 26 + Math.sin(t + f.p) * 6);
      if (f.x > w) f.x -= w;
      const ground = floorAt(f.x);
      if (f.y >= ground - 1) {
        // Flakes rest on the ground for a few seconds before melting away.
        if (s.settled.length < 500) s.settled.push({ x: Math.round(f.x), y: ground - 1, life: 1 });
        f.y = -2 - Math.random() * 20; f.x = Math.random() * w;
      }
      ctx.fillRect(Math.round(f.x), Math.round(f.y), f.v > 1.1 ? 2 : 1, f.v > 1.1 ? 2 : 1);
    });
    s.settled = s.settled.filter((fl) => (fl.life -= dt * 0.3) > 0);
    s.settled.forEach((fl) => {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.95, fl.life * 1.5).toFixed(2)})`;
      ctx.fillRect(fl.x, fl.y, 1, 1);
    });
  }
  if (s.biomeId === "desert" && weather.windKmh > 8) {
    ctx.fillStyle = "rgba(231,204,128,0.7)";
    P.sand.forEach((g) => {
      g.x += dt * (40 + weather.windKmh * 3) * g.v;
      g.y += Math.sin(t * 3 + g.p) * 0.2;
      if (g.x > w) { g.x = -3; g.y = s.gridTop - Math.random() * 160; }
      ctx.fillRect(Math.round(g.x), Math.round(g.y), 2, 1);
    });
  }
  if (s.biomeId === "forest" && weather.windKmh > 10 && weather.kind !== "snow") {
    P.leaves.forEach((l, i) => {
      l.x += dt * (12 + weather.windKmh) * l.v; l.y += dt * 9 * l.v + Math.sin(t * 2 + l.p) * 0.3;
      if (l.x > w || l.y >= floorAt(l.x)) { l.x = -2; l.y = s.gridTop - 140 + Math.random() * 120; }
      ctx.fillStyle = i % 3 ? "#5CB247" : "#D9A33A";
      ctx.fillRect(Math.round(l.x), Math.round(l.y), 2, 1);
    });
  }
  if ((s.biomeId === "jungle" || s.biomeId === "forest") && sky.darkness > 0.55) {
    P.fireflies.forEach((f) => {
      const fx = (f.x + Math.sin(t * 0.6 + f.p) * 10 + w) % w;
      const fy = s.gridTop - 10 - ((f.y + Math.cos(t * 0.5 + f.p) * 8) % 110);
      const glow = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2.2 + f.p));
      ctx.fillStyle = `rgba(214,255,120,${glow.toFixed(2)})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 1, 1);
      ctx.fillStyle = `rgba(214,255,120,${(glow * 0.25).toFixed(2)})`;
      ctx.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3);
    });
  }
  ctx.restore();

  if (weather.kind === "storm") {
    if (s.flash <= 0 && Math.random() < dt * 0.12) s.flash = 1;
    if (s.flash > 0) {
      ctx.fillStyle = `rgba(235,240,255,${(s.flash * 0.45).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      s.flash -= dt * 3;
    }
  }
}
