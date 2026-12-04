"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import ScreenState, { LoadingScreen } from "@/components/ScreenState";
import ThinkingDots from "@/components/ThinkingDots";
import {
  GavelIcon,
  RefreshIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/icons";
import {
  button,
  TEAM_BAR,
  TEAM_BORDER,
  TEAM_SOFT_BG,
  TEAM_TEXT,
  WINNER_CARD,
} from "@/components/styles";
import {
  beginVoting,
  findMySide,
  finishRoom,
  getUsername,
  recordResult,
  rematchRoom,
  TEAM_NAMES,
  type GameJudge,
  type GameResult,
  type GameTeam,
} from "@/lib/game";
import { getModel } from "@/lib/ai-models";
import { useRoom } from "@/lib/use-room";
import type { JudgeResponse, TeamSide } from "@/lib/types";
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
} from "@/lib/challenges";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function requestJudge(
  answerA: string,
  answerB: string,
): Promise<GameJudge> {
  const response = await fetch("/api/judge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answerA, answerB }),
  });

  const data = (await response.json().catch(() => null)) as
    | (JudgeResponse & { error?: string })
    | null;

  if (!response.ok || !data?.winner || !data.reason) {
    throw new Error(data?.error ?? "The judge stepped out. Try that vote again.");
  }

  return { winner: data.winner, reason: data.reason };
}

function simulateVotes(
  judgeWinner: TeamSide,
  myVote: TeamSide,
): { votesA: number; votesB: number; winner: TeamSide } {
  const favored =
    Math.random() < 0.7
      ? judgeWinner
      : myVote;

  let votesA = 0;
  let votesB = 0;

  for (let vote = 0; vote < 20; vote += 1) {
    const pick =
      Math.random() < 0.58
        ? favored
        : favored === "A"
          ? "B"
          : "A";
    if (pick === "A") votesA += 1;
    else votesB += 1;
  }

  if (myVote === "A") votesA += 1;
  else votesB += 1;

  return {
    votesA,
    votesB,
    winner: votesA > votesB ? "A" : "B",
  };
}

