"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { motion, useReducedMotion } from "framer-motion";
import AppHeader from "@/components/AppHeader";
import CoinBalance from "@/components/CoinBalance";
import FlyingCoins from "@/components/FlyingCoins";
import PlanBadge from "@/components/PlanBadge";
import ScreenState, { LoadingScreen } from "@/components/ScreenState";
import {
  ArrowRightIcon,
  CheckIcon,
  CoinIcon,
  FlameIcon,
  GavelIcon,
  HomeIcon,
  RefreshIcon,
  ShareIcon,
  TrophyIcon,
} from "@/components/icons";
import { button } from "@/components/styles";
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  getChallengeCategory,
} from "@/lib/challenges";
import {
  formatCoins,
  payoutForStake,
  PLAN_LABELS,
} from "@/lib/economy";
import {
  createBossDuel,
  createPvpDuel,
  loadProfile,
  normalizeCode,
  opponentForSide,
  playerForSide,
  sideOf,
  watchDuel,
} from "@/lib/game";
import { shareWinCard, type ShareOutcome } from "@/lib/share-card";
import type {
  BossReply,
  Duel,
  DuelPlayer,
  PlayerProfile,
} from "@/lib/types";

function useCountUp(target: number, duration = 900, delay = 650): number {
  const [value, setValue] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) {
      setValue(target);
      return;
    }

    let frame = 0;
    const start = performance.now() + delay;

    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, delay, reduced]);

  return value;
}

function judgeLabel(model: string | null): string {
  if (!model) return "AI Judge";
  if (model.includes("1.5-pro")) return "Gemini 1.5 Pro";
  if (model.includes("2.0-flash")) return "Gemini 2.0 Flash";
  return "Local demo judge";
}

