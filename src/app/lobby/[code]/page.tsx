"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import ScreenState, { LoadingScreen } from "@/components/ScreenState";
import TeamAvatar from "@/components/TeamAvatar";
import {
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  CrownIcon,
  DiceIcon,
  LockIcon,
  RobotIcon,
  UsersIcon,
} from "@/components/icons";
import {
  button,
  smallButton,
  TEAM_BADGE,
  TEAM_BORDER,
  TEAM_SOFT_BG,
  TEAM_TEXT,
} from "@/components/styles";
import { AI_MODELS, getModel } from "@/lib/ai-models";
import {
  addDemoOpponent,
  findMySide,
  getUsername,
  joinRoom,
  rerollCategory,
  removeDemoOpponent,
  setTeamModel,
  startDuel,
  TEAM_NAMES,
  type GameTeam,
} from "@/lib/game";
import { useRoom } from "@/lib/use-room";
import type { TeamSide } from "@/lib/types";
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  CATEGORY_TAGLINES,
} from "@/lib/challenges";

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function TeamLobbyCard({
  team,
  side,
  isMe,
  isHostTeam,
  onModel,
  onRemove,
  canRemove,
}: {
  team: GameTeam;
  side: TeamSide;
  isMe: boolean;
  isHostTeam: boolean;
  onModel: (modelId: string) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 ${TEAM_BORDER[side]} ${TEAM_SOFT_BG[side]}`}
    >
      <div className="flex items-center gap-3">
        <TeamAvatar name={team.playerName} side={side} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="truncate font-extrabold">{team.playerName}</h3>
            {isMe && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${TEAM_BADGE[side]}`}
              >
                You
              </span>
            )}
            {team.isBot && (
              <span className="chip !px-2 !py-0.5">
                <RobotIcon className="h-3 w-3" /> AI rival
              </span>
            )}
            {isHostTeam && (
              <span className="chip !px-2 !py-0.5">
                <CrownIcon className="h-3 w-3" /> Host
              </span>
            )}
          </div>
          <p
            className={`text-[11px] font-bold uppercase tracking-widest opacity-80 ${TEAM_TEXT[side]}`}
          >
            {TEAM_NAMES[side]}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-xl bg-black/20 px-3 py-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/35">
          AI model
        </span>
        {isMe ? (
          <div className="relative ml-auto">
            <select
              aria-label="Your AI model"
              value={team.aiModel}
              onChange={(event) => onModel(event.target.value)}
              className="appearance-none bg-transparent pr-6 text-right text-xs font-bold text-white outline-none"
            >
              {AI_MODELS.map((model) => (
                <option
                  key={model.id}
                  value={model.id}
                  className="bg-card text-white"
                >
                  {model.name}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35" />
          </div>
        ) : (
          <span className="ml-auto text-xs font-bold text-white/70">
            {getModel(team.aiModel).name}
          </span>
        )}
      </div>

      {team.isBot && canRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="mt-2 text-[11px] font-semibold text-white/30 transition hover:text-red-300"
        >
          Remove demo rival
        </button>
      )}
    </div>
  );
}

