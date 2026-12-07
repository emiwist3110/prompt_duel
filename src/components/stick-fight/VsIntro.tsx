"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import FighterPreview from "@/components/stick-fight/FighterPreview";
import { ArrowRightIcon, BoltIcon, FlameIcon, ShieldIcon, SkipIcon } from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import { elementLabel, weaponLabel } from "@/lib/stick-fight/data";
import type { AiOpponent, StickCharacter } from "@/lib/stick-fight/types";

interface VsIntroProps {
  character: StickCharacter;
  opponent: AiOpponent;
  dialogueEnabled: boolean;
  onStart: () => void;
  onSkip: () => void;
}

function StatPill({ icon, value }: { icon: ReactNode; value: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/30 px-2.5 py-1 text-[10px] font-bold text-white/65">
      {icon}
      {value}
    </span>
  );
}

export default function VsIntro({
  character,
  opponent,
  dialogueEnabled,
  onStart,
  onSkip,
}: VsIntroProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative flex min-h-[calc(100vh-64px)] flex-col overflow-hidden px-4 pb-10 sm:px-6">
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute left-[8%] top-[16%] h-72 w-72 rounded-full blur-3xl sm:h-96 sm:w-96"
          style={{ background: `${character.color}1f` }}
        />
        <div
          className="absolute bottom-[8%] right-[6%] h-72 w-72 rounded-full blur-3xl sm:h-96 sm:w-96"
          style={{ background: `${opponent.color}20` }}
        />
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-team1/[0.04] blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(circle at center, black, transparent 72%)",
          }}
        />
      </div>

      <div className="relative z-10 flex items-center justify-between py-4">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.32em] text-white/30">
            Prompt Duel presents
          </p>
          <p className="mt-1 text-[10px] font-black uppercase tracking-[0.24em] text-team1">
            Stick Fight · VS Intro
          </p>
        </div>
        <button type="button" onClick={onSkip} className={smallButton}>
          <SkipIcon className="h-3.5 w-3.5" />
          Skip intro
        </button>
      </div>

      <motion.div
        className="relative z-10 flex flex-1 flex-col justify-center"
        animate={
          reduceMotion
            ? undefined
            : { x: [0, -3, 2, -2, 0], y: [0, 2, -2, 1, 0] }
        }
        transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 0.5 }}
      >
        <div className="relative mx-auto w-full max-w-6xl">
          <div className="grid items-center gap-2 md:grid-cols-[1fr_auto_1fr]">
            <motion.div
              initial={{ x: -120, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 90, damping: 16 }}
              className="relative"
            >
              <div className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-transparent p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-team1/30 bg-team1/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-team1">
                    Player 01
                  </span>
                  <div className="flex gap-1">
                    {[0, 1, 2, 3, 4].map((star) => (
                      <span
                        key={star}
                        className="h-1 w-4 rounded-full"
                        style={{ background: star < 4 ? character.color : "rgba(255,255,255,0.1)" }}
                      />
                    ))}
                  </div>
                </div>
                <FighterPreview
                  color={character.color}
                  accent={character.accent}
                  element={character.element}
                  weapon={character.weapon}
                  pose="special"
                  scale={1.3}
                  className="mx-auto -my-2 w-full max-w-[360px]"
                />
                <div className="pb-1 text-left">
                  <p className="text-[9px] font-black uppercase tracking-[0.24em] text-white/35">
                    {character.archetype} · {elementLabel(character.element)}
                  </p>
                  <h2
                    className="truncate text-3xl font-black leading-none tracking-tight sm:text-4xl"
                    style={{ color: character.color, textShadow: `0 0 30px ${character.color}55` }}
                  >
                    {character.name}
                  </h2>
                  <p className="mt-1.5 truncate text-[11px] text-white/45">
                    {character.prompt || weaponLabel(character.weapon)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <StatPill icon={<BoltIcon className="h-3 w-3" />} value={character.speed} />
                    <StatPill icon={<FlameIcon className="h-3 w-3" />} value={character.power} />
                    <StatPill icon={<ShieldIcon className="h-3 w-3" />} value={character.health} />
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ scale: 0.2, opacity: 0, rotate: -14 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 12, delay: 0.25 }}
              className="relative z-20 mx-auto my-1 md:my-0 md:-mx-10"
            >
              <div className="relative">
                <motion.span
                  className="absolute inset-0 select-none text-center text-7xl font-black text-team1 blur-2xl sm:text-8xl md:text-9xl"
                  animate={reduceMotion ? undefined : { scale: [1, 1.14, 1], opacity: [0.5, 0.8, 0.5] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                  aria-hidden
                >
                  VS
                </motion.span>
                <span
                  className="relative block select-none bg-gradient-to-b from-yellow-200 via-team1 to-orange-600 bg-clip-text text-center text-7xl font-black leading-none tracking-tighter text-transparent sm:text-8xl md:text-9xl"
                  style={{ filter: "drop-shadow(0 0 28px rgba(255,214,10,0.55))" }}
                >
                  VS
                </span>
                {!reduceMotion &&
                  [0, 1, 2, 3, 4, 5].map((ember) => (
                    <motion.span
                      key={ember}
                      className="pointer-events-none absolute bottom-1 left-1/2 h-1.5 w-1.5 rounded-full bg-orange-400"
                      initial={{ x: 0, y: 0, opacity: 0 }}
                      animate={{
                        x: [0, (ember - 2.5) * 18, (ember - 2.5) * 28],
                        y: [0, -20, -52],
                        opacity: [0, 0.9, 0],
                        scale: [1, 0.7, 0.2],
                      }}
                      transition={{
                        duration: 1.1 + ember * 0.12,
                        repeat: Infinity,
                        delay: ember * 0.16,
                        ease: "easeOut",
                      }}
                    />
                  ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ x: 120, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.1 }}
              className="relative"
            >
              <div className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-transparent p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {[0, 1, 2, 3, 4].map((star) => (
                      <span
                        key={star}
                        className="h-1 w-4 rounded-full"
                        style={{
                          background:
                            star < opponent.powerLevel ? opponent.color : "rgba(255,255,255,0.1)",
                        }}
                      />
                    ))}
                  </div>
                  <span
                    className="rounded-full border px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em]"
                    style={{
                      borderColor: `${opponent.color}44`,
                      background: `${opponent.color}12`,
                      color: opponent.color,
                    }}
                  >
                    AI · {opponent.style}
                  </span>
                </div>
                <FighterPreview
                  color={opponent.color}
                  accent={opponent.accent}
                  element={opponent.element}
                  weapon={opponent.weapon}
                  pose="special"
                  scale={1.3}
                  className="mx-auto -my-2 w-full max-w-[360px]"
                />
                <div className="pb-1 text-left md:text-right">
                  <p className="text-[9px] font-black uppercase tracking-[0.24em] text-white/35">
                    {opponent.style} · {elementLabel(opponent.element)}
                  </p>
                  <h2
                    className="truncate text-3xl font-black leading-none tracking-tight sm:text-4xl"
                    style={{ color: opponent.color, textShadow: `0 0 30px ${opponent.color}55` }}
                  >
                    {opponent.name}
                  </h2>
                  <p className="mt-1.5 line-clamp-1 text-[11px] italic text-white/45">
                    “{opponent.quote}”
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5 md:justify-end">
                    <StatPill icon={<BoltIcon className="h-3 w-3" />} value={opponent.speed} />
                    <StatPill icon={<FlameIcon className="h-3 w-3" />} value={opponent.power} />
                    <StatPill icon={<ShieldIcon className="h-3 w-3" />} value={opponent.health} />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65 }}
            className="mt-5 flex flex-col items-center gap-3 text-center"
          >
            <div className="max-w-lg">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30">
                {dialogueEnabled ? "3 exchanges before the violence" : "Dialogue disabled"}
              </p>
              <p className="mt-1 text-sm text-white/55">
                {dialogueEnabled
                  ? `${opponent.name} has thoughts. You have three chances to make it worse.`
                  : "Straight to the announcer. No talking. All damage."}
              </p>
            </div>
            <button
              type="button"
              onClick={onStart}
              className={`${button} max-w-sm bg-team1 py-3.5 text-base text-black hover:bg-yellow-300`}
            >
              {dialogueEnabled ? "Start the trash talk" : "Start the fight"}
              <ArrowRightIcon className="h-5 w-5" />
            </button>
            <p className="text-[9px] uppercase tracking-[0.2em] text-white/25">
              Sound is synthesized live · Tap for audio
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