function VoteCard({
  team,
  side,
  isMine,
  selected,
  disabled,
  onVote,
}: {
  team: GameTeam;
  side: TeamSide;
  isMine: boolean;
  selected: boolean;
  disabled: boolean;
  onVote: () => void;
}) {
  const selectedRing =
    side === "A" ? "ring-2 ring-team1/70" : "ring-2 ring-team2/70";

  return (
    <button
      type="button"
      onClick={onVote}
      disabled={disabled}
      aria-label={`Vote for ${TEAM_NAMES[side]}. ${team.answer}`}
      className={`group w-full rounded-2xl border p-4 text-left transition hover:border-white/25 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed ${TEAM_BORDER[side]} ${TEAM_SOFT_BG[side]} ${selected ? selectedRing : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${side === "A" ? "bg-team1" : "bg-team2"}`}
          />
          <span
            className={`text-[11px] font-black uppercase tracking-wider ${TEAM_TEXT[side]}`}
          >
            {TEAM_NAMES[side]}
          </span>
          {isMine && <span className="chip !px-2 !py-0.5">Your team</span>}
        </div>
        <span className="shrink-0 text-[10px] font-mono text-white/30">
          {getModel(team.aiModel).shortName}
        </span>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-white/90">
        {team.answer}
      </p>

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="truncate text-[11px] text-white/35">
          Prompted by {team.playerName}
        </span>
        <span
          className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold ${side === "A" ? "border-team1/30 bg-team1/10 text-team1" : "border-team2/30 bg-team2/10 text-team2"}`}
        >
          {selected ? "Your vote" : "Vote"}
        </span>
      </div>
    </button>
  );
}

function ScoreRow({
  side,
  votes,
  total,
}: {
  side: TeamSide;
  votes: number;
  total: number;
}) {
  const percent = Math.round((votes / Math.max(1, total)) * 100);

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className={`font-bold ${TEAM_TEXT[side]}`}>
          {TEAM_NAMES[side]}
        </span>
        <span className="font-mono text-xs text-white/50">
          {votes} {votes === 1 ? "vote" : "votes"} · {percent}%
        </span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full animate-bar rounded-full ${TEAM_BAR[side]}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default function ResultsPage({
  params,
}: {
  params: { code: string };
}) {
  const { code } = params;
  const router = useRouter();
  const { room, loading } = useRoom(code);
  const [username, setUsername] = useState("");
  const [usernameReady, setUsernameReady] = useState(false);
  const [counting, setCounting] = useState(false);
  const [myVote, setMyVote] = useState<TeamSide | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setUsername(getUsername());
    setUsernameReady(true);
  }, []);

  const hasAnswers = !!room?.teams.A.answer && !!room.teams.B?.answer;

  useEffect(() => {
    if (room?.status === "dueling" && hasAnswers) {
      beginVoting(code);
    }
  }, [room?.status, hasAnswers, code]);

  useEffect(() => {
    if (room?.status === "lobby") {
      router.replace(`/lobby/${code}`);
    }
  }, [room?.status, code, router]);

  useEffect(() => {
    if (room) recordResult(room);
  }, [room]);

  async function castVote(side: TeamSide) {
    if (!room || counting || room.status === "finished") return;
    if (!room.teams.B) return;

    setCounting(true);
    setMyVote(side);
    setError("");

    try {
      const judge = await requestJudge(room.teams.A.answer, room.teams.B.answer);
      const crowd = simulateVotes(judge.winner, side);
      await wait(1300);

      const result: GameResult = {
        votesA: crowd.votesA,
        votesB: crowd.votesB,
        judge,
        winner: crowd.winner,
      };

      const updated = finishRoom(code, result);
      if (updated) recordResult(updated);
    } catch (cause) {
      setMyVote(null);
      setError(
        cause instanceof Error
          ? cause.message
          : "The crowd got distracted. Try that vote again.",
      );
    } finally {
      setCounting(false);
    }
  }

  function handleRematch() {
    rematchRoom(code);
    router.push(`/lobby/${code}`);
  }

  if (loading || !usernameReady) {
    return <LoadingScreen label="Counting the receipts" />;
  }

  if (!room) {
    return (
      <ScreenState
        eyebrow="Room not found"
        title="No such duel"
        message={`We couldn’t find room ${code}. Head back home and start a new one.`}
        href="/"
        action="Back to home"
      />
    );
  }

  if (room.status === "lobby") {
    return (
      <ScreenState
        eyebrow="Not started"
        title="No answers yet"
        message="The duel is still in the lobby. Start it before the crowd can vote."
        href={`/lobby/${code}`}
        action="Back to lobby"
      />
    );
  }

  if (!room.teams.B) {
    return (
      <ScreenState
        eyebrow="Duel unavailable"
        title="The stage isn’t ready"
        message="This duel is missing a rival. Start a new one from the home screen."
        href="/"
        action="Back to home"
      />
    );
  }

  if (!hasAnswers) {
    return (
      <ScreenState
        eyebrow="Answers pending"
        title="Nothing to judge yet"
        message="Both AIs need to answer before the crowd can vote."
        href={`/duel/${code}`}
        action="Back to the duel"
      />
    );
  }

  const mySide = findMySide(room, username);

  if (room.status === "finished" && room.result) {
    const result = room.result;
    const winnerSide = result.winner;
    const loserSide: TeamSide = winnerSide === "A" ? "B" : "A";
    const winnerTeam = room.teams[winnerSide]!;
    const loserTeam = room.teams[loserSide]!;
    const totalVotes = Math.max(1, result.votesA + result.votesB);
    const winnerVotes = Math.max(result.votesA, result.votesB);
    const loserVotes = Math.min(result.votesA, result.votesB);
    const judgeAgrees = result.judge.winner === winnerSide;
    const winnerIsMe = mySide === winnerSide;

    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-6">
        <AppHeader eyebrow={`Room ${code} · Final`} title="Results" />

        <section
          className={`animate-pop relative overflow-hidden rounded-3xl border p-6 text-center ${WINNER_CARD[winnerSide]}`}
        >
          <div className="pointer-events-none absolute inset-x-8 -top-16 h-32 rounded-full bg-white/10 blur-3xl" />
          <div className="relative">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                winnerSide === "A"
                  ? "bg-team1/15 text-team1"
                  : "bg-team2/15 text-team2"
              }`}
            >
              <TrophyIcon className="h-8 w-8" />
            </div>
            <p className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] text-white/35">
              Winner
            </p>
            <h1
              className={`mt-1 text-3xl font-black uppercase italic tracking-tight ${TEAM_TEXT[winnerSide]}`}
            >
              {TEAM_NAMES[winnerSide]}
            </h1>
            <p className="mt-2 text-sm text-white/60">
              {winnerIsMe
                ? "You take the duel."
                : winnerTeam.isBot
                  ? `${winnerTeam.playerName} takes the duel for the machines.`
                  : `${winnerTeam.playerName} takes the duel.`}
            </p>
            <span className="chip mt-4">
              Crowd vote {winnerVotes}–{loserVotes}
            </span>
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/35">
              Crowd scoreboard
            </p>
            <span className="text-[11px] text-white/30">
              {totalVotes} votes
            </span>
          </div>
          <ScoreRow side="A" votes={result.votesA} total={totalVotes} />
          <ScoreRow side="B" votes={result.votesB} total={totalVotes} />
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-white/60">
              <GavelIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/35">
                AI judge’s call
              </p>
              <p
                className={`text-sm font-black uppercase tracking-wide ${TEAM_TEXT[result.judge.winner]}`}
              >
                {TEAM_NAMES[result.judge.winner]}
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm italic leading-relaxed text-white/55">
            “{result.judge.reason}”
          </p>
          <p className="mt-2 text-[11px] text-white/30">
            {judgeAgrees
              ? "The crowd and the judge agree."
              : "The crowd saw it differently."}
          </p>
        </section>

        <details className="card p-4">
          <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold text-white/60">
            The receipts
            <span className="text-[10px] font-normal uppercase tracking-wider text-white/25">
              Prompts + answers
            </span>
          </summary>
          <div className="mt-4 flex flex-col gap-4">
            {(["A", "B"] as const).map((side) => {
              const team = room.teams[side];
              if (!team) return null;

              return (
                <div
                  key={side}
                  className={`rounded-2xl border p-4 ${TEAM_BORDER[side]} ${TEAM_SOFT_BG[side]}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`text-[11px] font-black uppercase tracking-wider ${TEAM_TEXT[side]}`}
                    >
                      {TEAM_NAMES[side]} · {team.playerName}
                    </span>
                    <span className="text-[10px] font-mono text-white/30">
                      {getModel(team.aiModel).shortName}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-white/85">
                    {team.answer}
                  </p>
                  <p className="mt-3 rounded-lg bg-black/30 p-3 font-mono text-[11px] leading-relaxed text-white/50">
                    {team.prompt}
                  </p>
                </div>
              );
            })}
          </div>
        </details>

        <p className="px-2 text-center text-xs leading-relaxed text-white/30">
          {loserTeam.isBot
            ? "The AI rival stays off the leaderboard."
            : `${loserTeam.playerName} still earns a point for stepping into the arena.`}
        </p>

        <div className="mt-auto flex flex-col gap-3 pt-1">
          <button
            type="button"
            onClick={handleRematch}
            className={`${button} bg-team1 text-black`}
          >
            <RefreshIcon className="h-4 w-4" />
            Rematch
          </button>
          <Link
            href="/leaderboard"
            className={`${button} border border-white/10 bg-white/5 text-white hover:bg-white/10`}
          >
            <TrophyIcon className="h-4 w-4" />
            View Leaderboard
          </Link>
          <Link
            href="/"
            className="text-center text-sm font-semibold text-white/40 underline-offset-4 transition hover:text-white hover:underline"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  if (room.status === "finished") {
    return (
      <ScreenState
        eyebrow="Result missing"
        title="The votes vanished"
        message="This duel finished without a score. Start a fresh one from the home screen."
        href="/"
        action="Back to home"
      />
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-6">
      <AppHeader
        eyebrow={`Room ${code}`}
        title="The Crowd Decides"
        right={
          <span className="chip">
            <UsersIcon className="h-3.5 w-3.5" /> Crowd
          </span>
        }
      />

      <div className="animate-rise text-center">
        <span className="chip">
          <span aria-hidden="true">{CATEGORY_ICONS[room.category]}</span>
          {CATEGORY_LABELS[room.category]}
        </span>
        <h2 className="mt-3 text-lg font-bold leading-snug">
          {room.challengeText}
        </h2>
        <p className="mt-2 text-sm text-white/40">
          Read both answers. Tap the one that deserves the win.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <VoteCard
          team={room.teams.A}
          side="A"
          isMine={mySide === "A"}
          selected={myVote === "A"}
          disabled={counting}
          onVote={() => castVote("A")}
        />
        <div className="flex items-center gap-3 px-1">
          <span className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] font-black uppercase tracking-[0.35em] text-white/30">
            vs
          </span>
          <span className="h-px flex-1 bg-white/10" />
        </div>
        <VoteCard
          team={room.teams.B}
          side="B"
          isMine={mySide === "B"}
          selected={myVote === "B"}
          disabled={counting}
          onVote={() => castVote("B")}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      <p className="mt-auto text-center text-[11px] leading-relaxed text-white/25">
        One vote per spectator. The AI judge adds the expert verdict.
      </p>

      {counting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <div className="card w-full max-w-sm animate-pop p-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-team1/10 text-team1">
              <GavelIcon className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-xl font-black uppercase">Counting the crowd…</h2>
            <p className="mt-1 text-sm text-white/45">
              The AI judge is taking notes.
            </p>
            <ThinkingDots className="mt-5 justify-center text-team1" />
          </div>
        </div>
      )}
    </main>
  );
}
