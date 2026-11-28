/*
  Under-construction scene
  ------------------------
  Draws a little pixel-art construction site on every
  <canvas class="wip-scene"> on the page.

  The canvas is only 128 x 72 pixels. CSS stretches it to full width with
  "image-rendering: pixelated", so every pixel becomes a chunky block,
  like an old arcade game.
*/

import { COLORS, DUST, createPainter, drawCrane } from "./pixels.js";

const WIDTH = 128;
const HEIGHT = 72;
const FPS = 8; // a low frame rate on purpose: arcade games moved in steps

const STARS = [
  [8, 30], [26, 24], [84, 2], [70, 9], [93, 4], [104, 15], [118, 7], [124, 20],
];

function startScene(canvas) {
  const ctx = canvas.getContext("2d");
  let frame = 0;
  let running = false;
  let lastTime = 0;

  const paint = createPainter(ctx);
  const { block, sprite, line } = paint;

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
  function drawRollingCrane(phase, flip) {
    drawCrane(paint, {
      x: 3 + Math.round(1.5 * Math.sin(frame * 0.12 + phase)),
      cabY: 46,
      angle: 43 + 3 * Math.sin(frame * 0.25 + phase),
      swing: Math.round(1.5 * Math.sin(frame * 0.6 + phase)),
      wheelFrame: frame % 2,
      flip,
    });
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
    drawRollingCrane(0, false);
    drawRollingCrane(2, true);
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
