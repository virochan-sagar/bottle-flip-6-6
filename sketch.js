// Bottle Flip: modern, multi-stage arcade runner.
// Controls: Space / Up / W / click / tap to jump. Press P to pause.

let bottleImage;
let gameState = "ready";
let player;
let worldX = 0;
let score = 0;
let bestScore = 0;
let level = 1;
let levelStartX = 0;
let levelLength = 1900;
let speed = 4.2;
let cameraX = 0;
let platforms = [];
let hazards = [];
let particles = [];
let lastJump = 0;
let levelToast = 0;
let pausedFrom = "playing";

const stages = [
  { name: "STARTER STUDIO", sky: [13, 20, 39], accent: [44, 226, 190], floor: [24, 39, 66], type: "spikes" },
  { name: "NEON DISTRICT", sky: [25, 14, 49], accent: [255, 79, 171], floor: [52, 27, 79], type: "lasers" },
  { name: "SKYLINE RUN", sky: [8, 34, 58], accent: [82, 188, 255], floor: [21, 57, 83], type: "drones" },
  { name: "GLOW GARDEN", sky: [15, 40, 34], accent: [174, 247, 107], floor: [29, 68, 53], type: "bumpers" },
  { name: "FINAL MIX", sky: [43, 19, 29], accent: [255, 173, 79], floor: [71, 34, 42], type: "mixed" }
];

function setup() {
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.elt.setAttribute("aria-label", "Bottle Flip game. Tap or press Space to jump over obstacles.");
  pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
  textFont("system-ui, Segoe UI, sans-serif");
  bestScore = Number(localStorage.getItem("bottleFlipBest") || 0);
  resetGame();
  // Load art after the game starts so a missing image cannot hold p5's
  // preload screen open. The bottle is drawn with vector art until it loads.
  loadImage("bottle1.png", image => { bottleImage = image; }, () => { bottleImage = null; });
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (player) {
    player.y = groundY() - playerSize() / 2;
    player.vy = 0;
    player.grounded = true;
    buildLevel(level);
  }
}

function groundY() { return height * 0.79; }
function playerScreenX() { return Math.min(width * 0.24, 210); }
function playerSize() { return Math.max(32, Math.min(54, height * 0.075)); }

function resetGame() {
  gameState = "ready";
  worldX = 0;
  score = 0;
  level = 1;
  levelStartX = 0;
  cameraX = 0;
  speed = 4.2;
  particles = [];
  player = { y: groundY() - playerSize() / 2, vy: 0, angle: 0, spin: 0, flipFrames: 0, flipStep: 0, grounded: true, coyote: 0, lastAirFlip: -Infinity };
  buildLevel(1);
}

function buildLevel(n) {
  const g = groundY();
  const stageNo = Math.min(n, stages.length);
  levelLength = 1850 + Math.min(n, 8) * 140;
  platforms = [{ x: levelStartX - 100, w: 510, y: g }, { x: levelStartX + 550, w: 420, y: g }, { x: levelStartX + 1080, w: 430, y: g }, { x: levelStartX + 1620, w: 550, y: g }];
  hazards = [];
  const kind = stages[(stageNo - 1) % stages.length].type;
  const patterns = [
    [360, "spike"], [710, "bar"], [900, "spike"], [1220, "drone"], [1440, "spike"], [1740, "bar"]
  ];
  patterns.forEach(([offset, base]) => {
    const type = kind === "mixed" ? ["spike", "bar", "drone", "bumper"][Math.floor(random(4))] :
      kind === "lasers" && base === "bar" ? "laser" : kind === "drones" && base === "drone" ? "drone" : kind === "bumpers" ? "bumper" : base;
    hazards.push({ x: levelStartX + offset + random(-45, 45), type, w: type === "bar" || type === "laser" ? 34 : 42, h: type === "bar" || type === "laser" ? 90 : 48, phase: random(TWO_PI) });
  });
  for (let i = 0; i < 3 + Math.min(n, 5); i++) {
    hazards.push({ x: levelStartX + 520 + i * 225, type: i % 2 ? "spike" : "drone", w: 38, h: 42, phase: random(TWO_PI) });
  }
}

function startGame() {
  if (gameState === "ready" || gameState === "over" || gameState === "won") {
    if (gameState !== "ready") resetGame();
    gameState = "playing";
  }
  if (gameState === "playing") jump();
}

