"use client";

import { useEffect, useRef, useState } from "react";
import type {
  ArenaBeat,
  ArenaFighter,
  ArenaRoundEnd,
  ArenaRoundPlan,
  FighterSide,
} from "@/lib/stick-fight/types";
import type { ArenaSfx, PhaserBridge } from "./phaser-scene";

interface PhaserArenaProps {
  player: ArenaFighter;
  ai: ArenaFighter;
  plan: ArenaRoundPlan | null;
  onHealth?: (playerHealth: number, aiHealth: number) => void;
  onClock?: (seconds: number) => void;
  onRoundEnd?: (result: ArenaRoundEnd) => void;
  onSfx?: (kind: ArenaSfx) => void;
  onCombo?: (combo: number, side: FighterSide) => void;
  onHit?: (beat: ArenaBeat) => void;
  className?: string;
}

interface SceneHandle {
  loadRound: (plan: ArenaRoundPlan) => void;
  resetRound: () => void;
}

interface GameHandle {
  game: { destroy: (removeCanvas: boolean) => void };
  scene: SceneHandle;
}

export default function PhaserArena({
  player,
  ai,
  plan,
  onHealth,
  onClock,
  onRoundEnd,
  onSfx,
  onCombo,
  onHit,
  className = "",
}: PhaserArenaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<GameHandle | null>(null);
  const sceneRef = useRef<SceneHandle | null>(null);
  const pendingPlanRef = useRef<ArenaRoundPlan | null>(null);
  const readyRef = useRef(false);
  const [failed, setFailed] = useState(false);

  const bridgeRef = useRef<PhaserBridge>({});
  const fighterRef = useRef({ player, ai });
  fighterRef.current = { player, ai };
  bridgeRef.current = {
    onReady: () => {
      readyRef.current = true;
      if (pendingPlanRef.current && sceneRef.current) {
        sceneRef.current.loadRound(pendingPlanRef.current);
      }
    },
    onHealth,
    onClock,
    onRoundEnd,
    onSfx,
    onCombo,
    onHit,
  };

  const playerKey = `${player.name}|${player.color}|${player.element}|${player.weapon}`;
  const aiKey = `${ai.name}|${ai.color}|${ai.element}|${ai.weapon}`;

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    readyRef.current = false;

    (async () => {
      try {
        const mod = await import("./phaser-scene");
        if (cancelled || !containerRef.current) return;
        const current = fighterRef.current;
        const instance = mod.createStickFightGame(
          containerRef.current,
          bridgeRef,
          current.player,
          current.ai,
        );
        gameRef.current = instance;
        sceneRef.current = instance.scene;
        // Phaser boots asynchronously. The scene calls onReady once its
        // fighters exist; only then is it safe to hand it a round plan.
        if (readyRef.current && pendingPlanRef.current) {
          instance.scene.loadRound(pendingPlanRef.current);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      readyRef.current = false;
      sceneRef.current = null;
      gameRef.current?.game.destroy(true);
      gameRef.current = null;
    };
    // The game is rebuilt only when the fighter identity changes, not on every
    // React render (stat objects are recreated by the parent).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerKey, aiKey]);

  useEffect(() => {
    pendingPlanRef.current = plan;
    if (!readyRef.current || !sceneRef.current) return;
    if (plan) sceneRef.current.loadRound(plan);
    else sceneRef.current.resetRound();
  }, [plan]);

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_0_60px_rgba(59,130,246,0.12)] ${className}`}
    >
      <div
        ref={containerRef}
        role="img"
        aria-label={`Stick fight arena: ${player.name} versus ${ai.name}`}
        className="phaser-arena relative w-full"
        style={{ aspectRatio: "960 / 560" }}
      />

      {failed && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 px-6 text-center">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.18em] text-team1">
              Arena engine unavailable
            </p>
            <p className="mt-2 text-xs text-white/45">
              Phaser could not start in this browser. Try reloading or use a
              WebGL-capable browser.
            </p>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-2 py-1 backdrop-blur">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-team1 shadow-[0_0_8px_#FFD60A]" />
        <span className="text-[8px] font-black uppercase tracking-[0.22em] text-white/45">
          Live arena
        </span>
      </div>
      <div className="pointer-events-none absolute right-3 top-3 rounded-full border border-white/10 bg-black/45 px-2 py-1 text-[8px] font-black uppercase tracking-[0.18em] text-white/35 backdrop-blur">
        Phaser 3 · Arcade
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/5" />
    </div>
  );
}
