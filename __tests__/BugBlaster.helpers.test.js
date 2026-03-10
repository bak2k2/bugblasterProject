import {
  rand,
  rectsOverlap,
  makeStars,
  makeBug,
  makePowerup,
  waveConfig,
} from "../BugBlaster.helpers";
import {
  W,
  H,
  STAR_COUNT,
  BUG_TYPES,
} from "../BugBlaster.constants";

describe("rand", () => {
  it("returns values within the given range", () => {
    for (let i = 0; i < 100; i++) {
      const v = rand(5, 10);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThan(10);
    }
  });
});

describe("rectsOverlap", () => {
  it("detects overlapping rectangles", () => {
    const a = { x: 0, y: 0, w: 10, h: 10 };
    const b = { x: 5, y: 5, w: 10, h: 10 };
    expect(rectsOverlap(a, b)).toBe(true);
  });

  it("detects non-overlapping rectangles", () => {
    const a = { x: 0, y: 0, w: 10, h: 10 };
    const b = { x: 20, y: 20, w: 5, h: 5 };
    expect(rectsOverlap(a, b)).toBe(false);
  });
});

describe("makeStars", () => {
  it("creates the configured number of stars within bounds", () => {
    const stars = makeStars();
    expect(stars).toHaveLength(STAR_COUNT);
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(W);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(H);
    }
  });
});

describe("makeBug", () => {
  it("creates a bug with properties from its type", () => {
    const bug = makeBug("normal", 1);
    const type = BUG_TYPES.normal;
    expect(bug.type).toBe("normal");
    expect(bug.w).toBe(type.w);
    expect(bug.h).toBe(type.h);
    expect(bug.hp).toBe(type.hp);
    expect(bug.maxHp).toBe(type.hp);
    expect(bug.pts).toBe(type.pts);
  });

  it("scales speed with level", () => {
    const low = makeBug("fast", 1);
    const high = makeBug("fast", 10);
    expect(high.speed).toBeGreaterThan(low.speed);
  });
});

describe("makePowerup", () => {
  it("creates a basic powerup object", () => {
    const p = makePowerup(10, 20, "nuke");
    expect(p).toMatchObject({
      x: 10,
      y: 20,
      w: 28,
      h: 28,
      kind: "nuke",
      vy: 1.5,
      alive: true,
    });
    expect(typeof p.id).toBe("number");
  });
});

describe("waveConfig", () => {
  it("creates at least one bug", () => {
    const w1 = waveConfig(1);
    expect(w1.length).toBeGreaterThan(0);
  });

  it("adds a boss every 5th level", () => {
    const w5 = waveConfig(5);
    expect(w5.some((b) => b.type === "boss")).toBe(true);
  });
});