function jump() {
  if (!player) return;
  if (player.grounded || player.coyote > 0) {
    player.vy = -Math.max(9.8, Math.min(13, height * 0.017));
    player.grounded = false;
    player.coyote = 0;
    player.spin = 0.14;
    lastJump = frameCount;
    burst(playerScreenX(), player.y + playerSize() / 2, 8);
  } else {
    airFlip(1);
  }
}

function keyPressed() {
  if ([" ", "ArrowUp", "w", "W"].includes(key) || keyCode === UP_ARROW) {
    if (gameState === "ready" || gameState === "over" || gameState === "won") startGame();
    else if (gameState === "playing") jump();
    return false;
  }
  if ((key === "ArrowLeft" || key === "a" || key === "A") && gameState === "playing" && !player.grounded) {
    airFlip(-1);
    return false;
  }
  if ((key === "ArrowRight" || key === "d" || key === "D") && gameState === "playing" && !player.grounded) {
    airFlip(1);
    return false;
  }
  if (key === "p" || key === "P") {
    if (gameState === "playing") { pausedFrom = gameState; gameState = "paused"; }
    else if (gameState === "paused") gameState = pausedFrom;
  }
}

function airFlip(direction) {
  if (player.grounded) return;
  if (frameCount - player.lastAirFlip <= 9) return;
  player.flipFrames = 18;
  player.flipStep = direction * TWO_PI / 18;
  player.spin = 0;
  player.lastAirFlip = frameCount;
  burst(playerScreenX(), player.y, 5);
}

function mousePressed() {
  if (gameState === "ready" || gameState === "over" || gameState === "won") startGame();
  else if (gameState === "playing") jump();
  else if (gameState === "paused") gameState = "playing";
}

function touchStarted() {
  if (gameState === "ready" || gameState === "over" || gameState === "won") startGame();
  else if (gameState === "playing") jump();
  return false;
}

function draw() {
  const stage = stages[(Math.min(level, stages.length) - 1) % stages.length];
  drawBackdrop(stage);
  if (gameState === "playing") updateGame();
  drawWorld(stage);
  drawHUD(stage);
  if (gameState === "ready") drawOverlay("READY TO FLIP?", "Tap or press SPACE to start", "SPACE / ↑ / W  •  TAP TO JUMP  •  P TO PAUSE");
  if (gameState === "paused") drawOverlay("PAUSED", "Tap or press P to continue", "TAKE A BREATH. THE RUN IS WAITING.");
  if (gameState === "over") drawOverlay("FLIP FAILED", "Tap or press SPACE to try again", "YOUR BEST: " + bestScore + " M");
  if (gameState === "won") drawOverlay("LEVEL COMPLETE", "Tap or press SPACE for the next run", "FINAL SCORE: " + score + " M");
  if (levelToast > 0) { levelToast--; drawToast("LEVEL " + level + "  ·  " + stages[(Math.min(level, stages.length) - 1) % stages.length].name); }
}

function updateGame() {
  const oldWorldX = worldX;
  worldX += speed;
  cameraX = worldX - playerScreenX();
  score = Math.floor(worldX / 10);
  speed = Math.min(7.3, 4.2 + (level - 1) * 0.35 + worldX / 9500);
  player.vy += 0.48;
  player.y += player.vy;
  if (!player.grounded) {
    if (player.flipFrames > 0) {
      player.angle += player.flipStep;
      player.flipFrames--;
    } else {
      player.angle += player.spin;
      player.spin *= 0.985;
    }
  }
  player.coyote = player.grounded ? 7 : Math.max(0, player.coyote - 1);

  const px = playerScreenX() + playerSize() * 0.35;
  let landed = false;
  for (const p of platforms) {
    const left = p.x - cameraX, right = left + p.w;
    if (px + playerSize() * 0.28 > left && px - playerSize() * 0.28 < right && player.vy >= 0 && player.y + playerSize() * 0.37 >= p.y && player.y + playerSize() * 0.37 - player.vy <= p.y + 8) {
      player.y = p.y - playerSize() * 0.37;
      player.vy = 0; player.angle = Math.round(player.angle / TWO_PI) * TWO_PI; player.spin = 0; player.flipFrames = 0; player.grounded = true; landed = true;
      break;
    }
  }
  if (!landed) player.grounded = false;

  for (const h of hazards) {
    const hx = h.x - cameraX;
    if (hx < -100 || hx > width + 100) continue;
    const hy = hazardY(h);
    const dx = Math.abs(px - hx);
    const dy = Math.abs(player.y - hy);
    if (dx < (h.w + playerSize() * 0.5) / 2 && dy < (h.h + playerSize() * 0.45) / 2) { gameOver(); break; }
  }
  if (player.y > height + 80) gameOver();
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life--; });

  if (worldX >= levelStartX + levelLength) {
    level++;
    if (level > 10) { gameState = "won"; bestScore = Math.max(bestScore, score); localStorage.setItem("bottleFlipBest", bestScore); }
    else { levelStartX += levelLength; buildLevel(level); levelToast = 130; }
  }
}

