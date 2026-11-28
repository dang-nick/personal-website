/*
  Game scenery
  ------------
  The backgrounds for each place in the game. Nothing here is solid: the
  player walks in front of all of it. Only the pipes (in game.js) can be
  stood on.

  Every function takes a painter (from pixels.js) and the current frame
  number, which is used for small animations like twinkling stars. Rooms
  also get stops: the x position of each sign or desk to draw.
*/

import { COLORS } from "./pixels.js";

export const WIDTH = 256;
export const HEIGHT = 144;
export const GROUND_Y = 128; // the top of the ground

// Colors only used by the scenery.
const SCENE_COLORS = {
  duskHigh: "#141327",
  duskMid: "#1f1a35",
  duskLow: "#2d2140",
  dirt: "#5a3f2b",
  dirtLight: "#7a5638",
  dirtDark: "#3f2b1d",
  steel: "#8a4a1c",
  steelDark: "#5c2f10",
  concrete: "#6b6f78",
  concreteDark: "#4a4e57",
  officeWall: "#1d2433",
  officePanel: "#232b3c",
  ceiling: "#2a3142",
  ceilingLine: "#1a202c",
  lamp: "#fff4c2",
  night: "#0e1424",
  tower: "#161d2e",
  litWindow: "#f5d76e",
  frame: "#6b7280",
  carpet: "#2c3a4a",
  carpetDark: "#243140",
  baseboard: "#11151f",
  desk: "#8a6a4a",
  deskDark: "#5e4632",
  screen: "#5d8fc0",
  screenDark: "#22334a",
  chair: "#2b2b33",
};

const STARS = [
  [6, 40], [22, 58], [44, 6], [58, 44], [92, 52], [150, 48], [170, 6],
  [196, 44], [214, 60], [236, 8], [248, 36], [120, 58],
];

/* ---- Shared pieces ------------------------------------------------ */

function drawStars(paint, frame, stars) {
  stars.forEach(([x, y], i) => {
    if ((Math.floor(frame / 8) + i * 5) % 14 < 11) paint.block(x, y, 1, 1, COLORS.star);
  });
}

// Grey stone blocks, used on the landing and in the About room.
function drawStoneGround(paint) {
  const { block } = paint;
  block(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y, COLORS.ground);
  block(0, GROUND_Y, WIDTH, 1, COLORS.groundLight);
  block(0, GROUND_Y + 8, WIDTH, 1, COLORS.groundDark);
  for (let x = 0; x < WIDTH; x += 16) {
    block(x, GROUND_Y + 1, 1, 7, COLORS.groundDark);
    block(x + 8, GROUND_Y + 9, 1, 7, COLORS.groundDark);
  }
}

/* ---- Landing: a night sky over stone ------------------------------ */

export function drawLanding(paint, frame) {
  paint.block(0, 0, WIDTH, HEIGHT, COLORS.sky);
  drawStars(paint, frame, STARS);
  drawStoneGround(paint);
}

/* ---- About: an underground brick room ----------------------------- */

export function drawAbout(paint, frame, stops) {
  paint.block(0, 0, WIDTH, HEIGHT, COLORS.mortar);
  for (let row = 0; row * 8 < GROUND_Y; row++) {
    const offset = row % 2 === 0 ? 0 : 8;
    for (let x = -offset; x < WIDTH; x += 16) {
      paint.block(x, row * 8, 15, 7, COLORS.brick);
    }
  }
  drawStoneGround(paint);
  stops.forEach((x) => drawWoodSign(paint, x));
}

// A wooden sign on a post, with a few dark "words" carved into it.
function drawWoodSign(paint, x) {
  const { block } = paint;
  block(x - 1, GROUND_Y - 16, 3, 16, SCENE_COLORS.deskDark); // post
  block(x - 11, GROUND_Y - 28, 22, 13, SCENE_COLORS.deskDark); // edge
  block(x - 10, GROUND_Y - 27, 20, 11, SCENE_COLORS.desk);
  block(x - 7, GROUND_Y - 24, 14, 1, SCENE_COLORS.deskDark);
  block(x - 7, GROUND_Y - 21, 10, 1, SCENE_COLORS.deskDark);
}

/* ---- Projects: an outdoor construction site at dusk --------------- */

const CONE = [
  "...O...",
  "..OOO..",
  "..www..",
  "..OOO..",
  ".OOOOO.",
  ".wwwww.",
  "OOOOOOO",
  "DDDDDDD",
];

