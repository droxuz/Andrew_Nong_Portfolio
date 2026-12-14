// Text-art sprites: each character is one pixel, looked up in the sprite's palette ("." is clear).

export const SPRITES = {
  player: {
    palette: { h: "#2B1D14", s: "#E8B58E", e: "#1B1B22", c: "#2F4A8A", C: "#22376A", w: "#E6E9F2", p: "#34344A", b: "#4A3020" },
    art: [
      "...hhhh...",
      "..hhhhhh..",
      ".hhhhhhhh.",
      ".hhssssh..",
      "..sesses..",
      "..ssssss..",
      "...ssss...",
      "..cccccc..",
      ".ccwccwcc.",
      ".cCccccCc.",
      ".cCccccCc.",
      ".sCccccCs.",
      "..cccccc..",
      "..pppppp..",
      "..pp..pp..",
      "..pp..pp..",
      "..pp..pp..",
      ".bbb..bbb.",
    ],
  },
  chest: {
    palette: { o: "#3A2412", W: "#9A6233", w: "#BD8046", G: "#F0C64E", g: "#B38A26" },
    art: [
      ".oooooooooo.",
      "oWwwwwwwwwWo",
      "oWwwwwwwwwWo",
      "oooooGGooooo",
      "oWwwwgGwwwWo",
      "oWwwwwwwwwWo",
      "oWwwwwwwwwWo",
      "oooooooooooo",
    ],
  },
  pickaxe: {
    palette: { o: "#2A2A33", m: "#B9C2CC", M: "#E6ECF2", w: "#8A5A33" },
    art: [
      "..oooooo..",
      ".oMMmmmmo.",
      "oMo.ow.om.",
      "oo..ow..oo",
      ".....ow...",
      ".....ow...",
      "......ow..",
      "......ow..",
      ".......o..",
    ],
  },
  sun: {
    palette: { y: "#FFD94A", Y: "#FFF4B0", o: "#E0A52A" },
    art: ["....o....", ".o..y..o.", "...yyy...", "..yYYyy..", "oyyYyyyyo", "..yyyyy..", "...yyy...", ".o..y..o.", "....o...."],
  },
  moon: {
    palette: { m: "#ECF0F8", d: "#BFC7D8" },
    art: ["...mmm...", "..mmd....", ".mmm.....", ".mmd.....", ".mmm.....", ".mmm.....", "..mmd....", "...mmm...", "........."],
  },
  cloud: {
    palette: { w: "#F4F7FC", s: "#C5D0E2" },
    art: [".........", "...ww....", "..wwww.w.", ".wwwwwwww", "wwwwwwwww", "sssssssss", ".........", ".........", "........."],
  },
  rain: {
    palette: { w: "#C5CEDD", s: "#8D99AE", b: "#8FB8FF" },
    art: ["...ww....", "..wwww.w.", ".wwwwwwww", "sssssssss", ".........", ".b..b..b.", "b..b..b..", ".........", "........."],
  },
  snow: {
    palette: { w: "#FFFFFF", b: "#BFE3FA" },
    art: ["....w....", ".w..w..w.", "..w.w.w..", "...bwb...", "wwwwbwwww", "...bwb...", "..w.w.w..", ".w..w..w.", "....w...."],
  },
};

const ORE_COLORS = {
  copper: ["#C8763F", "#E59A5E", "#6E3E1E"],
  iron: ["#A39B8F", "#D2CBC0", "#5E574F"],
  gold: ["#E2B53A", "#FFE07A", "#7E5E14"],
};
const ORE_ART = ["..oooo..", ".oaabbo.", "oabaaabo", "oaaabaao", "oabaaaao", ".oaabao.", "..oooo.."];

export function oreSprite(kind) {
  const [a, b, o] = ORE_COLORS[kind];
  return { palette: { a, b, o }, art: ORE_ART };
}

export default function PixelArt({ sprite, scale = 3, className, label }) {
  const { art, palette } = sprite;
  const w = art[0].length, h = art.length;
  const rects = [];
  art.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== "." && palette[ch]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={palette[ch]} />);
    });
  });
  return (
    <svg
      className={className}
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
    >
      {rects}
    </svg>
  );
}
