/*
  Under-construction scene
  ------------------------
  Draws a little pixel-art construction site on every
  <canvas class="wip-scene"> on the page.

  The canvas is only 128 x 72 pixels. CSS stretches it to full width with
  "image-rendering: pixelated", so every pixel becomes a chunky block,
  like an old arcade game.
*/

const WIDTH = 128;
const HEIGHT = 72;
const FPS = 8; // a low frame rate on purpose: arcade games moved in steps

const COLORS = {
  sky: "#0b0b14",
  star: "#e8ece9",
  ground: "#3a3d46",
  groundLight: "#565a66",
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
};

/*
  Sprites: small pictures typed out as text.
  Each character is one pixel. A dot (.) is see-through.
*/
const PALETTE = {
  Y: COLORS.yellow,
  L: COLORS.yellowLight,
  O: COLORS.orange,
  B: COLORS.window,
  G: COLORS.glint,
  D: COLORS.trackDark,
  C: COLORS.cable,
  w: COLORS.dust,
  s: COLORS.dustShade,
};

const CAB = [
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
const WHEEL = [
  [".YY.", "YDYY", "YYDY", ".YY."],
  [".YY.", "YYDY", "YDYY", ".YY."],
];

const HOOK = [
  ".YYY.",
  "YLYYY",
  "YYYYY",
  ".YYY.",
  "..C..",
  "..C.C",
  "...C.",
];

// Two frames: a small puff and a big puff.
const DUST = [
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

const STARS = [
  [8, 30], [26, 24], [84, 2], [70, 9], [93, 4], [104, 15], [118, 7], [124, 20],
];

function startScene(canvas) {
  const ctx = canvas.getContext("2d");
  let frame = 0;
  let running = false;
  let lastTime = 0;

  // Fill a rectangle of pixels. With flip on, it's mirrored left-to-right,
  // which is how the right-hand crane is drawn from the left one.
  function block(x, y, w, h, color, flip = false) {
    if (flip) x = WIDTH - x - w;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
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

  function drawBackground() {
    block(0, 0, WIDTH, HEIGHT, COLORS.sky);
    STARS.forEach(([x, y], i) => {
      if ((frame + i * 5) % 14 < 11) block(x, y, 1, 1, COLORS.star);
    });
    block(0, 64, WIDTH, 8, COLORS.ground);
    block(0, 64, WIDTH, 1, COLORS.groundLight);
  }

  function drawBuilding() {
    // Walls
    block(46, 36, 36, 28, COLORS.wall);
    block(46, 36, 36, 1, COLORS.wallLight);
    block(46, 36, 1, 28, COLORS.wallLight);
    block(81, 36, 1, 28, COLORS.wallDark);

    // Windows, each with a little glint
    const windows = [
      [49, 40], [55, 40], [62, 40], [71, 40], [77, 40],
      [49, 52], [55, 52], [71, 52], [77, 52],
    ];
    windows.forEach(([x, y]) => {
      block(x, y, 4, 5, COLORS.window);
      block(x + 1, y + 1, 1, 1, COLORS.glint);
      block(x + 2, y + 2, 1, 1, COLORS.glint);
    });

    // Name plate and front door
    block(58, 47, 12, 3, COLORS.wallDark);
    block(60, 52, 8, 12, COLORS.wallDark);
    block(61, 53, 6, 11, COLORS.door);
    block(64, 53, 1, 11, COLORS.glint);

    // Steel girders for the floor being built
    block(46, 26, 2, 10, COLORS.orange);
    block(63, 26, 2, 10, COLORS.orange);
    block(80, 26, 2, 10, COLORS.orange);
    block(46, 26, 36, 2, COLORS.orange);
    line(48, 28, 62, 35, COLORS.orangeDark);
    line(62, 28, 48, 35, COLORS.orangeDark);
    line(65, 28, 79, 35, COLORS.orangeDark);
    line(79, 28, 65, 35, COLORS.orangeDark);
  }

  // "phase" offsets the timing so the two cranes don't move in sync.
  function drawCrane(phase, flip) {
    const roll = Math.round(1.5 * Math.sin(frame * 0.12 + phase));
    const x = 3 + roll;

    // Boom: a thick yellow line with an orange edge, which gives the
    // stair-step look of old arcade graphics as it moves.
    const angle = ((43 + 3 * Math.sin(frame * 0.25 + phase)) * Math.PI) / 180;
    const pivotX = x + 12;
    const pivotY = 46;
    const points = [];
    for (let i = 0; i <= 40; i++) {
      points.push([
        Math.round(pivotX + Math.cos(angle) * i),
        Math.round(pivotY - Math.sin(angle) * i),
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

    // Cable and swinging hook
    const swing = Math.round(1.5 * Math.sin(frame * 0.6 + phase));
    const hookX = tipX + swing;
    const hookY = tipY + 9;
    line(tipX, tipY + 1, hookX, hookY - 1, COLORS.cable, flip);
    sprite(HOOK, hookX - 2, hookY, flip);

    // Cab
    sprite(CAB, x, 46, flip);

    // Track with turning wheels
    block(x + 1, 57, 22, 7, COLORS.track, flip);
    block(x, 58, 24, 5, COLORS.track, flip);
    for (let i = 0; i < 4; i++) {
      sprite(WHEEL[frame % 2], x + 2 + i * 5, 59, flip);
    }
  }

  function drawDust() {
    const puff = (offset) => DUST[Math.floor(frame / 3 + offset) % 2];
    sprite(puff(0), 29, 56);
    sprite(puff(1), 29, 56, true);
    sprite(puff(0.5), 58, 18);
  }

  function draw() {
    drawBackground();
    drawBuilding();
    drawCrane(0, false);
    drawCrane(2, true);
    drawDust();
  }

  function tick(time) {
    if (!running) return;
    if (time - lastTime >= 1000 / FPS) {
      lastTime = time;
      frame++;
      draw();
    }
    requestAnimationFrame(tick);
  }

  draw();

  // Visitors who ask for less motion get a still picture.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Only animate while the scene is on screen, to save battery.
  const observer = new IntersectionObserver(([entry]) => {
    const wasRunning = running;
    running = entry.isIntersecting;
    if (running && !wasRunning) requestAnimationFrame(tick);
  });
  observer.observe(canvas);
}

document.querySelectorAll("canvas.wip-scene").forEach(startScene);
