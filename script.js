const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreText = document.getElementById("score");
const winBox = document.getElementById("winBox");
const againBtn = document.getElementById("againBtn");
const hint = document.getElementById("hint");

const shipImg = new Image();
shipImg.src = "inters-Photoroom.png";

const blueImg = new Image();
blueImg.src = "calloboq.png";

const goal = 180;
const colors = ["#ff5c8a", "#ffd84a", "#5bffb0", "#5bc0ff", "#c58bff"];

let width = 0;
let height = 0;
let score = 0;
let ship = { x: 20, y: 150, size: 130 };
let targetY = 150;
let candies = [];
let enemies = [];
let pops = [];
let bonus = null;
let bonusTimer = 8;
let tripleTime = 0;
let stars = [];
let spawnTimer = 0;
let shootTimer = 0;
let gameWon = false;
let holding = false;
let lastTime = 0;
let keys = {};

function resize() {
  const ratio = window.devicePixelRatio || 1;
  const screenW = canvas.clientWidth;
  const screenH = canvas.clientHeight;
  const scale = Math.min(screenW / 520, screenH / 400);

  canvas.width = screenW * ratio;
  canvas.height = screenH * ratio;
  width = screenW / scale;
  height = screenH / scale;
  ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
  makeStars();
}

function makeStars() {
  stars = [];
  for (let i = 0; i < 70; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 1
    });
  }
}

function restart() {
  score = 0;
  candies = [];
  enemies = [];
  pops = [];
  bonus = null;
  bonusTimer = 8;
  tripleTime = 0;
  spawnTimer = 0.5;
  shootTimer = 0;
  gameWon = false;
  ship.y = height / 2 - ship.size / 2;
  targetY = ship.y;
  scoreText.textContent = score;
  winBox.classList.add("hidden");
}

function throwCandy() {
  if (gameWon || shootTimer > 0) {
    return;
  }
  const color = colors[Math.floor(Math.random() * colors.length)];
  const directions = tripleTime > 0 ? [-90, 0, 90] : [0];

  for (let speedY of directions) {
    candies.push({
      x: ship.x + ship.size - 15,
      y: ship.y + ship.size / 2,
      speedY: speedY,
      color: color,
      angle: 0
    });
  }
  shootTimer = 0.3;
  hint.style.display = "none";
}

function spawnEnemy() {
  const isLast = score === goal - 10;
  const w = isLast ? 150 : 85;
  const h = w * 0.66;
  const y = 50 + Math.random() * (height - h - 80);

  enemies.push({
    x: width + 10,
    y: y,
    startY: y,
    w: w,
    h: h,
    time: 0
  });
}

function updateBonus(dt) {
  tripleTime -= dt;

  if (!bonus) {
    bonusTimer -= dt;
    if (bonusTimer <= 0) {
      bonus = { x: width + 20, y: 60 + Math.random() * (height - 120) };
    }
    return;
  }

  bonus.x -= 110 * dt;
  const dx = bonus.x - (ship.x + ship.size / 2);
  const dy = bonus.y - (ship.y + ship.size / 2);

  if (Math.sqrt(dx * dx + dy * dy) < ship.size / 2) {
    tripleTime = 6;
    bonus = null;
    bonusTimer = 10;
  } else if (bonus.x < -20) {
    bonus = null;
    bonusTimer = 6;
  }
}