export function drawProjects(paint, frame, stops) {
  drawDuskSky(paint, frame);
  drawSteelFrame(paint);
  drawTowerCrane(paint, frame);
  drawDirtGround(paint);

  // Props on the ground
  drawBeamPile(paint, 2, GROUND_Y);
  drawBarrier(paint, 88, GROUND_Y);
  paint.sprite(CONE, 236, GROUND_Y - 8);
  paint.sprite(CONE, 246, GROUND_Y - 8);
  stops.forEach((x) => drawSiteSign(paint, x));
}

// A white site board on two posts, with an orange safety stripe on top.
function drawSiteSign(paint, x) {
  const { block } = paint;
  block(x - 9, GROUND_Y - 16, 2, 16, COLORS.cable); // posts
  block(x + 7, GROUND_Y - 16, 2, 16, COLORS.cable);
  block(x - 12, GROUND_Y - 30, 24, 16, SCENE_COLORS.concreteDark); // edge
  block(x - 11, GROUND_Y - 29, 22, 14, COLORS.dust);
  for (let i = 0; i < 22; i += 4) block(x - 11 + i, GROUND_Y - 29, 2, 3, COLORS.orange);
  block(x - 8, GROUND_Y - 23, 16, 1, SCENE_COLORS.concrete);
  block(x - 8, GROUND_Y - 20, 11, 1, SCENE_COLORS.concrete);
}

// The sky gets lighter toward the horizon. Where two bands meet, a row of
// every-other pixels blends them, like old games did.
function drawDuskSky(paint, frame) {
  const { block } = paint;
  const bands = [
    [0, COLORS.sky],
    [64, SCENE_COLORS.duskHigh],
    [90, SCENE_COLORS.duskMid],
    [110, SCENE_COLORS.duskLow],
  ];
  bands.forEach(([top, color], i) => {
    const bottom = bands[i + 1]?.[0] ?? GROUND_Y;
    block(0, top, WIDTH, bottom - top, color);
    if (i > 0) {
      for (let x = 0; x < WIDTH; x += 2) block(x, top, 1, 1, bands[i - 1][1]);
    }
  });
  drawStars(paint, frame, STARS.filter(([, y]) => y < 60));
}

function drawDirtGround(paint) {
  const { block } = paint;
  block(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y, SCENE_COLORS.dirt);
  block(0, GROUND_Y, WIDTH, 1, SCENE_COLORS.dirtLight);
  // Pebbles, placed in a fixed pattern so they don't flicker.
  for (let x = 3; x < WIDTH; x += 11) {
    block(x, GROUND_Y + 3 + (x % 5) * 2, 2, 1, SCENE_COLORS.dirtDark);
    block(x + 5, GROUND_Y + 6 + (x % 3) * 2, 1, 1, SCENE_COLORS.dirtLight);
  }
}

// The half-built building: steel columns and beams, with one beam still
// missing at the top right (the crane is bringing it in).
function drawSteelFrame(paint) {
  const { block } = paint;
  const columns = [112, 136, 160, 184];
  const floors = [106, 84];

  columns.forEach((x, i) => {
    const top = i === columns.length - 1 ? floors[0] : floors[1];
    block(x, top, 3, GROUND_Y - top, SCENE_COLORS.steel);
    block(x + 2, top, 1, GROUND_Y - top, SCENE_COLORS.steelDark);
  });
  // A concrete floor slab, then steel beams on the level above.
  block(112, floors[0], 75, 3, SCENE_COLORS.concrete);
  block(112, floors[0] + 3, 75, 1, SCENE_COLORS.concreteDark);
  block(112, floors[1], 51, 3, SCENE_COLORS.steel);
  block(112, floors[1] + 2, 51, 1, SCENE_COLORS.steelDark);
  // Cross bracing in the bottom bays
  paint.line(115, floors[0] + 4, 135, GROUND_Y - 1, SCENE_COLORS.steelDark);
  paint.line(163, floors[0] + 4, 183, GROUND_Y - 1, SCENE_COLORS.steelDark);
}

