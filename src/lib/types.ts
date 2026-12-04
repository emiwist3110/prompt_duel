export type TeamSide = "A" | "B";

export type ChallengeCategory =
  | "roast-battle"
  | "business-pitch"
  | "storytelling"
  | "coding-fix"
  | "persuasion";

export interface Challenge {
  id: string;
  category: ChallengeCategory;
  text: string;
}

export type Plan = "free" | "pro" | "god";
export type ProfileSource = "cloud" | "local";
export type DuelMode = "pvp" | "boss";
export type DuelStatus =
  | "waiting"
  | "active"
  | "judging"
  | "finished"
  | "cancelled";
export type WinnerSide = "p1" | "p2";

export interface PlayerProfile {
  id: string;
  username: string;
  coins: number;
  rank: string;
  plan: Plan;
  lastBonusAt: string | null;
  lastReliefAt: string | null;
  createdAt: string;
  source: ProfileSource;
}

export interface DuelPlayer {
  id: string | null;
  name: string;
  plan: Plan;
  prompt: string | null;
  score: number | null;
}

export interface Duel {
  code: string;
  mode: DuelMode;
  status: DuelStatus;
  stake: number;
  challenge: string;
  player1: DuelPlayer;
  player2: DuelPlayer;
  winnerSide: WinnerSide | null;
  roast: string | null;
  reason: string | null;
  judgeModel: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  source: ProfileSource;
}

export interface JudgeRequest {
  challenge: string;
  p1Prompt: string;
  p2Prompt: string;
  p1Name: string;
  p2Name: string;
  plan?: Plan;
}

export interface JudgeResult {
  p1_score: number;
  p2_score: number;
  winner: WinnerSide;
  roast_for_loser: string;
  reason: string;
}

export interface JudgeMeta {
  engine: "gemini" | "fallback";
  model: string;
}

export interface LeaderboardPlayer {
  username: string;
  coins: number;
  rank: string;
  plan: Plan;
  createdAt: string;
}

export interface RecentDuel {
  code: string;
  player1Name: string;
  player2Name: string;
  player1Score: number | null;
  player2Score: number | null;
  winnerSide: WinnerSide | null;
  stake: number;
  mode: DuelMode;
  challenge: string;
  finishedAt: string;
}

export interface BossReply {
  name: string;
  prompt: string;
  engine: "gemini" | "fallback";
}
