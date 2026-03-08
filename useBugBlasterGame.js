import { useState, useRef, useEffect, useCallback } from "react";
import {
  W,
  H,
  PLAYER_W,
  PLAYER_H,
  BULLET_W,
  BULLET_H,
  PLAYER_SPEED,
  BULLET_SPEED,
  FIRE_RATE,
  MAX_LIVES,
  POWERUP_TYPES,
} from "./BugBlaster.constants";
import {
  rand,
  rectsOverlap,
  makeStars,
  makePowerup,
  waveConfig,
} from "./BugBlaster.helpers";

export function useBugBlasterGame() {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const keysRef = useRef({});
  const lastFireRef = useRef(0);
  const rafRef = useRef(null);
  const [screen, setScreen] = useState("title"); // title | playing | lifelost | gameover
  const [hud, setHud] = useState({
    score: 0,
    level: 1,
    lives: MAX_LIVES,
    activePower: null,
    powerTimer: 0,
    highScore: 0,
  });

  const initState = useCallback(
    (fresh = true) => {
      const s = stateRef.current;
      const highScore = s ? s.highScore : 0;
      stateRef.current = {
        player: {
          x: W / 2 - PLAYER_W / 2,
          y: H - 80,
          w: PLAYER_W,
          h: PLAYER_H,
          alive: true,
        },
        bullets: [],
        enemyBullets: [],
        bugs: waveConfig(1),
        powerups: [],
        particles: [],
        stars: makeStars(),
        score: 0,
        level: 1,
        lives: MAX_LIVES,
        highScore: fresh ? 0 : highScore,
        activePower: null,
        powerExpiry: 0,
        barrier: false,
        barrierExpiry: 0,
        slowField: false,
        slowExpiry: 0,
        bodyShield: false,
        shieldExpiry: 0,
        rapidFire: false,
        rapidExpiry: 0,
        levelClearing: false,
        levelBannerTimer: 0,
        lifeFlashTimer: 0,
        nukeFlash: 0,
      };
    },
    []
  );

  const startGame = useCallback(() => {
    initState(true);
    setScreen("playing");
  }, [initState]);

  function spawnExplosion(x, y, color, count = 12) {
    const s = stateRef.current;
    if (!s) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + rand(-0.3, 0.3);
      const speed = rand(1.5, 4);
      s.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: rand(0.02, 0.05),
        r: rand(3, 7),
        color,
      });
    }
  }

  function applyPowerup(kind, silent = false) {
    const s = stateRef.current;
    if (!s) return;
    const now = Date.now();
    if (kind === "bodyShield") {
      s.bodyShield = true;
      s.shieldExpiry = now + POWERUP_TYPES.bodyShield.duration;
    } else if (kind === "barrier") {
      s.barrier = true;
      s.barrierExpiry = now + POWERUP_TYPES.barrier.duration;
    } else if (kind === "rapidFire") {
      s.rapidFire = true;
      s.rapidExpiry = now + POWERUP_TYPES.rapidFire.duration;
    } else if (kind === "slowField") {
      s.slowField = true;
      s.slowExpiry = now + POWERUP_TYPES.slowField.duration;
    } else if (kind === "nuke") {
      s.bugs.forEach((b) => {
        if (b.alive) {
          spawnExplosion(b.x + b.w / 2, b.y + b.h / 2, b.color, 8);
          s.score += b.pts;
          b.alive = false;
        }
      });
      s.nukeFlash = 20;
    } else if (kind === "extraLife" && !silent) {
      // already handled when awarded
    }
  }

  function loseLife() {
    const s = stateRef.current;
    if (!s) return;
    s.lives--;
    s.lifeFlashTimer = 45;
    s.player.alive = false;
    s.bodyShield = false;
    s.rapidFire = false;
    if (s.score > s.highScore) s.highScore = s.score;
    if (s.lives <= 0) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setScreen("gameover");
    } else {
      setScreen("lifelost");
      setTimeout(() => {
        const st = stateRef.current;
        if (!st) return;
        st.player.x = W / 2 - PLAYER_W / 2;
        st.player.y = H - 80;
        st.player.alive = true;
        setScreen("playing");
      }, 2000);
    }
  }

  function killBug(bug) {
    const s = stateRef.current;
    if (!s) return;
    bug.alive = false;
    s.score += bug.pts;

    const prevLvl = Math.floor((s.score - bug.pts) / 500);
    const newLvl = Math.floor(s.score / 500);
    if (newLvl > prevLvl && s.lives < MAX_LIVES) {
      s.lives++;
      applyPowerup("extraLife", true);
    }

    spawnExplosion(bug.x + bug.w / 2, bug.y + bug.h / 2, bug.color);

    if (bug.type === "shield") {
      s.powerups.push(makePowerup(bug.x + bug.w / 2, bug.y, "bodyShield"));
    } else if (bug.type === "rocket") {
      s.powerups.push(makePowerup(bug.x + bug.w / 2, bug.y, "barrier"));
    } else if (bug.type === "boss") {
      s.powerups.push(makePowerup(bug.x + bug.w / 2, bug.y, "nuke"));
    } else if (bug.type === "fast" && Math.random() < 0.4) {
      s.powerups.push(makePowerup(bug.x + bug.w / 2, bug.y, "rapidFire"));
    } else if (Math.random() < 0.08) {
      s.powerups.push(makePowerup(bug.x + bug.w / 2, bug.y, "slowField"));
    }
  }

  const gameLoop = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const keys = keysRef.current;
    const now = Date.now();

    // Stars
    for (const star of s.stars) {
      star.y += star.speed;
      if (star.y > H) {
        star.y = -2;
        star.x = rand(0, W);
      }
    }

    // Player movement
    const p = s.player;
    if (p.alive) {
      if (keys["ArrowLeft"] || keys["a"]) {
        p.x = Math.max(0, p.x - PLAYER_SPEED);
      }
      if (keys["ArrowRight"] || keys["d"]) {
        p.x = Math.min(W - p.w, p.x + PLAYER_SPEED);
      }
      if (keys["ArrowUp"] || keys["w"]) {
        p.y = Math.max(H / 2, p.y - PLAYER_SPEED);
      }
      if (keys["ArrowDown"] || keys["s"]) {
        p.y = Math.min(H - p.h - 10, p.y + PLAYER_SPEED);
      }

      const fireRate = s.rapidFire ? FIRE_RATE / 3 : FIRE_RATE;
      if (
        (keys[" "] || keys["Space"]) &&
        now - lastFireRef.current > fireRate
      ) {
        lastFireRef.current = now;
        s.bullets.push({
          x: p.x + p.w / 2 - BULLET_W / 2,
          y: p.y - BULLET_H,
          w: BULLET_W,
          h: BULLET_H,
          alive: true,
        });
        if (s.rapidFire) {
          s.bullets.push({
            x: p.x + p.w / 2 - BULLET_W / 2 - 8,
            y: p.y - BULLET_H + 6,
            w: BULLET_W,
            h: BULLET_H,
            alive: true,
          });
          s.bullets.push({
            x: p.x + p.w / 2 - BULLET_W / 2 + 8,
            y: p.y - BULLET_H + 6,
            w: BULLET_W,
            h: BULLET_H,
            alive: true,
          });
        }
      }
    }

    // Expire powerups
    if (s.bodyShield && now > s.shieldExpiry) s.bodyShield = false;
    if (s.rapidFire && now > s.rapidExpiry) s.rapidFire = false;
    if (s.barrier && now > s.barrierExpiry) s.barrier = false;
    if (s.slowField && now > s.slowExpiry) s.slowField = false;

    // Player bullets
    for (const b of s.bullets) {
      b.y -= BULLET_SPEED;
      if (b.y < -20) b.alive = false;
    }
    s.bullets = s.bullets.filter((b) => b.alive);

    // Enemy bullets
    for (const eb of s.enemyBullets) {
      eb.y += eb.speed;
      if (eb.y > H) {
        eb.alive = false;
        continue;
      }
      if (
        p.alive &&
        rectsOverlap(eb, { x: p.x, y: p.y, w: p.w, h: p.h })
      ) {
        eb.alive = false;
        if (!s.bodyShield) loseLife();
      }
    }
    s.enemyBullets = s.enemyBullets.filter((e) => e.alive);

    // Bugs
    const slowMult = s.slowField ? 0.5 : 1;
    for (const bug of s.bugs) {
      if (!bug.alive) continue;
      bug.y += bug.speed * slowMult;

      if (bug.type === "zigzag") {
        bug.zigzagTimer += 0.05;
        bug.x += Math.sin(bug.zigzagTimer * 3) * 2;
        bug.x = Math.max(0, Math.min(W - bug.w, bug.x));
      }

      if (bug.type === "boss" && p.alive) {
        bug.shootTimer -= 16;
        if (bug.shootTimer <= 0) {
          bug.shootTimer = 1500;
          const dx = p.x + p.w / 2 - (bug.x + bug.w / 2);
          const dy = p.y + p.h / 2 - (bug.y + bug.h / 2);
          const dist = Math.sqrt(dx * dx + dy * dy);
          s.enemyBullets.push({
            x: bug.x + bug.w / 2,
            y: bug.y + bug.h,
            w: 8,
            h: 8,
            speed: 3,
            vx: (dx / dist) * 3,
            alive: true,
          });
        }
      }

      if (
        s.bodyShield &&
        p.alive &&
        rectsOverlap(bug, { x: p.x, y: p.y, w: p.w, h: p.h })
      ) {
        killBug(bug);
        continue;
      }

      if (bug.y > H) {
        bug.alive = false;
        if (!s.levelClearing) {
          if (s.barrier && bug.y > H - 30) {
            bug.y = H - 35;
            bug.speed *= -0.8;
          } else {
            loseLife();
          }
        }
      }
    }

    // Bullet-bug collisions
    for (const b of s.bullets) {
      for (const bug of s.bugs) {
        if (!bug.alive || !b.alive) continue;
        if (rectsOverlap(b, bug)) {
          b.alive = false;
          bug.hp--;
          bug.flashTimer = 8;
          if (bug.hp <= 0) killBug(bug);
          break;
        }
      }
    }

    // Powerups
    for (const pu of s.powerups) {
      if (!pu.alive) continue;
      pu.y += pu.vy;
      if (pu.y > H) {
        pu.alive = false;
        continue;
      }
      if (
        p.alive &&
        rectsOverlap(pu, { x: p.x, y: p.y, w: p.w, h: p.h })
      ) {
        pu.alive = false;
        applyPowerup(pu.kind);
      }
    }
    s.powerups = s.powerups.filter((pu) => pu.alive);

    // Particles
    for (const pt of s.particles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.1;
      pt.life -= pt.decay;
    }
    s.particles = s.particles.filter((pt) => pt.life > 0);

    // Timers
    for (const bug of s.bugs) {
      if (bug.flashTimer > 0) bug.flashTimer--;
    }
    if (s.lifeFlashTimer > 0) s.lifeFlashTimer--;
    if (s.nukeFlash > 0) s.nukeFlash--;

    // Level clear
    const aliveBugs = s.bugs.filter((b) => b.alive);
    if (aliveBugs.length === 0 && !s.levelClearing) {
      s.levelClearing = true;
      s.levelBannerTimer = 120;
      s.score += s.level * 50;
    }
    if (s.levelClearing) {
      s.levelBannerTimer--;
      if (s.levelBannerTimer <= 0) {
        s.level++;
        s.bugs = waveConfig(s.level);
        s.levelClearing = false;
      }
    }

    // HUD
    const activePower = s.bodyShield
      ? "bodyShield"
      : s.rapidFire
      ? "rapidFire"
      : s.barrier
      ? "barrier"
      : s.slowField
      ? "slowField"
      : null;
    const powerExpiry =
      activePower === "bodyShield"
        ? s.shieldExpiry
        : activePower === "rapidFire"
        ? s.rapidExpiry
        : activePower === "barrier"
        ? s.barrierExpiry
        : s.slowExpiry;
    setHud({
      score: s.score,
      level: s.level,
      lives: s.lives,
      activePower,
      powerTimer: Math.max(0, powerExpiry - now),
      highScore: s.highScore,
    });

    // Draw
    draw(ctx, s);

    rafRef.current = requestAnimationFrame(gameLoop);
  }, []);

  useEffect(() => {
    if (screen !== "playing") return;
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [screen, gameLoop]);

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (
        [" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
          e.key
        )
      )
        e.preventDefault();
    };
    const up = (e) => {
      keysRef.current[e.key] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const mobilePress = useCallback((key, down) => {
    keysRef.current[key] = down;
  }, []);

  return {
    canvasRef,
    hud,
    screen,
    startGame,
    mobilePress,
  };
}

