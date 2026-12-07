import { drawStickFigure, type StickPose } from "@/lib/stick-fight/stick-drawing";
import type { ArenaFighter } from "@/lib/stick-fight/types";

export const FIGHTER_FRAME_WIDTH = 360;
export const FIGHTER_FRAME_HEIGHT = 200;
export const FIGHTER_FEET_Y = 164;
const FIGURE_SCALE = 1.05;
const COLUMNS = 8;

export interface FighterAtlas {
  canvas: HTMLCanvasElement;
  frames: Array<{ name: string; x: number; y: number; width: number; height: number }>;
  animations: Record<string, string[]>;
}

interface FrameSpec {
  pose: StickPose;
  progress: number;
  time: number;
}

function buildSpecs(): Record<string, FrameSpec[]> {
  const range = (count: number, start: number, end: number): number[] =>
    Array.from({ length: count }, (_, index) =>
      count === 1 ? start : start + ((end - start) * index) / (count - 1),
    );

  return {
    idle: range(4, 0, 1.2).map((time) => ({ pose: "idle", progress: 0.5, time })),
    run: range(6, 0, 0.55).map((time) => ({ pose: "run", progress: 0.5, time })),
    dash: range(3, 0, 0.3).map((time) => ({ pose: "dash", progress: 0.5, time })),
    jump: range(4, 0, 1).map((progress) => ({ pose: "jump", progress, time: 0.4 })),
    punch: range(5, 0.05, 0.95).map((progress) => ({ pose: "punch", progress, time: 0.4 })),
    uppercut: range(5, 0.05, 0.95).map((progress) => ({ pose: "uppercut", progress, time: 0.4 })),
    kick: range(5, 0.05, 0.95).map((progress) => ({ pose: "kick", progress, time: 0.4 })),
    block: [{ pose: "block", progress: 0.5, time: 0.2 }],
    crouch: [{ pose: "crouch", progress: 0.5, time: 0.2 }],
    hurt: [0.3, 0.8].map((progress) => ({ pose: "hurt", progress, time: 0.4 })),
    special: range(6, 0.05, 0.95).map((progress) => ({ pose: "special", progress, time: 0.4 })),
    ko: [{ pose: "ko", progress: 0.8, time: 0.4 }],
    victory: range(3, 0, 0.6).map((time) => ({ pose: "victory", progress: 0.5, time })),
  };
}

export function buildFighterAtlas(fighter: ArenaFighter): FighterAtlas {
  const specs = buildSpecs();
  const names = Object.keys(specs);
  const totalFrames = names.reduce((sum, name) => sum + specs[name].length, 0);
  const rows = Math.ceil(totalFrames / COLUMNS);
  const canvas = document.createElement("canvas");
  canvas.width = COLUMNS * FIGHTER_FRAME_WIDTH;
  canvas.height = rows * FIGHTER_FRAME_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { canvas, frames: [], animations: {} };
  }

  const frames: FighterAtlas["frames"] = [];
  const animations: Record<string, string[]> = {};
  let cursor = 0;

  names.forEach((animation) => {
    animations[animation] = [];
    specs[animation].forEach((spec, frameIndex) => {
      const column = cursor % COLUMNS;
      const row = Math.floor(cursor / COLUMNS);
      const x = column * FIGHTER_FRAME_WIDTH;
      const y = row * FIGHTER_FRAME_HEIGHT;
      const name = `${animation}-${frameIndex}`;

      ctx.clearRect(x, y, FIGHTER_FRAME_WIDTH, FIGHTER_FRAME_HEIGHT);
      ctx.save();
      ctx.translate(x, y);
      drawStickFigure(ctx, {
        x: FIGHTER_FRAME_WIDTH / 2,
        y: FIGHTER_FEET_Y,
        scale: FIGURE_SCALE,
        facing: 1,
        color: fighter.color,
        accent: fighter.accent,
        element: fighter.element,
        weapon: fighter.weapon,
        pose: spec.pose,
        time: spec.time,
        progress: spec.progress,
        glow: 18,
        showShadow: false,
        showRibbon: true,
      });
      ctx.restore();

      frames.push({
        name,
        x,
        y,
        width: FIGHTER_FRAME_WIDTH,
        height: FIGHTER_FRAME_HEIGHT,
      });
      animations[animation].push(name);
      cursor += 1;
    });
  });

  return { canvas, frames, animations };
}
