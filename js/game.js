/*
  The game
  --------
  The landing page is a tiny platform game drawn on a 256 x 144 canvas.

    Walk:          A / D or the left / right arrows
    Jump:          W, the up arrow or Space
    Enter a pipe:  stand on it and press S, the down arrow or Enter
    Leave a room:  the pipe on the right, or Escape
    Hit the ball:  in About, walk up to it and press S, the down arrow or Enter

  Each pipe leads to a "room" (About, Projects or Work). Every room has a
  few stops, one for each <li> in that section of index.html: a sign or a
  desk with a little arrow over it. Walk up to one and its text shows in
  the dialog box at the top of the game.

  There are two canvases. The back one has the scenery (from scenes.js),
  the front one has the player and pipes. The titles sit between them, so
  the player is always drawn in front of the text.

  If this script doesn't run, the game stays hidden and the page shows
  every section, so the content is never lost.
*/

import { COLORS, DUST, createPainter, mirror } from "./pixels.js";
import { WIDTH, HEIGHT, GROUND_Y, SCENERY } from "./scenes.js";

const STEP = 1000 / 60; // the game updates 60 times a second

// Movement, in canvas pixels per update.
const WALK_SPEED = 1.4;
const JUMP_SPEED = 5.2;
const GRAVITY = 0.3;
const MAX_FALL_SPEED = 6;
const PIPE_SPEED = 0.75; // sliding in and out of pipes
const LOADING_TIME = 900; // milliseconds on the black "Loading" screen

// hint (optional) is shown under the room's name until you walk up to
// something.
// stopsAt (optional) sets the x of each sign or desk; otherwise they are
// spread out evenly.
const ROOMS = {
  about: { name: "About", hint: "", stopsAt: [76] },
  projects: { name: "Projects", hint: "Walk up to the sign" },
  work: { name: "Work", hint: "Walk up to a desk" },
};

// A room's stops are spread evenly across the floor between these two
// points, which keeps them clear of both pipes.
const STOPS_START = 64;
const STOPS_END = 192;
const STOP_REACH = 14; // how close (in pixels) you need to be to read one

// The little arrow that bobs over each stop.
const ARROW = [
  "OYYYYYO",
  ".OYYYO.",
  "..OYO..",
  "...O...",
];

// center is the middle of the pipe, height is how tall it stands.
const LANDING_PIPES = [
  { center: 64, height: 24, target: "about" },
  { center: 128, height: 32, target: "projects" },
  { center: 192, height: 24, target: "work" },
];

// Every room is laid out the same way: you drop out of a pipe in the
// ceiling and leave through the pipe on the right.
const ROOM_PIPES = [
  { center: 40, height: 28, ceiling: true },
  { center: 216, height: 24, target: "landing" },
];

/*
  Golf, in About. Walk up to the ball on the tee and press Enter (S or
  the down arrow) to swing. The ball flies over the pond and drops into
  the hole by the flag. Times are in updates (60 a second).
*/
const BALL = { x: 113, y: GROUND_Y - 3 }; // top left of the ball on the tee
const HOLE = { x: 173, y: 110 }; // where the ball drops in, by the flag
const BALL_REACH = 8; // how close you need to be to swing
const SWING_TIME = 48;
const IMPACT_TIME = 22; // when, in the swing, the club hits the ball
const FLIGHT_TIME = 70;
const CELEBRATE_TIME = 150; // how long "Hole in one!" shows

/*
  The celebration when the ball goes in: confetti pops out of the cup and
  flutters down, and a few rockets rise from the hole and burst into
  sparks. Every piece is a "particle": a pixel with a position, a speed
  and a life (updates left until it disappears).
*/
const PARTY_COLORS = ["#e43b44", "#feae34", "#2ce8f5", "#63c74d", "#ffffff"];
const CONFETTI_COUNT = 40;
const ROCKET_DELAYS = [0, 20, 40]; // updates after the ball drops in
const SPARKS_PER_BURST = 18;

