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
  officeWall: "#e4dccb",
  officePanel: "#cfc5b0",
  ceiling: "#f4f1ea",
  ceilingLine: "#bdb5a4",
  lamp: "#fffbe0",
  windowSky: "#8ec5ee",
  tower: "#5b6b82",
  towerGlass: "#b9dcf5",
  towerFar: "#93a8c0",
  crown: "#d6dde6",
  frame: "#3f4654",
  carpet: "#4f6d8a",
  carpetDark: "#42607c",
  baseboard: "#6b6253",
  desk: "#8a6a4a",
  deskDark: "#5e4632",
  screen: "#5d8fc0",
  screenDark: "#22334a",
  chair: "#2b2b33",
  daySky: "#2f6fb8",
  daySkyMid: "#4a88cc",
  daySkyLow: "#6ea6dd",
  daySkyHaze: "#9cc8ea",
  cloud: "#ffffff",
  cloudShade: "#d6e6f5",
  farHill: "#8fbfa6",
  trunk: "#6b4a2f",
  leaf: "#2f6e2f",
  leafLight: "#4a9440",
  leafDark: "#1f4f24",
  pine: "#1f5a3a",
  rough: "#3b7a33",
  fairway: "#74c850",
  fairwayDark: "#66b944",
  puttingGreen: "#b0e68a",
  turf: "#5aa83f",
  turfLight: "#8ad36a",
  soil: "#6b4a2f",
  soilDark: "#4e3522",
  sand: "#e8d9a0",
  sandDark: "#cdbb7d",
  flag: "#e0332f",
  water: "#4a90d9",
  signGreen: "#1f4a2c",
  cream: "#efe6c8",
  teeBlue: "#1d47a3",
  teeBlueDark: "#0f2a66",
  bag: "#f2f2f2",
  bagShade: "#c4c8cc",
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

// Grey stone blocks, used on the landing.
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

// A sky in horizontal bands, lighter toward the horizon. Where two bands
// meet, a row of every-other pixels blends them, like old games did.
// Each band is [top y, color]; the last one runs down to the ground.
function drawSkyBands(paint, bands) {
  bands.forEach(([top, color], i) => {
    const bottom = bands[i + 1]?.[0] ?? GROUND_Y;
    paint.block(0, top, WIDTH, bottom - top, color);
    if (i > 0) {
      for (let x = 0; x < WIDTH; x += 2) paint.block(x, top, 1, 1, bands[i - 1][1]);
    }
  });
}

/* ---- Landing: a night sky over stone ------------------------------ */

export function drawLanding(paint, frame) {
  paint.block(0, 0, WIDTH, HEIGHT, COLORS.sky);
  drawStars(paint, frame, STARS);
  drawStoneGround(paint);
}

/* ---- About: a golf course on a sunny day ------------------------- */

export function drawAbout(paint, frame, stops) {
  drawSkyBands(paint, [
    [0, SCENE_COLORS.daySky],
    [40, SCENE_COLORS.daySkyMid],
    [70, SCENE_COLORS.daySkyLow],
    [92, SCENE_COLORS.daySkyHaze],
  ]);
  [[6, 14], [198, 22], [146, 50], [62, 58]].forEach(([x, y]) => drawCloud(paint, x, y));
  drawHills(paint);

  /*
    The hole, matching the map on the sign. The sign is seen from above;
    here we see it from the side, so "farther away" means higher up and
    smaller. From the tee, the fairway runs right, then bends away from
    you to the green. Water sits past the start of the fairway, and a
    bunker guards the front left of the green.
  */
  paint.block(0, 108, WIDTH, GROUND_Y - 108, SCENE_COLORS.rough);
  drawPond(paint, 88, 113, 40);
  drawFairway(paint);
  drawBunker(paint, 146, 111);
  drawFlagGreen(paint, frame, 174, 110);
  [[0, "round"], [16, "pine"], [30, "round"], [222, "pine"], [236, "round"]].forEach(
    ([x, kind]) => (kind === "pine" ? drawPine(paint, x, 116) : drawRoundTree(paint, x, 116)),
  );

  drawTurfGround(paint);

  // The tee box, right of the sign: two blue markers and a ball on a tee
  drawTeeMarker(paint, 98);
  drawTeeMarker(paint, 128);
  paint.block(113, GROUND_Y - 3, 2, 2, SCENE_COLORS.cloud);
  paint.block(113, GROUND_Y - 1, 2, 1, SCENE_COLORS.desk);
  drawStandBag(paint, 142);

  stops.forEach((x) => drawHoleSign(paint, x));
}

