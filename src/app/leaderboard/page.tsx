"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import { LoadingScreen } from "@/components/ScreenState";
import {
  CrownIcon,
  TrophyIcon,
} from "@/components/icons";
import { button } from "@/components/styles";
import {
  getHistory,
  getLeaderboard,
  getUsername,
  isMyName,
  type DuelHistoryEntry,
  type LeaderboardEntry,
} from "@/lib/game";
import { CATEGORY_LABELS } from "@/lib/challenges";

const PODIUM_STYLES = [
  "",
  "border-team1/40 bg-team1/[0.08]",
  "border-white/15 bg-white/[0.05]",
  "border-team2/25 bg-team2/[0.05]",
];

function PodiumCard({
  entry,
  rank,
}: {
  entry: LeaderboardEntry;
  rank: number;
}) {
  return (
    <div
      className={`flex flex-col items-center rounded-2xl border p-3 text-center ${PODIUM_STYLES[rank]} ${
        rank === 1 ? "pb-5 pt-5" : "pt-3"
      }`}
    >
      {rank === 1 ? (
        <CrownIcon className="h-4 w-4 text-team1" />
      ) : (
        <span className="text-[10px] font-black text-white/30">#{rank}</span>
      )}
      <span
        className={`mt-1 flex h-10 w-10 items-center justify-center rounded-full text-sm font-black ${
          rank === 1
            ? "bg-team1/15 text-team1 ring-1 ring-team1/30"
            : "bg-white/10 text-white/70"
        }`}
      >
        {entry.name.trim().charAt(0).toUpperCase()}
      </span>
      <p className="mt-2 w-full truncate text-xs font-black">{entry.name}</p>
      <p
        className={`font-mono text-lg font-black ${rank === 1 ? "text-team1" : "text-white"}`}
      >
        {entry.points}
      </p>
      <p className="text-[9px] font-bold uppercase tracking-wider text-white/25">
        points
      </p>
      <p className="mt-1 text-[10px] text-white/35">{entry.wins} wins</p>
    </div>
  );
}

function RecentDuel({ entry }: { entry: DuelHistoryEntry }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-team1/10 text-team1">
        <TrophyIcon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">
          <span className="font-bold">{entry.winnerName}</span>{" "}
          <span className="text-white/35">beat</span>{" "}
          <span className="font-bold">{entry.loserName}</span>
        </p>
        <p className="truncate text-[11px] text-white/30">
          {CATEGORY_LABELS[entry.category]} · Room {entry.code}
        </p>
      </div>
      {entry.winnerIsBot && <span className="chip shrink-0">AI</span>}
    </li>
  );
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [history, setHistory] = useState<DuelHistoryEntry[]>([]);
  const [username, setUsername] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setEntries(getLeaderboard());
    setHistory(getHistory());
    setUsername(getUsername());
    setReady(true);
  }, []);

  if (!ready) return <LoadingScreen label="Reading the scoreboard" />;

  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);
  const myEntry = entries.find((entry) => isMyName(entry.name, username));
  const myRank = myEntry ? entries.indexOf(myEntry) + 1 : null;
  const recent = history.slice(0, 4);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 pb-10 pt-6">
      <AppHeader
        eyebrow="Season 01"
        title="Leaderboard"
        right={
          <span className="chip">
            <TrophyIcon className="h-3.5 w-3.5" /> Top duelists
          </span>
        }
      />

      <section aria-label="Top three">
        <div className="grid grid-cols-3 items-end gap-2">
          {[1, 0, 2].map((position) => {
            const entry = podium[position];
            if (!entry) return <div key={`empty-${position}`} />;
            return (
              <div key={entry.name}>
                <PodiumCard entry={entry} rank={position + 1} />
              </div>
            );
          })}
        </div>
      </section>

      {username && (
        <section className="card p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/35">
                Your record
              </p>
              <p className="truncate text-lg font-black">{username}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-2xl font-black text-team1">
                {myEntry?.points ?? 0}
              </p>
              <p className="text-[9px] font-bold uppercase tracking-wider text-white/30">
                points
              </p>
            </div>
          </div>
          <p className="mt-2 text-sm text-white/40">
            {myEntry
              ? `Rank #${myRank} · ${myEntry.wins} wins from ${myEntry.games} ${myEntry.games === 1 ? "duel" : "duels"}.`
              : "Unranked. Win a duel to put your name on the board."}
          </p>
          <Link
            href="/"
            className={`${button} mt-4 bg-team2 py-3 text-sm text-white`}
          >
            Start a duel
          </Link>
        </section>
      )}

      {rest.length > 0 && (
        <section aria-label="Rankings">
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-xs font-black uppercase tracking-[0.25em] text-white/40">
              The rest of the pack
            </h2>
            <span className="text-[10px] text-white/25">
              {entries.length} players
            </span>
          </div>
          <ol className="card divide-y divide-white/5 overflow-hidden">
            {rest.map((entry, index) => {
              const rank = index + 4;
              const isMe = isMyName(entry.name, username);

              return (
                <li
                  key={entry.name}
                  className={`flex items-center gap-3 px-4 py-3 ${
                    isMe ? "bg-team2/[0.06]" : ""
                  }`}
                >
                  <span className="w-5 shrink-0 font-mono text-xs text-white/30">
                    {rank}
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-black text-white/70">
                    {entry.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">
                      {entry.name}
                      {isMe && (
                        <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wider text-team2">
                          You
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-white/30">
                      {entry.wins} wins · {entry.games} duels
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-bold text-white/80">
                    {entry.points}
                    <span className="ml-1 text-[9px] font-normal text-white/25">
                      pts
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section aria-label="Recent duels">
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-xs font-black uppercase tracking-[0.25em] text-white/40">
            Recent duels
          </h2>
          {recent.length > 0 && (
            <span className="text-[10px] text-white/25">On this device</span>
          )}
        </div>
        {recent.length > 0 ? (
          <ul className="card divide-y divide-white/5 overflow-hidden">
            {recent.map((entry) => (
              <RecentDuel
                key={`${entry.code}-${entry.finishedAt}`}
                entry={entry}
              />
            ))}
          </ul>
        ) : (
          <div className="card p-5 text-center">
            <p className="text-sm text-white/45">
              No finished duels yet. The board is waiting for its first upset.
            </p>
            <Link
              href="/"
              className="mt-3 inline-block text-sm font-semibold text-team2 underline-offset-4 hover:underline"
            >
              Start the first one →
            </Link>
          </div>
        )}
      </section>

      <div className="mt-auto flex flex-col gap-3 pt-1">
        <Link href="/" className={`${button} bg-team1 text-black`}>
          Back to the Arena
        </Link>
        <p className="text-center text-[11px] leading-relaxed text-white/25">
          Demo ladder: seed records plus your finished local duels. Wins earn 3
          points, losses still earn 1.
        </p>
      </div>
    </main>
  );
}