/*
  A tower crane: a lattice mast, a long arm (the jib) along the top, and
  a trolley that carries a steel beam on a cable. It's several times
  taller than the player, like a real one.
*/
function drawTowerCrane(paint, frame) {
  const { block, line } = paint;
  const mastX = 68;
  const jibY = 52;

  // Mast: two rails with zig-zag bracing
  block(mastX, jibY, 1, GROUND_Y - jibY, COLORS.yellow);
  block(mastX + 7, jibY, 1, GROUND_Y - jibY, COLORS.orange);
  for (let y = jibY + 4; y < GROUND_Y; y += 8) {
    line(mastX + 1, y, mastX + 6, y + 4, COLORS.yellow);
    line(mastX + 6, y + 4, mastX + 1, y + 8, COLORS.orange);
  }
  block(mastX - 2, GROUND_Y - 3, 12, 3, SCENE_COLORS.concrete); // footing

  // Peak above the mast, and the cables that hold up both arms
  line(mastX, jibY, mastX + 3, jibY - 12, COLORS.yellow);
  line(mastX + 7, jibY, mastX + 4, jibY - 12, COLORS.orange);
  line(mastX + 3, jibY - 12, 46, jibY, COLORS.cable);
  line(mastX + 4, jibY - 12, 200, jibY, COLORS.cable);

  // Jib (to the right) and counter-jib (to the left): a top and bottom
  // rail with zig-zag bracing between them.
  block(44, jibY, 202, 1, COLORS.yellow);
  block(44, jibY + 4, 202, 1, COLORS.orange);
  for (let x = 44; x < 244; x += 6) {
    line(x, jibY + 1, x + 3, jibY + 3, COLORS.yellow);
    line(x + 3, jibY + 3, x + 6, jibY + 1, COLORS.orange);
  }
  // Concrete counterweight on the short arm
  block(46, jibY + 5, 14, 8, SCENE_COLORS.concrete);
  block(46, jibY + 11, 14, 2, SCENE_COLORS.concreteDark);

  // Operator's cab, just below the jib
  block(mastX + 8, jibY + 5, 10, 9, COLORS.yellow);
  block(mastX + 10, jibY + 7, 6, 4, COLORS.window);
  block(mastX + 11, jibY + 8, 1, 1, COLORS.glint);

  // Trolley drifting along the jib, with a steel beam on the hook
  const trolleyX = 172 + Math.round(3 * Math.sin(frame * 0.02));
  const hookX = trolleyX + Math.round(Math.sin(frame * 0.05));
  const hookY = 74;
  block(trolleyX - 3, jibY + 5, 6, 2, SCENE_COLORS.concreteDark);
  line(trolleyX, jibY + 7, hookX, hookY, COLORS.cable);
  block(hookX - 1, hookY, 3, 2, COLORS.orange);
  line(hookX, hookY + 2, hookX - 10, hookY + 7, COLORS.cable); // slings
  line(hookX, hookY + 2, hookX + 10, hookY + 7, COLORS.cable);
  block(hookX - 14, hookY + 8, 29, 4, SCENE_COLORS.steel); // the beam
  block(hookX - 14, hookY + 11, 29, 1, SCENE_COLORS.steelDark);
}

function drawBeamPile(paint, x, groundY) {
  const { block } = paint;
  for (let i = 0; i < 3; i++) {
    const y = groundY - 4 - i * 4;
    const inset = i * 2;
    block(x + inset, y, 20 - inset * 2, 3, SCENE_COLORS.steel);
    block(x + inset, y + 3, 20 - inset * 2, 1, SCENE_COLORS.steelDark);
  }
}

// A striped "keep out" barrier on two legs
function drawBarrier(paint, x, groundY) {
  const { block } = paint;
  block(x + 2, groundY - 10, 1, 10, COLORS.cable);
  block(x + 19, groundY - 10, 1, 10, COLORS.cable);
  for (let i = 0; i < 22; i += 4) {
    block(x + i, groundY - 11, 2, 4, COLORS.orange);
    block(x + i + 2, groundY - 11, 2, 4, COLORS.dust);
  }
}

/* ---- Work: inside an office building at night --------------------- */

const PLANT = [
  "..g.g...",
  ".gPg.gg.",
  "gg.gPg..",
  ".gggPgg.",
  "..gPgg..",
  "...PP...",
  "..rrrr..",
  "..OOOO..",
  "..rrrr..",
  "...rr...",
];

export function drawWork(paint, frame, stops) {
  const { block } = paint;

  // Wall with tall panels
  block(0, 0, WIDTH, GROUND_Y, SCENE_COLORS.officeWall);
  for (let x = 0; x < WIDTH; x += 32) block(x, 0, 1, GROUND_Y, SCENE_COLORS.officePanel);

  // Ceiling tiles with light panels
  block(0, 0, WIDTH, 8, SCENE_COLORS.ceiling);
  block(0, 8, WIDTH, 1, SCENE_COLORS.ceilingLine);
  for (let x = 0; x < WIDTH; x += 16) block(x, 0, 1, 8, SCENE_COLORS.ceilingLine);
  [80, 144, 208].forEach((x) => block(x + 2, 2, 12, 4, SCENE_COLORS.lamp));

  drawCityWindow(paint, frame, 66, 42, 128, 58);

  // Floor: carpet with a dark baseboard
  block(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y, SCENE_COLORS.carpet);
  block(0, GROUND_Y - 2, WIDTH, 2, SCENE_COLORS.baseboard);
  for (let x = 0; x < WIDTH; x += 4) {
    block(x + ((x / 4) % 2) * 2, GROUND_Y + 4 + ((x / 4) % 3) * 4, 1, 1, SCENE_COLORS.carpetDark);
  }

  stops.forEach((x) => drawDesk(paint, frame, x - 12));
  paint.sprite(PLANT, 6, GROUND_Y - 12);
  drawWaterCooler(paint, 236);
  drawClock(paint, 234, 20);
}