function drawCloud(paint, x, y) {
  const { block } = paint;
  block(x + 5, y, 9, 2, SCENE_COLORS.cloud);
  block(x + 2, y + 2, 17, 3, SCENE_COLORS.cloud);
  block(x, y + 5, 22, 2, SCENE_COLORS.cloud);
  block(x + 2, y + 7, 18, 1, SCENE_COLORS.cloudShade);
}

// Soft, hazy hills far away. Two sine waves added together give each
// column of pixels a height.
function drawHills(paint) {
  for (let x = 0; x < WIDTH; x++) {
    const top = Math.round(100 - 6 * Math.sin(x / 28) - 3 * Math.sin(x / 11 + 1));
    paint.block(x, top, 1, GROUND_Y - top, SCENE_COLORS.farHill);
  }
}

// A leafy tree: a brown trunk under a round canopy, lit from the top left.
function drawRoundTree(paint, x, groundY) {
  const { block } = paint;
  block(x + 6, groundY - 8, 3, 8, SCENE_COLORS.trunk);
  const rows = [6, 10, 12, 14, 14, 14, 14, 12, 10, 6]; // canopy width per row
  rows.forEach((width, i) => {
    const left = x + 7 - width / 2;
    const y = groundY - 7 - rows.length + i; // sits on top of the trunk
    block(left, y, width, 1, SCENE_COLORS.leaf);
    block(left + width - 3, y, 3, 1, SCENE_COLORS.leafDark);
  });
  block(x + 3, groundY - 16, 4, 2, SCENE_COLORS.leafLight);
}

// A tall pine: stacked triangles of needles on a short trunk.
function drawPine(paint, x, groundY) {
  const { block } = paint;
  block(x + 4, groundY - 4, 2, 4, SCENE_COLORS.trunk);
  for (let i = 0; i < 26; i++) {
    const width = 1 + (i % 9) + Math.floor(i / 9) * 1;
    block(x + 5 - Math.ceil(width / 2), groundY - 30 + i, width, 1, SCENE_COLORS.pine);
  }
}

// The fairway, in two parts like the map: a near stretch running right
// in wide stripes, then a far stretch that narrows as it heads back to
// the green, with its mowing lines running across.
function drawFairway(paint) {
  const { block } = paint;
  for (let x = 120; x < 176; x += 8) {
    const color = ((x - 120) / 8) % 2 === 0 ? SCENE_COLORS.fairway : SCENE_COLORS.fairwayDark;
    block(x, 120, 8, 7, color);
  }
  block(118, 121, 2, 5, SCENE_COLORS.fairway); // rounded near end
  for (let y = 113; y < 120; y++) {
    const left = 152 + (120 - y) * 2; // each row back is a little narrower
    const color = y % 2 === 0 ? SCENE_COLORS.fairway : SCENE_COLORS.fairwayDark;
    block(left, y, 176 - left, 1, color);
  }
}

// A pond, with a few lighter pixels for ripples.
function drawPond(paint, x, y, width) {
  const { block } = paint;
  block(x + 3, y, width - 6, 1, SCENE_COLORS.water);
  block(x, y + 1, width, 3, SCENE_COLORS.water);
  block(x + 3, y + 4, width - 6, 1, SCENE_COLORS.water);
  for (let i = 6; i < width - 6; i += 9) block(x + i, y + 2, 3, 1, SCENE_COLORS.daySkyLow);
}

