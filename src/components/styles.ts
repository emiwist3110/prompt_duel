import type { TeamSide } from "@/lib/types";

export const button =
  "inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-extrabold transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40";

export const smallButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40";

export const TEAM_TEXT: Record<TeamSide, string> = {
  A: "text-team1",
  B: "text-team2",
};

export const TEAM_SOFT_BG: Record<TeamSide, string> = {
  A: "bg-team1/[0.06]",
  B: "bg-team2/[0.06]",
};

export const TEAM_BORDER: Record<TeamSide, string> = {
  A: "border-team1/30",
  B: "border-team2/30",
};

export const TEAM_DOT: Record<TeamSide, string> = {
  A: "bg-team1",
  B: "bg-team2",
};

export const TEAM_BAR: Record<TeamSide, string> = {
  A: "bg-team1",
  B: "bg-team2",
};

export const TEAM_BADGE: Record<TeamSide, string> = {
  A: "border-team1/25 bg-team1/10 text-team1",
  B: "border-team2/25 bg-team2/10 text-team2",
};

export const WINNER_CARD: Record<TeamSide, string> = {
  A: "border-team1/30 bg-gradient-to-b from-team1/[0.14] via-card to-card",
  B: "border-team2/30 bg-gradient-to-b from-team2/[0.14] via-card to-card",
};
