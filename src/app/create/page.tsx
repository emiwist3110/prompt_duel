"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import CoinBalance from "@/components/CoinBalance";
import ScreenState, { LoadingScreen } from "@/components/ScreenState";
import StakePicker from "@/components/StakePicker";
import {
  ArrowRightIcon,
  DiceIcon,
  FlameIcon,
  RefreshIcon,
  RobotIcon,
  ShieldIcon,
  SparklesIcon,
  UsersIcon,
} from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import { getRandomChallenge } from "@/lib/challenges";
import { CATEGORY_ICONS, CATEGORY_LABELS } from "@/lib/challenges";
import { formatCoins, payoutForStake, type Stake } from "@/lib/economy";
import { createPvpDuel, loadProfile } from "@/lib/game";
import type { Challenge, PlayerProfile } from "@/lib/types";

export default function CreateDuelPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<PlayerProfile | null | undefined>(undefined);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [stake, setStake] = useState<Stake>(100);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setChallenge(getRandomChallenge());

    void loadProfile().then((loaded) => {
      if (active) setProfile(loaded);
    });

    return () => {
      active = false;
    };
  }, []);

  function shuffle() {
    if (!challenge) return;
    let next = getRandomChallenge();
    for (let attempt = 0; attempt < 8 && next.id === challenge.id; attempt += 1) {
      next = getRandomChallenge();
    }
    setChallenge(next);
  }

  async function createRoom() {
    if (!profile || !challenge) return;

    if (profile.coins < stake) {
      setError("Not enough coins for this stake.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const duel = await createPvpDuel(profile, stake, challenge.text);
      router.push(`/lobby/${duel.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the room.");
      setBusy(false);
    }
  }

  if (profile === undefined) {
    return <LoadingScreen label="Checking your stake" />;
  }

  if (!profile) {
    return (
      <ScreenState
        eyebrow="Create Duel"
        title="Profile needed"
        message="Enter a duel name on the home screen first. New players get 1,000 coins."
        action="Set up my profile"
      />
    );
  }

  const canAfford = profile.coins >= stake;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-6 py-8">
        <AppHeader
          title="Create Duel"
          eyebrow="Set the table"
          right={<CoinBalance coins={profile.coins} />}
        />

        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">
                Your stake
              </p>
              <h2 className="mt-1 text-xl font-black">How much you dey put?</h2>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-team1/10 text-team1">
              <FlameIcon className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <StakePicker value={stake} onChange={setStake} coins={profile.coins} />
          </div>
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-background/70 px-4 py-3 text-sm">
            <span className="text-white/50">Winner collects</span>
            <span className="font-black text-team1">
              {formatCoins(payoutForStake(stake))} coins
            </span>
          </div>
          {!canAfford && (
            <p className="mt-3 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              You need {formatCoins(stake - profile.coins)} more coins for this stake.
              {profile.coins < 50 && (
                <Link href="/" className="ml-1 font-bold underline">
                  Claim free coins on home.
                </Link>
              )}
            </p>
          )}
        </section>

        <section className="relative overflow-hidden rounded-3xl border border-team2/20 bg-gradient-to-b from-team2/[0.10] to-card p-5">
          <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-team2/15 blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-team2/25 bg-team2/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-team2">
              <DiceIcon className="h-3 w-3" />
              {challenge ? CATEGORY_LABELS[challenge.category] : "Challenge"}
            </span>
            <button type="button" onClick={shuffle} className={smallButton}>
              <RefreshIcon className="h-3.5 w-3.5" />
              Shuffle
            </button>
          </div>
          {challenge ? (
            <>
              <p className="relative mt-4 text-2xl font-black leading-tight">
                {CATEGORY_ICONS[challenge.category]} {challenge.text}
              </p>
              <p className="relative mt-3 text-xs leading-relaxed text-white/40">
                Both players get this same challenge. You will each write a prompt
                in 60 seconds. No peeking until judging.
              </p>
            </>
          ) : (
            <div className="mt-4 h-16 animate-pulse rounded-xl bg-white/5" />
          )}
        </section>

        <section className="grid grid-cols-1 gap-2 text-xs text-white/45">
          <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
            <UsersIcon className="h-4 w-4 shrink-0 text-team2" />
            Your stake is locked when a rival joins, not before.
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
            <ShieldIcon className="h-4 w-4 shrink-0 text-team1" />
            Room code format: DUEL-4821. Share it with your rival.
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
            <SparklesIcon className="h-4 w-4 shrink-0 text-team1" />
            Judge Obodo scores creativity, clarity and effectiveness.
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

        <button
          type="button"
          onClick={() => void createRoom()}
          disabled={!canAfford || busy || !challenge}
          className={`${button} bg-team1 text-black`}
        >
          {busy ? "Creating room..." : "Create Room"}
          {!busy && <ArrowRightIcon className="h-5 w-5" />}
        </button>

        <Link
          href="/boss"
          className="flex items-center justify-center gap-2 text-sm font-semibold text-white/45 underline-offset-4 transition hover:text-white hover:underline"
        >
          <RobotIcon className="h-4 w-4 text-team2" />
          Rather fight the AI Boss?
        </Link>
      </main>
    </div>
  );
}
