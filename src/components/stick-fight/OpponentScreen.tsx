"use client";

import { motion } from "framer-motion";
import FighterPreview from "@/components/stick-fight/FighterPreview";
import {
  ArrowRightIcon,
  BoltIcon,
  FlameIcon,
  RobotIcon,
  ShieldIcon,
  SwordIcon,
} from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import { AI_OPPONENTS, getOpponent } from "@/lib/stick-fight/data";
import type { StickCharacter } from "@/lib/stick-fight/types";

interface OpponentScreenProps {
  character: StickCharacter;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onContinue: () => void;
  onBack: () => void;
}

export default function OpponentScreen({
  character,
  selectedId,
  onSelect,
  onContinue,
  onBack,
}: OpponentScreenProps) {
  const selected = selectedId ? getOpponent(selectedId) : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-team2">
            Step 02 · Pick the problem
          </p>
          <h2 className="mt-2 text-3xl font-black leading-tight text-white sm:text-4xl">
            Who gets folded?
          </h2>
          <p className="mt-2 max-w-xl text-sm text-white/50">
            Six AIs. Six egos. Each one fights with its own style, trash talk and
            special finisher.
          </p>
        </div>
        <button type="button" onClick={onBack} className={`${smallButton} self-start`}>
          <SwordIcon className="h-4 w-4" />
          Edit fighter
        </button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {AI_OPPONENTS.map((opponent, index) => {
          const active = selectedId === opponent.id;
          return (
            <motion.button
              key={opponent.id}
              type="button"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
              onClick={() => onSelect(opponent.id)}
              className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
                active
                  ? "border-white/30 bg-white/[0.08]"
                  : "border-white/10 bg-card/60 hover:border-white/20 hover:bg-white/[0.045]"
              }`}
              style={
                active
                  ? {
                      borderColor: `${opponent.color}99`,
                      boxShadow: `0 0 34px ${opponent.color}22, inset 0 0 40px ${opponent.color}0d`,
                    }
                  : undefined
              }
              aria-pressed={active}
            >
              <div
                className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full blur-2xl transition group-hover:opacity-90"
                style={{ background: `${opponent.color}26` }}
              />
              <div className="relative flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p
                    className="text-xl font-black leading-tight"
                    style={{ color: opponent.color }}
                  >
                    {opponent.name}
                  </p>
                  <p className="mt-0.5 text-[10px] font-black uppercase tracking-[0.16em] text-white/40">
                    {opponent.style}
                  </p>
                </div>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: `${opponent.color}44`,
                    background: `${opponent.color}12`,
                    color: opponent.accent,
                  }}
                >
                  <RobotIcon className="h-4.5 w-4.5" />
                </span>
              </div>

              <p className="relative mt-2 line-clamp-2 min-h-[32px] text-xs italic leading-relaxed text-white/45">
                “{opponent.quote}”
              </p>

              <div className="relative mt-3 flex items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-[0.16em] text-white/30">
                  Threat
                </span>
                <div className="flex flex-1 gap-1">
                  {Array.from({ length: 5 }).map((_, star) => (
                    <span
                      key={star}
                      className="h-1.5 flex-1 rounded-full"
                      style={{
                        background:
                          star < opponent.powerLevel ? opponent.color : "rgba(255,255,255,0.08)",
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="relative mt-3 grid grid-cols-3 gap-2 text-[9px] font-bold uppercase tracking-[0.12em] text-white/35">
                <span className="inline-flex items-center gap-1">
                  <BoltIcon className="h-3 w-3" />
                  {opponent.speed}
                </span>
                <span className="inline-flex items-center gap-1">
                  <FlameIcon className="h-3 w-3" />
                  {opponent.power}
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldIcon className="h-3 w-3" />
                  {opponent.health}
                </span>
              </div>

              {active && (
                <span className="absolute bottom-2 right-2 rounded-full bg-white px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.14em] text-black">
                  Selected
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="flex gap-3 overflow-hidden rounded-2xl border border-white/10 bg-card/60 p-3">
          <div className="w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-background/60">
            <FighterPreview
              color={character.color}
              accent={character.accent}
              element={character.element}
              weapon={character.weapon}
              pose="idle"
              className="w-full"
            />
          </div>
          <div className="min-w-0 py-1">
            <p className="text-[9px] font-black uppercase tracking-[0.22em] text-white/30">
              Your fighter
            </p>
            <p className="mt-1 truncate text-lg font-black" style={{ color: character.color }}>
              {character.name}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-white/40">
              {character.special}
            </p>
            <div className="mt-2 flex gap-3 text-[10px] font-bold text-white/45">
              <span className="inline-flex items-center gap-1">
                <BoltIcon className="h-3 w-3" /> {character.speed}
              </span>
              <span className="inline-flex items-center gap-1">
                <FlameIcon className="h-3 w-3" /> {character.power}
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldIcon className="h-3 w-3" /> {character.health}
              </span>
            </div>
          </div>
        </div>

        <div
          className="flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center"
          style={{
            borderColor: selected ? `${selected.color}44` : "rgba(255,255,255,0.1)",
            background: selected
              ? `linear-gradient(100deg, ${selected.color}14, rgba(26,26,29,0.6))`
              : undefined,
          }}
        >
          <div className="min-w-0">
            <p className="text-[9px] font-black uppercase tracking-[0.24em] text-white/30">
              {selected ? "Matchup locked" : "No opponent selected"}
            </p>
            <p className="mt-1 text-lg font-black text-white">
              {selected
                ? `${character.name} vs ${selected.name}`
                : "Pick an AI above to see the stakes."}
            </p>
            <p className="mt-0.5 line-clamp-1 text-xs text-white/40">
              {selected
                ? `${selected.personality} Finisher: ${selected.finisher}.`
                : "Best of three rounds. Your prompt is your punch."}
            </p>
          </div>
          <button
            type="button"
            onClick={onContinue}
            disabled={!selected}
            className={`${button} shrink-0 bg-team1 py-3 text-sm text-black hover:bg-yellow-300 sm:w-auto`}
          >
            Enter the arena
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
