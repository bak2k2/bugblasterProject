// Core game dimensions
export const W = 480;
export const H = 640;

// Player
export const PLAYER_W = 40;
export const PLAYER_H = 40;
export const PLAYER_SPEED = 4;

// Bullets
export const BULLET_W = 4;
export const BULLET_H = 14;
export const BULLET_SPEED = 10;
export const FIRE_RATE = 180; // ms between shots

// Meta
export const MAX_LIVES = 5;
export const STAR_COUNT = 80;

// Enemy types
export const BUG_TYPES = {
  normal:   { w: 32, h: 28, hp: 1, pts: 10,  color: "#4ade80", emoji: "🐛", speed: 1.2 },
  zigzag:   { w: 32, h: 28, hp: 1, pts: 15,  color: "#facc15", emoji: "🦟", speed: 1.5 },
  fast:     { w: 28, h: 24, hp: 1, pts: 20,  color: "#fb923c", emoji: "🪲", speed: 3.0 },
  armored:  { w: 36, h: 30, hp: 2, pts: 25,  color: "#94a3b8", emoji: "🦗", speed: 1.0 },
  shield:   { w: 34, h: 28, hp: 1, pts: 30,  color: "#60a5fa", emoji: "🐜", speed: 1.4 },
  rocket:   { w: 34, h: 28, hp: 1, pts: 40,  color: "#c084fc", emoji: "🦋", speed: 1.6 },
  boss:     { w: 60, h: 52, hp: 5, pts: 100, color: "#f87171", emoji: "👾", speed: 0.8 },
};

// Power-up types
export const POWERUP_TYPES = {
  bodyShield: { color: "#60a5fa", label: "⚡ BODY SHIELD", duration: 8000 },
  barrier:    { color: "#34d399", label: "🛡 BARRIER",     duration: 10000 },
  rapidFire:  { color: "#fb923c", label: "🔥 RAPID FIRE",  duration: 6000 },
  nuke:       { color: "#f87171", label: "💥 NUKE",        duration: 0 },
  extraLife:  { color: "#fbbf24", label: "❤️ EXTRA LIFE",  duration: 0 },
  slowField:  { color: "#a78bfa", label: "❄️ SLOW FIELD",  duration: 5000 },
};

