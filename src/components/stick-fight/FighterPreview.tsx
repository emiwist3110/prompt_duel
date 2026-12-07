"use client";

import { useEffect, useRef } from "react";
import type { StickElement, StickWeapon } from "@/lib/stick-fight/types";
import { drawStickFigure, type StickPose } from "@/lib/stick-fight/stick-drawing";

interface FighterPreviewProps {
  color: string;
  accent: string;
  element: StickElement;
  weapon: StickWeapon;
  pose?: StickPose;
  scale?: number;
  variant?: "arena" | "plain";
  className?: string;
  label?: string;
}

const WIDTH = 420;
const HEIGHT = 400;

export default function FighterPreview({
  color,
  accent,
  element,
  weapon,
  pose = "idle",
  scale = 1,
  variant = "arena",
  className = "",
  label,
}: FighterPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ color, accent, element, weapon, pose, scale, variant });

  propsRef.current = { color, accent, element, weapon, pose, scale, variant };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;

    let frame = 0;
    let start = performance.now();

    const draw = (now: number) => {
      const time = (now - start) / 1000;
      const current = propsRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      if (current.variant === "arena") {
        const bg = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.42, 10, WIDTH / 2, HEIGHT * 0.5, WIDTH * 0.7);
        bg.addColorStop(0, `${current.color}24`);
        bg.addColorStop(0.55, "rgba(10, 10, 16, 0.7)");
        bg.addColorStop(1, "rgba(5, 5, 8, 0)");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        ctx.save();
        ctx.translate(WIDTH / 2, HEIGHT * 0.83);
        ctx.scale(1, 0.28);
        const floor = ctx.createRadialGradient(0, 0, 12, 0, 0, 150);
        floor.addColorStop(0, `${current.accent}44`);
        floor.addColorStop(0.55, `${current.color}22`);
        floor.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = floor;
        ctx.beginPath();
        ctx.arc(0, 0, 150, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `${current.accent}55`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 96, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = `${current.color}18`;
        ctx.lineWidth = 1;
        for (let line = 0; line < 5; line += 1) {
          ctx.beginPath();
          ctx.ellipse(
            WIDTH / 2,
            HEIGHT * 0.83,
            60 + line * 28,
            (60 + line * 28) * 0.27,
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }

        ctx.fillStyle = `${current.accent}22`;
        ctx.font = "700 11px var(--font-geist-mono), monospace";
        ctx.textAlign = "center";
        ctx.fillText("PROMPT DUEL · STICK FIGHT", WIDTH / 2, HEIGHT - 24);
      }

      const glow = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.5, 4, WIDTH / 2, HEIGHT * 0.5, 130);
      glow.addColorStop(0, `${current.color}20`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(WIDTH / 2, HEIGHT * 0.5, 130, 0, Math.PI * 2);
      ctx.fill();

      drawStickFigure(ctx, {
        x: WIDTH / 2,
        y: HEIGHT * 0.83,
        scale: 1.55 * current.scale,
        color: current.color,
        accent: current.accent,
        element: current.element,
        weapon: current.weapon,
        pose: current.pose,
        time,
        progress: current.pose === "special" ? 0.55 + Math.sin(time * 2) * 0.12 : 0.48,
        glow: 18,
      });

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      start = 0;
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        aria-label={label ?? "Animated stick fighter preview"}
        className="h-full w-full"
        style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      />
      {label && (
        <span className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-black/40 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.22em] text-white/35 backdrop-blur">
          {label}
        </span>
      )}
    </div>
  );
}
