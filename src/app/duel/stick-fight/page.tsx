"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CreatorScreen from "@/components/stick-fight/CreatorScreen";
import OpponentScreen from "@/components/stick-fight/OpponentScreen";
import VsIntro from "@/components/stick-fight/VsIntro";
import DialogueScene from "@/components/stick-fight/DialogueScene";
import FightScreen, { type StickSfx } from "@/components/stick-fight/FightScreen";
import ResultScreen from "@/components/stick-fight/ResultScreen";
import {
  ArrowLeftIcon,
  GamepadIcon,
  MicIcon,
  MicOffIcon,
  MusicIcon,
  VolumeIcon,
  VolumeXIcon,
} from "@/components/icons";
import { ArenaAudio } from "@/lib/stick-fight/audio";
import { generateCharacter, getOpponent } from "@/lib/stick-fight/data";
import { getVoiceEngine } from "@/lib/stick-fight/voice";
import type {
  MatchResult,
  StickCharacter,
  StickFightPhase,
} from "@/lib/stick-fight/types";

const CHARACTER_KEY = "prompt-duel:stick-fighter";
const SETTINGS_KEY = "prompt-duel:stick-settings";
const START_PROMPT = "Ninja with fire sword";

interface StickSettings {
  sfx: boolean;
  dialogue: boolean;
  voice: boolean;
}

const DEFAULT_SETTINGS: StickSettings = { sfx: true, dialogue: true, voice: true };

const PHASE_COPY: Record<StickFightPhase, { eyebrow: string; title: string }> = {
  create: { eyebrow: "Step 01", title: "Forge your fighter" },
  opponent: { eyebrow: "Step 02", title: "Choose your AI" },
  intro: { eyebrow: "VS Intro", title: "No backing out now" },
  dialogue: { eyebrow: "Pre-fight", title: "Words before damage" },
  fight: { eyebrow: "Live", title: "Best of three" },
  finish: { eyebrow: "Finish", title: "It is over" },
  result: { eyebrow: "Result", title: "Receipts" },
};

