"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AppHeader from "@/components/AppHeader";
import CoinBalance from "@/components/CoinBalance";
import JudgeThinking from "@/components/JudgeThinking";
import PlanBadge from "@/components/PlanBadge";
import ScreenState, { LoadingScreen } from "@/components/ScreenState";
import ThinkingDots from "@/components/ThinkingDots";
import {
  BoltIcon,
  CheckIcon,
  ClockIcon,
  CoinIcon,
  LockIcon,
  RobotIcon,
  SendIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/icons";
import { button } from "@/components/styles";
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  getChallengeCategory,
} from "@/lib/challenges";
import {
  formatCoins,
  judgeModelForPlan,
  SPEED_ROUND_SECONDS,
} from "@/lib/economy";
import { judgeLocally } from "@/lib/fallback-judge";
import {
  claimJudging,
  finishDuel,
  getDuel,
  loadProfile,
  normalizeCode,
  opponentForSide,
  playerForSide,
  sideOf,
  submitPrompt,
  watchDuel,
} from "@/lib/game";
import type {
  Duel,
  JudgeMeta,
  JudgeResult,
  Plan,
  PlayerProfile,
} from "@/lib/types";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function isJudgeResult(value: unknown): value is JudgeResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;

  return (
    typeof result.p1_score === "number" &&
    typeof result.p2_score === "number" &&
    (result.winner === "p1" || result.winner === "p2") &&
    typeof result.roast_for_loser === "string" &&
    typeof result.reason === "string"
  );
}

function judgePlanFor(duel: Duel): Plan {
  return duel.player1.plan === "pro" ||
    duel.player1.plan === "god" ||
    duel.player2.plan === "pro" ||
    duel.player2.plan === "god"
    ? "pro"
    : "free";
}

