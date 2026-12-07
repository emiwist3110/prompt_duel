"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import PhaserArena from "@/components/stick-fight/PhaserArena";
import ThinkingDots from "@/components/ThinkingDots";
import {
  ArrowRightIcon,
  BoltIcon,
  CheckIcon,
  ClockIcon,
  FlameIcon,
  SendIcon,
  ShieldIcon,
  SkipIcon,
  SparklesIcon,
  SwordIcon,
} from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import {
  resolveRound,
  suggestAttacks,
} from "@/lib/stick-fight/data";
import {
  announcerVoice,
  getVoiceEngine,
} from "@/lib/stick-fight/voice";
import type {
  AiOpponent,
  ArenaFighter,
  ArenaRoundEnd,
  ArenaRoundPlan,
  FighterSide,
  MatchResult,
  RoundOutcome,
  StickCharacter,
} from "@/lib/stick-fight/types";

export type StickSfx =
  | "click"
  | "whoosh"
  | "hit"
  | "punch"
  | "kick"
  | "block"
  | "ko"
  | "crowd"
  | "special"
  | "announce"
  | "victory"
  | "defeat";

type Stage = "announce" | "ready" | "judging" | "fight" | "result";

interface FightScreenProps {
  character: StickCharacter;
  opponent: AiOpponent;
  playSfx: (kind: StickSfx) => void;
  onComplete: (result: MatchResult) => void;
  onQuit: () => void;
}