function gameOver() {
  if (gameState !== "playing") return;
  gameState = "over";
  bestScore = Math.max(bestScore, score);
  localStorage.setItem("bottleFlipBest", bestScore);
  burst(playerScreenX(), player.y, 22);
}

function hazardY(h) {
  const g = groundY();
  if (h.type === "drone") return g - 82 + Math.sin(frameCount * 0.055 + h.phase) * 18;
  if (h.type === "bar" || h.type === "laser") return g - h.h / 2 - 3;
  return g - h.h / 2;
}

function drawBackdrop(stage) {
  const c = stage.sky;
  background(c[0], c[1], c[2]);
  noStroke();
  for (let i = 0; i < 34; i++) {
    const x = (i * 137 - cameraX * 0.13) % (width + 100);
    const xx = x < 0 ? x + width + 100 : x;
    fill(255, 255, 255, 55 + 30 * Math.sin(frameCount * 0.025 + i));
    circle(xx, 45 + (i * 71) % Math.max(100, height * 0.48), i % 4 === 0 ? 3 : 1.5);
  }
  fill(stage.accent[0], stage.accent[1], stage.accent[2], 18);
  circle(width * 0.78, height * 0.23, Math.min(width, height) * 0.58);
  drawCity(stage);
}

function drawCity(stage) {
  noStroke();
  const base = height * 0.68;
  for (let i = -1; i < width / 90 + 3; i++) {
    const bx = i * 90 - (cameraX * 0.23 % 90);
    const bh = 55 + ((i * 47 + 9999) % 115);
    fill(255, 255, 255, 9);
    rect(bx, base - bh, 70, bh, 5, 5, 0, 0);
    fill(stage.accent[0], stage.accent[1], stage.accent[2], 48);
    for (let wy = base - bh + 12; wy < base - 8; wy += 17) for (let wx = bx + 10; wx < bx + 62; wx += 18) rect(wx, wy, 4, 5, 1);
  }
}

function drawWorld(stage) {
  const g = groundY();
  noStroke();
  fill(7, 11, 23);
  rect(0, g + 4, width, height - g);
  for (const p of platforms) {
    const x = p.x - cameraX;
    if (x > width || x + p.w < 0) continue;
    fill(stage.floor[0] + 7, stage.floor[1] + 10, stage.floor[2] + 11);
    rect(x, p.y, p.w, height - p.y + 30, 7, 7, 0, 0);
    fill(stage.accent[0], stage.accent[1], stage.accent[2], 170);
    rect(x, p.y, p.w, 4, 3);
  }
  for (const h of hazards) drawHazard(h, stage);
  drawParticles();
  drawBottle();
  drawGoal(stage);
}

function drawHazard(h, stage) {
  const x = h.x - cameraX, y = hazardY(h);
  if (x < -80 || x > width + 80) return;
  push();
  rectMode(CENTER); noStroke();
  if (h.type === "spike") {
    fill(255, 87, 109); triangle(x - 20, y + 20, x, y - 22, x + 20, y + 20); rect(x, y + 19, 40, 8, 3);
    fill(255, 255, 255, 90); triangle(x - 6, y + 8, x, y - 14, x + 5, y + 8);
  } else if (h.type === "bar" || h.type === "laser") {
    if (h.type === "laser") { fill(255, 79, 171, 40); rect(x, y, 20, h.h + 22, 10); fill(255, 100, 190); rect(x, y, 6, h.h, 4); }
    else { fill(255, 188, 82); rect(x, y, 28, h.h, 10); fill(255, 229, 161); circle(x, y - h.h / 2 + 3, 8); }
  } else if (h.type === "drone") {
    fill(90, 192, 255, 55); circle(x, y, 58); fill(82, 188, 255); rect(x, y, 42, 24, 10); fill(230); circle(x, y, 7); fill(82, 188, 255); rect(x - 29, y + 1, 13, 4, 2); rect(x + 29, y + 1, 13, 4, 2);
  } else {
    fill(174, 247, 107, 50); circle(x, y, 56); fill(174, 247, 107); circle(x, y, 34); fill(15, 40, 34); circle(x, y, 13);
    push(); translate(x, y); rotate(frameCount * 0.11); fill(223, 255, 190); for (let i=0;i<4;i++) { ellipse(0, -16, 7, 18); rotate(HALF_PI); } pop();
  }
  pop();
}

