import type { Plan } from "./types";

export const STAKE_OPTIONS = [50, 100, 250, 500] as const;
export type Stake = (typeof STAKE_OPTIONS)[number];

export const HOUSE_FEE_RATE = 0.1;
export const SPEED_ROUND_SECONDS = 60;
export const DAILY_BONUS = 200;
export const RELIEF_AMOUNT = 100;
export const RELIEF_THRESHOLD = 50;
export const NEW_PLAYER_COINS = 1000;

export function payoutForStake(stake: number): number {
  return Math.floor(stake * 2 * (1 - HOUSE_FEE_RATE));
}

export function rankForCoins(coins: number): string {
  if (coins >= 3000) return "Prompt God";
  if (coins >= 1000) return "Prompt Pro";
  return "Prompt Noob";
}

export const PLAN_LABELS: Record<Plan, string> = {
  free: "Prompt Noob",
  pro: "Prompt King",
  god: "Prompt God",
};

export const PLAN_BADGES: Record<Plan, string> = {
  free: "Free",
  pro: "Pro",
  god: "God",
};

export const PLAN_STYLES: Record<Plan, string> = {
  free: "border-white/15 bg-white/5 text-white/55",
  pro: "border-team1/30 bg-team1/10 text-team1",
  god: "border-team2/30 bg-team2/10 text-team2",
};

export function isSameDay(iso: string | null | undefined, now = new Date()): boolean {
  if (!iso) return false;

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;

  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function formatCoins(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}

export function judgeModelForPlan(plan: Plan | undefined): string {
  return plan === "pro" || plan === "god"
    ? "gemini-1.5-pro"
    : "gemini-2.0-flash";
}
