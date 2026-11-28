/*
  Shared pixel art
  ----------------
  Colors, sprites and drawing helpers used by both the game (game.js) and
  the under-construction scene (construction.js), so they look like they
  belong to the same arcade cabinet.

  Sprites are small pictures typed out as text. Each character is one
  pixel and maps to a color in PALETTE. A dot (.) is see-through.
*/

export const COLORS = {
  sky: "#0b0b14",
  star: "#e8ece9",
  ground: "#3a3d46",
  groundLight: "#565a66",
  groundDark: "#2c2f37",
  wall: "#b39b74",
  wallLight: "#cdb68c",
  wallDark: "#8c7656",
  window: "#5d8fc0",
  glint: "#cfe4f7",
  door: "#2a5b8c",
  yellow: "#f5c51b",
  yellowLight: "#ffe680",
  orange: "#e0761a",
  orangeDark: "#a8520c",
  track: "#8a6a7a",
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
  pipeEdge: "#0f3a18",
  brick: "#1b2030",
  mortar: "#12151f",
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
};

export const CAB = [
  "LLLLLLLLLLL...",
  "YYYYYYYYYYY...",
  "YBBBBBBBYYY...",
  "YBGBBBBBYYY...",
  "YBBGBBBBYYY...",
  "YBBBGBBBYYY...",
  "YBBBBGBBYYYOOO",
  "YBBBBBBBYYYYYY",
  "YYYYYYYYYYYYYY",
  "YYYYYYYYYYYLLY",
  "YYYYYYYYYYYYYY",
  "OOOOOOOOOOOOOO",
];

// Two frames, so the wheels look like they're turning.
export const WHEEL = [
  [".YY.", "YDYY", "YYDY", ".YY."],
  [".YY.", "YYDY", "YDYY", ".YY."],
];

export const HOOK = [
  ".YYY.",
  "YLYYY",
  "YYYYY",
  ".YYY.",
  "..C..",
  "..C.C",
  "...C.",
];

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

/*
  Returns drawing helpers for one canvas. All positions are in canvas
  pixels. With flip on, a shape is mirrored across the whole canvas, which
  is how one crane can be drawn on both sides of the construction scene.
*/
export function createPainter(ctx) {
  const width = ctx.canvas.width;

  function block(x, y, w, h, color, flip = false) {
    if (flip) x = width - x - w;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function sprite(rows, x, y, flip = false) {
    rows.forEach((row, dy) => {
      [...row].forEach((char, dx) => {
        const color = PALETTE[char];
        if (color) block(x + dx, y + dy, 1, 1, color, flip);
      });
    });
  }

  // A one-pixel line between two points (Bresenham's line algorithm).
  function line(x0, y0, x1, y1, color, flip = false) {
    [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const stepX = x0 < x1 ? 1 : -1;
    const stepY = y0 < y1 ? 1 : -1;
    let error = dx + dy;
    while (true) {
      block(x0, y0, 1, 1, color, flip);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * error;
      if (e2 >= dy) { error += dy; x0 += stepX; }
      if (e2 <= dx) { error += dx; y0 += stepY; }
    }
  }

  return { block, sprite, line };
}

/*
  A crawler crane: cab, tracks, boom and a hook on a cable.
  x and cabY are the top-left corner of the cab. The tracks sit below it,
  so the whole crane is 18 pixels tall.
*/
export function drawCrane(paint, { x, cabY, angle, boomLength = 40, swing = 0, wheelFrame = 0, flip = false }) {
  const { block, sprite, line } = paint;

  // Boom: a thick yellow line with an orange edge, which gives the
  // stair-step look of old arcade graphics.
  const radians = (angle * Math.PI) / 180;
  const points = [];
  for (let i = 0; i <= boomLength; i++) {
    points.push([
      Math.round(x + 12 + Math.cos(radians) * i),
      Math.round(cabY - Math.sin(radians) * i),
    ]);
  }
  points.forEach(([px, py]) => block(px - 1, py, 3, 2, COLORS.orange, flip));
  points.forEach(([px, py], i) => {
    const color = i % 4 === 0 ? COLORS.yellowLight : COLORS.yellow;
    block(px - 1, py - 1, 2, 2, color, flip);
  });
  const [tipX, tipY] = points[points.length - 1];
  block(tipX - 2, tipY - 2, 4, 4, COLORS.orange, flip);
  block(tipX - 1, tipY - 1, 2, 2, COLORS.trackDark, flip);

  // Cable and hook
  const hookX = tipX + swing;
  const hookY = tipY + 9;
  line(tipX, tipY + 1, hookX, hookY - 1, COLORS.cable, flip);
  sprite(HOOK, hookX - 2, hookY, flip);

  // Cab
  sprite(CAB, x, cabY, flip);

  // Tracks with wheels
  block(x + 1, cabY + 11, 22, 7, COLORS.track, flip);
  block(x, cabY + 12, 24, 5, COLORS.track, flip);
  for (let i = 0; i < 4; i++) {
    sprite(WHEEL[wheelFrame], x + 2 + i * 5, cabY + 13, flip);
  }
}
