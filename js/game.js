/*
  The game
  --------
  The landing page is a tiny platform game drawn on a 256 x 144 canvas.

    Walk:          A / D or the left / right arrows
    Jump:          W, the up arrow or Space
    Enter a pipe:  stand on it and press S or the down arrow
    Leave a room:  the Exit pipe, or Escape

  Each pipe leads to a "room" for one section of the page (About, Projects
  or Work). The real content is still plain HTML in index.html. The game
  only decides which section is visible, by setting data-scene on <body>.

  Pressing "Skip the game" or "Plain version" turns the game off and shows
  the normal one-page site.
*/

import { COLORS, DUST, createPainter, drawCrane, mirror } from "./pixels.js";

const WIDTH = 256;
const HEIGHT = 144;
const GROUND_Y = 128; // the top of the ground
const STEP = 1000 / 60; // the game updates 60 times a second

// Movement, in canvas pixels per update.
const WALK_SPEED = 1.4;
const JUMP_SPEED = 5.2;
const GRAVITY = 0.3;
const MAX_FALL_SPEED = 6;
const PIPE_SPEED = 0.75; // sliding in and out of pipes
const LOADING_TIME = 900; // milliseconds on the black "Loading" screen

const ROOMS = { about: "About", projects: "Projects", work: "Work" };

// center is the middle of the pipe, height is how tall it stands.
const LANDING_PIPES = [
  { center: 64, height: 24, target: "about" },
  { center: 128, height: 32, target: "projects" },
  { center: 192, height: 24, target: "work" },
];

// Every room is laid out the same way: you drop out of a pipe in the
// ceiling and leave through the Exit pipe on the right.
const ROOM_PIPES = [
  { center: 40, height: 28, ceiling: true },
  { center: 216, height: 24, target: "landing" },
];

const STARS = [
  [6, 40], [22, 58], [44, 6], [58, 44], [92, 52], [150, 48], [170, 6],
  [196, 44], [214, 60], [236, 8], [248, 36], [120, 58],
];

/* The player: a builder in a hard hat, 12 x 16 pixels, facing right. */
const BODY = [
  "....LLLL....",
  "...LYYYYY...",
  "..YYYYYYYY..",
  ".YYYYYYYYYYY",
  "...hkkkek...",
  "...hkkkkkk..",
  "....kkkkk...",
  "...OONNOO...",
  "..OOONNOOO..",
  "..kOONNOOk..",
  "..kONNNNOk..",
];
const LEGS_STANDING = [
  "...NNNNNN...",
  "...NN..NN...",
  "...NN..NN...",
  "...bb..bb...",
  "...bbb.bbb..",
];
const LEGS_APART = [
  "...NNNNNN...",
  "..NNN..NNN..",
  ".NN......NN.",
  ".bb......bb.",
  ".bbb.....bbb",
];
const LEGS_TOGETHER = [
  "...NNNNNN...",
  "....NNNN....",
  "....NNNN....",
  "....bbbb....",
  "....bbbbb...",
];
const POSES_RIGHT = {
  standing: [...BODY, ...LEGS_STANDING],
  apart: [...BODY, ...LEGS_APART],
  together: [...BODY, ...LEGS_TOGETHER],
};
const POSES_LEFT = {
  standing: mirror(POSES_RIGHT.standing),
  apart: mirror(POSES_RIGHT.apart),
  together: mirror(POSES_RIGHT.together),
};

// Keyboard keys and the action each one does.
const KEYS = {
  a: "left",
  arrowleft: "left",
  d: "right",
  arrowright: "right",
  w: "jump",
  arrowup: "jump",
  " ": "jump",
  s: "down",
  arrowdown: "down",
};

const game = document.querySelector(".game");
if (game) startGame();

