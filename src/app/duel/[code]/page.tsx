"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import ScreenState, { LoadingScreen } from "@/components/ScreenState";
import TeamAvatar from "@/components/TeamAvatar";
import ThinkingDots from "@/components/ThinkingDots";
import {
  BoltIcon,
  ClockIcon,
  LockIcon,
  SendIcon,
  SparklesIcon,
} from "@/components/icons";
import {
  button,
  smallButton,
  TEAM_BORDER,
  TEAM_SOFT_BG,
  TEAM_TEXT,
} from "@/components/styles";
import { getModel, rivalPrompt, starterPrompt } from "@/lib/ai-models";
import {
  beginVoting,
  findMySide,
  getUsername,
  saveDuelAnswers,
  saveTeamAnswer,
  TEAM_NAMES,
  type GameTeam,
} from "@/lib/game";
import { useRoom } from "@/lib/use-room";
import type { DuelResponse, TeamSide } from "@/lib/types";
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
} from "@/lib/challenges";

const ROUND_SECONDS = 120;

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

async function callDuel(
  prompt: string,
  aiModel: string,
  challenge: string,
  persona: "player" | "rival",
): Promise<string> {
  const response = await fetch("/api/duel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, aiModel, challenge, persona }),
  });

  const data = (await response.json().catch(() => null)) as
    | (DuelResponse & { error?: string })
    | null;

  if (!response.ok || !data?.reply) {
    throw new Error(data?.error ?? "The AI dropped the mic. Try again.");
  }

  return data.reply;
}