function drawBunker(paint, x, y) {
  const { block } = paint;
  block(x + 1, y, 8, 1, SCENE_COLORS.sand);
  block(x, y + 1, 10, 1, SCENE_COLORS.sand);
  block(x + 1, y + 2, 8, 1, SCENE_COLORS.sandDark);
}

// The putting green, the lightest grass of all and the farthest thing on
// the hole, with a flag that flaps every few frames.
function drawFlagGreen(paint, frame, x, y) {
  const { block } = paint;
  block(x - 9, y, 18, 1, SCENE_COLORS.puttingGreen);
  block(x - 12, y + 1, 24, 2, SCENE_COLORS.puttingGreen);
  block(x, y - 10, 1, 12, SCENE_COLORS.cloud); // flagstick
  const flap = Math.floor(frame / 20) % 2;
  block(x + 1, y - 10, 4, 2, SCENE_COLORS.flag);
  block(x + 1, y - 8, 2 + flap * 2, 1, SCENE_COLORS.flag);
}

// The ground the player walks on: a strip of grass on top of brown soil.
function drawTurfGround(paint) {
  const { block } = paint;
  block(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y, SCENE_COLORS.soil);
  block(0, GROUND_Y, WIDTH, 4, SCENE_COLORS.turf);
  block(0, GROUND_Y, WIDTH, 1, SCENE_COLORS.turfLight);
  for (let x = 2; x < WIDTH; x += 6) block(x, GROUND_Y + 4, 2, 1, SCENE_COLORS.turf); // grass edge
  for (let x = 5; x < WIDTH; x += 13) {
    block(x, GROUND_Y + 8 + (x % 4) * 2, 2, 1, SCENE_COLORS.soilDark);
  }
}

// A blue ball-shaped tee marker (the back tees) sitting on the grass.
function drawTeeMarker(paint, x) {
  paint.block(x, GROUND_Y - 4, 4, 3, SCENE_COLORS.teeBlue);
  paint.block(x, GROUND_Y - 1, 4, 1, SCENE_COLORS.teeBlueDark);
  paint.block(x + 1, GROUND_Y - 4, 1, 1, SCENE_COLORS.daySkyLow); // shine
}

/*
  A golf stand bag: the bag leans back onto two thin legs, with club
  heads sticking out of the top. x is the bottom of the bag.
*/
function drawStandBag(paint, x) {
  const { block, line } = paint;
  const height = 11; // about chest-high on the player
  const lean = 4; // how far the top of the bag tips back
  const top = GROUND_Y - height;
  const topX = x - lean; // left edge of the bag's top

  // Legs, from high on the bag down to the ground behind it
  line(topX + 1, top + 3, x - 8, GROUND_Y - 1, COLORS.boot);
  line(topX + 2, top + 3, x - 6, GROUND_Y - 1, COLORS.boot);

  // Clubs: short grey shafts with a head on each (driver, iron, wedge)
  block(topX, top - 2, 1, 2, COLORS.cable);
  block(topX + 2, top - 3, 1, 3, COLORS.cable);
  block(topX + 3, top - 2, 1, 2, COLORS.cable);
  block(topX - 1, top - 3, 2, 1, COLORS.boot);
  block(topX + 2, top - 4, 2, 1, COLORS.dustShade);
  block(topX + 3, top - 3, 2, 1, COLORS.dustShade);

  // The bag, one row at a time, tipping further back toward the top
  for (let i = 0; i < height; i++) {
    const left = x - Math.round((i * lean) / height);
    block(left, GROUND_Y - 1 - i, 4, 1, SCENE_COLORS.bag);
    block(left + 3, GROUND_Y - 1 - i, 1, 1, SCENE_COLORS.bagShade);
  }
  block(topX, top, 4, 1, COLORS.boot); // top rim
  block(x - 2, GROUND_Y - 7, 4, 1, SCENE_COLORS.teeBlue); // stripe
  block(x, GROUND_Y - 1, 4, 1, COLORS.boot); // base
}

