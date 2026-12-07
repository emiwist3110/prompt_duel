"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { LoadingScreen } from "@/components/ScreenState";
import PlanBadge from "@/components/PlanBadge";
import {
  ArrowRightIcon,
  BoltIcon,
  CheckIcon,
  CoinIcon,
  FlameIcon,
  PlusIcon,
  RobotIcon,
  ShieldIcon,
  SparklesIcon,
  SwordIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/icons";
import { button, smallButton } from "@/components/styles";
import {
  claimDailyBonus,
  claimRelief,
  cloudEnabled,
  ensureProfile,
  joinDuel,
  loadProfile,
  normalizeCode,
} from "@/lib/game";
import { formatCoins, isSameDay } from "@/lib/economy";
import type { PlayerProfile } from "@/lib/types";

const steps = [
  {
    title: "Pick your stake",
    body: "50 to 500 coins. Winner takes the pot minus the 10% arena fee.",
    icon: <CoinIcon className="h-5 w-5" />,
    color: "text-team1",
  },
  {
    title: "Beat the 60s clock",
    body: "Both prompts stay blind until the judge don read everything.",
    icon: <BoltIcon className="h-5 w-5" />,
    color: "text-team2",
  },
  {
    title: "Collect the roast",
    body: "Judge Obodo scores creativity, clarity and effectiveness. Somebody must hear word.",
    icon: <FlameIcon className="h-5 w-5" />,
    color: "text-team1",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<PlayerProfile | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinDigits, setJoinDigits] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    void loadProfile().then((loaded) => {
      if (!active) return;
      setProfile(loaded);
      if (loaded) setName(loaded.username);
    });

    return () => {
      active = false;
    };
  }, []);

  const cloud = cloudEnabled();
  const nameReady = name.trim().length >= 2;
  const codeReady = normalizeCode(joinDigits) !== null;

  async function onboard(event: FormEvent) {
    event.preventDefault();
    if (!nameReady) {
      setError("Pick a duel name with at least 2 characters.");
      return;
    }

    setBusy("profile");
    setError("");
    try {
      const created = await ensureProfile(name);
      setProfile(created);
      setName(created.username);
      setNotice(
        created.source === "cloud"
          ? "Profile created. 1,000 duel coins don land."
          : "Local profile created. 1,000 demo coins don land.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create your profile.");
    } finally {
      setBusy(null);
    }
  }

  async function saveName(event: FormEvent) {
    event.preventDefault();
    if (!nameReady) return;

    setBusy("rename");
    setError("");
    try {
      const updated = await ensureProfile(name);
      setProfile(updated);
      setName(updated.username);
      setEditingName(false);
      setNotice(`You are now dueling as ${updated.username}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not switch names.");
    } finally {
      setBusy(null);
    }
  }

  async function claim(kind: "bonus" | "relief") {
    if (!profile) return;

    setBusy(kind);
    setError("");
    setNotice("");
    try {
      const updated =
        kind === "bonus"
          ? await claimDailyBonus(profile)
          : await claimRelief(profile);
      setProfile(updated);
      setNotice(
        kind === "bonus"
          ? `Daily bonus collected: +200 coins. Balance: ${formatCoins(updated.coins)}.`
          : `Free coins collected. Balance: ${formatCoins(updated.coins)}.`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not claim coins.");
    } finally {
      setBusy(null);
    }
  }

  async function enterCode(event: FormEvent) {
    event.preventDefault();
    if (!profile || !codeReady) return;

    setBusy("join");
    setError("");
    setNotice("");
    try {
      const duel = await joinDuel(profile, joinDigits);
      router.push(duel.status === "waiting" ? `/lobby/${duel.code}` : `/duel/${duel.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not join that room.");
      setBusy(null);
    }
  }

  if (profile === undefined) {
    return <LoadingScreen label="Opening your wallet" />;
  }

  const bonusReady = profile ? !isSameDay(profile.lastBonusAt) : false;
  const reliefReady = profile
    ? profile.coins < 50 && !isSameDay(profile.lastReliefAt)
    : false;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-7 py-8">
        <header className="text-center">
          <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.24em] text-white/45">
            <SparklesIcon className="h-3.5 w-3.5 text-team1" />
            60-second Naija prompt battles
          </div>
          <h1 className="text-6xl font-black uppercase italic leading-[0.9] tracking-tight">
            <span className="block text-team1">Prompt</span>{" "}
            <span className="block text-team2">Duel</span>
          </h1>
          <p className="mt-4 text-base font-medium text-white/65">
            Out-prompt. Out-play. Out-smart.
          </p>
        </header>

        {profile ? (
          <section
            aria-label="Your wallet"
            className="relative overflow-hidden rounded-3xl border border-white/10 bg-card p-5"
          >
            <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-team1/10 blur-3xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">
                  Your wallet
                </p>
                <div className="mt-1 flex items-end gap-2">
                  <span className="text-4xl font-black leading-none text-team1">
                    {formatCoins(profile.coins)}
                  </span>
                  <span className="pb-0.5 text-xs font-bold uppercase tracking-wider text-white/40">
                    coins
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white/60">
                    <TrophyIcon className="h-3 w-3 text-team1" />
                    {profile.rank}
                  </span>
                  <PlanBadge plan={profile.plan} long />
                  <span
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/35"
                    title={
                      profile.source === "cloud"
                        ? "Saved to Supabase"
                        : "Saved on this device until Supabase is connected"
                    }
                  >
                    {profile.source === "cloud" ? (
                      <ShieldIcon className="h-3 w-3" />
                    ) : (
                      <BoltIcon className="h-3 w-3" />
                    )}
                    {profile.source === "cloud" ? "Cloud" : "Local demo"}
                  </span>
                </div>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-team1/10 text-team1">
                <CoinIcon className="h-6 w-6" />
              </span>
            </div>

            <div className="relative mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!bonusReady || busy !== null}
                onClick={() => void claim("bonus")}
                className={`${smallButton} h-10 justify-center ${
                  bonusReady
                    ? "border-team1/25 bg-team1/10 text-team1 hover:bg-team1/15"
                    : ""
                }`}
              >
                {bonusReady ? (
                  <>
                    <PlusIcon className="h-3.5 w-3.5" /> Daily +200
                  </>
                ) : (
                  <>
                    <CheckIcon className="h-3.5 w-3.5" /> Bonus claimed
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={!reliefReady || busy !== null}
                onClick={() => void claim("relief")}
                className={`${smallButton} h-10 justify-center ${
                  reliefReady
                    ? "border-team2/30 bg-team2/10 text-team2 hover:bg-team2/15"
                    : ""
                }`}
              >
                {reliefReady ? "Claim Free Coins" : "Free coins locked"}
              </button>
            </div>

            <div className="relative mt-3 flex items-center justify-between gap-3 border-t border-white/5 pt-3">
              <p className="truncate text-xs text-white/40">
                Playing as <span className="font-bold text-white/70">{profile.username}</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingName((open) => !open);
                  setName(profile.username);
                  setError("");
                }}
                className="shrink-0 text-xs font-bold text-team2 underline-offset-4 hover:underline"
              >
                {editingName ? "Cancel" : "Switch"}
              </button>
            </div>

            {editingName && (
              <form onSubmit={saveName} className="relative mt-3 flex gap-2">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={20}
                  autoComplete="nickname"
                  className="field py-2.5 text-sm"
                  aria-label="New duel name"
                />
                <button
                  type="submit"
                  disabled={!nameReady || busy !== null}
                  className="shrink-0 rounded-xl bg-white px-4 text-sm font-black text-black disabled:opacity-40"
                >
                  Save
                </button>
              </form>
            )}
          </section>
        ) : (
          <section className="rounded-3xl border border-team1/25 bg-gradient-to-b from-team1/[0.10] to-card p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-team1/70">
              New challenger
            </p>
            <h2 className="mt-1 text-2xl font-black">Enter the arena</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/50">
              Pick a duel name. New players start with{" "}
              <span className="font-bold text-team1">1,000 coins</span> and a free
              daily top-up.
            </p>
            <form onSubmit={onboard} className="mt-4 flex flex-col gap-3">
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={20}
                autoComplete="nickname"
                placeholder="e.g. Ada"
                className="field"
                aria-label="Your duel name"
              />
              <button
                type="submit"
                disabled={!nameReady || busy !== null}
                className={`${button} bg-team1 text-black`}
              >
                {busy === "profile" ? "Creating profile..." : "Start with 1,000 coins"}
              </button>
            </form>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-white/30">
              {cloud
                ? "Your wallet is saved to Supabase. No password needed."
                : "No Supabase keys yet, so your wallet is saved on this device."}
            </p>
          </section>
        )}

        <section aria-label="Duel actions" className="flex flex-col gap-3">
          <button
            type="button"
            disabled={!profile || busy !== null}
            onClick={() => {
              if (!profile) {
                setError("Create your profile first.");
                return;
              }
              router.push("/create");
            }}
            className={`${button} bg-team1 text-black`}
          >
            <PlusIcon className="h-5 w-5" />
            Create Duel
          </button>

          <button
            type="button"
            disabled={!profile || busy !== null}
            onClick={() => {
              setJoinOpen((open) => !open);
              setError("");
              setNotice("");
            }}
            aria-expanded={joinOpen}
            aria-controls="join-form"
            className={`${button} bg-team2 text-white`}
          >
            <UsersIcon className="h-5 w-5" />
            Join with Code
          </button>

          {joinOpen && profile && (
            <form
              id="join-form"
              onSubmit={enterCode}
              className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-card p-4"
            >
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-white/70">
                Room code
                <span className="flex items-center gap-2">
                  <span className="rounded-xl border border-white/10 bg-background px-3 py-3 font-mono text-lg font-black text-team1">
                    DUEL-
                  </span>
                  <input
                    autoFocus
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="4821"
                    maxLength={4}
                    value={joinDigits}
                    onChange={(event) =>
                      setJoinDigits(event.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    className="field text-center font-mono text-2xl tracking-[0.35em]"
                    aria-label="Four digit room code"
                  />
                </span>
              </label>
              <button
                type="submit"
                disabled={!codeReady || busy !== null}
                className={`${button} bg-white py-3 text-black`}
              >
                {busy === "join" ? "Joining..." : "Enter Duel"}
              </button>
              <p className="text-center text-[11px] leading-relaxed text-white/30">
                Joining locks your stake. Your rival&apos;s prompt stays blind until
                judging.
              </p>
            </form>
          )}

          <button
            type="button"
            disabled={!profile || busy !== null}
            onClick={() => {
              if (!profile) {
                setError("Create your profile first.");
                return;
              }
              router.push("/boss");
            }}
            className={`${button} border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.07]`}
          >
            <RobotIcon className="h-5 w-5 text-team2" />
            Play vs AI Boss
          </button>
        </section>

        <Link
          href="/duel/stick-fight"
          className="group relative overflow-hidden rounded-3xl border border-team1/25 bg-gradient-to-br from-team1/[0.14] via-card to-card p-5 transition hover:border-team1/45 hover:shadow-[0_0_40px_rgba(255,214,10,0.10)]"
        >
          <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-team1/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-0 h-40 w-40 rounded-full bg-team2/10 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-team1/30 bg-team1/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-team1">
                <SparklesIcon className="h-3 w-3" />
                New mode
              </span>
              <h2 className="mt-2 text-3xl font-black uppercase italic leading-none tracking-tight text-white">
                Stick <span className="text-team1">Fight</span>
              </h2>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/55">
                Forge a stick fighter from one prompt, trash-talk six AI egos, then
                settle it in a best-of-three Phaser arena.
              </p>
            </div>
            <motion.span
              aria-hidden
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-team1/25 bg-black/30 text-team1 shadow-[0_0_30px_rgba(255,214,10,0.12)]"
            >
              <SwordIcon className="h-8 w-8" />
            </motion.span>
          </div>
          <div className="relative mt-4 flex flex-wrap items-center gap-2">
            {["Phaser arena", "6 AI rivals", "No coins needed"].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white/45"
              >
                {tag}
              </span>
            ))}
          </div>
          <div className="relative mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span className="min-w-0 flex-1 truncate text-[10px] font-bold uppercase tracking-[0.16em] text-white/35">
              VS Grok, Claude, Meta AI, ChatGPT, DeepSeek, Qwen
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-black text-team1">
              Enter arena
              <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-1" />
            </span>
          </div>
        </Link>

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

        <section aria-label="Plans" className="grid grid-cols-2 gap-3">
          <Link
            href="/plans"
            className="group flex flex-col gap-2 rounded-2xl border border-white/10 bg-card p-4 transition hover:border-team1/30"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-team1/10 text-team1">
              <SparklesIcon className="h-4 w-4" />
            </span>
            <span className="text-sm font-black">Plans & Ranks</span>
            <span className="text-[11px] leading-relaxed text-white/40">
              Free, Pro, God. See what each tier unlocks.
            </span>
            <span className="mt-auto inline-flex items-center gap-1 text-[11px] font-bold text-team1">
              View plans <ArrowRightIcon className="h-3 w-3" />
            </span>
          </Link>
          <Link
            href="/leaderboard"
            className="group flex flex-col gap-2 rounded-2xl border border-white/10 bg-card p-4 transition hover:border-team2/30"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-team2/10 text-team2">
              <TrophyIcon className="h-4 w-4" />
            </span>
            <span className="text-sm font-black">Leaderboard</span>
            <span className="text-[11px] leading-relaxed text-white/40">
              See who is collecting the most coins.
            </span>
            <span className="mt-auto inline-flex items-center gap-1 text-[11px] font-bold text-team2">
              View board <ArrowRightIcon className="h-3 w-3" />
            </span>
          </Link>
        </section>

        <section aria-labelledby="how-to-play">
          <h2 id="how-to-play" className="mb-3 text-xl font-extrabold">
            How to Play
          </h2>
          <ol className="flex flex-col gap-3">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="flex items-start gap-4 rounded-2xl border border-white/5 bg-card p-4"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-background ${step.color}`}
                >
                  {step.icon}
                </span>
                <span>
                  <span className="block font-bold">
                    {index + 1}. {step.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-white/40">
                    {step.body}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-white/10 py-5 text-center text-xs text-white/35">
        {cloud
          ? "Powered by Supabase + Gemini · 10% arena fee per duel"
          : "Local demo mode · Add Supabase + Gemini keys in .env.local to go live"}
      </footer>
    </div>
  );
}