function startGame() {
  const stage = game.querySelector(".game-stage");
  const canvas = game.querySelector(".game-canvas");
  const loadingScreen = game.querySelector(".game-loading");
  const landingText = game.querySelector("[data-scene-text='landing']");
  const roomText = game.querySelector("[data-scene-text='room']");
  const roomName = game.querySelector(".game-room-name");
  const status = game.querySelector(".game-status");
  const modeToggle = document.querySelector(".mode-toggle");
  const skipLink = document.querySelector(".skip-link");

  const paint = createPainter(canvas.getContext("2d"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const player = {
    x: 34,
    y: GROUND_Y - 16,
    width: 10,
    height: 16,
    vx: 0,
    vy: 0,
    onGround: true,
    standingOn: null, // the pipe under the player's feet, if any
    facing: "right",
    walked: 0, // distance walked, used to pick the walking pose
  };
  const input = { left: false, right: false, jump: false, down: false };

  let scene = "landing";
  let pipes = [];
  let state = "play"; // "play", "entering", "loading" or "arriving"
  let activePipe = null; // the pipe being entered or come out of
  let frame = 0;
  let jumpBuffer = 0;
  let coyoteTime = 0;
  let dustTimer = 0;
  let dustX = 0;
  let dustY = 0;
  let warpCount = 0;
  let loopId = 0;
  let stageVisible = false;

  /* ---- Scenes ----------------------------------------------------- */

  // Turns a pipe description into a solid box the player can stand on.
  function buildPipe(pipe) {
    const width = 28;
    return {
      ...pipe,
      x: pipe.center - width / 2,
      y: pipe.ceiling ? 0 : GROUND_Y - pipe.height,
      width,
      height: pipe.height,
    };
  }

  function sceneFromUrl() {
    const name = location.hash.slice(1);
    return ROOMS[name] ? name : "landing";
  }

  // Go somewhere new and add it to the browser history, so the back
  // button works and each room has its own link (e.g. /#projects).
  function travelTo(target) {
    const url = target === "landing" ? location.pathname + location.search : `#${target}`;
    history.pushState(null, "", url);
    warpTo(target);
  }

  // Black "Loading" screen, then arrive in the new scene.
  function warpTo(target) {
    if (target === scene && state !== "entering") return;
    const from = scene;
    const ticket = ++warpCount;
    state = "loading";
    loadingScreen.hidden = false;
    setTimeout(() => {
      // If another warp started in the meantime, let that one win.
      if (ticket !== warpCount) return;
      loadingScreen.hidden = true;
      arrive(target, from);
    }, reduceMotion ? 300 : LOADING_TIME);
  }

  function arrive(target, from) {
    scene = target;
    document.body.dataset.scene = target;
    pipes = (target === "landing" ? LANDING_PIPES : ROOM_PIPES).map(buildPipe);
    landingText.hidden = target !== "landing";
    roomText.hidden = target === "landing";
    roomName.textContent = ROOMS[target] ?? "";
    status.textContent = target === "landing"
      ? "Back at the start. Pick a pipe."
      : `You're in ${ROOMS[target]}. The content is below the game.`;

    Object.assign(player, { vx: 0, vy: 0, facing: "right", onGround: false, standingOn: null });
    input.down = false;

    // Into a room: drop out of the ceiling pipe.
    // Back to the start: rise out of the pipe you went down.
    activePipe = target === "landing"
      ? pipes.find((pipe) => pipe.target === from)
      : pipes.find((pipe) => pipe.ceiling);

    if (!activePipe) {
      player.x = 34; // just right of the parked crane
      player.y = GROUND_Y - player.height;
      state = "play";
      return;
    }

    player.x = activePipe.center - player.width / 2;
    if (reduceMotion) {
      player.y = activePipe.ceiling ? GROUND_Y - player.height : activePipe.y - player.height;
      state = "play";
      return;
    }
    // Start hidden inside the pipe.
    player.y = activePipe.ceiling ? activePipe.height - player.height : activePipe.y;
    state = "arriving";
  }

  function enterPipe(pipe) {
    activePipe = pipe;
    player.x = pipe.center - player.width / 2;
    player.vx = 0;
    player.vy = 0;
    if (reduceMotion) travelTo(pipe.target);
    else state = "entering";
  }

  /* ---- Updating (60 times a second) ------------------------------- */

  function update() {
    frame++;
    if (dustTimer > 0) dustTimer--;
    if (state === "play") updatePlay();
    if (state === "entering") updateEntering();
    if (state === "arriving") updateArriving();
  }

  function updatePlay() {
    const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    player.vx = direction * WALK_SPEED;
    if (direction > 0) player.facing = "right";
    if (direction < 0) player.facing = "left";

    // Two forgiving tricks from platform games: a jump pressed just before
    // landing still counts (jumpBuffer), and so does one pressed just after
    // walking off an edge (coyoteTime).
    coyoteTime = player.onGround ? 6 : Math.max(0, coyoteTime - 1);
    if (jumpBuffer > 0) jumpBuffer--;
    if (jumpBuffer > 0 && coyoteTime > 0) {
      player.vy = -JUMP_SPEED;
      jumpBuffer = 0;
      coyoteTime = 0;
    }
    // Letting go of jump early gives a smaller hop.
    if (!input.jump && player.vy < -2) player.vy = -2;

    const wasFalling = player.vy;
    player.vy = Math.min(player.vy + GRAVITY, MAX_FALL_SPEED);
    moveSideways();
    moveUpAndDown();

    if (player.onGround) {
      player.walked += Math.abs(player.vx);
      // A big landing kicks up a puff of dust.
      if (wasFalling > 4) {
        dustTimer = 12;
        dustX = player.x + player.width / 2;
        // The player's feet: the ground or the top of a pipe.
        dustY = player.y + player.height;
      }
    }

    if (input.down && player.standingOn?.target) enterPipe(player.standingOn);
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function moveSideways() {
    player.x = Math.min(Math.max(player.x + player.vx, 0), WIDTH - player.width);
    for (const pipe of pipes) {
      if (!overlaps(player, pipe)) continue;
      player.x = player.vx > 0 ? pipe.x - player.width : pipe.x + pipe.width;
    }
  }

  function moveUpAndDown() {
    player.y += player.vy;
    player.onGround = false;
    player.standingOn = null;
    for (const pipe of pipes) {
      if (!overlaps(player, pipe)) continue;
      if (player.vy > 0) {
        player.y = pipe.y - player.height; // landed on top of the pipe
        player.onGround = true;
        player.standingOn = pipe;
      } else {
        player.y = pipe.y + pipe.height; // bumped a head on it
      }
      player.vy = 0;
    }
    if (player.y + player.height >= GROUND_Y) {
      player.y = GROUND_Y - player.height;
      player.vy = 0;
      player.onGround = true;
    }
  }

  function updateEntering() {
    player.y += PIPE_SPEED;
    if (player.y >= activePipe.y) travelTo(activePipe.target); // fully inside
  }

  function updateArriving() {
    if (activePipe.ceiling) {
      // Fall out of the ceiling pipe; normal play takes over once clear.
      player.vy = Math.min(player.vy + GRAVITY, MAX_FALL_SPEED);
      player.y += player.vy;
      if (player.y >= activePipe.height) state = "play";
    } else {
      // Rise out of a pipe and stand on top of it.
      player.y -= PIPE_SPEED;
      if (player.y <= activePipe.y - player.height) {
        player.y = activePipe.y - player.height;
        state = "play";
      }
    }
  }

  /* ---- Drawing ---------------------------------------------------- */

  function draw() {
    if (state === "loading") {
      paint.block(0, 0, WIDTH, HEIGHT, "#000");
      return;
    }
    if (scene === "landing") drawLanding();
    else drawRoom();
    drawPlayer();
    // Pipes go on top, so the player is hidden while inside one.
    pipes.forEach(drawPipe);
    if (dustTimer > 0) paint.sprite(DUST[dustTimer > 6 ? 1 : 0], dustX - 6, dustY - 8);
  }

  function drawGround() {
    const { block } = paint;
    block(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y, COLORS.ground);
    block(0, GROUND_Y, WIDTH, 1, COLORS.groundLight);
    block(0, GROUND_Y + 8, WIDTH, 1, COLORS.groundDark);
    for (let x = 0; x < WIDTH; x += 16) {
      block(x, GROUND_Y + 1, 1, 7, COLORS.groundDark);
      block(x + 8, GROUND_Y + 9, 1, 7, COLORS.groundDark);
    }
  }

  function drawLanding() {
    paint.block(0, 0, WIDTH, HEIGHT, COLORS.sky);
    STARS.forEach(([x, y], i) => {
      if ((Math.floor(frame / 8) + i * 5) % 14 < 11) paint.block(x, y, 1, 1, COLORS.star);
    });
    // The crane from the construction scene, parked at the side.
    drawCrane(paint, {
      x: 4,
      cabY: GROUND_Y - 18,
      angle: 68,
      boomLength: 46,
      swing: Math.round(1.5 * Math.sin(frame * 0.05)),
    });
    drawGround();
  }

  // Rooms are underground: a dark brick wall.
  function drawRoom() {
    paint.block(0, 0, WIDTH, HEIGHT, COLORS.mortar);
    for (let row = 0; row * 8 < GROUND_Y; row++) {
      const offset = row % 2 === 0 ? 0 : 8;
      for (let x = -offset; x < WIDTH; x += 16) {
        paint.block(x, row * 8, 15, 7, COLORS.brick);
      }
    }
    drawGround();
  }

  function drawPlayer() {
    const poses = player.facing === "left" ? POSES_LEFT : POSES_RIGHT;
    let pose = poses.standing;
    if (state === "play" && !player.onGround) pose = poses.apart;
    else if (player.vx !== 0) pose = Math.floor(player.walked / 6) % 2 ? poses.apart : poses.together;
    // The sprite is 12 wide and the player's body is 10, so shift by 1.
    paint.sprite(pose, Math.round(player.x) - 1, Math.round(player.y));
  }

  // A green pipe: a 24-wide body with a 28-wide lip at the open end.
  function drawPipe(pipe) {
    const lipHeight = 8;
    const bodyHeight = pipe.height - lipHeight;
    const lipY = pipe.ceiling ? pipe.y + bodyHeight : pipe.y;
    const bodyY = pipe.ceiling ? pipe.y : pipe.y + lipHeight;
    drawPipePiece(pipe.center - 12, bodyY, 24, bodyHeight);
    drawPipePiece(pipe.center - 14, lipY, 28, lipHeight);
  }

  function drawPipePiece(x, y, width, height) {
    const { block } = paint;
    block(x, y, width, height, COLORS.pipeEdge); // outline
    block(x + 1, y + 1, width - 2, height - 2, COLORS.pipe);
    block(x + 3, y + 1, 3, height - 2, COLORS.pipeLight); // shine
    block(x + width - 5, y + 1, 4, height - 2, COLORS.pipeDark); // shadow
  }

  /* ---- The game loop ---------------------------------------------- */

  // Updates run at a steady 60 a second, however fast the screen refreshes.
  let lastTime = 0;
  let leftover = 0;
  function loop(time) {
    leftover = Math.min(leftover + (time - lastTime), 250);
    lastTime = time;
    while (leftover >= STEP) {
      update();
      leftover -= STEP;
    }
    draw();
    loopId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (loopId) return;
    lastTime = performance.now();
    loopId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    cancelAnimationFrame(loopId);
    loopId = 0;
  }

  // Only run while the game is on screen, to save battery.
  new IntersectionObserver(([entry]) => {
    stageVisible = entry.isIntersecting;
    if (stageVisible) startLoop();
    else stopLoop();
  }).observe(stage);

  /* ---- Controls --------------------------------------------------- */

  function isPlaying() {
    return document.body.classList.contains("game-on");
  }

  function handleKey(event, pressed) {
    if (!isPlaying() || event.ctrlKey || event.metaKey || event.altKey) return;

    if (pressed && event.key === "Escape" && scene !== "landing") {
      travelTo("landing");
      return;
    }

    const action = KEYS[event.key.toLowerCase()];
    if (!action) return;
    // Space still clicks a focused link or button, and keys scroll the
    // page as normal once the game is scrolled out of view.
    if (pressed && event.key === " " && event.target.closest?.("a, button, summary")) return;
    if (pressed && !stageVisible) return;

    press(action, pressed);
    event.preventDefault();
  }

  function press(action, pressed) {
    if (pressed && action === "jump" && !input.jump) jumpBuffer = 6;
    input[action] = pressed;
  }

  window.addEventListener("keydown", (event) => handleKey(event, true));
  window.addEventListener("keyup", (event) => handleKey(event, false));
  // Let go of everything if the window loses focus, so no key gets stuck.
  window.addEventListener("blur", () => Object.keys(input).forEach((action) => (input[action] = false)));

  // On-screen buttons for phones and tablets. A finger can slide from one
  // button to the next (e.g. left to right) without lifting.
  game.querySelectorAll("[data-action]").forEach((button) => {
    const action = button.dataset.action;
    const set = (pressed) => {
      press(action, pressed);
      button.toggleAttribute("data-pressed", pressed);
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.releasePointerCapture(event.pointerId);
      set(true);
    });
    button.addEventListener("pointerenter", (event) => {
      if (event.buttons) set(true);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((type) => {
      button.addEventListener(type, () => set(false));
    });
  });

  // The back and forward buttons move between rooms.
  window.addEventListener("popstate", () => {
    if (isPlaying()) warpTo(sceneFromUrl());
  });

  // Nav links to a section warp to that room instead of scrolling.
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    const target = link?.getAttribute("href").slice(1);
    if (!isPlaying() || !ROOMS[target]) return;
    event.preventDefault();
    if (target !== scene) travelTo(target);
    stage.scrollIntoView({ block: "nearest" });
  });

  /* ---- Game or plain page ----------------------------------------- */

  function setMode(mode) {
    const playing = mode === "game";
    document.body.classList.toggle("game-on", playing);
    game.hidden = !playing;
    modeToggle.hidden = false;
    modeToggle.textContent = playing ? "Plain version" : "Play the game";
    skipLink.textContent = playing ? "Skip the game" : "Skip to content";
    try {
      localStorage.setItem("mode", mode);
    } catch {
      // Storage can be blocked (e.g. private browsing). The game still works.
    }
    if (playing) arrive(sceneFromUrl(), null);
  }

  modeToggle.addEventListener("click", () => setMode(isPlaying() ? "plain" : "game"));
  skipLink.addEventListener("click", () => {
    if (isPlaying()) setMode("plain");
  });

  let savedMode = "game";
  try {
    savedMode = localStorage.getItem("mode") ?? "game";
  } catch {
    // Storage blocked: default to the game.
  }
  setMode(savedMode);
}