function drawBottle() {
  const s = playerSize(), x = playerScreenX(), y = player.y;
  push(); translate(x, y); rotate(player.angle);
  if (bottleImage) { imageMode(CENTER); image(bottleImage, 0, 0, s * 0.66, s * 1.35); }
  else {
    noStroke(); fill(89, 245, 212, 100); rectMode(CENTER); rect(0, 2, s * 0.59, s * 1.08, s * 0.15);
    fill(171, 255, 236); rect(0, 3, s * 0.48, s * 0.95, s * 0.14); rect(0, -s * 0.51, s * 0.22, s * 0.15, 3);
    fill(44, 226, 190); rect(0, 5, s * 0.36, s * 0.29, 4);
  }
  pop();
}

function drawGoal(stage) {
  const x = levelStartX + levelLength - cameraX - 55;
  if (x < -40 || x > width + 60) return;
  stroke(stage.accent[0], stage.accent[1], stage.accent[2]); strokeWeight(3); line(x, groundY(), x, groundY() - 130); noStroke();
  fill(stage.accent[0], stage.accent[1], stage.accent[2]); triangle(x, groundY() - 130, x + 52, groundY() - 112, x, groundY() - 94);
}

function drawHUD(stage) {
  noStroke(); fill(4, 9, 21, 185); rect(18, 18, Math.min(width - 36, 365), 82, 18);
  fill(255); textAlign(LEFT, TOP); textStyle(BOLD); textSize(12); fill(stage.accent[0], stage.accent[1], stage.accent[2]); text("BOTTLE FLIP  /  " + stage.name, 34, 31);
  fill(255); textSize(23); text(score + " m", 34, 50); textStyle(NORMAL); fill(190, 204, 222); textSize(12); text("BEST " + bestScore + " m", 128, 61);
  const barW = Math.min(190, Math.max(80, width * 0.22));
  fill(255, 255, 255, 35); rect(173, 67, barW, 7, 4); fill(stage.accent[0], stage.accent[1], stage.accent[2]); rect(173, 67, barW * constrain((worldX - levelStartX) / levelLength, 0, 1), 7, 4);
  fill(255); textAlign(RIGHT, TOP); textSize(14); text("LEVEL " + Math.min(level, 10) + " / 10", width - 26, 29);
  fill(180, 194, 216); textSize(11); text("AIRBORNE: PRESS / TAP AGAIN TO FLIP  ·  P PAUSE", width - 26, 52);
}

function drawOverlay(title, subtitle, foot) {
  noStroke(); fill(2, 7, 19, 160); rect(0, 0, width, height);
  const w = Math.min(520, width - 38), h = 255, x = (width - w) / 2, y = (height - h) / 2;
  fill(15, 25, 45, 245); rect(x, y, w, h, 24);
  noFill(); stroke(44, 226, 190, 100); strokeWeight(1.5); rect(x, y, w, h, 24); noStroke();
  textAlign(CENTER, CENTER); fill(44, 226, 190); textStyle(BOLD); textSize(12); text("ARCADE  /  " + String(level).padStart(2, "0"), width / 2, y + 38);
  fill(255); textSize(Math.min(34, width * 0.075)); text(title === "LEVEL COMPLETE" && level > 10 ? "ALL LEVELS CLEARED" : title, width / 2, y + 91);
  fill(211, 220, 235); textStyle(NORMAL); textSize(15); text(subtitle, width / 2, y + 137);
  fill(143, 161, 187); textSize(10); text(foot, width / 2, y + 191);
  fill(44, 226, 190); rect(width / 2 - 88, y + 213, 176, 3, 2);
}

function drawToast(label) {
  const w = Math.min(330, width - 30);
  noStroke(); fill(5, 13, 27, 210); rect(width / 2 - w/2, height * 0.2, w, 42, 18);
  fill(255); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(12); text(label, width / 2, height * 0.2 + 21); textStyle(NORMAL);
}

function burst(x, y, count) {
  for (let i = 0; i < count; i++) particles.push({ x, y, vx: random(-3, 3), vy: random(-4, 1), life: random(18, 38), size: random(3, 7) });
}

function drawParticles() {
  noStroke(); fill(44, 226, 190);
  for (const p of particles) { fill(44, 226, 190, map(p.life, 0, 38, 0, 230)); circle(p.x, p.y, p.size); }
}

