"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import AppHeader from "@/components/AppHeader";
import CoinBalance from "@/components/CoinBalance";
import PlanBadge from "@/components/PlanBadge";
import {
  CheckIcon,
  CoinIcon,
  CrownIcon,
  LockIcon,
  ShieldIcon,
  SparklesIcon,
  TrophyIcon,
} from "@/components/icons";
import { button } from "@/components/styles";
import { formatCoins, PLAN_LABELS } from "@/lib/economy";
import { loadProfile } from "@/lib/game";
import type { PlayerProfile, Plan } from "@/lib/types";

interface PlanCard {
  id: Plan;
  name: string;
  tagline: string;
  accent: string;
  ring: string;
  icon: React.ReactNode;
  features: string[];
  locked?: string[];
}

const PLANS: PlanCard[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Prompt Noob",
    accent: "text-white",
    ring: "border-white/10",
    icon: <CoinIcon className="h-5 w-5 text-white/55" />,
    features: [
      "1,000 starter duel coins",
      "60-second speed rounds",
      "Gemini 2.0 Flash judge",
      "Daily +200 coin bonus",
      "Free coins below 50 balance",
    ],
    locked: ["Gemini 1.5 Pro judge", "Pro badge on your profile"],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Prompt King",
    accent: "text-team1",
    ring: "border-team1/35",
    icon: <CrownIcon className="h-5 w-5 text-team1" />,
    features: [
      "Everything in Free",
      "Gemini 1.5 Pro judge",
      "Prompt King badge",
      "Priority room placement",
      "Pro-only challenge packs",
    ],
    locked: ["Prompt God badge", "Custom boss challenges"],
  },
  {
    id: "god",
    name: "God",
    tagline: "Prompt God",
    accent: "text-team2",
    ring: "border-team2/35",
    icon: <TrophyIcon className="h-5 w-5 text-team2" />,
    features: [
      "Everything in Pro",
      "Prompt God badge",
      "Custom boss challenges",
      "Exclusive arena themes",
      "Early access to new modes",
    ],
  },
];

const RANKS = [
  { range: "0 – 999", name: "Prompt Noob", style: "border-white/10 bg-white/5 text-white/55" },
  { range: "1,000 – 2,999", name: "Prompt Pro", style: "border-team1/30 bg-team1/10 text-team1" },
  { range: "3,000+", name: "Prompt God", style: "border-team2/30 bg-team2/10 text-team2" },
];

export default function PlansPage() {
  const [profile, setProfile] = useState<PlayerProfile | null | undefined>(undefined);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void loadProfile().then((loaded) => {
      if (active) setProfile(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  function choosePlan(plan: PlanCard) {
    if (profile?.plan === plan.id) {
      setNotice(`You are already on the ${plan.name} plan (${plan.tagline}).`);
      return;
    }

    setNotice(
      `Paystack checkout dey come soon. For now your plan remains ${
        profile ? PLAN_LABELS[profile.plan] : "Free"
      }.`,
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-6 py-8">
        <AppHeader
          title="Plans & Ranks"
          eyebrow="Level up"
          right={profile ? <CoinBalance coins={profile.coins} /> : undefined}
        />

        <section className="relative overflow-hidden rounded-3xl border border-team1/25 bg-gradient-to-b from-team1/[0.12] to-card p-5">
          <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-team1/15 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-team1/15 text-team1">
              <SparklesIcon className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-xl font-black">Pick your lane</h2>
              <p className="mt-1 text-sm leading-relaxed text-white/45">
                Plans are cosmetic and judge-tier only for now. Your coins and rank
                are always earned in the arena.
              </p>
              {profile && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-white/40">Current plan:</span>
                  <PlanBadge plan={profile.plan} long />
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
                    <CoinIcon className="h-3 w-3 text-team1" />
                    {formatCoins(profile.coins)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        {notice && (
          <p
            role="status"
            className="rounded-xl border border-team1/25 bg-team1/[0.07] px-4 py-3 text-sm text-team1"
          >
            {notice}
          </p>
        )}

        <div className="flex flex-col gap-3">
          {PLANS.map((plan, index) => {
            const current = profile?.plan === plan.id;
            const isPro = plan.id === "pro";

            return (
              <motion.section
                key={plan.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * index, duration: 0.4 }}
                className={`relative overflow-hidden rounded-3xl border bg-card p-5 ${plan.ring} ${
                  isPro ? "shadow-[0_0_40px_rgba(255,214,10,0.08)]" : ""
                }`}
              >
                {isPro && (
                  <span className="absolute right-4 top-4 rounded-full bg-team1 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-black">
                    Most popular
                  </span>
                )}
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-background">
                    {plan.icon}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-lg font-black ${plan.accent}`}>{plan.name}</h3>
                      <span className="chip">{plan.tagline}</span>
                      {current && (
                        <span className="rounded-full border border-team1/30 bg-team1/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-team1">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-white/35">
                      {plan.id === "free" ? "Always free" : "Checkout coming soon"}
                    </p>
                  </div>
                </div>

                <ul className="mt-4 flex flex-col gap-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-xs text-white/60">
                      <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-team1" />
                      {feature}
                    </li>
                  ))}
                  {plan.locked?.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 rounded-lg bg-white/[0.03] px-2 py-1.5 text-xs text-white/30"
                    >
                      <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span className="flex-1">{feature}</span>
                      <span className="shrink-0 text-[9px] font-black uppercase tracking-wider text-team1/70">
                        {plan.id === "free" ? "Upgrade to Pro" : "Upgrade to God"}
                      </span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => choosePlan(plan)}
                  disabled={current}
                  className={`${button} mt-4 py-3 text-sm ${
                    current
                      ? "border border-white/10 bg-white/[0.03] text-white/35"
                      : isPro
                        ? "bg-team1 text-black"
                        : plan.id === "god"
                          ? "bg-team2 text-white"
                          : "border border-white/15 bg-white/[0.04] text-white"
                  }`}
                >
                  {current
                    ? "Current plan"
                    : plan.id === "free"
                      ? "Switch to Free"
                      : plan.id === "pro"
                        ? "Upgrade to Pro"
                        : "Go God Mode"}
                </button>
              </motion.section>
            );
          })}
        </div>

        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center gap-2">
            <ShieldIcon className="h-4 w-4 text-white/45" />
            <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
              Rank ladder
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-white/40">
            Rank is based on your coin balance, not your plan. Lose coins and you can
            slide back down.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            {RANKS.map((rank) => (
              <div
                key={rank.name}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold ${rank.style}`}
              >
                <span>{rank.name}</span>
                <span className="font-mono text-[10px] opacity-70">{rank.range} coins</span>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-3">
          <Link href="/" className={`${button} bg-team1 text-black`}>
            Back to the arena
          </Link>
          <p className="text-center text-[11px] leading-relaxed text-white/30">
            Payments are not live yet. Paystack checkout will land here. No card
            details are collected on this page.
          </p>
        </div>
      </main>
    </div>
  );
}
