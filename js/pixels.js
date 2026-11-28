/*
  Shared pixel art
  ----------------
  Colors, sprites and drawing helpers shared by the game (game.js) and its
  scenery (scenes.js).

  Sprites are small pictures typed out as text. Each character is one
  pixel and maps to a color in PALETTE. A dot (.) is see-through.
*/

export const COLORS = {
  sky: "#0b0b14",
  star: "#e8ece9",
  ground: "#3a3d46",
  groundLight: "#565a66",
  groundDark: "#2c2f37",
  window: "#5d8fc0",
  glint: "#cfe4f7",
  door: "#2a5b8c",
  yellow: "#f5c51b",
  yellowLight: "#ffe680",
  orange: "#e0761a",
  orangeDark: "#a8520c",
  trackDark: "#5e4654",
  cable: "#9aa0a6",
  dust: "#f2f2f2",
  dustShade: "#bdbdbd",
  skin: "#f0b88a",
  hair: "#3b2a20",
  boot: "#2b2b33",
  pipe: "#3fa34d",
  pipeLight: "#8fdc6a",
  pipeDark: "#1f6b2e",
  hat: "#141418",
  shirt: "#d42a2a",
  shirtDark: "#9a1b1b",
  pants: "#8a8f96",
  belt: "#3a3d42",
  pipeEdge: "#0f3a18",
};

export const PALETTE = {
  Y: COLORS.yellow,
  L: COLORS.yellowLight,
  O: COLORS.orange,
  B: COLORS.window,
  G: COLORS.glint,
  D: COLORS.trackDark,
  C: COLORS.cable,
  N: COLORS.door,
  k: COLORS.skin,
  h: COLORS.hair,
  e: COLORS.boot, // eyes
  b: COLORS.boot,
  w: COLORS.dust,
  s: COLORS.dustShade,
  g: COLORS.pipe, // leaf green
  P: COLORS.pipeDark,
  r: COLORS.orangeDark,
  H: COLORS.hat,
  R: COLORS.shirt,
  M: COLORS.shirtDark,
  p: COLORS.pants,
  q: COLORS.belt,
};

// Two frames: a small puff and a big puff.
export const DUST = [
  [
    "............",
    "............",
    "....ww......",
    "...wwww.ww..",
    "..wwwwwwwww.",
    ".wwwsswwwssw",
    "wwwwwssswwww",
    ".ssssssssss.",
  ],
  [
    "...www......",
    "..wwwwww.ww.",
    ".wwwwwwwwwww",
    "wwwwwwwwwwww",
    "wwsswwwwwssw",
    "wwwwsswwswww",
    "wwwwwssswwww",
    ".ssssssssss.",
  ],
];

// Flip a sprite left-to-right, e.g. to make a character face the other way.
export function mirror(rows) {
  return rows.map((row) => [...row].reverse().join(""));
}

// Returns drawing helpers for one canvas. All positions are in canvas pixels.
export function createPainter(ctx) {
  function block(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function sprite(rows, x, y) {
    rows.forEach((row, dy) => {
      [...row].forEach((char, dx) => {
        const color = PALETTE[char];
        if (color) block(x + dx, y + dy, 1, 1, color);
      });
    });
  }

  // A one-pixel line between two points (Bresenham's line algorithm).
  function line(x0, y0, x1, y1, color) {
    [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const stepX = x0 < x1 ? 1 : -1;
    const stepY = y0 < y1 ? 1 : -1;
    let error = dx + dy;
    while (true) {
      block(x0, y0, 1, 1, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * error;
      if (e2 >= dy) { error += dy; x0 += stepX; }
      if (e2 <= dx) { error += dx; y0 += stepY; }
    }
  }

  return { block, sprite, line };
}