function AnswerCard({ team, side }: { team: GameTeam; side: TeamSide }) {
  return (
    <article
      className={`rounded-2xl border p-4 ${TEAM_BORDER[side]} ${TEAM_SOFT_BG[side]}`}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${side === "A" ? "bg-team1" : "bg-team2"}`}
          />
          <h3
            className={`truncate text-[11px] font-black uppercase tracking-wider ${TEAM_TEXT[side]}`}
          >
            {TEAM_NAMES[side]}
          </h3>
          <span className="truncate text-[11px] text-white/35">
            · {team.playerName}
          </span>
        </div>
        <span className="shrink-0 text-[10px] font-mono text-white/30">
          {getModel(team.aiModel).shortName}
        </span>
      </header>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-white/85">
        {team.answer}
      </p>
      <details className="mt-3">
        <summary className="cursor-pointer text-[11px] font-semibold text-white/35 transition hover:text-white/60">
          View the prompt
        </summary>
        <p className="mt-2 rounded-lg bg-black/30 p-3 font-mono text-[11px] leading-relaxed text-white/55">
          {team.prompt}
        </p>
      </details>
    </article>
  );
}

export default function DuelPage({ params }: { params: { code: string } }) {
  const { code } = params;
  const router = useRouter();
  const { room, loading } = useRoom(code);
  const [username, setUsername] = useState("");
  const [usernameReady, setUsernameReady] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);

  useEffect(() => {
    setUsername(getUsername());
    setUsernameReady(true);
  }, []);

  const mySide = room ? findMySide(room, username) ?? "A" : "A";
  const hasAnswers = !!room?.teams.A.answer && !!room.teams.B?.answer;

  useEffect(() => {
    if (!room) return;
    if (room.status === "voting" || room.status === "finished") {
      router.replace(`/results/${code}`);
    }
  }, [room, code, router]);

  useEffect(() => {
    if (!room || !usernameReady) return;
    const side = findMySide(room, username) ?? "A";
    setPrompt(room.teams[side]?.prompt ?? "");
  }, [room, username, usernameReady]);

  const duelStartedAt = room?.duelStartedAt;

  useEffect(() => {
    if (!duelStartedAt) return;

    const tick = () => {
      const elapsed = Math.floor(
        (Date.now() - new Date(duelStartedAt).getTime()) / 1000,
      );
      setSecondsLeft(Math.max(0, ROUND_SECONDS - elapsed));
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [duelStartedAt]);

  async function runDuel() {
    if (!room || generating) return;

    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length < 5) {
      setError("Give your AI a little more to work with.");
      return;
    }

    const rivalSide: TeamSide = mySide === "A" ? "B" : "A";
    const rivalTeam = room.teams[rivalSide];
    const myTeam = room.teams[mySide];

    if (!rivalTeam || !myTeam) {
      setError("The rival team is missing.");
      return;
    }

    setGenerating(true);
    setError("");

    try {
      const challenge = room.challengeText ?? "";

      if (!rivalTeam.isBot) {
        // Human vs human: each player only generates their own answer. The
        // other team's answer arrives from their tab through room sync.
        const myReply = await callDuel(
          cleanPrompt,
          myTeam.aiModel,
          challenge,
          mySide === "A" ? "player" : "rival",
        );
        saveTeamAnswer(code, mySide, {
          prompt: cleanPrompt,
          answer: myReply,
        });
        return;
      }

      const rivalInstruction = rivalPrompt(room.category);

      const [myReply, rivalReply] = await Promise.all([
        callDuel(cleanPrompt, myTeam.aiModel, challenge, "player"),
        callDuel(rivalInstruction, rivalTeam.aiModel, challenge, "rival"),
      ]);

      saveDuelAnswers(
        code,
        mySide,
        { prompt: cleanPrompt, answer: myReply },
        { prompt: rivalInstruction, answer: rivalReply },
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The AIs are offline. Try again in a second.",
      );
    } finally {
      setGenerating(false);
    }
  }

  function goToVote() {
    if (!hasAnswers) {
      setError("Both answers need to land before the crowd can vote.");
      return;
    }

    beginVoting(code);
    router.push(`/results/${code}`);
  }

  if (loading || !usernameReady) {
    return <LoadingScreen label="Setting the stage" />;
  }

  if (!room) {
    return (
      <ScreenState
        eyebrow="Room not found"
        title="No such duel"
        message={`We couldn’t find room ${code}. Head back home and start a new one.`}
        href="/"
        action="Back to home"
        secondaryHref="/leaderboard"
        secondaryLabel="View leaderboard"
      />
    );
  }

  if (room.status === "voting" || room.status === "finished") {
    return <LoadingScreen label="Opening the results" />;
  }

  if (room.status === "lobby") {
    return (
      <ScreenState
        eyebrow="Not started"
        title="The duel hasn’t begun"
        message="The host is still warming up the room. Head back to the lobby and get ready."
        href={`/lobby/${code}`}
        action="Back to lobby"
      />
    );
  }

  if (!room.teams.B || !room.challengeText) {
    return (
      <ScreenState
        eyebrow="Duel unavailable"
        title="The stage isn’t ready"
        message="This duel is missing a rival or a challenge. Start a new one from the home screen."
        href="/"
        action="Back to home"
      />
    );
  }

  const myTeam = room.teams[mySide]!;
  const rivalSide: TeamSide = mySide === "A" ? "B" : "A";
  const rivalTeam = room.teams[rivalSide]!;
  const teamB = room.teams.B!;
  const myModel = getModel(myTeam.aiModel);
  const rivalModel = getModel(rivalTeam.aiModel);
  const rivalIsBot = rivalTeam.isBot;
  const myAnswerLanded = !!myTeam.answer;
  const waitingOnRival = !hasAnswers && myAnswerLanded && !rivalIsBot;
  const canRun = prompt.trim().length >= 5 && !generating;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-6">
      <AppHeader
        eyebrow={`Room ${code}`}
        title="Duel Room"
        backHref="/"
        right={
          <span
            className={`chip font-mono ${
              secondsLeft <= 20
                ? "border-red-400/30 bg-red-400/10 text-red-300"
                : ""
            }`}
          >
            <ClockIcon className="h-3.5 w-3.5" />
            {formatTime(secondsLeft)}
          </span>
        }
      />

      <section className="animate-rise rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">
            <span aria-hidden="true">{CATEGORY_ICONS[room.category]}</span>
            {CATEGORY_LABELS[room.category]}
          </span>
          <span className="chip">Round 1</span>
        </div>
        <h2 className="mt-3 text-xl font-black leading-snug">
          {room.challengeText}
        </h2>
        <p className="mt-2 text-xs text-white/35">
          Craft the prompt. The AI does the fighting.
        </p>
      </section>

      <section className="card p-4">
        <div className="flex items-center gap-3">
          <TeamAvatar name={myTeam.playerName} side={mySide} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/35">
              Your fighter
            </p>
            <p className="truncate font-extrabold">{TEAM_NAMES[mySide]}</p>
          </div>
          <span className={`chip ${TEAM_TEXT[mySide]}`}>{myModel.name}</span>
        </div>

        <label
          htmlFor="prompt"
          className="mt-4 block text-[11px] font-bold uppercase tracking-widest text-white/40"
        >
          Your prompt
        </label>
        <textarea
          id="prompt"
          rows={5}
          maxLength={360}
          value={prompt}
          disabled={generating}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Brief your AI like a champion. Be specific, give it a voice, and tell it exactly how to win."
          className="field mt-2 min-h-[130px] resize-none text-sm leading-relaxed disabled:opacity-60"
        />
        <div className="mt-2 flex items-center justify-between gap-3 text-[11px]">
          <button
            type="button"
            onClick={() => setPrompt(starterPrompt(room.category))}
            disabled={generating}
            className="inline-flex items-center gap-1.5 font-semibold text-team1/90 transition hover:text-team1 disabled:opacity-40"
          >
            <SparklesIcon className="h-3.5 w-3.5" />
            Need a spark? Use a starter
          </button>
          <span className="font-mono text-white/30">{prompt.length}/360</span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-white/30">
          {myModel.name} · {myModel.tagline}
        </p>
      </section>

      <section className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4">
        <div className="flex items-center gap-2.5">
          <TeamAvatar name={rivalTeam.playerName} side={rivalSide} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/35">
              The rival
            </p>
            <p className="truncate font-extrabold">{rivalTeam.playerName}</p>
          </div>
          <span className="chip">{rivalModel.name}</span>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-white/35">
          <LockIcon className="h-4 w-4 shrink-0" />
          {hasAnswers
            ? "Their prompt is revealed with the answers below."
            : rivalIsBot
              ? "Prompt classified. No peeking until the answers land."
              : `${rivalTeam.playerName} is writing their own prompt. Answers reveal when both land.`}
        </div>
      </section>

      {waitingOnRival && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-team2/20 bg-team2/5 p-4 text-sm text-white/50"
        >
          Your answer is locked in. Waiting for {rivalTeam.playerName} to send
          theirs…
        </section>
      )}

      {hasAnswers && (
        <section aria-label="Answers" className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-white/10" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30">
              The answers
            </span>
            <span className="h-px flex-1 bg-white/10" />
          </div>
          <AnswerCard team={room.teams.A} side="A" />
          <AnswerCard team={teamB} side="B" />
        </section>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-1">
        {hasAnswers ? (
          <>
            <button
              type="button"
              onClick={goToVote}
              disabled={generating}
              className={`${button} bg-white text-black`}
            >
              <SendIcon className="h-4 w-4" />
              Send to the Crowd
            </button>
            <button
              type="button"
              onClick={runDuel}
              disabled={!canRun}
              className={`${smallButton} mx-auto border-transparent bg-transparent text-white/40 hover:bg-transparent hover:text-white/70`}
            >
              {generating ? (
                <ThinkingDots
                  label={rivalIsBot ? "Re-running the AIs" : "Re-running your AI"}
                />
              ) : rivalIsBot ? (
                "Re-run the AIs with this prompt"
              ) : (
                "Re-run my AI with this prompt"
              )}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={runDuel}
            disabled={!canRun}
            className={`${button} bg-team1 text-black`}
          >
            {generating ? (
              <ThinkingDots
                label={rivalIsBot ? "Both AIs are thinking" : "Your AI is thinking"}
              />
            ) : (
              <>
                <BoltIcon className="h-4 w-4" />
                {waitingOnRival
                  ? "Re-run my AI"
                  : rivalIsBot
                    ? "Run Both AIs"
                    : "Run My AI"}
              </>
            )}
          </button>
        )}

        <p className="text-center text-[11px] leading-relaxed text-white/25">
          Sharper prompts beat longer ones. Specific is scary.
        </p>
      </div>
    </main>
  );
}
