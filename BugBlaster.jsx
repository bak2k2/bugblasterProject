import React from "react";
import {
  W,
  H,
  MAX_LIVES,
  BUG_TYPES,
  POWERUP_TYPES,
} from "./BugBlaster.constants";
import { useBugBlasterGame } from "./useBugBlasterGame";

function MobileBtn({ label, k, className = "", onPress }) {
  return (
    <button
      className={`select-none touch-none bg-white/10 active:bg-white/30 border border-white/20 rounded-lg text-white font-bold text-lg flex items-center justify-center ${className}`}
      onPointerDown={() => onPress(k, true)}
      onPointerUp={() => onPress(k, false)}
      onPointerLeave={() => onPress(k, false)}
    >
      {label}
    </button>
  );
}

export default function BugBlaster() {
  const { canvasRef, hud, screen, startGame, mobilePress } =
    useBugBlasterGame();

  return (
    <div className="min-h-screen bg-[#030712] flex flex-col items-center justify-center gap-4 p-4 font-mono">
      <div style={{ position: "relative", width: W, maxWidth: "100%" }}>
        {/* Canvas */}
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          style={{
            display: "block",
            width: "100%",
            borderRadius: 12,
            border: "1px solid rgba(124,58,237,0.4)",
            boxShadow: "0 0 40px rgba(124,58,237,0.3)",
          }}
        />

        {/* HUD overlay */}
        {screen === "playing" && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              padding: "10px 14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background:
                "linear-gradient(to bottom, rgba(3,7,18,0.85), transparent)",
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                color: "#fbbf24",
                fontSize: 13,
                fontWeight: "bold",
              }}
            >
              <div
                style={{
                  fontSize: 9,
                  color: "#6b7280",
                  letterSpacing: 2,
                }}
              >
                SCORE
              </div>
              <div>{hud.score.toString().padStart(6, "0")}</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  color: "#7c3aed",
                  fontSize: 11,
                  letterSpacing: 3,
                }}
              >
                LEVEL {hud.level}
              </div>
              {hud.activePower && (
                <div
                  style={{
                    color: POWERUP_TYPES[hud.activePower]?.color,
                    fontSize: 10,
                    marginTop: 2,
                  }}
                >
                  {POWERUP_TYPES[hud.activePower]?.label}{" "}
                  {Math.ceil(hud.powerTimer / 1000)}s
                </div>
              )}
            </div>
            <div
              style={{
                display: "flex",
                gap: 4,
                alignItems: "center",
              }}
            >
              {Array.from({ length: MAX_LIVES }).map((_, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 14,
                    opacity: i < hud.lives ? 1 : 0.2,
                  }}
                >
                  ❤️
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Title screen */}
        {screen === "title" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(3,7,18,0.9)",
              borderRadius: 12,
            }}
          >
            <div
              style={{
                fontSize: 44,
                fontWeight: 900,
                background: "linear-gradient(135deg,#7c3aed,#fb923c)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                letterSpacing: -1,
              }}
            >
              BUG BLASTER
            </div>
            <div
              style={{
                color: "#6b7280",
                fontSize: 12,
                marginTop: 4,
                letterSpacing: 4,
              }}
            >
              INFINITE SURVIVAL SHOOTER
            </div>
            <div
              style={{
                marginTop: 28,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "6px 20px",
                fontSize: 11,
                color: "#9ca3af",
                maxWidth: 320,
              }}
            >
              {Object.entries(BUG_TYPES).map(([k, v]) => (
                <div
                  key={k}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span>{v.emoji}</span>
                  <span style={{ color: v.color }}>{k.toUpperCase()}</span>
                  <span style={{ marginLeft: "auto" }}>{v.pts}pts</span>
                </div>
              ))}
            </div>
            <div
              style={{
                marginTop: 20,
                fontSize: 11,
                color: "#6b7280",
                textAlign: "center",
                lineHeight: 1.7,
              }}
            >
              ARROWS/WASD • SPACE to shoot • P to pause
              <br />
              Collect glowing orbs for power-ups!
            </div>
            <button
              onClick={startGame}
              style={{
                marginTop: 28,
                padding: "12px 40px",
                background: "linear-gradient(135deg,#7c3aed,#a855f7)",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontSize: 16,
                fontWeight: 700,
                cursor: "pointer",
                letterSpacing: 2,
                boxShadow: "0 0 20px rgba(124,58,237,0.5)",
              }}
            >
              START GAME
            </button>
          </div>
        )}

        {/* Life Lost overlay */}
        {screen === "lifelost" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(220,38,38,0.15)",
              borderRadius: 12,
              backdropFilter: "blur(4px)",
            }}
          >
            <div
              style={{
                fontSize: 36,
                fontWeight: 900,
                color: "#f87171",
              }}
            >
              LIFE LOST!
            </div>
            <div
              style={{
                color: "#fbbf24",
                fontSize: 20,
                marginTop: 8,
              }}
            >
              {Array.from({ length: hud.lives })
                .map(() => "❤️")
                .join(" ")}
            </div>
            <div
              style={{
                color: "#9ca3af",
                fontSize: 14,
                marginTop: 8,
              }}
            >
              Score: {hud.score}
            </div>
            <div
              style={{
                color: "#6b7280",
                fontSize: 12,
                marginTop: 16,
              }}
            >
              Resuming in 2s…
            </div>
          </div>
        )}

        {/* Game Over */}
        {screen === "gameover" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(3,7,18,0.92)",
              borderRadius: 12,
            }}
          >
            <div
              style={{
                fontSize: 42,
                fontWeight: 900,
                color: "#f87171",
                letterSpacing: -1,
              }}
            >
              GAME OVER
            </div>
            <div
              style={{
                marginTop: 24,
                fontSize: 13,
                color: "#6b7280",
                letterSpacing: 3,
              }}
            >
              FINAL SCORE
            </div>
            <div
              style={{
                fontSize: 48,
                fontWeight: 900,
                color: "#fbbf24",
              }}
            >
              {hud.score.toString().padStart(6, "0")}
            </div>
            <div
              style={{
                color: "#7c3aed",
                fontSize: 13,
                marginTop: 4,
              }}
            >
              Level Reached: {hud.level}
            </div>
            {hud.score > 0 && (
              <div
                style={{
                  color: "#4ade80",
                  fontSize: 12,
                  marginTop: 4,
                }}
              >
                🏆 Best: {hud.highScore}
              </div>
            )}
            <button
              onClick={startGame}
              style={{
                marginTop: 28,
                padding: "12px 40px",
                background: "linear-gradient(135deg,#7c3aed,#a855f7)",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontSize: 16,
                fontWeight: 700,
                cursor: "pointer",
                letterSpacing: 2,
                boxShadow: "0 0 20px rgba(124,58,237,0.5)",
              }}
            >
              PLAY AGAIN
            </button>
          </div>
        )}
      </div>

      {/* Mobile controls */}
      {screen === "playing" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            width: W,
            maxWidth: "100%",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "52px 52px 52px",
              gridTemplateRows: "52px 52px",
              gap: 6,
            }}
          >
            <div />
            <MobileBtn label="▲" k="ArrowUp" onPress={mobilePress} />
            <div />
            <MobileBtn label="◀" k="ArrowLeft" onPress={mobilePress} />
            <MobileBtn label="▼" k="ArrowDown" onPress={mobilePress} />
            <MobileBtn label="▶" k="ArrowRight" onPress={mobilePress} />
          </div>
          <MobileBtn
            label="🔫 FIRE"
            k=" "
            className="w-32 h-12 text-base"
            onPress={mobilePress}
          />
        </div>
      )}
    </div>
  );
}

