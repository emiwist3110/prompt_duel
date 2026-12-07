"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import FighterPreview from "@/components/stick-fight/FighterPreview";
import { SkipIcon, MicIcon, MicOffIcon } from "@/components/icons";
import { smallButton } from "@/components/styles";
import { playerReply } from "@/lib/stick-fight/data";
import {
  getVoiceEngine,
  opponentVoice,
  playerVoice,
} from "@/lib/stick-fight/voice";
import type { AiOpponent, StickCharacter } from "@/lib/stick-fight/types";

interface DialogueSceneProps {
  character: StickCharacter;
  opponent: AiOpponent;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
  onComplete: () => void;
}

interface DialogueLine {
  speaker: "ai" | "player";
  text: string;
}

const TYPE_SPEED = 24;

export default function DialogueScene({
  character,
  opponent,
  voiceEnabled = true,
  onToggleVoice,
  onComplete,
}: DialogueSceneProps) {
  const lines = useMemo<DialogueLine[]>(
    () => [
      { speaker: "ai", text: opponent.trashTalk[0] },
      { speaker: "player", text: playerReply(character, opponent, 0) },
      { speaker: "ai", text: opponent.trashTalk[1] },
      { speaker: "player", text: playerReply(character, opponent, 1) },
      { speaker: "ai", text: opponent.trashTalk[2] },
      { speaker: "player", text: playerReply(character, opponent, 2) },
    ],
    [character, opponent],
  );

  const [index, setIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  const line = lines[index];
  const full = line.text;
  const fullyTyped = charCount >= full.length;
  const exchange = Math.floor(index / 2) + 1;

  useEffect(() => {
    setCharCount(0);
  }, [index]);

  useEffect(() => {
    if (charCount >= full.length) return;
    const timer = window.setTimeout(() => {
      setCharCount((current) => Math.min(full.length, current + 1));
    }, TYPE_SPEED);
    return () => window.clearTimeout(timer);
  }, [charCount, full.length]);

  useEffect(() => {
    if (!voiceEnabled) {
      setSpeaking(false);
      return;
    }

    const engine = getVoiceEngine();
    const profile = line.speaker === "ai" ? opponentVoice(opponent.id) : playerVoice();
    setSpeaking(true);
    void engine.speak(full, profile, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });

    return () => {
      engine.cancel();
      setSpeaking(false);
    };
  }, [index, full, line.speaker, opponent.id, voiceEnabled]);

  const skip = () => {
    getVoiceEngine().cancel();
    onComplete();
  };

  const advance = () => {
    if (!fullyTyped) {
      setCharCount(full.length);
      return;
    }
    if (index < lines.length - 1) {
      setIndex((current) => current + 1);
    } else {
      skip();
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const isAi = line.speaker === "ai";
  const speakerName = isAi ? opponent.name : character.name;
  const speakerColor = isAi ? opponent.color : character.color;
  const speakerAccent = isAi ? opponent.accent : character.accent;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px)] w-full max-w-5xl flex-col px-4 pb-10 sm:px-6">
      <div className="flex items-center justify-between py-4">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30">
            Pre-fight dialogue
          </p>
          <p className="mt-1 text-[10px] font-black uppercase tracking-[0.22em] text-team2">
            Exchange {exchange} of 3 · Tap to continue
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onToggleVoice && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onToggleVoice();
              }}
              aria-pressed={voiceEnabled}
              aria-label={voiceEnabled ? "Turn voices off" : "Turn voices on"}
              className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-[10px] font-black uppercase tracking-[0.12em] transition ${
                voiceEnabled
                  ? "border-team1/35 bg-team1/10 text-team1"
                  : "border-white/10 bg-white/5 text-white/35"
              }`}
            >
              {voiceEnabled ? (
                <MicIcon className="h-3.5 w-3.5" />
              ) : (
                <MicOffIcon className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Voice</span>
              {voiceEnabled ? "On" : "Off"}
            </button>
          )}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              skip();
            }}
            className={smallButton}
          >
            <SkipIcon className="h-3.5 w-3.5" />
            Skip
          </button>
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label="Continue dialogue"
        onClick={advance}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            advance();
          }
        }}
        className="flex flex-1 flex-col justify-center outline-none focus-visible:ring-2 focus-visible:ring-team1/50 focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1 sm:gap-3">
          <motion.div
            className={`overflow-hidden rounded-2xl border bg-background/60 transition ${
              isAi ? "opacity-40 grayscale" : "opacity-100"
            }`}
            style={{
              borderColor: isAi ? "rgba(255,255,255,0.08)" : `${character.color}44`,
            }}
            animate={{ scale: isAi ? 0.94 : 1 }}
          >
            <FighterPreview
              color={character.color}
              accent={character.accent}
              element={character.element}
              weapon={character.weapon}
              pose={isAi ? "idle" : "special"}
              className="w-full"
            />
            <p className="truncate px-2 pb-2 text-center text-[10px] font-black uppercase tracking-[0.14em] text-white/50">
              {character.name}
            </p>
          </motion.div>

          <div className="flex flex-col items-center pb-8">
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/25">
              {index + 1}/{lines.length}
            </span>
            <span className="mt-1 text-2xl font-black text-white/15">VS</span>
            <div className="mt-2 flex gap-1">
              {lines.map((item, dot) => (
                <span
                  key={dot}
                  className="h-1.5 w-1.5 rounded-full transition"
                  style={{
                    background:
                      dot === index
                        ? speakerColor
                        : dot < index
                          ? "rgba(255,255,255,0.35)"
                          : "rgba(255,255,255,0.1)",
                  }}
                />
              ))}
            </div>
          </div>

          <motion.div
            className={`overflow-hidden rounded-2xl border bg-background/60 transition ${
              isAi ? "opacity-100" : "opacity-40 grayscale"
            }`}
            style={{
              borderColor: isAi ? `${opponent.color}55` : "rgba(255,255,255,0.08)",
            }}
            animate={{ scale: isAi ? 1 : 0.94 }}
          >
            <FighterPreview
              color={opponent.color}
              accent={opponent.accent}
              element={opponent.element}
              weapon={opponent.weapon}
              pose={isAi ? "special" : "idle"}
              className="w-full"
            />
            <p className="truncate px-2 pb-2 text-center text-[10px] font-black uppercase tracking-[0.14em] text-white/50">
              {opponent.name}
            </p>
          </motion.div>
        </div>

        <div className="relative mt-4 min-h-[190px] sm:min-h-[170px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="relative overflow-hidden rounded-2xl border bg-card/85 p-4 backdrop-blur sm:p-5"
              style={{
                borderColor: `${speakerColor}55`,
                boxShadow: `0 0 40px ${speakerColor}14`,
              }}
            >
              <div
                className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl"
                style={{ background: `${speakerColor}20` }}
              />
              <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: speakerColor, boxShadow: `0 0 10px ${speakerColor}` }}
                  />
                  <span
                    className="text-[10px] font-black uppercase tracking-[0.22em]"
                    style={{ color: speakerAccent }}
                  >
                    {speakerName}
                  </span>
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.16em] text-white/30">
                  {isAi ? "Simulated AI" : "You"} · {voiceEnabled ? (speaking ? "Voice" : "CC") : "Muted"}
                </span>
              </div>
              <p className="relative mt-3 text-[15px] font-medium leading-relaxed text-white/90 sm:text-lg">
                {full.slice(0, charCount)}
                {!fullyTyped && (
                  <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-white/70 align-middle" />
                )}
              </p>
              <div className="relative mt-3 flex items-center justify-between">
                <span className="text-[9px] uppercase tracking-[0.18em] text-white/25">
                  {character.tagline.slice(0, 52)}
                </span>
                {fullyTyped && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                    className="shrink-0 text-[9px] font-black uppercase tracking-[0.18em] text-white/50"
                  >
                    {index === lines.length - 1 ? "Tap to fight →" : "Tap to continue →"}
                  </motion.span>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10" />
          <span className="text-[9px] font-bold uppercase tracking-[0.26em] text-white/20">
            Tap anywhere · Space / Enter
          </span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10" />
        </div>
      </div>
    </div>
  );
}