export default function LobbyPage({
  params,
}: {
  params: { code: string };
}) {
  const { code } = params;
  const router = useRouter();
  const { room, loading } = useRoom(code);
  const [username, setUsername] = useState("");
  const [usernameReady, setUsernameReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setUsername(getUsername());
    setUsernameReady(true);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!room) return;
    if (room.status === "dueling") router.replace(`/duel/${code}`);
    if (room.status === "voting" || room.status === "finished") {
      router.replace(`/results/${code}`);
    }
  }, [room, code, router]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setError("");
    } catch {
      setError("Couldn’t copy the code. Long-press it instead.");
    }
  }

  function runAction(action: () => void, fallback: string) {
    try {
      setError("");
      action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fallback);
    }
  }

  if (loading || !usernameReady) {
    return <LoadingScreen label="Opening the lobby" />;
  }

  if (!room) {
    return (
      <ScreenState
        eyebrow="Room not found"
        title="No such duel"
        message={`We couldn’t find room ${code}. It may have been cleared from this device.`}
        href="/"
        action="Back to home"
        secondaryHref="/leaderboard"
        secondaryLabel="View leaderboard"
      />
    );
  }

  if (room.status !== "lobby") {
    return (
      <LoadingScreen
        label={room.status === "dueling" ? "Taking you to the duel" : "Opening the results"}
      />
    );
  }

  const mySide = findMySide(room, username);
  const isHost = sameName(room.hostName, username) || room.teams.A.isBot;
  const canStart = isHost && !!room.teams.B;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-6">
      <AppHeader
        eyebrow="Pre-duel"
        title="Lobby"
        backHref="/"
        right={
          <span className="chip">
            <UsersIcon className="h-3.5 w-3.5" /> 1v1
          </span>
        }
      />

      <section className="card relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-team1/10 blur-2xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/35">
              Room code
            </p>
            <p className="mt-1 font-mono text-4xl font-bold tracking-[0.2em] text-white">
              {code}
            </p>
          </div>
          <button
            type="button"
            onClick={copyCode}
            className={`${smallButton} shrink-0 px-4 py-2.5`}
          >
            {copied ? (
              <CheckIcon className="h-4 w-4 text-team1" />
            ) : (
              <CopyIcon className="h-4 w-4" />
            )}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="relative mt-3 text-sm text-white/45">
          Share this code with your rival. Up to two duelists per room.
        </p>
        {room.demoMode && (
          <span className="chip relative mt-3">
            <RobotIcon className="h-3.5 w-3.5" /> Demo room
          </span>
        )}
      </section>

      <section aria-label="Teams" className="flex flex-col gap-3">
        <TeamLobbyCard
          team={room.teams.A}
          side="A"
          isMe={mySide === "A"}
          isHostTeam={!room.teams.A.isBot && sameName(room.teams.A.playerName, room.hostName)}
          onModel={(modelId) =>
            setTeamModel(code, "A", modelId)
          }
          onRemove={() => undefined}
          canRemove={false}
        />

        <div className="flex items-center gap-3 px-1">
          <span className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] font-black uppercase tracking-[0.35em] text-white/30">
            vs
          </span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        {room.teams.B ? (
          <TeamLobbyCard
            team={room.teams.B}
            side="B"
            isMe={mySide === "B"}
            isHostTeam={
              !room.teams.B.isBot &&
              sameName(room.teams.B.playerName, room.hostName)
            }
            onModel={(modelId) => setTeamModel(code, "B", modelId)}
            onRemove={() =>
              runAction(() => {
                if (!removeDemoOpponent(code)) {
                  throw new Error("That rival can’t be removed right now.");
                }
              }, "Could not remove the rival.")
            }
            canRemove={isHost}
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white/5 text-white/35">
              <UsersIcon className="h-5 w-5" />
            </span>
            <p className="mt-3 font-bold">Waiting for a rival</p>
            <p className="mt-1 text-sm text-white/40">
              Share the code above, or fill the open spot.
            </p>
            <div className="mt-3 flex flex-col items-center gap-2">
              {isHost && (
                <button
                  type="button"
                  onClick={() =>
                    runAction(() => {
                      if (!addDemoOpponent(code)) {
                        throw new Error("The rival spot is no longer open.");
                      }
                    }, "Could not add a demo rival.")
                  }
                  className={`${smallButton} border-team2/30 bg-team2/10 text-team2 hover:bg-team2/15 hover:text-team2`}
                >
                  <RobotIcon className="h-3.5 w-3.5" /> Summon demo rival
                </button>
              )}
              {!isHost && mySide === null && (
                <button
                  type="button"
                  onClick={() =>
                    runAction(() => {
                      if (username.trim().length < 2) {
                        throw new Error("Set a duel name on the home screen first.");
                      }
                      joinRoom({ code, username });
                    }, "Could not join this room.")
                  }
                  className={`${smallButton} border-team2/30 bg-team2/10 text-team2 hover:bg-team2/15 hover:text-team2`}
                >
                  Join as Team Blue
                </button>
              )}
              {!isHost && mySide === null && (
                <Link
                  href="/"
                  className="text-[11px] font-semibold text-white/30 underline-offset-4 hover:text-white hover:underline"
                >
                  Set your duel name
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/35">
              Challenge category
            </p>
            <h2 className="mt-1 flex items-center gap-2 text-2xl font-black uppercase">
              <span aria-hidden="true">{CATEGORY_ICONS[room.category]}</span>
              {CATEGORY_LABELS[room.category]}
            </h2>
            <p className="mt-1 text-sm text-white/45">
              {CATEGORY_TAGLINES[room.category]}
            </p>
          </div>
          {isHost && (
            <button
              type="button"
              onClick={() =>
                runAction(() => {
                  if (!rerollCategory(code)) {
                    throw new Error("The category can’t be changed right now.");
                  }
                }, "Could not shuffle the category.")
              }
              className={smallButton}
              title="Shuffle category"
            >
              <DiceIcon className="h-3.5 w-3.5" />
              Shuffle
            </button>
          )}
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-background/60 px-3 py-2.5 text-xs text-white/40">
          <LockIcon className="h-4 w-4 shrink-0" />
          The challenge stays sealed until the duel starts.
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {isHost ? (
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              runAction(() => {
                startDuel(code);
              }, "Could not start the duel.")
            }
            disabled={!canStart}
            className={`${button} bg-team1 text-black`}
          >
            Start Duel
          </button>
          <p className="text-center text-xs text-white/35">
            {canStart
              ? "The two-minute clock starts as soon as you launch."
              : "A rival needs to join before the duel can start."}
          </p>
        </div>
      ) : (
        <div className="card mt-auto p-5 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-team2/10 text-team2">
            <ClockIcon className="h-5 w-5" />
          </span>
          <p className="mt-3 font-bold">
            {mySide ? "You’re in the arena." : "You’re watching this lobby."}
          </p>
          <p className="mt-1 text-sm text-white/45">
            {mySide
              ? "Waiting for the host to start the duel."
              : "The room is full. The host controls the start."}
          </p>
        </div>
      )}
    </main>
  );
}
