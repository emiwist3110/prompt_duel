"use client";

import { motion } from "framer-motion";
import { GavelIcon } from "@/components/icons";
import ThinkingDots from "@/components/ThinkingDots";

export default function JudgeThinking({
  compact = false,
}: {
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-team1/25 bg-team1/[0.07] px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-team1/15 text-team1">
          <GavelIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-black">Judge dey think...</p>
          <ThinkingDots
            label="Scoring creativity, clarity & effectiveness"
            className="text-[11px] text-white/45"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/92 px-6 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
        className="flex w-full max-w-sm flex-col items-center gap-5 text-center"
      >
        <motion.span
          animate={{ rotate: [-8, 8, -8] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="flex h-20 w-20 items-center justify-center rounded-3xl border border-team1/30 bg-team1/10 text-team1 shadow-[0_0_60px_rgba(255,214,10,0.18)]"
        >
          <GavelIcon className="h-10 w-10" />
        </motion.span>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-team1/70">
            Judgement loading
          </p>
          <h2 className="mt-2 text-3xl font-black uppercase tracking-tight">
            Judge dey think...
          </h2>
        </div>
        <ThinkingDots
          label="Creativity. Clarity. Effectiveness."
          className="text-sm text-white/50"
        />
        <p className="max-w-[260px] text-sm leading-relaxed text-white/40">
          Two prompts don enter the arena. Somebody must collect roast.
        </p>
      </motion.div>
    </div>
  );
}