function HealthBar({
  fighter,
  health,
  max,
  rounds,
  side,
}: {
  fighter: ArenaFighter;
  health: number;
  max: number;
  rounds: number;
  side: "player" | "ai";
}) {
  const percent = Math.max(0, Math.min(100, (health / Math.max(1, max)) * 100));
  const low = percent <= 30;
  return (
    <div className={side === "ai" ? "text-right" : "text-left"}>
      <div className="flex items-center justify-between gap-2">
        <p
          className={`truncate text-sm font-black uppercase tracking-[0.08em] ${
            side === "ai" ? "order-2" : ""
          }`}
          style={{ color: fighter.color }}
        >
          {fighter.name}
        </p>
        <span className="shrink-0 font-mono text-[10px] font-bold text-white/45">
          {Math.round(health)}/{max}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        {side === "ai" ? (
          <>
            <div className="flex shrink-0 gap-1">
              {[0, 1, 2].map((pip) => (
                <span
                  key={pip}
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    background: pip < rounds ? fighter.accent : "rgba(255,255,255,0.14)",
                    boxShadow: pip < rounds ? `0 0 8px ${fighter.accent}` : undefined,
                  }}
                />
              ))}
            </div>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-white/10 bg-black/50">
              <motion.div
                className="ml-auto h-full rounded-full"
                style={{
                  background: low
                    ? "linear-gradient(90deg, #EF4444, #F97316)"
                    : `linear-gradient(90deg, ${fighter.color}, ${fighter.accent})`,
                  boxShadow: `0 0 14px ${fighter.color}88`,
                }}
                initial={false}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.55, ease: "easeOut" }}
              />
            </div>
          </>
        ) : (
          <>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-white/10 bg-black/50">
              <motion.div
                className="h-full rounded-full"
                style={{
                  background: low
                    ? "linear-gradient(90deg, #F97316, #EF4444)"
                    : `linear-gradient(90deg, ${fighter.accent}, ${fighter.color})`,
                  boxShadow: `0 0 14px ${fighter.color}88`,
                }}
                initial={false}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.55, ease: "easeOut" }}
              />
            </div>
            <div className="flex shrink-0 gap-1">
              {[0, 1, 2].map((pip) => (
                <span
                  key={pip}
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    background: pip < rounds ? fighter.accent : "rgba(255,255,255,0.14)",
                    boxShadow: pip < rounds ? `0 0 8px ${fighter.accent}` : undefined,
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-white/30">
        {side === "player" ? "You" : "Opponent"} · {fighter.element}
      </p>
    </div>
  );
}

export default function FightScreen({
  character,
  opponent,
  playSfx,
  onComplete,
  onQuit,
}: FightScreenProps) {
  const [round, setRound] = useState(1);
  const [stage, setStage] = useState<Stage>("announce");
  const [announcePhase, setAnnouncePhase] = useState<"title" | "fight" | null>("title");
  const [prompt, setPrompt] = useState("");
  const [playerHealth, setPlayerHealth] = useState(character.health);
  const [aiHealth, setAiHealth] = useState(opponent.health);
  const [clock, setClock] = useState(60);
  const [outcome, setOutcome] = useState<RoundOutcome | null>(null);
  const [outcomes, setOutcomes] = useState<RoundOutcome[]>([]);
  const [playerRounds, setPlayerRounds] = useState(0);
  const [aiRounds, setAiRounds] = useState(0);
  const [plan, setPlan] = useState<ArenaRoundPlan | null>(null);
  const [roundEnd, setRoundEnd] = useState<ArenaRoundEnd | null>(null);
  const [combo, setCombo] = useState<{ count: number; side: FighterSide; key: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  const comboTimerRef = useRef<number | null>(null);
  const roundEndedRef = useRef(false);
  const playRef = useRef(playSfx);
  playRef.current = playSfx;

  const player = {
    name: character.name,
    color: character.color,
    accent: character.accent,
    element: character.element,
    weapon: character.weapon,
    speed: character.speed,
    power: character.power,
    health: character.health,
  } satisfies ArenaFighter;

  const ai = {
    name: opponent.name,
    color: opponent.color,
    accent: opponent.accent,
    element: opponent.element,
    weapon: opponent.weapon,
    speed: opponent.speed,
    power: opponent.power,
    health: opponent.health,
  } satisfies ArenaFighter;

  const clearTimers = () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
    if (comboTimerRef.current !== null) {
      window.clearTimeout(comboTimerRef.current);
      comboTimerRef.current = null;
    }
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    roundEndedRef.current = false;
    setStage("announce");
    setAnnouncePhase("title");
    setPlan(null);
    setOutcome(null);
    setRoundEnd(null);
    setCombo(null);
    setClock(60);
    setPlayerHealth(character.health);
    setAiHealth(opponent.health);
    setPrompt("");
    setError(null);
    playRef.current("announce");

    const titleTimer = window.setTimeout(() => {
      setAnnouncePhase("fight");
      playRef.current("announce");
      const engine = getVoiceEngine();
      if (engine.isEnabled()) {
        void engine.speak(
          round === 3 ? "Final round. Fight!" : `Round ${round}. Fight!`,
          announcerVoice(),
          { interrupt: true },
        );
      }
    }, 1350);
    const readyTimer = window.setTimeout(() => {
      setAnnouncePhase(null);
      setStage("ready");
    }, 2300);

    timersRef.current.push(titleTimer, readyTimer);
    return () => {
      window.clearTimeout(titleTimer);
      window.clearTimeout(readyTimer);
      getVoiceEngine().cancel();
    };
  }, [round, character.health, opponent.health]);

  const suggestions = suggestAttacks(character);
  const matchComplete = Boolean(
    outcome &&
      (outcome.playerRounds >= 2 || outcome.aiRounds >= 2 || outcome.round >= 3),
  );

  const finishRound = (result: ArenaRoundEnd) => {
    if (roundEndedRef.current) return;
    roundEndedRef.current = true;
    setRoundEnd(result);
    setPlayerHealth(result.playerHealth);
    setAiHealth(result.aiHealth);
    setStage("result");
  };

  const handleCombo = (count: number, side: FighterSide) => {
    setCombo({ count, side, key: Date.now() });
    if (comboTimerRef.current !== null) window.clearTimeout(comboTimerRef.current);
    comboTimerRef.current = window.setTimeout(() => setCombo(null), 1200);
  };

  const submitPrompt = () => {
    if (stage !== "ready") return;
    if (prompt.trim().length < 3) {
      setError("Give the fighter something to work with. At least a few words.");
      return;
    }
    setError(null);
    setStage("judging");
    playRef.current("click");

    const judgeTimer = window.setTimeout(() => {
      const result = resolveRound({
        round,
        character,
        opponent,
        playerPrompt: prompt,
        playerRounds,
        aiRounds,
      });

      setOutcome(result);
      setOutcomes((current) => [...current, result]);
      setPlayerRounds(result.playerRounds);
      setAiRounds(result.aiRounds);
      setStage("fight");
      setPlan(result.plan);
      playRef.current(result.special ? "special" : "whoosh");

      // Safety net: if WebGL/Phaser cannot finish the choreography, the round
      // still resolves instead of trapping the player in the arena.
      const watchdog = window.setTimeout(() => {
        finishRound({
          winner: result.winner,
          playerHealth: result.playerHealth,
          aiHealth: result.aiHealth,
          ko: true,
          timeout: false,
          maxCombo: result.maxCombo,
          duration: result.plan.duration,
        });
      }, result.plan.duration + 5000);
      timersRef.current.push(watchdog);
    }, 1250);

    timersRef.current.push(judgeTimer);
  };

  const nextRound = () => {
    if (!outcome) return;
    if (matchComplete) {
      const winner = outcome.playerRounds > outcome.aiRounds ? "player" : "ai";
      const finalResult: MatchResult = {
        winner,
        rounds: outcomes,
        playerRounds: outcome.playerRounds,
        aiRounds: outcome.aiRounds,
        playerHealth: roundEnd?.playerHealth ?? outcome.playerHealth,
        aiHealth: roundEnd?.aiHealth ?? outcome.aiHealth,
        fatality: outcome.plan.fatality || outcome.special,
        specialFinish: outcome.special,
        finalMove: outcome.move,
      };
      playRef.current(winner === "player" ? "victory" : "defeat");
      onComplete(finalResult);
      return;
    }

    playRef.current("click");
    setRound((current) => current + 1);
  };

  const roundTitle = round === 1 ? "ROUND 1" : round === 2 ? "ROUND 2" : "FINAL ROUND";
  const clockLow = clock <= 10;

  return (
    <div className="mx-auto w-full max-w-5xl px-3 pb-14 sm:px-6">
      <div className="flex items-center justify-between gap-3 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-team1/25 bg-team1/10 text-team1">
            <SwordIcon className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.26em] text-white/30">
              Stick Fight · Best of 3
            </p>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-white/70">
              Round {round} · First to 2
            </p>
          </div>
        </div>
        <button type="button" onClick={onQuit} className={smallButton}>
          Forfeit
        </button>
      </div>

      <div className="rounded-3xl border border-white/10 bg-card/50 p-3 sm:p-4">
        <div className="mb-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          <HealthBar
            fighter={player}
            health={playerHealth}
            max={character.health}
            rounds={playerRounds}
            side="player"
          />

          <div className="flex flex-col items-center">
            <span className="text-[8px] font-black uppercase tracking-[0.22em] text-white/30">
              {round === 3 ? "Final" : `Round ${round}`}
            </span>
            <span
              className={`flex items-center gap-1 font-mono text-2xl font-black leading-none ${
                clockLow ? "animate-pulse text-red-400" : "text-white"
              }`}
            >
              <ClockIcon className="h-3.5 w-3.5 opacity-50" />
              {String(Math.max(0, clock)).padStart(2, "0")}
            </span>
            <span className="mt-0.5 text-[7px] font-bold uppercase tracking-[0.2em] text-white/20">
              seconds
            </span>
          </div>

          <HealthBar
            fighter={ai}
            health={aiHealth}
            max={opponent.health}
            rounds={aiRounds}
            side="ai"
          />
        </div>

        <motion.div
          key={round}
          initial={{ scale: 1.025 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative"
        >
          <PhaserArena
            player={player}
            ai={ai}
            plan={plan}
            onHealth={(nextPlayerHealth, nextAiHealth) => {
              setPlayerHealth(nextPlayerHealth);
              setAiHealth(nextAiHealth);
            }}
            onClock={setClock}
            onRoundEnd={finishRound}
            onSfx={(kind) => playRef.current(kind)}
            onCombo={handleCombo}
          />

          <AnimatePresence>
            {stage === "announce" && announcePhase && (
              <motion.div
                key={`${round}-${announcePhase}`}
                className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden rounded-3xl bg-black/45 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,214,10,0.13),transparent_60%)]" />
                <motion.p
                  initial={{ scale: 1.7, opacity: 0, letterSpacing: "0.4em" }}
                  animate={{ scale: 1, opacity: 1, letterSpacing: "0.06em" }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 130, damping: 14 }}
                  className={`relative px-4 text-center font-black uppercase leading-none ${
                    announcePhase === "fight"
                      ? "text-6xl text-team1 drop-shadow-[0_0_35px_rgba(255,214,10,0.6)] sm:text-8xl"
                      : "text-5xl text-white drop-shadow-[0_0_28px_rgba(255,255,255,0.25)] sm:text-7xl"
                  }`}
                >
                  {announcePhase === "fight" ? "FIGHT!" : roundTitle}
                </motion.p>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.22 }}
                  className="relative mt-3 text-[9px] font-black uppercase tracking-[0.3em] text-white/35"
                >
                  {announcePhase === "fight"
                    ? "Prompt lands. Health drops."
                    : `${character.name} vs ${opponent.name}`}
                </motion.p>
                <div className="relative mt-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-team1" />
                  <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/35">
                    Announcer · crowd · hit sync
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {combo && stage === "fight" && (
              <motion.div
                key={combo.key}
                initial={{ opacity: 0, scale: 0.7, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="pointer-events-none absolute right-4 top-14 z-20 rounded-xl border px-3 py-1.5 text-center backdrop-blur"
                style={{
                  borderColor:
                    combo.side === "player" ? `${character.accent}66` : `${opponent.accent}66`,
                  background: "rgba(0,0,0,0.55)",
                }}
              >
                <p
                  className="font-mono text-xl font-black leading-none"
                  style={{
                    color: combo.side === "player" ? character.accent : opponent.accent,
                  }}
                >
                  {combo.count}x
                </p>
                <p className="text-[8px] font-black uppercase tracking-[0.18em] text-white/45">
                  Combo
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      <div className="mt-4">
        <AnimatePresence mode="wait">
          {stage === "result" && outcome ? (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="overflow-hidden rounded-2xl border border-white/10 bg-card/70"
            >
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 px-4 py-3"
                style={{
                  background:
                    outcome.winner === "player"
                      ? `linear-gradient(90deg, ${character.color}16, transparent)`
                      : `linear-gradient(270deg, ${opponent.color}16, transparent)`,
                }}
              >
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.24em] text-white/35">
                    Round {outcome.round} verdict
                  </p>
                  <p className="mt-0.5 text-lg font-black text-white">
                    {outcome.winner === "player"
                      ? `${character.name} takes the exchange`
                      : `${opponent.name} reads you clean`}
                  </p>
                </div>
                <span
                  className="rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em]"
                  style={{
                    borderColor:
                      outcome.winner === "player" ? `${character.accent}44` : `${opponent.accent}44`,
                    color: outcome.winner === "player" ? character.accent : opponent.accent,
                    background:
                      outcome.winner === "player" ? `${character.accent}10` : `${opponent.accent}10`,
                  }}
                >
                  {roundEnd?.timeout ? "Time" : "K.O."} · {outcome.plan.maxCombo}x combo
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 border-b border-white/5 px-3 py-2.5 sm:px-4">
                <div>
                  <p className="text-[8px] font-black uppercase tracking-[0.18em] text-white/30">
                    Damage
                  </p>
                  <p className="font-mono text-sm font-black text-white/75">
                    {outcome.winner === "player" ? outcome.playerDamage : outcome.aiDamage}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-[8px] font-black uppercase tracking-[0.18em] text-white/30">
                    Max combo
                  </p>
                  <p className="font-mono text-sm font-black text-white/75">
                    {outcome.plan.maxCombo} hits
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[8px] font-black uppercase tracking-[0.18em] text-white/30">
                    Fight time
                  </p>
                  <p className="font-mono text-sm font-black text-white/75">
                    {((roundEnd?.duration ?? 0) / 1000).toFixed(1)}s
                  </p>
                </div>
              </div>

              <div className="grid gap-2 p-3 sm:grid-cols-2 sm:p-4">
                <div
                  className="rounded-xl border p-3"
                  style={{
                    borderColor:
                      outcome.winner === "player"
                        ? `${character.color}55`
                        : "rgba(255,255,255,0.07)",
                    background: outcome.winner === "player" ? `${character.color}0d` : "rgba(0,0,0,0.2)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase tracking-[0.18em] text-white/40">
                      Your prompt
                    </span>
                    <span className="text-[9px] font-bold text-white/25">
                      {outcome.winner === "player" ? "WINNER" : ""}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 min-h-[34px] text-xs leading-relaxed text-white/65">
                    “{outcome.playerPrompt}”
                  </p>
                  <p className="mt-2 font-mono text-2xl font-black" style={{ color: character.color }}>
                    {outcome.playerScore}
                  </p>
                </div>
                <div
                  className="rounded-xl border p-3"
                  style={{
                    borderColor:
                      outcome.winner === "ai" ? `${opponent.color}55` : "rgba(255,255,255,0.07)",
                    background: outcome.winner === "ai" ? `${opponent.color}0d` : "rgba(0,0,0,0.2)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase tracking-[0.18em] text-white/40">
                      {opponent.name}&apos;s prompt
                    </span>
                    <span className="text-[9px] font-bold text-white/25">
                      {outcome.winner === "ai" ? "WINNER" : ""}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 min-h-[34px] text-xs leading-relaxed text-white/65">
                    “{outcome.aiPrompt}”
                  </p>
                  <p className="mt-2 font-mono text-2xl font-black" style={{ color: opponent.color }}>
                    {outcome.aiScore}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-white/5 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <p className="text-xs leading-relaxed text-white/45">{outcome.summary}</p>
                <button
                  type="button"
                  onClick={nextRound}
                  className={`${button} shrink-0 bg-team1 py-3 text-sm text-black hover:bg-yellow-300 sm:w-auto`}
                >
                  {matchComplete ? "Finish the fight" : "Next round"}
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ) : stage === "judging" ? (
            <motion.div
              key="judging"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-team1/25 bg-team1/[0.04] p-5"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-team1/30 bg-team1/10 text-team1">
                  <SparklesIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.16em] text-white/80">
                    <ThinkingDots label="Judging prompt" />
                  </p>
                  <p className="mt-0.5 text-xs text-white/40">
                    {opponent.name} is already typing something disrespectful.
                  </p>
                </div>
              </div>
              <p className="mt-3 rounded-xl border border-white/5 bg-black/20 px-3 py-2 text-xs italic text-white/50">
                “{prompt}”
              </p>
            </motion.div>
          ) : stage === "fight" ? (
            <motion.div
              key="fight"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-white/10 bg-black/40 px-4 py-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-team1/25 bg-team1/10 text-team1">
                    <BoltIcon className="h-4 w-4 animate-pulse" />
                  </span>
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-white/70">
                      Exchange live
                    </p>
                    <p className="text-[11px] text-white/35">
                      {outcome?.winner === "player"
                        ? `${character.name} is pressing the advantage`
                        : `${opponent.name} is countering the read`}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-lg font-black text-white/50">
                  {outcome?.playerScore} — {outcome?.aiScore}
                </span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/5">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background:
                      outcome?.winner === "player"
                        ? `linear-gradient(90deg, ${character.color}, ${character.accent})`
                        : `linear-gradient(90deg, ${opponent.color}, ${opponent.accent})`,
                  }}
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{
                    duration: Math.max(
                      2,
                      ((outcome?.plan.duration ?? 8000) - 2300) / 1000,
                    ),
                    ease: "linear",
                  }}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`rounded-2xl border border-white/10 bg-card/60 p-4 transition ${
                stage === "announce" ? "opacity-45" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.24em] text-team1">
                    {stage === "announce" ? "Wait for the bell" : "Your move"}
                  </p>
                  <h3 className="mt-0.5 text-lg font-black text-white">
                    {stage === "announce" ? `${roundTitle} loading...` : "Write the attack."}
                  </h3>
                </div>
                <div className="hidden shrink-0 items-center gap-2 text-[9px] font-bold uppercase tracking-[0.14em] text-white/30 sm:flex">
                  <span className="inline-flex items-center gap-1">
                    <BoltIcon className="h-3 w-3" /> {character.speed}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FlameIcon className="h-3 w-3" /> {character.power}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldIcon className="h-3 w-3" /> {playerHealth}
                  </span>
                </div>
              </div>

              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value.slice(0, 220))}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    submitPrompt();
                  }
                }}
                rows={3}
                disabled={stage !== "ready"}
                placeholder={`Turn your ${character.element} ${character.weapon} into a complete attack...`}
                className="mt-3 w-full resize-none rounded-xl border border-white/10 bg-background/80 px-3 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-team1 focus:outline-none disabled:opacity-50"
              />

              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setPrompt(suggestion)}
                    disabled={stage !== "ready"}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-white/45 transition hover:border-team1/35 hover:text-white disabled:opacity-40"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              {error && (
                <p className="mt-2 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-300">
                  {error}
                </p>
              )}

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/25">
                  {prompt.length}/220 · More detail = more damage
                </span>
                <button
                  type="button"
                  onClick={submitPrompt}
                  disabled={stage !== "ready" || prompt.trim().length < 3}
                  className={`${button} w-auto bg-team1 px-5 py-2.5 text-sm text-black hover:bg-yellow-300`}
                >
                  <SendIcon className="h-4 w-4" />
                  Land it
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {outcomes.length > 0 && stage !== "result" && (
        <div className="mt-3 flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-white/25">
          <CheckIcon className="h-3 w-3" />
          {outcomes.map((item) => (
            <span key={item.round} className="rounded-full border border-white/10 px-2 py-0.5">
              R{item.round} {item.winner === "player" ? "You" : opponent.shortName}
            </span>
          ))}
          {stage !== "announce" && (
            <span className="inline-flex items-center gap-1 text-white/20">
              <SkipIcon className="h-3 w-3" /> Tap Land it to attack
            </span>
          )}
        </div>
      )}
    </div>
  );
}
