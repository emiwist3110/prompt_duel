"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import FighterPreview from "@/components/stick-fight/FighterPreview";
import ThinkingDots from "@/components/ThinkingDots";
import {
  BoltIcon,
  CheckIcon,
  DiceIcon,
  FlameIcon,
  ShieldIcon,
  SparklesIcon,
  SwordIcon,
} from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import { elementLabel, weaponLabel } from "@/lib/stick-fight/data";
import type { StickCharacter } from "@/lib/stick-fight/types";

interface CreatorScreenProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  character: StickCharacter | null;
  generating: boolean;
  forgeStep: number;
  error: string | null;
  onForge: () => void;
  onReroll: () => void;
  onContinue: () => void;
}

const EXAMPLES = [
  "Ninja with fire sword",
  "Lightning monk with a staff",
  "Shadow queen with twin daggers",
  "Cosmic wrestler with meteor gauntlets",
  "Ice samurai with a frost katana",
  "Steel robot boxer with piston fists",
];

const FORGE_STEPS = [
  "Reading your prompt",
  "Choosing element and weapon",
  "Rolling speed, power and health",
  "Locking in a signature move",
];

function StatBar({
  label,
  value,
  display,
  color,
  icon,
}: {
  label: string;
  value: number;
  display?: string;
  color: string;
  icon: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">
        <span className="inline-flex items-center gap-1.5">
          {icon}
          {label}
        </span>
        <span className="font-mono text-white/80">{display ?? value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color, boxShadow: `0 0 12px ${color}` }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

export default function CreatorScreen({
  prompt,
  onPromptChange,
  character,
  generating,
  forgeStep,
  error,
  onForge,
  onReroll,
  onContinue,
}: CreatorScreenProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-card/70 p-5 backdrop-blur sm:p-7"
        >
          <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-team1/10 blur-3xl" />
          <div className="relative">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-team1">
              Step 01 · The forge
            </p>
            <h2 className="mt-2 text-3xl font-black leading-tight text-white sm:text-4xl">
              Describe your fighter.
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/50">
              One prompt. The forge reads the vibe, picks an element and weapon,
              then rolls a stick fighter with a signature special.
            </p>

            <label
              htmlFor="fighter-prompt"
              className="mt-6 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/40"
            >
              Fighter prompt
            </label>
            <textarea
              id="fighter-prompt"
              value={prompt}
              onChange={(event) => onPromptChange(event.target.value.slice(0, 160))}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  onForge();
                }
              }}
              rows={3}
              placeholder="Ninja with fire sword..."
              className="mt-2 w-full resize-none rounded-2xl border border-white/10 bg-background/80 px-4 py-3 text-base text-white placeholder:text-white/25 focus:border-team1 focus:outline-none focus:ring-2 focus:ring-team1/20"
              disabled={generating}
            />
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-white/30">
              <span>Be specific: archetype, element, weapon.</span>
              <span className="font-mono">{prompt.length}/160</span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => onPromptChange(example)}
                  disabled={generating}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white/55 transition hover:border-team1/40 hover:text-white disabled:opacity-40"
                >
                  {example}
                </button>
              ))}
            </div>

            {error && (
              <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onForge}
                disabled={generating || prompt.trim().length < 3}
                className={`${button} bg-team1 text-black hover:bg-yellow-300`}
              >
                {generating ? (
                  <>
                    <ThinkingDots label="Forging" />
                  </>
                ) : (
                  <>
                    <SparklesIcon className="h-5 w-5" />
                    {character ? "Re-forge fighter" : "Forge fighter"}
                  </>
                )}
              </button>
            </div>

            <div className="mt-5 rounded-2xl border border-white/5 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-white/35">
                <DiceIcon className="h-3.5 w-3.5" />
                Forge loop
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {FORGE_STEPS.map((step, index) => (
                  <div
                    key={step}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold transition ${
                      generating && index <= forgeStep
                        ? "border-team1/30 bg-team1/[0.06] text-white/80"
                        : character
                          ? "border-white/5 bg-black/20 text-white/45"
                          : "border-white/5 bg-black/20 text-white/25"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-black ${
                        generating && index <= forgeStep
                          ? "bg-team1 text-black"
                          : character
                            ? "bg-white/10 text-white/60"
                            : "bg-white/5 text-white/30"
                      }`}
                    >
                      {generating && index === forgeStep ? "•" : index + 1}
                    </span>
                    {step}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-card/60 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-team2">
              Fighter preview
            </p>
            <span className="rounded-full border border-white/10 bg-black/30 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
              Canvas
            </span>
          </div>

          <div className="relative mt-3 overflow-hidden rounded-2xl border border-white/10 bg-background/70">
            {character && !generating ? (
              <FighterPreview
                key={character.id}
                color={character.color}
                accent={character.accent}
                element={character.element}
                weapon={character.weapon}
                pose="idle"
                scale={1}
                className="w-full"
                label="Live stick preview"
              />
            ) : (
              <div className="flex aspect-[42/40] w-full flex-col items-center justify-center gap-4 px-6 text-center">
                {generating ? (
                  <>
                    <div className="relative flex h-40 w-40 items-center justify-center">
                      <div className="absolute inset-2 animate-ping rounded-full bg-team1/10" />
                      <div className="absolute inset-6 rounded-full border border-team1/30" />
                      <div className="absolute inset-0 animate-[spin_5s_linear_infinite] rounded-full border border-dashed border-team2/30" />
                      <div className="text-4xl font-black text-team1">?</div>
                    </div>
                    <div>
                      <p className="text-sm font-black uppercase tracking-[0.2em] text-white/80">
                        Forging fighter
                      </p>
                      <p className="mt-1 text-xs text-white/40">{FORGE_STEPS[forgeStep]}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex h-32 w-32 items-center justify-center rounded-full border border-dashed border-white/15 bg-white/[0.02]">
                      <SwordIcon className="h-10 w-10 text-white/20" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white/55">No fighter yet</p>
                      <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-white/30">
                        Type a prompt and hit Forge. Every result can be re-rolled
                        into a new element, weapon and stat spread.
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {character && !generating && (
            <motion.div
              key={`${character.id}-info`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mt-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3
                    className="truncate text-2xl font-black leading-tight"
                    style={{ color: character.color }}
                  >
                    {character.name}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                    {character.archetype} · {elementLabel(character.element)} ·{" "}
                    {weaponLabel(character.weapon)}
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.15em]"
                  style={{
                    borderColor: `${character.accent}55`,
                    color: character.accent,
                    background: `${character.accent}12`,
                  }}
                >
                  {character.special}
                </span>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <StatBar
                  label="Speed"
                  value={character.speed}
                  color={character.color}
                  icon={<BoltIcon className="h-3 w-3" />}
                />
                <StatBar
                  label="Power"
                  value={character.power}
                  color={character.accent}
                  icon={<FlameIcon className="h-3 w-3" />}
                />
                <StatBar
                  label="Health"
                  value={Math.round((character.health / 142) * 100)}
                  display={String(character.health)}
                  color="#22C55E"
                  icon={<ShieldIcon className="h-3 w-3" />}
                />
              </div>

              <p className="mt-3 rounded-xl border border-white/5 bg-black/20 px-3 py-2 text-xs italic leading-relaxed text-white/45">
                “{character.tagline}”
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={onReroll}
                  className={`${smallButton} flex-1 py-3`}
                >
                  <DiceIcon className="h-4 w-4" />
                  Re-roll
                </button>
                <button
                  type="button"
                  onClick={onContinue}
                  className={`${button} flex-1 bg-team1 py-3 text-sm text-black hover:bg-yellow-300`}
                >
                  Choose opponent
                  <CheckIcon className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