function draw(ctx, s) {
  // Background
  ctx.fillStyle = "#050a14";
  ctx.fillRect(0, 0, W, H);

  // Nuke flash
  if (s.nukeFlash > 0) {
    ctx.fillStyle = `rgba(248,113,113,${(s.nukeFlash / 20) * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Life flash
  if (s.lifeFlashTimer > 0) {
    ctx.fillStyle = `rgba(220,38,38,${(s.lifeFlashTimer / 45) * 0.4})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Stars
  for (const star of s.stars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Barrier
  if (s.barrier) {
    const grad = ctx.createLinearGradient(0, H - 28, 0, H - 8);
    grad.addColorStop(0, "rgba(52,211,153,0)");
    grad.addColorStop(0.5, "rgba(52,211,153,0.8)");
    grad.addColorStop(1, "rgba(52,211,153,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, H - 22, W, 12);
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#34d399";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, H - 18);
    ctx.lineTo(W, H - 18);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Particles
  for (const pt of s.particles) {
    ctx.globalAlpha = pt.life;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * pt.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Power-ups
  for (const pu of s.powerups) {
    if (!pu.alive) continue;
    const def = POWERUP_TYPES[pu.kind];
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(pu.x + pu.w / 2, pu.y + pu.h / 2, pu.w / 2, 0, Math.PI * 2);
    ctx.fillStyle = def.color + "44";
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.font = "14px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      def.label.split(" ")[0],
      pu.x + pu.w / 2,
      pu.y + pu.h / 2
    );
  }

  // Bugs
  for (const bug of s.bugs) {
    if (!bug.alive) continue;
    ctx.save();
    if (bug.flashTimer > 0 && bug.flashTimer % 2 === 0) {
      ctx.filter = "brightness(3)";
    }
    if (bug.maxHp > 1) {
      const bw = bug.w;
      ctx.fillStyle = "#374151";
      ctx.fillRect(bug.x, bug.y - 8, bw, 4);
      ctx.fillStyle = bug.hp === bug.maxHp ? "#4ade80" : "#f87171";
      ctx.fillRect(
        bug.x,
        bug.y - 8,
        bw * (bug.hp / bug.maxHp),
        4
      );
    }
    ctx.font = `${bug.h}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(bug.emoji, bug.x + bug.w / 2, bug.y);
    ctx.restore();
  }

  // Enemy bullets
  for (const eb of s.enemyBullets) {
    ctx.fillStyle = "#f87171";
    ctx.shadowColor = "#f87171";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(eb.x + eb.w / 2, eb.y + eb.h / 2, eb.w / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Player
  if (s.player.alive) {
    const px = s.player.x;
    const py = s.player.y;
    if (s.bodyShield) {
      ctx.shadowColor = "#60a5fa";
      ctx.shadowBlur = 20;
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        px + PLAYER_W / 2,
        py + PLAYER_H / 2,
        PLAYER_W / 2 + 8,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = "#7c3aed";
    ctx.beginPath();
    ctx.moveTo(px + PLAYER_W / 2, py);
    ctx.lineTo(px + PLAYER_W, py + PLAYER_H);
    ctx.lineTo(px + PLAYER_W * 0.7, py + PLAYER_H * 0.75);
    ctx.lineTo(px + PLAYER_W / 2, py + PLAYER_H * 0.85);
    ctx.lineTo(px + PLAYER_W * 0.3, py + PLAYER_H * 0.75);
    ctx.lineTo(px, py + PLAYER_H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#a78bfa";
    ctx.beginPath();
    ctx.ellipse(
      px + PLAYER_W / 2,
      py + PLAYER_H * 0.4,
      7,
      10,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.shadowColor = "#fb923c";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.ellipse(
      px + PLAYER_W / 2,
      py + PLAYER_H,
      6,
      4,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Player bullets
  for (const b of s.bullets) {
    if (!b.alive) continue;
    const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    grad.addColorStop(0, "#fef08a");
    grad.addColorStop(1, "#fb923c");
    ctx.shadowColor = "#fef08a";
    ctx.shadowBlur = 8;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Level banner
  if (s.levelClearing) {
    const alpha = Math.min(1, s.levelBannerTimer / 20);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(W / 2 - 140, H / 2 - 35, 280, 70);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 28px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`LEVEL ${s.level} CLEAR!`, W / 2, H / 2 - 8);
    ctx.fillStyle = "#4ade80";
    ctx.font = "16px monospace";
    ctx.fillText(`+${s.level * 50} BONUS PTS`, W / 2, H / 2 + 18);
    ctx.globalAlpha = 1;
  }
}