export default function ResultsPage({
  params,
}: {
  params: { code: string };
}) {
  const router = useRouter();
  const code = normalizeCode(params.code) ?? params.code.toUpperCase();
  const [profile, setProfile] = useState<PlayerProfile | null | undefined>(undefined);
  const [duel, setDuel] = useState<Duel | null | undefined>(undefined);
  const [busy, setBusy] = useState<"rematch" | "share" | null>(null);
  const [error, setError] = useState("");
  const [shareNotice, setShareNotice] = useState("");
  const confettiFired = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    let active = true;

    void loadProfile().then((loaded) => {
      if (active) setProfile(loaded);
    });

    const stop = watchDuel(code, (next) => {
      if (!active) return;
      setDuel(next);
    });

    return () => {
      active = false;
      stop();
    };
  }, [code]);

  useEffect(() => {
    if (!duel) return;

    if (duel.status === "waiting") {
      router.replace(`/lobby/${duel.code}`);
    } else if (duel.status === "active" || duel.status === "judging") {
      router.replace(`/duel/${duel.code}`);
    } else if (duel.status === "cancelled") {
      router.replace("/");
    }
  }, [duel, router]);

  const mySide = duel && profile ? sideOf(duel, profile) : null;
  const didWin = Boolean(mySide && duel?.winnerSide === mySide);

  useEffect(() => {
    if (duel?.status !== "finished" || !didWin || reduced) return;
    if (confettiFired.current) return;

    confettiFired.current = true;
    const timer = window.setTimeout(() => {
      confetti({
        particleCount: 130,
        spread: 78,
        startVelocity: 42,
        origin: { x: 0.5, y: 0.68 },
        colors: ["#FFD60A", "#3B82F6", "#FFFFFF", "#FDE68A"],
        zIndex: 80,
      });
      window.setTimeout(() => {
        confetti({
          particleCount: 70,
          spread: 110,
          startVelocity: 28,
          origin: { x: 0.5, y: 0.55 },
          colors: ["#FFD60A", "#3B82F6", "#FFFFFF"],
          zIndex: 80,
        });
      }, 240);
    }, 550);

    return () => window.clearTimeout(timer);
  }, [duel?.status, duel?.code, didWin, reduced]);

  const myPlayer: DuelPlayer | null =
    duel && mySide ? playerForSide(duel, mySide) : null;
  const rivalPlayer: DuelPlayer | null =
    duel && mySide ? opponentForSide(duel, mySide) : null;
  const myScore = myPlayer?.score ?? 0;
  const rivalScore = rivalPlayer?.score ?? 0;
  const winnerPlayer =
    duel && duel.winnerSide
      ? playerForSide(duel, duel.winnerSide)
      : null;
  const loserPlayer =
    duel && duel.winnerSide
      ? opponentForSide(duel, duel.winnerSide)
      : null;
  const winnerScore = winnerPlayer?.score ?? 0;
  const loserScore = loserPlayer?.score ?? 0;
  const animatedMyScore = useCountUp(myScore, 950, 750);
  const animatedRivalScore = useCountUp(rivalScore, 950, 900);
  const payout = duel ? payoutForStake(duel.stake) : 0;
  const challengeCategory = getChallengeCategory(duel?.challenge);
  const canRematch = Boolean(profile && duel && profile.coins >= duel.stake);

  async function rematch() {
    if (!profile || !duel) return;

    if (profile.coins < duel.stake) {
      setError(
        `You need ${formatCoins(duel.stake)} coins for a rematch. Claim your daily bonus or free coins on home.`,
      );
      return;
    }

    setBusy("rematch");
    setError("");
    setShareNotice("");

    try {
      if (duel.mode === "boss") {
        const response = await fetch("/api/boss", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ challenge: duel.challenge, plan: profile.plan }),
        });

        if (!response.ok) {
          throw new Error("The AI Boss is not answering. Try again.");
        }

        const boss = (await response.json()) as BossReply;
        const next = await createBossDuel(profile, duel.stake, duel.challenge, {
          name: boss.name || "AI Boss",
          prompt: boss.prompt,
        });
        router.push(`/duel/${next.code}`);
        return;
      }

      const next = await createPvpDuel(profile, duel.stake, duel.challenge);
      router.push(`/lobby/${next.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start the rematch.");
      setBusy(null);
    }
  }

  async function share() {
    if (!profile || !duel || !winnerPlayer || !loserPlayer) return;

    setBusy("share");
    setError("");
    setShareNotice("");

    try {
      const outcome: ShareOutcome = await shareWinCard({
        winnerName: winnerPlayer.name,
        loserName: loserPlayer.name,
        winnerScore,
        loserScore,
        challenge: duel.challenge,
        roast: duel.roast ?? "The judge is still sharpening the roast.",
        stake: duel.stake,
        payout,
        rank:
          duel.winnerSide === mySide
            ? profile.rank
            : PLAN_LABELS[winnerPlayer.plan],
        plan: winnerPlayer.plan,
        mode: duel.mode,
      });

      if (outcome === "shared") {
        setShareNotice("Win card shared. Make dem see am.");
      } else if (outcome === "downloaded") {
        setShareNotice("Win card downloaded. Post am and tag your rival.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not build the win card.");
    } finally {
      setBusy(null);
    }
  }

  if (profile === undefined || duel === undefined) {
    return <LoadingScreen label="Reading the judge's verdict" />;
  }

  if (!profile) {
    return (
      <ScreenState
        eyebrow="Results"
        title="Profile needed"
        message="Set up your duel name on the home screen to see your result."
        action="Set up my profile"
      />
    );
  }

  if (!duel) {
    return (
      <ScreenState
        eyebrow="Results"
        title="Room not found"
        message={`No room called ${code} exists. Check the code with the host.`}
        action="Back to home"
      />
    );
  }

  if (duel.status !== "finished") {
    return <LoadingScreen label="Judge still dey work" />;
  }

  if (!mySide || !myPlayer || !rivalPlayer || !winnerPlayer || !loserPlayer) {
    return (
      <ScreenState
        eyebrow="Results"
        title="Not your duel"
        message="You are not one of the players in this room."
        action="Back to home"
      />
    );
  }

  const winnerIsMe = duel.winnerSide === mySide;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-5 py-8">
        <AppHeader
          title="Result"
          eyebrow={duel.code}
          backHref="/"
          right={<CoinBalance coins={profile.coins} />}
        />

        <motion.section
          initial={{ opacity: 0, rotateY: 180, scale: 0.94 }}
          animate={{ opacity: 1, rotateY: 0, scale: 1 }}
          transition={{ duration: 0.85, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
          style={{ transformStyle: "preserve-3d" }}
          className={`relative overflow-hidden rounded-3xl border p-6 ${
            winnerIsMe
              ? "border-team1/35 bg-gradient-to-b from-team1/[0.18] via-card to-card"
              : "border-team2/30 bg-gradient-to-b from-team2/[0.14] via-card to-card"
          }`}
        >
          <FlyingCoins show={winnerIsMe} />
          <div
            className={`pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl ${
              winnerIsMe ? "bg-team1/20" : "bg-team2/20"
            }`}
          />

          <motion.div
            animate={
              winnerIsMe
                ? undefined
                : { x: [0, -8, 8, -6, 6, 0] }
            }
            transition={{ delay: 0.65, duration: 0.5 }}
            className="relative text-center"
          >
            <span
              className={`mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border ${
                winnerIsMe
                  ? "border-team1/30 bg-team1/15 text-team1"
                  : "border-team2/30 bg-team2/15 text-team2"
              }`}
            >
              {winnerIsMe ? (
                <TrophyIcon className="h-10 w-10" />
              ) : (
                <FlameIcon className="h-10 w-10" />
              )}
            </span>

            <p className="mt-4 text-[10px] font-black uppercase tracking-[0.32em] text-white/40">
              {winnerIsMe ? "Victory" : "Defeat"}
            </p>
            <h1 className="mt-1 text-3xl font-black uppercase tracking-tight">
              {winnerIsMe ? "You won!" : `${rivalPlayer.name} won`}
            </h1>
            <p className="mt-2 text-sm text-white/50">
              {winnerIsMe
                ? `You collect ${formatCoins(payout)} coins after the 10% arena fee.`
                : `Your ${formatCoins(duel.stake)}-coin stake don change hands.`}
            </p>

            <div className="mt-6 flex items-end justify-center gap-3">
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-team1/80">
                  {myPlayer.name}
                </p>
                <p className="text-5xl font-black text-team1">{animatedMyScore}</p>
              </div>
              <span className="pb-2 text-2xl font-black text-white/20">—</span>
              <div className="text-left">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-team2/80">
                  {rivalPlayer.name}
                </p>
                <p className="text-5xl font-black text-team2">{animatedRivalScore}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white/55">
                <CoinIcon className="h-3 w-3 text-team1" />
                {winnerIsMe ? `+${formatCoins(payout)}` : `-${formatCoins(duel.stake)}`}
              </span>
              <PlanBadge plan={winnerPlayer.plan} />
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/40">
                <GavelIcon className="h-3 w-3" />
                {judgeLabel(duel.judgeModel)}
              </span>
            </div>
          </motion.div>
        </motion.section>

        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-team2/25 bg-team2/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-team2">
              {CATEGORY_ICONS[challengeCategory]} {CATEGORY_LABELS[challengeCategory]}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/30">
              {formatCoins(duel.stake)} stake
            </span>
          </div>
          <p className="mt-3 text-lg font-black leading-tight">{duel.challenge}</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[myPlayer, rivalPlayer].map((player) => (
              <div
                key={player.name}
                className="rounded-2xl border border-white/5 bg-background/50 p-3"
              >
                <p className="truncate text-[11px] font-bold text-white/45">
                  {player.name}
                </p>
                <p className="mt-1 text-2xl font-black">
                  {player.score ?? 0}
                  <span className="ml-1 text-[10px] font-bold uppercase tracking-wider text-white/25">
                    / 100
                  </span>
                </p>
                <PlanBadge plan={player.plan} className="mt-1" />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-team1/25 bg-gradient-to-b from-team1/[0.10] to-card p-5">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-team1/15 text-team1">
              <FlameIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-team1/70">
                Roast Mode
              </p>
              <h2 className="text-sm font-black">Judge Obodo has spoken</h2>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            {duel.roast ?? "The judge is still sharpening the roast."}
          </p>
        </section>

        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center gap-2">
            <GavelIcon className="h-4 w-4 text-white/45" />
            <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
              Why the judge ruled
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            {duel.reason ?? "The sharper prompt took it."}
          </p>
          <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3 text-[11px] text-white/30">
            <span>Winner: {winnerPlayer.name}</span>
            <span>
              {winnerScore} — {loserScore}
            </span>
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

        {shareNotice && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl border border-team1/25 bg-team1/[0.07] px-4 py-3 text-sm text-team1"
          >
            <CheckIcon className="h-4 w-4 shrink-0" />
            {shareNotice}
          </p>
        )}

        {!canRematch && (
          <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs leading-relaxed text-white/40">
            You need {formatCoins(duel.stake)} coins to rematch.{" "}
            <Link href="/" className="font-bold text-team1 underline">
              Claim your daily bonus or free coins.
            </Link>
          </p>
        )}

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => void rematch()}
            disabled={busy !== null || !canRematch}
            className={`${button} bg-team1 text-black`}
          >
            <RefreshIcon className="h-5 w-5" />
            {busy === "rematch" ? "Setting rematch..." : "Rematch"}
          </button>
          <button
            type="button"
            onClick={() => void share()}
            disabled={busy !== null}
            className={`${button} bg-team2 text-white`}
          >
            <ShareIcon className="h-5 w-5" />
            {busy === "share" ? "Building win card..." : "Share Win Card"}
          </button>
          <Link href="/" className={`${button} border border-white/10 bg-white/[0.03] text-white/65`}>
            <HomeIcon className="h-5 w-5" />
            Home
          </Link>
        </div>

        <Link
          href="/leaderboard"
          className="flex items-center justify-center gap-1 text-sm font-semibold text-white/40 underline-offset-4 transition hover:text-white hover:underline"
        >
          See the leaderboard <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      </main>
    </div>
  );
}
