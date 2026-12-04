"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import CoinBalance from "@/components/CoinBalance";
import ScreenState, { LoadingScreen } from "@/components/ScreenState";
import StakePicker from "@/components/StakePicker";
import {
  BoltIcon,
  CrownIcon,
  DiceIcon,
  FlameIcon,
  RefreshIcon,
  RobotIcon,
  ShieldIcon,
  SparklesIcon,
} from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  getRandomChallenge,
} from "@/lib/challenges";
import { formatCoins, payoutForStake, type Stake } from "@/lib/economy";
import { createBossDuel, loadProfile } from "@/lib/game";
import type { BossReply, Challenge, PlayerProfile } from "@/lib/types";

const BOSS_TAUNTS = [
  "I don retire more prompts than your favourite group chat. Come try.",
  "You get 60 seconds. I get one clean prompt and plenty confidence.",
  "Bring your best prompt. I go bring the roast and the receipt.",
  "The crowd loves an underdog. Unfortunately, I am not one.",
];

export default function BossPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<PlayerProfile | null | undefined>(undefined);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [stake, setStake] = useState<Stake>(100);
  const [taunt, setTaunt] = useState(BOSS_TAUNTS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setChallenge(getRandomChallenge());
    setTaunt(BOSS_TAUNTS[Math.floor(Math.random() * BOSS_TAUNTS.length)]);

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

  async function challengeBoss() {
    if (!profile || !challenge) return;
    if (profile.coins < stake) {
      setError("Not enough coins for this stake.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/boss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challenge: challenge.text, plan: profile.plan }),
      });

      if (!response.ok) {
        throw new Error("The AI Boss is not answering. Try again.");
      }

      const boss = (await response.json()) as BossReply;
      if (!boss.prompt || boss.prompt.trim().length < 10) {
        throw new Error("The AI Boss sent an empty prompt. Try again.");
      }

      const duel = await createBossDuel(profile, stake, challenge.text, {
        name: boss.name || "AI Boss",
        prompt: boss.prompt,
      });
      router.push(`/duel/${duel.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start the boss duel.");
      setBusy(false);
    }
  }

  if (profile === undefined) {
    return <LoadingScreen label="Boss dey enter arena" />;
  }

  if (!profile) {
    return (
      <ScreenState
        eyebrow="AI Boss"
        title="Profile needed"
        message="Set up a duel name on the home screen before you challenge the boss."
        action="Set up my profile"
      />
    );
  }

  const canAfford = profile.coins >= stake;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-6 py-8">
        <AppHeader
          title="AI Boss"
          eyebrow="Boss fight"
          right={<CoinBalance coins={profile.coins} />}
        />

        <section className="relative overflow-hidden rounded-3xl border border-team2/25 bg-gradient-to-br from-team2/[0.16] via-card to-card p-5">
          <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-team2/20 blur-3xl" />
          <div className="relative flex items-start gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-team2/30 bg-team2/15 text-team2">
              <RobotIcon className="h-8 w-8" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-black">AI Boss</h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-team1/30 bg-team1/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-team1">
                  <CrownIcon className="h-2.5 w-2.5" /> Prompt God
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-white/55">{taunt}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="chip">Gemini-powered</span>
                <span className="chip">No mercy</span>
                <span className="chip">Roast included</span>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">
                Your stake
              </p>
              <h2 className="mt-1 text-xl font-black">Put your coins where your prompt is</h2>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-team1/10 text-team1">
              <FlameIcon className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <StakePicker value={stake} onChange={setStake} coins={profile.coins} />
          </div>
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-background/70 px-4 py-3 text-sm">
            <span className="text-white/50">Beat the boss and collect</span>
            <span className="font-black text-team1">
              {formatCoins(payoutForStake(stake))} coins
            </span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-white/35">
            Boss duels start immediately, so your stake is locked as soon as you
            challenge. Lose and the boss keeps the pot.
          </p>
        </section>

        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-team1/25 bg-team1/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-team1">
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
              <p className="mt-4 text-xl font-black leading-tight">
                {CATEGORY_ICONS[challenge.category]} {challenge.text}
              </p>
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-team2/[0.07] px-3 py-2.5 text-xs leading-relaxed text-white/45">
                <BoltIcon className="mt-0.5 h-4 w-4 shrink-0 text-team2" />
                You still get the full 60-second speed round. The boss prompt is
                already sealed.
              </div>
            </>
          ) : (
            <div className="mt-4 h-16 animate-pulse rounded-xl bg-white/5" />
          )}
        </section>

        <section className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-start gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 text-white/45">
            <SparklesIcon className="mt-0.5 h-4 w-4 shrink-0 text-team1" />
            Boss prompt is written by Gemini.
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 text-white/45">
            <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-team2" />
            Same judge, same 10% arena fee.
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
          onClick={() => void challengeBoss()}
          disabled={!canAfford || busy || !challenge}
          className={`${button} bg-team2 text-white`}
        >
          <RobotIcon className="h-5 w-5" />
          {busy ? "Boss dey warm up..." : "Challenge Boss"}
        </button>

        <Link
          href="/create"
          className="text-center text-sm font-semibold text-white/45 underline-offset-4 transition hover:text-white hover:underline"
        >
          Create a PvP duel instead →
        </Link>
      </main>
    </div>
  );
}
