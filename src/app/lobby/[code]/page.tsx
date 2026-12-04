"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AppHeader from "@/components/AppHeader";
import CoinBalance from "@/components/CoinBalance";
import PlanBadge from "@/components/PlanBadge";
import ScreenState, { LoadingScreen } from "@/components/ScreenState";
import ThinkingDots from "@/components/ThinkingDots";
import {
  CheckIcon,
  CoinIcon,
  CopyIcon,
  CrownIcon,
  DiceIcon,
  ShareIcon,
  UsersIcon,
} from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  getChallengeCategory,
} from "@/lib/challenges";
import { formatCoins, payoutForStake } from "@/lib/economy";
import {
  cancelDuel,
  loadProfile,
  normalizeCode,
  sideOf,
  watchDuel,
} from "@/lib/game";
import type { Duel, PlayerProfile } from "@/lib/types";

export default function LobbyPage({
  params,
}: {
  params: { code: string };
}) {
  const router = useRouter();
  const code = normalizeCode(params.code) ?? params.code.toUpperCase();
  const [profile, setProfile] = useState<PlayerProfile | null | undefined>(undefined);
  const [duel, setDuel] = useState<Duel | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const redirecting = useRef(false);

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
    if (!duel || redirecting.current) return;

    if (duel.status === "active" || duel.status === "judging") {
      redirecting.current = true;
      const timer = window.setTimeout(() => {
        router.push(`/duel/${duel.code}`);
      }, 900);
      return () => window.clearTimeout(timer);
    }

    if (duel.status === "finished") {
      redirecting.current = true;
      router.push(`/results/${duel.code}`);
    }
  }, [duel, router]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(duel?.code ?? code);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(`Copy failed. Your room code is ${duel?.code ?? code}.`);
    }
  }

  async function shareCode() {
    const roomCode = duel?.code ?? code;
    const text = `I don set a Prompt Duel room. Join with code ${roomCode}. 60 seconds. One winner. Plenty roast.`;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Prompt Duel", text });
        return;
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(`Share failed. Your room code is ${roomCode}.`);
    }
  }

  async function cancelRoom() {
    if (!duel) return;

    setBusy(true);
    setError("");
    try {
      await cancelDuel(duel);
      router.push("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not cancel the room.");
      setBusy(false);
    }
  }

  if (profile === undefined || duel === undefined) {
    return <LoadingScreen label="Opening the lobby" />;
  }

  if (!profile) {
    return (
      <ScreenState
        eyebrow="Duel Lobby"
        title="Profile needed"
        message="Set up your duel name on the home screen before you enter a room."
        action="Set up my profile"
      />
    );
  }

  if (!duel) {
    return (
      <ScreenState
        eyebrow="Duel Lobby"
        title="Room not found"
        message={`No room called ${code} exists on this device or in the cloud. Check the code and try again.`}
        action="Back to home"
      />
    );
  }

  if (duel.status === "cancelled") {
    return (
      <ScreenState
        eyebrow="Duel Lobby"
        title="Room cancelled"
        message="The host closed this room before a rival joined. No coins were deducted."
        action="Create a new duel"
        href="/create"
        secondaryHref="/"
        secondaryLabel="Back to home"
      />
    );
  }

  const isHost = duel.player1.id === profile.id;
  const mySide = sideOf(duel, profile);
  const challengeCategory = getChallengeCategory(duel.challenge);

  if (!isHost && mySide === null && duel.status === "waiting") {
    return (
      <ScreenState
        eyebrow="Duel Lobby"
        title="This room is taken"
        message="You are not the host of this waiting room. Ask the host for a fresh code or create your own duel."
        action="Create my own duel"
        href="/create"
        secondaryHref="/"
        secondaryLabel="Back to home"
      />
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-6 py-8">
        <AppHeader
          title="Duel Lobby"
          eyebrow={duel.mode === "boss" ? "Boss fight" : "Waiting room"}
          right={<CoinBalance coins={profile.coins} />}
        />

        <section className="relative overflow-hidden rounded-3xl border border-team1/25 bg-gradient-to-b from-team1/[0.12] to-card p-6 text-center">
          <div className="pointer-events-none absolute -left-14 -top-16 h-40 w-40 rounded-full bg-team1/15 blur-3xl" />
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/35">
            Share this room code
          </p>
          <p className="mt-2 select-all font-mono text-4xl font-black tracking-[0.12em] text-team1">
            {duel.code}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button type="button" onClick={() => void copyCode()} className={smallButton}>
              {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy code"}
            </button>
            <button type="button" onClick={() => void shareCode()} className={smallButton}>
              <ShareIcon className="h-3.5 w-3.5" />
              Share
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-white/35">
            Keep this tab open. The room opens automatically when your rival joins.
          </p>
        </section>

        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-team2/25 bg-team2/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-team2">
              <DiceIcon className="h-3 w-3" />
              {CATEGORY_LABELS[challengeCategory]}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-team1/25 bg-team1/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-team1">
              <CoinIcon className="h-3 w-3" />
              {formatCoins(duel.stake)} stake
            </span>
          </div>
          <p className="mt-4 text-xl font-black leading-tight">
            {CATEGORY_ICONS[challengeCategory]} {duel.challenge}
          </p>
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-background/70 px-4 py-3 text-sm">
            <span className="text-white/50">Winner collects</span>
            <span className="font-black text-team1">
              {formatCoins(payoutForStake(duel.stake))} coins
            </span>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">
            The table
          </h2>
          <div className="mt-4 flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-team1/15 text-lg font-black text-team1 ring-1 ring-team1/30">
              {duel.player1.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate font-bold">{duel.player1.name}</p>
                {isHost && <span className="chip">Host</span>}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <PlanBadge plan={duel.player1.plan} />
                <span className="text-[11px] text-white/35">Prompt sealed</span>
              </div>
            </div>
            <CrownIcon className="h-5 w-5 text-team1/50" />
          </div>

          <div className="my-4 flex items-center gap-2">
            <span className="h-px flex-1 bg-white/5" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/25">
              vs
            </span>
            <span className="h-px flex-1 bg-white/5" />
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-white/30">
              <UsersIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-white/45">Waiting for rival</p>
              <ThinkingDots
                label="Send the code make dem join"
                className="text-[11px] text-white/30"
              />
            </div>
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

        <div className="rounded-2xl border border-team2/20 bg-team2/[0.06] px-4 py-3 text-xs leading-relaxed text-white/45">
          <span className="font-bold text-team2">Stake rule:</span> your coins are
          locked only when the rival joins. Winner takes{" "}
          {formatCoins(payoutForStake(duel.stake))} coins after the 10% arena fee.
        </div>

        {isHost && (
          <button
            type="button"
            onClick={() => void cancelRoom()}
            disabled={busy}
            className={`${button} border border-white/10 bg-white/[0.03] text-white/55 hover:bg-white/[0.06]`}
          >
            {busy ? "Closing room..." : "Cancel Room"}
          </button>
        )}

        <Link
          href="/"
          className="text-center text-sm font-semibold text-white/45 underline-offset-4 transition hover:text-white hover:underline"
        >
          Back to home
        </Link>
      </main>
    </div>
  );
}