export default function DuelPage({
  params,
}: {
  params: { code: string };
}) {
  const router = useRouter();
  const code = normalizeCode(params.code) ?? params.code.toUpperCase();
  const [profile, setProfile] = useState<PlayerProfile | null | undefined>(undefined);
  const [duel, setDuel] = useState<Duel | null | undefined>(undefined);
  const [prompt, setPrompt] = useState("");
  const [sealedPrompt, setSealedPrompt] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [judging, setJudging] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const submitLock = useRef(false);
  const autoSubmitted = useRef(false);
  const judgeRun = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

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
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!duel) return;

    if (duel.status === "waiting") {
      router.replace(`/lobby/${duel.code}`);
    } else if (duel.status === "finished") {
      router.replace(`/results/${duel.code}`);
    } else if (duel.status === "cancelled") {
      router.replace("/");
    }
  }, [duel, router]);

  const mySide = duel && profile ? sideOf(duel, profile) : null;
  const me = duel && mySide ? playerForSide(duel, mySide) : null;
  const rival = duel && mySide ? opponentForSide(duel, mySide) : null;
  const hasSubmitted = Boolean(me?.prompt) || sealedPrompt !== null;
  const shownPrompt = me?.prompt ?? sealedPrompt ?? "";
  const deadline = duel?.startedAt
    ? new Date(duel.startedAt).getTime() + SPEED_ROUND_SECONDS * 1000
    : null;
  const secondsLeft =
    deadline && now > 0
      ? Math.max(0, Math.ceil((deadline - now) / 1000))
      : SPEED_ROUND_SECONDS;
  const urgent = secondsLeft <= 10 && duel?.status === "active";
  const challengeCategory = getChallengeCategory(duel?.challenge);
  const bothPrompts = Boolean(duel?.player1.prompt && duel?.player2.prompt);
  const showJudge = judging || duel?.status === "judging";

  async function handleSubmit(auto = false) {
    if (!duel || !profile || !mySide || submitLock.current) return;
    if (me?.prompt || sealedPrompt !== null) return;

    const text =
      prompt.trim() ||
      (auto ? "No prompt submitted — I freeze under pressure." : "");
    if (!text) {
      setError("Write a prompt first. Even one sharp line beats an empty box.");
      return;
    }

    submitLock.current = true;
    setBusy(true);
    setError("");

    try {
      await submitPrompt(duel, profile, text);
      if (mounted.current) {
        setSealedPrompt(text);
        if (auto) setNotice("Time up. We submitted wetin you type.");
      }
    } catch (cause) {
      if (mounted.current) {
        setError(cause instanceof Error ? cause.message : "Could not submit your prompt.");
        submitLock.current = false;
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  useEffect(() => {
    if (!duel || !profile || !mySide) return;
    if (duel.status !== "active" || hasSubmitted || busy) return;
    if (autoSubmitted.current || now === 0 || !deadline) return;
    if (now < deadline) return;

    autoSubmitted.current = true;
    void handleSubmit(true);
    // handleSubmit reads the latest prompt through this render's closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, deadline, duel, profile, mySide, hasSubmitted, busy]);

  useEffect(() => {
    if (!duel || !profile || !mySide) return;
    if (duel.status !== "active" || !bothPrompts) return;
    if (judgeRun.current) return;

    judgeRun.current = true;
    const currentDuel = duel;
    const plan = judgePlanFor(currentDuel);

    void (async () => {
      try {
        const claimed = await claimJudging(currentDuel);
        if (!claimed) {
          window.setTimeout(() => {
            judgeRun.current = false;
          }, 1600);
          return;
        }

        if (mounted.current) setJudging(true);

        const startedAt = Date.now();
        let result: JudgeResult;
        let meta: JudgeMeta = {
          engine: "fallback",
          model: judgeModelForPlan(plan),
        };

        try {
          const response = await fetch("/api/judge", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              challenge: currentDuel.challenge,
              p1Prompt: currentDuel.player1.prompt,
              p2Prompt: currentDuel.player2.prompt,
              p1Name: currentDuel.player1.name,
              p2Name: currentDuel.player2.name,
              plan,
            }),
          });

          if (!response.ok) {
            throw new Error("Judge API did not answer.");
          }

          const payload: unknown = await response.json();
          if (!isJudgeResult(payload)) {
            throw new Error("Judge API returned an unexpected shape.");
          }

          result = payload;
          meta = {
            engine:
              response.headers.get("x-judge-engine") === "gemini"
                ? "gemini"
                : "fallback",
            model:
              response.headers.get("x-judge-model") ??
              judgeModelForPlan(plan),
          };
        } catch (cause) {
          console.warn("Falling back to the local judge.", cause);
          result = judgeLocally({
            challenge: currentDuel.challenge,
            p1Prompt: currentDuel.player1.prompt ?? "",
            p2Prompt: currentDuel.player2.prompt ?? "",
            p1Name: currentDuel.player1.name,
            p2Name: currentDuel.player2.name,
          });
          meta = { engine: "fallback", model: "local-judge" };
        }

        const elapsed = Date.now() - startedAt;
        if (elapsed < 2000) await wait(2000 - elapsed);

        await finishDuel(currentDuel, {
          p1Score: result.p1_score,
          p2Score: result.p2_score,
          winnerSide: result.winner,
          roast: result.roast_for_loser,
          reason: result.reason,
          judgeModel: meta.model,
        });

        if (mounted.current) {
          router.replace(`/results/${currentDuel.code}`);
        }
      } catch (cause) {
        const latest = await getDuel(currentDuel.code).catch(() => null);
        if (latest?.status === "finished") {
          if (mounted.current) router.replace(`/results/${currentDuel.code}`);
          return;
        }

        if (mounted.current) {
          setJudging(false);
          setError(
            cause instanceof Error
              ? cause.message
              : "The judge could not finish. Try again.",
          );
        }
        judgeRun.current = false;
      }
    })();
  }, [duel, profile, mySide, bothPrompts, router]);

  if (profile === undefined || duel === undefined) {
    return <LoadingScreen label="Sealing the arena" />;
  }

  if (!profile) {
    return (
      <ScreenState
        eyebrow="Speed Round"
        title="Profile needed"
        message="Set up your duel name on the home screen before you enter the arena."
        action="Set up my profile"
      />
    );
  }

  if (!duel) {
    return (
      <ScreenState
        eyebrow="Speed Round"
        title="Room not found"
        message={`No room called ${code} exists. Check the code with the host.`}
        action="Back to home"
      />
    );
  }

  if (duel.status === "waiting") {
    return <LoadingScreen label="Opening the lobby" />;
  }

  if (!mySide) {
    return (
      <ScreenState
        eyebrow="Speed Round"
        title="Not your duel"
        message="You are not one of the two players in this room. Create your own duel to enter the arena."
        action="Create a duel"
        href="/create"
        secondaryHref="/"
        secondaryLabel="Back to home"
      />
    );
  }

  if (showJudge) {
    return <JudgeThinking />;
  }

  const rivalSubmitted = Boolean(rival?.prompt);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-5 py-8">
        <AppHeader
          title="Speed Round"
          eyebrow={duel.mode === "boss" ? "Boss fight" : "60 seconds"}
          backHref="/"
          right={<CoinBalance coins={profile.coins} />}
        />

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-card px-4 py-3">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                urgent ? "bg-red-500/15 text-red-300" : "bg-team1/10 text-team1"
              }`}
            >
              <ClockIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/35">
                Time left
              </p>
              <p
                className={`font-mono text-xl font-black ${
                  urgent ? "text-red-300" : "text-white"
                }`}
              >
                {duel.status === "active" ? `${secondsLeft}s` : "Locked"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/35">
              Pot
            </p>
            <p className="flex items-center justify-end gap-1 text-sm font-black text-team1">
              <CoinIcon className="h-3.5 w-3.5" />
              {formatCoins(duel.stake * 2)}
            </p>
          </div>
        </div>

        <section className="rounded-3xl border border-team2/20 bg-gradient-to-b from-team2/[0.09] to-card p-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-team2/25 bg-team2/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-team2">
            {CATEGORY_ICONS[challengeCategory]} {CATEGORY_LABELS[challengeCategory]}
          </span>
          <p className="mt-3 text-xl font-black leading-tight">{duel.challenge}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-white/40">
            Write a prompt that makes the AI deliver something creative, clear and
            effective. Do not answer the challenge yourself.
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-team1/20 bg-team1/[0.05] p-3">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-team1/70">
              You
            </p>
            <p className="mt-1 truncate text-sm font-bold">{me?.name ?? profile.username}</p>
            <div className="mt-1">
              <PlanBadge plan={me?.plan ?? profile.plan} />
            </div>
            <p className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-white/40">
              {hasSubmitted ? (
                <>
                  <CheckIcon className="h-3 w-3 text-team1" /> Prompt sealed
                </>
              ) : (
                <>
                  <BoltIcon className="h-3 w-3 text-team1" /> Writing...
                </>
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-team2/20 bg-team2/[0.05] p-3">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-team2/70">
              Rival
            </p>
            <p className="mt-1 flex items-center gap-1 truncate text-sm font-bold">
              {duel.mode === "boss" && <RobotIcon className="h-3.5 w-3.5 shrink-0 text-team2" />}
              {rival?.name || "Waiting..."}
            </p>
            <div className="mt-1">
              <PlanBadge plan={rival?.plan ?? "free"} />
            </div>
            <p className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-white/40">
              {rivalSubmitted ? (
                <>
                  <LockIcon className="h-3 w-3 text-team2" /> Prompt sealed
                </>
              ) : (
                <>
                  <UsersIcon className="h-3 w-3 text-team2" /> Still writing
                </>
              )}
            </p>
          </div>
        </section>

        {hasSubmitted ? (
          <section className="rounded-3xl border border-team1/20 bg-team1/[0.05] p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-team1">
                <LockIcon className="h-4 w-4" /> Your prompt is sealed
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/30">
                {shownPrompt.length}/600
              </span>
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words rounded-2xl bg-background/60 p-4 text-sm leading-relaxed text-white/75">
              {shownPrompt}
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/[0.03] px-3 py-2.5 text-xs text-white/45">
              <ThinkingDots
                label={
                  rivalSubmitted
                    ? "Both prompts don land. Judge dey read am..."
                    : "Prompt locked. Waiting for your rival..."
                }
              />
            </div>
          </section>
        ) : (
          <section className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="prompt" className="text-sm font-black">
                Your prompt
              </label>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  prompt.length > 560 ? "text-red-300" : "text-white/30"
                }`}
              >
                {prompt.length}/600
              </span>
            </div>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value.slice(0, 600))}
              rows={7}
              disabled={busy || duel.status !== "active"}
              placeholder="Act as a proud Naija food historian. Convince the AI with one vivid Lagos memory, three punchy reasons and a slogan..."
              className="field resize-none leading-relaxed"
            />
            <div className="flex flex-wrap gap-1.5">
              {["Give the AI a role", "Name the audience", "Add a constraint", "End with a hook"].map(
                (tip) => (
                  <span key={tip} className="chip normal-case tracking-normal">
                    {tip}
                  </span>
                ),
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleSubmit(false)}
              disabled={busy || !prompt.trim() || duel.status !== "active"}
              className={`${button} bg-team1 py-3.5 text-black`}
            >
              <SendIcon className="h-4 w-4" />
              {busy ? "Sealing prompt..." : "Lock Prompt"}
            </button>
            <p className="text-center text-[11px] leading-relaxed text-white/30">
              Your rival cannot see this until the judge finishes. 60 seconds on the
              clock.
            </p>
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

        {notice && (
          <p
            role="status"
            className="rounded-xl border border-team1/25 bg-team1/[0.07] px-4 py-3 text-sm text-team1"
          >
            {notice}
          </p>
        )}

        <div className="flex items-start gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 text-[11px] leading-relaxed text-white/35">
          <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-white/25" />
          Leaving before you submit forfeits your stake. Winner collects{" "}
          {formatCoins(Math.floor(duel.stake * 2 * 0.9))} coins.
        </div>

        <Link
          href="/"
          className="text-center text-xs font-semibold text-white/30 underline-offset-4 transition hover:text-white/60 hover:underline"
        >
          Leave arena
        </Link>
      </main>
    </div>
  );
}
