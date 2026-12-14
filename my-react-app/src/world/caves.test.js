import { carveNetwork, crossings, SHAFT } from "./caves";
import { BIOME_IDS } from "./model";

// Air cells reachable from the given start cells.
function flood(open, cols, rows, starts) {
  const seen = new Uint8Array(cols * rows);
  const stack = starts.filter((i) => open[i]);
  stack.forEach((i) => { seen[i] = 1; });
  while (stack.length) {
    const i = stack.pop();
    const c = i % cols, r = (i / cols) | 0;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr;
      const j = nr * cols + nc;
      if (nc >= 0 && nr >= 0 && nc < cols && nr < rows && open[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
    }
  }
  return seen;
}

const openColumns = (open, cols, r) => Array.from({ length: cols }, (_, c) => c).filter((c) => open[r * cols + c]);
const shaftColumns = (xs) => xs.flatMap((x) => Array.from({ length: SHAFT * 2 + 1 }, (_, k) => x - SHAFT + k)).sort((a, b) => a - b);

const cases = BIOME_IDS.flatMap((biome) => [[biome, 60, 50], [biome, 181, 120], [biome, 241, 260]]);

describe.each(cases)("%s caves, %i x %i tiles", (biome, cols, rows) => {
  const [mouth, mid, vents] = crossings(biome, cols);
  const bottomRow = rows - 2;
  const layers = [
    { name: "underground", entries: mouth, exits: mid, chambers: 3, tunnel: [1, 2], room: [3, 5], barriers: 12 },
    { name: "caverns", entries: mid, exits: vents, chambers: 5, tunnel: [1.5, 3], room: [4, 7], barriers: 20 },
  ];

  test.each(layers)("$name opens only at the shared crossings", (layer) => {
    const { open } = carveNetwork({ cols, rows, bottomRow, seed: 9, ...layer });
    expect(openColumns(open, cols, 0)).toEqual(shaftColumns(layer.entries));
    expect(openColumns(open, cols, bottomRow)).toEqual(shaftColumns(layer.exits));
  });

  test.each(layers)("$name connects every exit to an entry", (layer) => {
    const { open } = carveNetwork({ cols, rows, bottomRow, seed: 9, ...layer });
    const reach = flood(open, cols, rows, layer.entries.map((c) => c));
    layer.exits.forEach((c) => expect(reach[bottomRow * cols + c]).toBe(1));
  });
});
