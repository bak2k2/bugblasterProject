import { W, H, STAR_COUNT, BUG_TYPES } from "./BugBlaster.constants";

export function rand(min, max) {
  return Math.random() * (max - min) + min;
}

export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function makeStars() {
  return Array.from({ length: STAR_COUNT }, () => ({
    x: rand(0, W),
    y: rand(0, H),
    r: rand(0.5, 2),
    speed: rand(0.2, 0.8),
    alpha: rand(0.4, 1),
  }));
}

export function makeBug(type, level) {
  const def = BUG_TYPES[type];
  const speedMult = 1 + (level - 1) * 0.05;
  return {
    id: Math.random(),
    type,
    x: rand(10, W - def.w - 10),
    y: -def.h - rand(0, 60),
    w: def.w,
    h: def.h,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed * speedMult,
    pts: def.pts,
    color: def.color,
    emoji: def.emoji,
    dir: 1, // zigzag
    zigzagTimer: 0,
    alive: true,
    flashTimer: 0,
    // boss shooting
    shootTimer: type === "boss" ? 2000 : 0,
  };
}

export function makePowerup(x, y, kind) {
  return { id: Math.random(), x, y, w: 28, h: 28, kind, vy: 1.5, alive: true };
}

export function waveConfig(level) {
  const bugs = [];
  const count = Math.min(5 + (level - 1) * 2, 30);
  for (let i = 0; i < count; i++) {
    let type = "normal";
    const r = Math.random();
    if (level >= 10 && r < 0.05) type = "boss";
    else if (level >= 7 && r < 0.12) type = "rocket";
    else if (level >= 7 && r < 0.22) type = "shield";
    else if (level >= 5 && r < 0.35) type = "armored";
    else if (level >= 3 && r < 0.50) type = "fast";
    else if (level >= 2 && r < 0.65) type = "zigzag";
    bugs.push(makeBug(type, level));
  }
  // Boss every 5 levels
  if (level % 5 === 0) bugs.push(makeBug("boss", level));
  return bugs;
}