export default function StickFightPage() {
  const [phase, setPhase] = useState<StickFightPhase>("create");
  const [prompt, setPrompt] = useState(START_PROMPT);
  const [character, setCharacter] = useState<StickCharacter | null>(null);
  const [generating, setGenerating] = useState(false);
  const [forgeStep, setForgeStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [settings, setSettings] = useState<StickSettings>(DEFAULT_SETTINGS);
  const [musicOn, setMusicOn] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const audioRef = useRef<ArenaAudio | null>(null);
  const variationRef = useRef(0);
  const forgeTimersRef = useRef<number[]>([]);
  const sfxRef = useRef(settings.sfx);
  sfxRef.current = settings.sfx;

  const getAudio = (): ArenaAudio => {
    if (!audioRef.current) audioRef.current = new ArenaAudio();
    return audioRef.current;
  };

  const playSfx = (kind: StickSfx) => {
    if (!sfxRef.current) return;
    const audio = getAudio();
    switch (kind) {
      case "click":
        audio.click();
        break;
      case "whoosh":
        audio.whoosh();
        break;
      case "hit":
        audio.hit();
        break;
      case "punch":
        audio.punch();
        break;
      case "kick":
        audio.kick();
        break;
      case "block":
        audio.block();
        break;
      case "ko":
        audio.ko();
        break;
      case "crowd":
        audio.crowd();
        break;
      case "special":
        audio.special();
        break;
      case "announce":
        audio.announce();
        break;
      case "victory":
        audio.victory();
        break;
      case "defeat":
        audio.defeat();
        break;
    }
  };

  useEffect(() => {
    setHydrated(true);
    try {
      const storedCharacter = window.localStorage.getItem(CHARACTER_KEY);
      if (storedCharacter) {
        const parsed = JSON.parse(storedCharacter) as StickCharacter;
        if (parsed && typeof parsed.id === "string" && typeof parsed.name === "string") {
          setCharacter(parsed);
          if (parsed.prompt) setPrompt(parsed.prompt);
        }
      }
      const storedSettings = window.localStorage.getItem(SETTINGS_KEY);
      if (storedSettings) {
        const parsed = JSON.parse(storedSettings) as Partial<StickSettings>;
        setSettings({
          sfx: parsed.sfx !== false,
          dialogue: parsed.dialogue !== false,
          voice: parsed.voice !== false,
        });
      }
    } catch {
      // localStorage can be unavailable; defaults are fine.
    }
    return () => {
      forgeTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      getVoiceEngine().cancel();
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (character) {
        window.localStorage.setItem(CHARACTER_KEY, JSON.stringify(character));
      }
    } catch {
      // Ignore storage failures.
    }
  }, [character, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage failures.
    }
  }, [settings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const engine = getVoiceEngine();
    engine.setEnabled(settings.voice);
    if (!settings.voice) engine.cancel();
  }, [settings.voice, hydrated]);

  const clearForgeTimers = () => {
    forgeTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    forgeTimersRef.current = [];
  };

  const runForge = () => {
    if (generating) return;
    if (prompt.trim().length < 3) {
      setError("Give the forge at least three characters. Make it mean something.");
      return;
    }
    setError(null);
    setGenerating(true);
    setForgeStep(0);
    setResult(null);
    setPhase("create");
    playSfx("click");
    clearForgeTimers();

    const variation = variationRef.current + 1;
    variationRef.current = variation;

    [1, 2, 3].forEach((step) => {
      forgeTimersRef.current.push(
        window.setTimeout(() => setForgeStep(step), 320 * step),
      );
    });

    forgeTimersRef.current.push(
      window.setTimeout(() => {
        const fighter = generateCharacter(prompt, variation);
        setCharacter(fighter);
        setGenerating(false);
        setForgeStep(3);
        playSfx("special");
      }, 1350),
    );
  };

  const forgeAgain = () => {
    runForge();
  };

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    const audio = getAudio();
    audio.ensure();
    audio.setMusicEnabled(next);
  };

  const toggleSfx = () => {
    const next = !settings.sfx;
    setSettings((current) => ({ ...current, sfx: next }));
    if (next) {
      const audio = getAudio();
      audio.ensure();
      audio.click();
    }
  };

  const toggleDialogue = () => {
    setSettings((current) => ({ ...current, dialogue: !current.dialogue }));
    playSfx("click");
  };

  const toggleVoice = () => {
    const next = !settings.voice;
    setSettings((current) => ({ ...current, voice: next }));
    const engine = getVoiceEngine();
    engine.setEnabled(next);
    if (!next) engine.cancel();
    playSfx("click");
  };

  const chooseOpponent = (id: string) => {
    setSelectedId(id);
    playSfx("click");
  };

  const goToOpponent = () => {
    if (!character) return;
    setPhase("opponent");
    playSfx("click");
  };

  const goToIntro = () => {
    if (!character || !selectedId) return;
    playSfx("click");
    setResult(null);
    setPhase("intro");
  };

  const beginRun = () => {
    if (!character || !selectedId) return;
    playSfx("click");
    setPhase(settings.dialogue ? "dialogue" : "fight");
  };

  const startFight = () => {
    setPhase("fight");
  };

  const opponent = selectedId ? getOpponent(selectedId) : null;
  const copy = PHASE_COPY[phase];

  const rematch = () => {
    playSfx("click");
    setResult(null);
    setPhase("intro");
  };

  const changeOpponent = () => {
    playSfx("click");
    setResult(null);
    setPhase("opponent");
  };

  const changeCharacter = () => {
    playSfx("click");
    setResult(null);
    setPhase("create");
  };

  return (
    <div className="min-h-screen bg-background text-white">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-32 top-0 h-80 w-80 rounded-full bg-team1/[0.055] blur-3xl" />
        <div className="absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-team2/[0.06] blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-purple-500/[0.04] blur-3xl" />
      </div>

      <header className="sticky top-0 z-40 border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Prompt Duel home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeftIcon className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.28em] text-white/30">
                <GamepadIcon className="h-3 w-3 text-team1" />
                Prompt Duel · Stick Fight
              </p>
              <p className="truncate text-sm font-black text-white/85">
                <span className="text-team1">{copy.eyebrow}</span>
                <span className="mx-1.5 text-white/20">/</span>
                {copy.title}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {phase !== "fight" && phase !== "result" && (
              <button
                type="button"
                onClick={toggleDialogue}
                aria-pressed={settings.dialogue}
                title="Toggle pre-fight dialogue"
                className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-[10px] font-black uppercase tracking-[0.12em] transition ${
                  settings.dialogue
                    ? "border-team2/35 bg-team2/10 text-team2"
                    : "border-white/10 bg-white/5 text-white/35"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${settings.dialogue ? "bg-team2" : "bg-white/25"}`}
                />
                <span className="hidden sm:inline">Talk</span>
                {settings.dialogue ? "On" : "Off"}
              </button>
            )}
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={settings.voice}
              aria-label={settings.voice ? "Turn pre-fight voices off" : "Turn pre-fight voices on"}
              title="Pre-fight voices"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                settings.voice
                  ? "border-team1/40 bg-team1/10 text-team1"
                  : "border-white/10 bg-white/5 text-white/35 hover:text-white"
              }`}
            >
              {settings.voice ? <MicIcon className="h-4 w-4" /> : <MicOffIcon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleMusic}
              aria-pressed={musicOn}
              aria-label={musicOn ? "Turn background music off" : "Turn background music on"}
              title="Background music"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                musicOn
                  ? "border-team1/40 bg-team1/10 text-team1"
                  : "border-white/10 bg-white/5 text-white/40 hover:text-white"
              }`}
            >
              <MusicIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleSfx}
              aria-pressed={settings.sfx}
              aria-label={settings.sfx ? "Turn sound effects off" : "Turn sound effects on"}
              title="Sound effects"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                settings.sfx
                  ? "border-white/20 bg-white/10 text-white/75"
                  : "border-white/10 bg-white/5 text-white/30"
              }`}
            >
              {settings.sfx ? <VolumeIcon className="h-4 w-4" /> : <VolumeXIcon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {phase === "create" && (
          <CreatorScreen
            prompt={prompt}
            onPromptChange={(value) => {
              setPrompt(value);
              setError(null);
            }}
            character={character}
            generating={generating}
            forgeStep={forgeStep}
            error={error}
            onForge={runForge}
            onReroll={forgeAgain}
            onContinue={goToOpponent}
          />
        )}

        {phase === "opponent" && character && (
          <OpponentScreen
            character={character}
            selectedId={selectedId}
            onSelect={chooseOpponent}
            onContinue={goToIntro}
            onBack={() => {
              playSfx("click");
              setPhase("create");
            }}
          />
        )}

        {phase === "intro" && character && opponent && (
          <VsIntro
            character={character}
            opponent={opponent}
            dialogueEnabled={settings.dialogue}
            onStart={beginRun}
            onSkip={beginRun}
          />
        )}

        {phase === "dialogue" && character && opponent && (
          <DialogueScene
            character={character}
            opponent={opponent}
            voiceEnabled={settings.voice}
            onToggleVoice={toggleVoice}
            onComplete={startFight}
          />
        )}

        {phase === "fight" && character && opponent && (
          <FightScreen
            character={character}
            opponent={opponent}
            playSfx={playSfx}
            onComplete={(matchResult) => {
              setResult(matchResult);
              setPhase("result");
            }}
            onQuit={() => {
              playSfx("click");
              setResult(null);
              setPhase("opponent");
            }}
          />
        )}

        {phase === "result" && character && opponent && result && (
          <ResultScreen
            character={character}
            opponent={opponent}
            result={result}
            onRematch={rematch}
            onChangeOpponent={changeOpponent}
            onChangeCharacter={changeCharacter}
            onHome={() => {
              playSfx("click");
              window.location.href = "/";
            }}
          />
        )}

        {phase !== "create" && (
          <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
            <p className="text-center text-[8px] font-bold uppercase tracking-[0.24em] text-white/15">
              Phaser 3 arena · Synth SFX · Web Speech voices · Local scoring
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
