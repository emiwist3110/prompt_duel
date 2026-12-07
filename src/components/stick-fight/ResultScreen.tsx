"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import FighterPreview from "@/components/stick-fight/FighterPreview";
import {
  ArrowRightIcon,
  DiceIcon,
  FlameIcon,
  HomeIcon,
  ShieldIcon,
  SparklesIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import { aiFinishingLine, elementLabel, playerFinishingLine, weaponLabel } from "@/lib/stick-fight/data";
import type { AiOpponent, MatchResult, StickCharacter } from "@/lib/stick-fight/types";

interface ResultScreenProps {
  character: StickCharacter;
  opponent: AiOpponent;
  result: MatchResult;
  onRematch: () => void;
  onChangeOpponent: () => void;
  onChangeCharacter: () => void;
  onHome: () => void;
}

export default function ResultScreen({
  character,
  opponent,
  result,
  onRematch,
  onChangeOpponent,
  onChangeCharacter,
  onHome,
}: ResultScreenProps) {
  const playerWon = result.winner === "player";
  const [showFatality, setShowFatality] = useState(result.fatality);
  const winner = playerWon ? character : opponent;

  useEffect(() => {
    if (!showFatality) return;
    const timer = window.setTimeout(() => setShowFatality(false), 2600);
    return () => window.clearTimeout(timer);
  }, [showFatality]);

  useEffect(() => {
    if (!playerWon || showFatality) return;
    const colors = [character.color, character.accent, opponent.color, "#FFD60A", "#FFFFFF"];
    const burst = (x: number) =>
      confetti({
        particleCount: 75,
        spread: 65,
        origin: { x, y: 0.72 },
        colors,
        ticks: 190,
        scalar: 0.9,
        shapes: ["square", "circle"],
      });
    burst(0.16);
    const timer = window.setTimeout(() => burst(0.84), 220);
    return () => window.clearTimeout(timer);
  }, [playerWon, showFatality, character.color, character.accent, opponent.color]);

  const winnerLine = playerWon
    ? playerFinishingLine(character, opponent, result.fatality)
    : aiFinishingLine(opponent, result.fatality);
  const loserLine = playerWon
    ? opponent.defeatLine
    : `${character.name} brought the ${elementLabel(character.element).toLowerCase()} ${weaponLabel(character.weapon).toLowerCase()}. ${opponent.shortName} brought the receipt.`;
  const finisherName = playerWon ? character.special : opponent.finisher;

  if (showFatality) {
    return (
      <div className="relative flex min-h-[calc(100vh-64px)] items-center justify-center overflow-hidden px-6">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.22),transparent_65%)]" />
        <div className="pointer-events-none absolute inset-0 bg-black/55" />
        <motion.div
          className="relative z-10 text-center"
          animate={{ x: [0, -8, 6, -4, 2, 0], y: [0, 4, -5, 3, 0] }}
          transition={{ duration: 0.55, repeat: Infinity }}
        >
          <motion.p
            initial={{ scale: 2.6, opacity: 0, rotate: -5 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 120, damping: 10 }}
            className="bg-gradient-to-b from-red-200 via-red-500 to-red-800 bg-clip-text text-6xl font-black uppercase leading-none tracking-tighter text-transparent drop-shadow-[0_0_45px_rgba(239,68,68,0.55)] sm:text-8xl md:text-9xl"
          >
            Fatality
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mt-5"
          >
            <p className="text-[10px] font-black uppercase tracking-[0.34em] text-white/45">
              {winner.name} · {finisherName}
            </p>
            <p className="mx-auto mt-2 max-w-lg text-base font-bold text-white/80 sm:text-lg">
              {winnerLine}
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <span className="h-1 w-16 rounded-full bg-red-500/50" />
              <FlameIcon className="h-4 w-4 text-red-400" />
              <span className="h-1 w-16 rounded-full bg-red-500/50" />
            </div>
            <p className="mt-4 text-[9px] uppercase tracking-[0.24em] text-white/25">
              Finisher SFX · tap result below
            </p>
          </motion.div>
        </motion.div>
        <button
          type="button"
          onClick={() => setShowFatality(false)}
          className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/10 bg-black/50 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 backdrop-blur transition hover:text-white"
        >
          View result
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6">
      <AnimatePresence mode="wait">
        <motion.div
          key="result-card"
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45 }}
        >
          <div
            className="relative mt-3 overflow-hidden rounded-3xl border p-5 sm:p-7"
            style={{
              borderColor: playerWon ? `${character.color}55` : `${opponent.color}55`,
              background: playerWon
                ? `radial-gradient(circle at 20% 0%, ${character.color}22, transparent 55%), rgba(26,26,29,0.75)`
                : `radial-gradient(circle at 80% 0%, ${opponent.color}22, transparent 55%), rgba(26,26,29,0.75)`,
            }}
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/[0.03] blur-2xl" />

            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/35">
                  Match complete · Best of 3
                </p>
                <h2
                  className="mt-1 text-4xl font-black uppercase leading-none tracking-tight sm:text-5xl"
                  style={{
                    color: playerWon ? character.color : opponent.color,
                    textShadow: `0 0 40px ${playerWon ? character.color : opponent.color}44`,
                  }}
                >
                  {playerWon ? "Victory" : "Defeat"}
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">
                  {winnerLine}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/55">
                  <TrophyIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/35">
                    Final score
                  </p>
                  <p className="font-mono text-2xl font-black text-white">
                    {result.playerRounds} — {result.aiRounds}
                  </p>
                </div>
              </div>
            </div>

            <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="w-20 shrink-0 overflow-hidden rounded-xl border border-white/10">
                  <FighterPreview
                    color={character.color}
                    accent={character.accent}
                    element={character.element}
                    weapon={character.weapon}
                    pose={playerWon ? "special" : "hurt"}
                    className="w-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-[0.18em] text-white/30">
                    {playerWon ? "Winner" : "Runner-up"}
                  </p>
                  <p className="truncate text-base font-black" style={{ color: character.color }}>
                    {character.name}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/40">
                    {playerWon ? character.special : loserLine}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 p-3">
                <div className="w-20 shrink-0 overflow-hidden rounded-xl border border-white/10">
                  <FighterPreview
                    color={opponent.color}
                    accent={opponent.accent}
                    element={opponent.element}
                    weapon={opponent.weapon}
                    pose={playerWon ? "hurt" : "special"}
                    className="w-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-[0.18em] text-white/30">
                    {playerWon ? "Runner-up" : "Winner"}
                  </p>
                  <p className="truncate text-base font-black" style={{ color: opponent.color }}>
                    {opponent.name}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/40">
                    {playerWon ? loserLine : opponent.finisher}
                  </p>
                </div>
              </div>
            </div>

            <div className="relative mt-3 rounded-2xl border border-white/5 bg-black/20 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/30">
                  Round recap
                </p>
                <div className="flex items-center gap-2 text-[9px] font-bold text-white/30">
                  <span className="inline-flex items-center gap-1">
                    <ShieldIcon className="h-3 w-3" /> {Math.round(result.playerHealth)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FlameIcon className="h-3 w-3" /> {Math.round(result.aiHealth)}
                  </span>
                </div>
              </div>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-3">
                {result.rounds.map((round) => (
                  <div
                    key={round.round}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.025] px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[9px] font-black uppercase tracking-[0.14em] text-white/30">
                        Round {round.round}
                      </p>
                      <p className="truncate text-[11px] font-bold text-white/65">
                        {round.winner === "player" ? character.name : opponent.shortName} won
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-bold text-white/35">
                      {round.playerScore}:{round.aiScore}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onRematch}
                className={`${button} bg-team1 py-3 text-sm text-black hover:bg-yellow-300`}
              >
                <ArrowRightIcon className="h-4 w-4" />
                Rematch
              </button>
              <button type="button" onClick={onChangeOpponent} className={`${button} py-3 text-sm`} style={{ background: "rgba(255,255,255,0.08)" }}>
                <UsersIcon className="h-4 w-4" />
                Change opponent
              </button>
              <button
                type="button"
                onClick={onChangeCharacter}
                className={`${smallButton} shrink-0 justify-center whitespace-nowrap py-3 text-sm sm:w-auto`}
              >
                <DiceIcon className="h-4 w-4" />
                New fighter
              </button>
            </div>

            <div className="relative mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
              <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white/25">
                <SparklesIcon className="h-3 w-3" /> Local simulated AI · no API calls
              </p>
              <button type="button" onClick={onHome} className={smallButton}>
                <HomeIcon className="h-3.5 w-3.5" />
                Home
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