function update(dt) {
  for (let star of stars) {
    star.x -= star.size * 40 * dt;
    if (star.x < 0) {
      star.x = width;
      star.y = Math.random() * height;
    }
  }

  for (let pop of pops) {
    pop.y -= 40 * dt;
    pop.life -= dt;
  }
  pops = pops.filter(pop => pop.life > 0);

  if (gameWon) {
    return;
  }

  if (keys["ArrowUp"]) targetY -= 280 * dt;
  if (keys["ArrowDown"]) targetY += 280 * dt;
  targetY = Math.max(0, Math.min(height - ship.size, targetY));
  ship.y += (targetY - ship.y) * Math.min(1, dt * 10);
  ship.x = 10 + (score / goal) * width * 0.15;

  updateBonus(dt);

  shootTimer -= dt;
  if (holding || keys["Space"]) {
    throwCandy();
  }

  const candySpeed = 280 + score * 1.4;
  for (let candy of candies) {
    candy.x += candySpeed * dt;
    candy.y += candy.speedY * dt;
    candy.angle += 8 * dt;
  }
  candies = candies.filter(candy => candy.x < width + 20);

  spawnTimer -= dt;
  const bossAlive = score === goal - 10 && enemies.length > 0;
  if (spawnTimer <= 0 && !bossAlive && score < goal) {
    spawnEnemy();
    spawnTimer = 1.6;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    enemy.time += dt;
    enemy.x -= (90 + score * 0.3) * dt;
    enemy.y = enemy.startY + Math.sin(enemy.time * 3) * 20;

    if (hitsShip(enemy)) {
      restart();
      return;
    }

    for (let j = candies.length - 1; j >= 0; j--) {
      const candy = candies[j];
      if (candy.x > enemy.x && candy.x < enemy.x + enemy.w &&
          candy.y > enemy.y && candy.y < enemy.y + enemy.h) {
        candies.splice(j, 1);
        enemies.splice(i, 1);
        hitEnemy(enemy);
        break;
      }
    }
  }

  enemies = enemies.filter(enemy => enemy.x + enemy.w > 0);
}

function hitsShip(enemy) {
  const dx = enemy.x + enemy.w / 2 - (ship.x + ship.size / 2);
  const dy = enemy.y + enemy.h / 2 - (ship.y + ship.size / 2);
  return Math.sqrt(dx * dx + dy * dy) < ship.size / 2 + enemy.h / 3;
}

function hitEnemy(enemy) {
  score += 10;
  scoreText.textContent = score;
  pops.push({ x: enemy.x + enemy.w / 2, y: enemy.y + enemy.h / 2, life: 0.6 });

  if (score >= goal) {
    gameWon = true;
    holding = false;
    enemies = [];
    candies = [];
    winBox.classList.remove("hidden");
  }
}

function drawCandy(candy) {
  ctx.save();
  ctx.translate(candy.x, candy.y);
  ctx.rotate(candy.angle);
  ctx.fillStyle = candy.color;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.moveTo(6, 0);
  ctx.lineTo(16, -7);
  ctx.lineTo(16, 7);
  ctx.moveTo(-6, 0);
  ctx.lineTo(-16, -7);
  ctx.lineTo(-16, 7);
  ctx.fill();
  ctx.restore();
}

function drawStar(x, y) {
  ctx.fillStyle = "#ffd84a";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 18 : 8;
    const angle = i * Math.PI / 5 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.fill();
}

function draw() {
  ctx.fillStyle = "#14123a";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "white";
  for (let star of stars) {
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }

  ctx.drawImage(shipImg, ship.x, ship.y, ship.size, ship.size);

  for (let candy of candies) {
    drawCandy(candy);
  }

  for (let enemy of enemies) {
    ctx.drawImage(blueImg, 105, 178, 384, 252, enemy.x, enemy.y, enemy.w, enemy.h);
  }

  if (bonus) {
    drawStar(bonus.x, bonus.y);
  }

  ctx.font = "bold 22px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd84a";

  for (let pop of pops) {
    ctx.fillText("+10", pop.x, pop.y);
  }

  if (tripleTime > 0 && !gameWon) {
    ctx.fillText("Triple candy! " + Math.ceil(tripleTime), width / 2, 70);
  }
}

function loop(time) {
  const dt = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function moveShip(event) {
  const box = canvas.getBoundingClientRect();
  const y = (event.clientY - box.top) / box.height * height;
  targetY = y - ship.size / 2;
}

canvas.addEventListener("pointerdown", function (event) {
  holding = true;
  moveShip(event);
});

canvas.addEventListener("pointermove", function (event) {
  if (holding) {
    moveShip(event);
  }
});

window.addEventListener("pointerup", () => holding = false);
window.addEventListener("pointercancel", () => holding = false);

window.addEventListener("keydown", function (event) {
  if (event.code === "Space" || event.code.startsWith("Arrow")) {
    event.preventDefault();
  }
  keys[event.code] = true;
});

window.addEventListener("keyup", event => keys[event.code] = false);
window.addEventListener("resize", resize);
againBtn.addEventListener("click", restart);

resize();
restart();
requestAnimationFrame(loop);