/*
  The club in the golfer's hands, drawn for someone facing right. Each
  pose is a shaft (a line from the grip to the head) and a 2-pixel-wide
  head, in pixels from the top left of the player's sprite. Poses marked
  behind are drawn behind the player, so the club looks like it's over
  the shoulder instead of across the face.
*/
const CLUB = {
  shoulder: { grip: [11, 9], head: [-2, 3], behind: true }, // carried
  address: { grip: [10, 10], head: [12, 15] }, // resting behind the ball
  back: { grip: [9, 8], head: [0, 0], behind: true }, // swung up behind
  through: { grip: [10, 9], head: [14, 2] }, // follow-through
};

/*
  The player, 12 x 16 pixels, facing right. A body (head and shirt) sits
  on one of three leg poses. Everywhere it's a builder in a hard hat; on
  the golf course in About it's a golfer.
*/
const BUILDER_BODY = [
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
const BUILDER_LEGS = {
  standing: [
    "...NNNNNN...",
    "...NN..NN...",
    "...NN..NN...",
    "...bb..bb...",
    "...bbb.bbb..",
  ],
  apart: [
    "...NNNNNN...",
    "..NNN..NNN..",
    ".NN......NN.",
    ".bb......bb.",
    ".bbb.....bbb",
  ],
  together: [
    "...NNNNNN...",
    "....NNNN....",
    "....NNNN....",
    "....bbbb....",
    "....bbbbb...",
  ],
};

// Black cap with the brim to the front, and a red polo.
const GOLFER_BODY = [
  "............",
  "....HHHH....",
  "...HHHHHH...",
  "...HHHHHHHHH",
  "...hkkkek...",
  "...hkkkkkk..",
  "....kkkkk...",
  "...RRMMRR...",
  "..RRRRMRRR..",
  "..kRRRRRRk..",
  "..kRRRRRRk..",
];

// The same legs in gray pants, a black belt and white golf shoes.
const GOLFER_LEGS = {};
for (const [pose, rows] of Object.entries(BUILDER_LEGS)) {
  GOLFER_LEGS[pose] = rows.map((row, i) =>
    (i === 0 ? row.replaceAll("N", "q") : row.replaceAll("N", "p")).replaceAll("b", "w"),
  );
}

// Builds every pose, facing both ways, for one outfit.
function makePoses(body, legs) {
  const right = {
    standing: [...body, ...legs.standing],
    apart: [...body, ...legs.apart],
    together: [...body, ...legs.together],
  };
  const left = {
    standing: mirror(right.standing),
    apart: mirror(right.apart),
    together: mirror(right.together),
  };
  return { right, left };
}

const OUTFITS = {
  builder: makePoses(BUILDER_BODY, BUILDER_LEGS),
  golfer: makePoses(GOLFER_BODY, GOLFER_LEGS),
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
  enter: "down",
};

const game = document.querySelector(".game");
if (game) startGame();

function startGame() {
  const stage = game.querySelector(".game-stage");
  const backCanvas = game.querySelector(".game-canvas");
  const frontCanvas = game.querySelector(".game-front");
  const loadingScreen = game.querySelector(".game-loading");
  const landingText = game.querySelector("[data-scene-text='landing']");
  const roomText = game.querySelector("[data-scene-text='room']");
  const roomName = game.querySelector(".game-room-name");
  const roomHint = game.querySelector(".game-room-hint");
  const dialog = game.querySelector(".game-dialog");
  const status = game.querySelector(".game-status");

  const back = createPainter(backCanvas.getContext("2d"));
  const frontContext = frontCanvas.getContext("2d");
  const front = createPainter(frontContext);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const player = {
    x: 20,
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
  let stops = []; // { x, item }: where each stop is, and its <li>
  let nearStop = null; // the stop the player is standing at, if any
  let state = "play"; // "play", "swinging", "entering", "loading" or "arriving"
  let activePipe = null; // the pipe being entered or come out of
  let frame = 0;
  let jumpBuffer = 0;
  let coyoteTime = 0;
  let dustTimer = 0;
  // The golf ball: "tee" (waiting), "flying" or "holed". timer counts the
  // updates since the swing started.
  const ball = { state: "tee", timer: 0 };
  let nearBall = false;
  let particles = []; // confetti, rockets and sparks from a hole in one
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

  // One stop per <li> in the room's list, spaced evenly across the floor.
  function findStops(room) {
    const items = [...document.querySelectorAll(`#${room} [data-spots] > li`)];
    const gap = (STOPS_END - STOPS_START) / items.length;
    const fixed = ROOMS[room].stopsAt ?? []; // a room can place its stops by hand
    return items.map((item, i) => ({
      x: fixed[i] ?? Math.round(STOPS_START + gap * (i + 0.5)),
      item,
      complete: item.hasAttribute("data-complete"),
    }));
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
    stops = target === "landing" ? [] : findStops(target);
    landingText.hidden = target !== "landing";
    roomName.textContent = ROOMS[target]?.name ?? "";
    roomHint.textContent = ROOMS[target]?.hint ?? "";
    showStop(null);
    ball.state = "tee";
    nearBall = false;
    particles = [];
    const room = ROOMS[target];
    status.textContent = target === "landing"
      ? "Back at the start. Pick a pipe."
      : `You're in ${room.name}.` + (room.hint ? ` ${room.hint} to read about it.` : "");

    Object.assign(player, { vx: 0, vy: 0, facing: "right", onGround: false, standingOn: null });
    input.down = false;

    // Into a room: drop out of the ceiling pipe.
    // Back to the start: rise out of the pipe you went down.
    activePipe = target === "landing"
      ? pipes.find((pipe) => pipe.target === from)
      : pipes.find((pipe) => pipe.ceiling);

    if (!activePipe) {
      player.x = 20;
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

  // Show a stop's text in the dialog box, or the room's name if there's
  // no stop nearby. The text is copied from the stop's <li>.
  function showStop(stop) {
    nearStop = stop;
    dialog.hidden = !stop;
    dialog.innerHTML = stop ? stop.item.innerHTML : "";
    roomText.hidden = scene === "landing" || Boolean(stop);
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
    if (state === "swinging") updateSwing();
    if (state === "entering") updateEntering();
    if (state === "arriving") updateArriving();
    if (ball.state !== "tee") updateBall();
    if (particles.length > 0) updateParticles();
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

    const middle = player.x + player.width / 2;
    const stop = stops.find((s) => Math.abs(s.x - middle) <= STOP_REACH) ?? null;
    if (stop !== nearStop) showStop(stop);

    // The golfer's club rests just left of the ball when they stand here.
    const addressX = BALL.x - 13;
    const canSwing = scene === "about" && ball.state === "tee" && player.onGround &&
      Math.abs(player.x - addressX) <= BALL_REACH;
    if (canSwing !== nearBall) {
      nearBall = canSwing;
      roomHint.textContent = canSwing ? "Press Enter to swing" : ROOMS[scene].hint;
    }
    if (input.down && canSwing) {
      Object.assign(player, { x: addressX, vx: 0, facing: "right" });
      ball.state = "flying";
      ball.timer = 0;
      nearBall = false;
      roomHint.textContent = "Fore!";
      state = "swinging";
    }

    if (input.down && player.standingOn?.target) enterPipe(player.standingOn);
  }

  // The swing holds the player still; play carries on once it's done.
  function updateSwing() {
    if (ball.timer >= SWING_TIME) state = "play";
  }

  // The ball leaves the tee at impact, flies for FLIGHT_TIME and drops
  // in the hole. After a short celebration a new ball is on the tee.
  function updateBall() {
    ball.timer++;
    const holedAt = reduceMotion ? IMPACT_TIME : IMPACT_TIME + FLIGHT_TIME;
    if (ball.state === "flying" && ball.timer >= holedAt) {
      ball.state = "holed";
      roomHint.textContent = "Hole in one!";
      status.textContent = "Hole in one!";
      if (!reduceMotion) celebrate();
    }
    if (ball.state === "holed" && ball.timer >= holedAt + CELEBRATE_TIME) {
      ball.state = "tee";
      roomHint.textContent = ROOMS[scene].hint;
    }
  }

  // A random number between min and max.
  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function randomColor() {
    return PARTY_COLORS[Math.floor(Math.random() * PARTY_COLORS.length)];
  }

  function celebrate() {
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      particles.push({
        kind: "confetti",
        x: HOLE.x,
        y: HOLE.y,
        vx: random(-1, 1),
        vy: random(-3, -1.5),
        life: random(90, 140),
        color: randomColor(),
      });
    }
    for (const delay of ROCKET_DELAYS) {
      particles.push({
        kind: "rocket",
        x: HOLE.x,
        y: HOLE.y,
        vx: random(-0.4, 0.4),
        vy: random(-3.2, -2.6),
        wait: delay, // updates before it launches
        life: Infinity, // it bursts at the top instead
        color: randomColor(),
      });
    }
  }

  // A rocket bursts into a ring of sparks of its own color.
  function burst(rocket) {
    for (let i = 0; i < SPARKS_PER_BURST; i++) {
      const angle = (i / SPARKS_PER_BURST) * Math.PI * 2;
      const speed = random(0.8, 1.2);
      particles.push({
        kind: "spark",
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: random(35, 50),
        color: rocket.color,
      });
    }
  }

  function updateParticles() {
    for (const p of particles) {
      if (p.wait > 0) {
        p.wait--;
        continue;
      }
      if (p.kind === "confetti") {
        // Slows to a gentle fall and sways side to side.
        p.vy = Math.min(p.vy + 0.08, 0.5);
        p.vx *= 0.96;
        p.x += p.vx + Math.sin((frame + p.life) / 6) * 0.3;
      } else if (p.kind === "rocket") {
        p.vy += 0.05;
        if (p.vy >= 0) {
          burst(p);
          p.life = 0;
        }
        p.x += p.vx;
      } else {
        // Sparks spread out, slow down and drift a little toward the ground.
        p.vx *= 0.95;
        p.vy = p.vy * 0.95 + 0.02;
        p.x += p.vx;
      }
      p.y += p.vy;
      p.life--;
    }
    particles = particles.filter((p) => p.life > 0 && p.y < GROUND_Y);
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
    frontContext.clearRect(0, 0, WIDTH, HEIGHT);
    if (state === "loading") {
      back.block(0, 0, WIDTH, HEIGHT, "#000");
      return;
    }
    SCENERY[scene](back, frame, stops);
    drawArrows();
    if (scene === "about") drawBall();
    drawParticles();
    drawPlayer();
    // Pipes go on top, so the player is hidden while inside one.
    pipes.forEach(drawPipe);
    if (dustTimer > 0) front.sprite(DUST[dustTimer > 6 ? 1 : 0], dustX - 6, dustY - 8);
  }

  // An arrow over every stop except the one being read. It bobs up and
  // down by one pixel, unless the visitor prefers less motion.
  function drawArrows() {
    const bob = reduceMotion ? 0 : Math.floor(frame / 24) % 2;
    for (const stop of stops) {
      if (stop !== nearStop) front.sprite(ARROW, stop.x - 3, GROUND_Y - 40 + bob);
    }
  }

  function drawPlayer() {
    const outfit = scene === "about" ? OUTFITS.golfer : OUTFITS.builder;
    const poses = player.facing === "left" ? outfit.left : outfit.right;
    let pose = poses.standing;
    if (state === "play" && !player.onGround) pose = poses.apart;
    else if (player.vx !== 0) pose = Math.floor(player.walked / 6) % 2 ? poses.apart : poses.together;
    // The sprite is 12 wide and the player's body is 10, so shift by 1.
    const spriteX = Math.round(player.x) - 1;
    const spriteY = Math.round(player.y);
    const club = scene === "about" ? pickClub() : null;
    if (club?.behind) drawClub(club, spriteX, spriteY);
    front.sprite(pose, spriteX, spriteY);
    if (club && !club.behind) drawClub(club, spriteX, spriteY);
  }

  // Carried over the shoulder, and lined up behind the ball when close.
  function pickClub() {
    if (state !== "swinging") return nearBall ? CLUB.address : CLUB.shoulder;
    if (ball.timer < IMPACT_TIME - 4) return CLUB.back;
    if (ball.timer > IMPACT_TIME + 4) return CLUB.through;
    return CLUB.address;
  }

  function drawClub(club, spriteX, spriteY) {
    // Facing left, flip each x across the 12-pixel-wide sprite.
    const flip = (x) => (player.facing === "left" ? 11 - x : x);
    const [gripX, gripY] = club.grip;
    const [headX, headY] = club.head;
    front.line(spriteX + flip(gripX), spriteY + gripY, spriteX + flip(headX), spriteY + headY, COLORS.boot);
    const headLeft = player.facing === "left" ? flip(headX) - 1 : headX;
    front.block(spriteX + headLeft, spriteY + headY, 2, 1, COLORS.dustShade);
  }

  // The ball sits on the tee until it's hit. In flight it moves along an
  // arc toward the hole and shrinks as it goes farther away.
  function drawBall() {
    const white = "#ffffff";
    const flying = ball.state === "flying" && ball.timer >= IMPACT_TIME && !reduceMotion;
    if (ball.state === "tee" || (ball.state === "flying" && !flying)) {
      front.block(BALL.x, BALL.y, 2, 2, white);
      return;
    }
    if (!flying) return; // in the hole
    const t = (ball.timer - IMPACT_TIME) / FLIGHT_TIME; // 0 at the tee, 1 at the hole
    const x = BALL.x + (HOLE.x - BALL.x) * t;
    const y = BALL.y + (HOLE.y - BALL.y) * t - 44 * 4 * t * (1 - t); // 44 pixels high at the top
    const size = t < 0.4 ? 2 : 1;
    front.block(Math.round(x), Math.round(y), size, size, white);
  }

  function drawParticles() {
    for (const p of particles) {
      if (p.wait > 0) continue;
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      if (p.kind === "confetti") {
        // Flips between wide and tall, so it looks like it's tumbling.
        const wide = Math.floor((frame + p.life) / 8) % 2 === 0;
        front.block(x, y, wide ? 2 : 1, wide ? 1 : 2, p.color);
      } else if (p.kind === "rocket") {
        front.block(x, y, 1, 2, p.color);
      } else if (p.life > 10 || frame % 2 === 0) {
        front.block(x, y, 1, 1, p.color); // sparks twinkle out at the end
      }
    }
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
    const { block } = front;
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

  function handleKey(event, pressed) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (pressed && event.key === "Escape" && scene !== "landing") {
      travelTo("landing");
      return;
    }

    const action = KEYS[event.key.toLowerCase()];
    if (!action) return;
    // Space and Enter still click a focused link or button, and keys scroll
    // the page as normal once the game is scrolled out of view.
    const clicksFocused = event.key === " " || event.key === "Enter";
    if (pressed && clicksFocused && event.target.closest?.("a, button, summary")) return;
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
  window.addEventListener("popstate", () => warpTo(sceneFromUrl()));

  /* ---- Start ------------------------------------------------------ */

  document.body.classList.add("game-on");
  game.hidden = false;
  arrive(sceneFromUrl(), null);
}
