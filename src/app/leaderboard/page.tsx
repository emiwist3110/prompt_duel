"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import CoinBalance from "@/components/CoinBalance";
import PlanBadge from "@/components/PlanBadge";
import { LoadingScreen } from "@/components/ScreenState";
import {
  ArrowRightIcon,
  CoinIcon,
  CrownIcon,
  DiceIcon,
  PlusIcon,
  SparklesIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/icons";
import { button } from "@/components/styles";
import { CATEGORY_ICONS, getChallengeCategory } from "@/lib/challenges";
import { formatCoins } from "@/lib/economy";
import {
  cloudEnabled,
  getLeaderboard,
  getRecentDuels,
  loadProfile,
} from "@/lib/game";
import type {
  LeaderboardPlayer,
  PlayerProfile,
  RecentDuel,
} from "@/lib/types";

const PODIUM_STYLES = [
  "border-team1/35 bg-gradient-to-b from-team1/[0.14] to-card",
  "border-white/20 bg-gradient-to-b from-white/[0.08] to-card",
  "border-team2/30 bg-gradient-to-b from-team2/[0.10] to-card",
];

function rankMedal(index: number): string {
  return index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉";
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

export default function LeaderboardPage() {
  const [board, setBoard] = useState<LeaderboardPlayer[] | null>(null);
  const [recent, setRecent] = useState<RecentDuel[]>([]);
  const [profile, setProfile] = useState<PlayerProfile | null | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const [entries, duels, me] = await Promise.all([
          getLeaderboard(),
          getRecentDuels(),
          loadProfile(),
        ]);
        if (!active) return;
        setBoard(entries);
        setRecent(duels);
        setProfile(me);
      } catch (cause) {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Could not load the board.");
        setBoard([]);
        setProfile(null);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (board === null || profile === undefined) {
    return <LoadingScreen label="Counting the coins" />;
  }

  const top = board.slice(0, 3);
  const rest = board.slice(3);
  const myName = profile?.username.toLowerCase();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-6 py-8">
        <AppHeader
          title="Leaderboard"
          eyebrow="Coin kings"
          right={profile ? <CoinBalance coins={profile.coins} /> : undefined}
        />

        <section className="relative overflow-hidden rounded-3xl border border-team1/25 bg-gradient-to-b from-team1/[0.12] to-card p-5 text-center">
          <div className="pointer-events-none absolute -left-14 -top-14 h-40 w-40 rounded-full bg-team1/15 blur-3xl" />
          <span className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-team1/15 text-team1">
            <TrophyIcon className="h-6 w-6" />
          </span>
          <h2 className="relative mt-3 text-2xl font-black">The coin table</h2>
          <p className="relative mt-1 text-sm text-white/45">
            Ranked by wallet size. Win duels, collect coins, climb.
          </p>
          <span className="relative mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/40">
            <SparklesIcon className="h-3 w-3 text-team1" />
            {cloudEnabled() ? "Live Supabase board" : "Local demo board"}
          </span>
        </section>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        {board.length === 0 ? (
          <section className="rounded-3xl border border-white/10 bg-card p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-white/35">
              <UsersIcon className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-lg font-black">No duelists yet</h2>
            <p className="mt-1 text-sm leading-relaxed text-white/40">
              Be the first name on the board. Create a room or fight the AI Boss.
            </p>
            <Link href="/create" className={`${button} mt-4 bg-team1 text-black`}>
              <PlusIcon className="h-5 w-5" />
              Create the first duel
            </Link>
          </section>
        ) : (
          <>
            <section aria-label="Top three" className="grid grid-cols-3 gap-2">
              {top.map((entry, index) => {
                const mine = entry.username.toLowerCase() === myName;
                return (
                  <div
                    key={entry.username}
                    className={`flex flex-col items-center rounded-2xl border p-3 text-center ${
                      PODIUM_STYLES[index]
                    } ${index === 0 ? "pb-5 pt-5" : "pt-4"} ${
                      mine ? "ring-1 ring-team1/40" : ""
                    }`}
                  >
                    <span className="text-xl" aria-hidden="true">
                      {rankMedal(index)}
                    </span>
                    <span className="mt-1 flex h-10 w-10 items-center justify-center rounded-full bg-background text-sm font-black text-team1">
                      {entry.username.charAt(0).toUpperCase()}
                    </span>
                    <p className="mt-1 w-full truncate text-xs font-black">
                      {entry.username}
                    </p>
                    <p className="mt-0.5 flex items-center gap-0.5 text-[11px] font-black text-team1">
                      <CoinIcon className="h-2.5 w-2.5" />
                      {formatCoins(entry.coins)}
                    </p>
                    <p className="mt-1 line-clamp-1 text-[9px] font-bold uppercase tracking-wider text-white/35">
                      {entry.rank}
                    </p>
                    {mine && (
                      <span className="mt-1 rounded-full bg-team1/15 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-team1">
                        You
                      </span>
                    )}
                  </div>
                );
              })}
            </section>

            {rest.length > 0 && (
              <section aria-label="Full standings" className="flex flex-col gap-2">
                {rest.map((entry, index) => {
                  const mine = entry.username.toLowerCase() === myName;
                  return (
                    <div
                      key={entry.username}
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                        mine
                          ? "border-team1/30 bg-team1/[0.06]"
                          : "border-white/5 bg-card"
                      }`}
                    >
                      <span className="w-6 text-center font-mono text-xs font-black text-white/30">
                        {index + 4}
                      </span>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-xs font-black text-white/60">
                        {entry.username.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">
                          {entry.username}
                          {mine && (
                            <span className="ml-1.5 rounded-full bg-team1/15 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-team1">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-white/30">
                          {entry.rank}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="flex items-center gap-1 text-sm font-black text-team1">
                          <CoinIcon className="h-3 w-3" />
                          {formatCoins(entry.coins)}
                        </span>
                        <PlanBadge plan={entry.plan} />
                      </div>
                    </div>
                  );
                })}
              </section>
            )}
          </>
        )}

        {recent.length > 0 && (
          <section aria-labelledby="recent-duels">
            <h2
              id="recent-duels"
              className="mb-2 flex items-center gap-1.5 text-sm font-black uppercase tracking-wider text-white/45"
            >
              <DiceIcon className="h-4 w-4 text-team2" />
              Recent duels
            </h2>
            <div className="flex flex-col gap-2">
              {recent.slice(0, 6).map((duel) => (
                <div
                  key={`${duel.code}-${duel.finishedAt}`}
                  className="rounded-2xl border border-white/5 bg-card p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-black">
                      {duel.player1Name} vs {duel.player2Name}
                    </span>
                    <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/35">
                      {duel.mode === "boss" ? "Boss" : "PvP"} · {formatDate(duel.finishedAt)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-[11px] text-white/40">
                    {CATEGORY_ICONS[getChallengeCategory(duel.challenge)]} {duel.challenge}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-white/35">
                      Stake {formatCoins(duel.stake)}
                    </span>
                    <span className="font-black text-white/65">
                      {duel.player1Score ?? 0} — {duel.player2Score ?? 0}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-col gap-3">
          <Link href="/create" className={`${button} bg-team1 text-black`}>
            <CrownIcon className="h-5 w-5" />
            Create Duel
          </Link>
          <Link
            href="/plans"
            className="flex items-center justify-center gap-1 text-sm font-semibold text-white/40 underline-offset-4 transition hover:text-white hover:underline"
          >
            See plans and ranks <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