// A big window looking out over a city at night. Some windows in the
// buildings outside switch on and off now and then.
function drawCityWindow(paint, frame, x, y, width, height) {
  const { block } = paint;
  block(x - 2, y - 2, width + 4, height + 4, SCENE_COLORS.frame);
  block(x, y, width, height, SCENE_COLORS.night);

  const buildings = [
    [0, 30, 14], [16, 18, 12], [30, 36, 16], [48, 24, 10],
    [60, 40, 14], [76, 20, 12], [90, 32, 18], [110, 26, 18],
  ];
  buildings.forEach(([bx, tall, wide], i) => {
    const top = y + height - tall;
    block(x + bx, top, wide, tall, SCENE_COLORS.tower);
    for (let wy = top + 3; wy < y + height - 2; wy += 4) {
      for (let wx = x + bx + 2; wx < x + bx + wide - 2; wx += 3) {
        const seed = (wx * 7 + wy * 13 + i) % 11;
        const flicker = Math.floor(frame / 90 + seed) % 9 === 0;
        if (seed < 4 !== flicker) block(wx, wy, 1, 2, SCENE_COLORS.litWindow);
      }
    }
  });

  // Window frame bars
  for (let bar = 1; bar < 4; bar++) block(x + (width / 4) * bar - 1, y, 2, height, SCENE_COLORS.frame);
}

// A desk with a computer and a chair, 24 pixels wide. The screen shows
// scrolling "code".
function drawDesk(paint, frame, x) {
  const { block } = paint;
  const top = GROUND_Y - 16;

  // Monitor
  block(x + 5, top - 12, 14, 10, SCENE_COLORS.chair);
  block(x + 6, top - 11, 12, 8, SCENE_COLORS.screenDark);
  const scroll = Math.floor(frame / 30);
  for (let row = 0; row < 4; row++) {
    const length = 3 + ((row + scroll + x) % 3) * 2;
    block(x + 7 + (row % 2) * 2, top - 10 + row * 2, length, 1, SCENE_COLORS.screen);
  }
  block(x + 11, top - 2, 2, 2, SCENE_COLORS.chair); // stand

  // Desk top and legs
  block(x, top, 24, 3, SCENE_COLORS.desk);
  block(x, top + 3, 24, 1, SCENE_COLORS.deskDark);
  block(x + 1, top + 4, 2, 12, SCENE_COLORS.deskDark);
  block(x + 21, top + 4, 2, 12, SCENE_COLORS.deskDark);

  // Chair, pulled up to the desk
  block(x + 20, top - 8, 3, 14, SCENE_COLORS.chair);
  block(x + 14, top + 5, 10, 3, SCENE_COLORS.chair);
  block(x + 18, top + 8, 2, 6, SCENE_COLORS.chair);
  block(x + 14, top + 14, 10, 2, SCENE_COLORS.chair);
}

function drawWaterCooler(paint, x) {
  const { block } = paint;
  block(x + 2, GROUND_Y - 30, 8, 10, COLORS.window); // water bottle
  block(x + 3, GROUND_Y - 29, 2, 7, COLORS.glint);
  block(x, GROUND_Y - 20, 12, 20, COLORS.dust); // base
  block(x + 1, GROUND_Y - 16, 3, 2, COLORS.door); // tap
  block(x, GROUND_Y - 2, 12, 2, COLORS.dustShade);
}

function drawClock(paint, x, y) {
  const { block } = paint;
  block(x + 2, y, 8, 12, COLORS.dust);
  block(x, y + 2, 12, 8, COLORS.dust);
  block(x + 1, y + 1, 10, 10, COLORS.dust);
  block(x + 5, y + 2, 2, 5, COLORS.boot); // hour hand
  block(x + 6, y + 6, 3, 1, COLORS.boot); // minute hand
}

// Which background to draw for each scene.
export const SCENERY = {
  landing: drawLanding,
  about: drawAbout,
  projects: drawProjects,
  work: drawWork,
};