/*
  The sign at the tee of a hole: a cream board in a wooden frame with a
  little roof. On the left is the hole number and one yardage line per
  tee color; on the right is a small map of the hole.
*/
function drawHoleSign(paint, x) {
  const { block } = paint;
  const top = GROUND_Y - 32;
  const ink = SCENE_COLORS.signGreen;

  block(x - 17, top - 3, 34, 2, SCENE_COLORS.deskDark); // roof
  block(x - 15, top - 1, 30, 1, SCENE_COLORS.deskDark);
  block(x - 12, top + 20, 3, GROUND_Y - top - 20, SCENE_COLORS.deskDark); // posts
  block(x + 9, top + 20, 3, GROUND_Y - top - 20, SCENE_COLORS.deskDark);
  block(x - 15, top, 30, 21, SCENE_COLORS.deskDark); // frame
  block(x - 14, top + 1, 28, 19, SCENE_COLORS.cream);

  // Hole number "1"
  block(x - 10, top + 3, 2, 7, ink);
  block(x - 11, top + 4, 1, 1, ink);
  block(x - 11, top + 9, 4, 1, ink);

  // Yardages: a dot in each tee color, then a line for the number
  ["#111111", SCENE_COLORS.water, COLORS.yellow, SCENE_COLORS.flag].forEach((color, i) => {
    block(x - 12, top + 12 + i * 2, 1, 1, color);
    block(x - 10, top + 12 + i * 2, 6, 1, SCENE_COLORS.deskDark);
  });

  // The hole map, seen from above (up is away from the tee): the
  // fairway runs right from the tee, then bends up to the green.
  block(x, top + 2, 13, 17, ink);
  block(x + 1, top + 3, 11, 15, SCENE_COLORS.rough);
  block(x + 2, top + 14, 2, 2, SCENE_COLORS.puttingGreen); // tee
  block(x + 4, top + 12, 6, 3, SCENE_COLORS.fairway);
  block(x + 8, top + 6, 3, 6, SCENE_COLORS.fairway);
  block(x + 7, top + 3, 5, 3, SCENE_COLORS.puttingGreen); // green
  block(x + 9, top + 3, 1, 1, SCENE_COLORS.flag);
  block(x + 2, top + 8, 4, 2, SCENE_COLORS.water);
  block(x + 5, top + 4, 2, 2, SCENE_COLORS.sand);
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

function drawDuskSky(paint, frame) {
  drawSkyBands(paint, [
    [0, COLORS.sky],
    [64, SCENE_COLORS.duskHigh],
    [90, SCENE_COLORS.duskMid],
    [110, SCENE_COLORS.duskLow],
  ]);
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
  // Orange and white stripes, ending on orange at both sides
  for (let i = 0; i < 22; i += 4) block(x + i, groundY - 11, 2, 4, COLORS.orange);
  for (let i = 2; i < 20; i += 4) block(x + i, groundY - 11, 2, 4, COLORS.dust);
}

/* ---- Work: inside an office building during the day ---------------- */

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

  drawCityWindow(paint, 66, 42, 128, 58);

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

// A big window looking out over the city on a clear day.
function drawCityWindow(paint, x, y, width, height) {
  const { block } = paint;
  block(x - 2, y - 2, width + 4, height + 4, SCENE_COLORS.frame);
  block(x, y, width, height, SCENE_COLORS.windowSky);
  drawCloud(paint, x + 8, y + 4);
  drawCloud(paint, x + 84, y + 10);

  const ground = y + height;

  // A hazy row of plain buildings far in the back
  [[0, 22, 12], [18, 30, 10], [44, 18, 14], [70, 26, 12], [98, 20, 14], [116, 28, 12]]
    .forEach(([bx, tall, wide]) => block(x + bx, ground - tall, wide, tall, SCENE_COLORS.towerFar));

  // Big-city towers in front. Each one is a stack of boxes from the
  // bottom up, written as [left offset, width, height].
  drawSkyscraper(paint, x + 6, ground, [[0, 14, 22], [2, 10, 10], [4, 6, 6], [6, 2, 4]], [[6, 6]]); // setbacks and a spire
  drawSkyscraper(paint, x + 28, ground, [[0, 16, 30], [0, 12, 8], [0, 8, 6]], [[2, 7], [5, 7]]); // stepped, twin antennas
  drawSkyscraper(paint, x + 48, ground, [[0, 10, 20]]);
  drawTaperedTower(paint, x + 60, ground, 38);
  drawSkyscraper(paint, x + 84, ground, [[0, 12, 24], [2, 8, 6]]);
  drawCrown(paint, x + 86, ground - 30); // art deco crown on the tower above
  drawSkyscraper(paint, x + 100, ground, [[0, 14, 16]]);
  drawSkyscraper(paint, x + 114, ground, [[0, 12, 26], [2, 8, 8], [4, 4, 4]], [[5, 5]]);

  // Window frame bars
  for (let bar = 1; bar < 4; bar++) block(x + (width / 4) * bar - 1, y, 2, height, SCENE_COLORS.frame);
}

// A tower made of stacked boxes, with rows of glass windows. "antennas"
// are [x offset, height] lines on the roof of the top box.
function drawSkyscraper(paint, x, ground, boxes, antennas = []) {
  const { block } = paint;
  let top = ground;
  boxes.forEach(([left, wide, tall]) => {
    top -= tall;
    block(x + left, top, wide, tall, SCENE_COLORS.tower);
    for (let wy = top + 2; wy < top + tall - 1; wy += 4) {
      for (let wx = x + left + 2; wx < x + left + wide - 1; wx += 3) {
        block(wx, wy, 1, 2, SCENE_COLORS.towerGlass);
      }
    }
  });
  antennas.forEach(([dx, tall]) => block(x + dx, top - tall, 1, tall, SCENE_COLORS.tower));
}

// A tall tower that gets narrower toward the top, with two antennas.
function drawTaperedTower(paint, x, ground, tall) {
  const { block } = paint;
  for (let row = 0; row < tall; row++) {
    const inset = Math.floor(row / 8); // one pixel narrower each side every 8 rows
    block(x + inset, ground - 1 - row, 16 - inset * 2, 1, SCENE_COLORS.tower);
    if (row % 4 === 2) {
      for (let wx = x + inset + 2; wx < x + 14 - inset; wx += 3) block(wx, ground - 1 - row, 1, 1, SCENE_COLORS.towerGlass);
    }
  }
  block(x + 5, ground - tall - 8, 1, 8, SCENE_COLORS.tower);
  block(x + 10, ground - tall - 8, 1, 8, SCENE_COLORS.tower);
}

// A shiny stepped crown with a spire, like an art deco skyscraper.
function drawCrown(paint, x, y) {
  const { block } = paint;
  block(x, y + 4, 8, 2, SCENE_COLORS.crown);
  block(x + 1, y + 2, 6, 2, SCENE_COLORS.crown);
  block(x + 2, y, 4, 2, SCENE_COLORS.crown);
  block(x + 3, y - 6, 2, 6, SCENE_COLORS.crown);
  block(x + 2, y + 3, 1, 1, SCENE_COLORS.tower); // little arched windows
  block(x + 5, y + 3, 1, 1, SCENE_COLORS.tower);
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
  block(x - 1, GROUND_Y - 21, 14, 21, SCENE_COLORS.frame); // outline
  block(x, GROUND_Y - 20, 12, 20, COLORS.dust); // base
  block(x + 1, GROUND_Y - 16, 3, 2, COLORS.door); // tap
  block(x, GROUND_Y - 2, 12, 2, COLORS.dustShade);
}

function drawClock(paint, x, y) {
  const { block } = paint;
  // Dark rim, then the white face inside it
  block(x + 2, y - 1, 8, 14, SCENE_COLORS.frame);
  block(x - 1, y + 2, 14, 8, SCENE_COLORS.frame);
  block(x, y, 12, 12, SCENE_COLORS.frame);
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
