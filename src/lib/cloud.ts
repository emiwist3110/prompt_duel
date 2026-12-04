"use client";

import { ensureCloudSession, isSupabaseConfigured } from "./supabase";
import type {
  Duel,
  DuelMode,
  DuelStatus,
  LeaderboardPlayer,
  Plan,
  PlayerProfile,
  RecentDuel,
  WinnerSide,
} from "./types";

interface ProfileRow {
  id: string;
  username: string;
  coins: number;
  rank: string;
  plan: Plan;
  last_bonus_at: string | null;
  last_relief_at: string | null;
  created_at: string;
}

interface DuelRow {
  room_code: string;
  mode: DuelMode;
  status: DuelStatus;
  stake: number;
  challenge: string;
  player1_id: string | null;
  player2_id: string | null;
  player1_name: string;
  player2_name: string | null;
  player1_plan: Plan;
  player2_plan: Plan | null;
  player1_prompt: string | null;
  player2_prompt: string | null;
  player1_score: number | null;
  player2_score: number | null;
  winner_side: WinnerSide | null;
  roast_for_loser: string | null;
  judge_reason: string | null;
  judge_model: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

interface LeaderboardRow {
  username: string;
  coins: number;
  rank: string;
  plan: Plan;
  created_at: string;
}

interface RecentDuelRow {
  room_code: string;
  player1_name: string;
  player2_name: string | null;
  player1_score: number | null;
  player2_score: number | null;
  winner_side: WinnerSide | null;
  stake: number;
  mode: DuelMode;
  challenge: string;
  finished_at: string;
}

export function cloudConfigured(): boolean {
  return isSupabaseConfigured();
}

function mapProfile(row: ProfileRow): PlayerProfile {
  return {
    id: row.id,
    username: row.username,
    coins: row.coins,
    rank: row.rank,
    plan: row.plan,
    lastBonusAt: row.last_bonus_at,
    lastReliefAt: row.last_relief_at,
    createdAt: row.created_at,
    source: "cloud",
  };
}

function mapDuel(row: DuelRow): Duel {
  return {
    code: row.room_code,
    mode: row.mode,
    status: row.status,
    stake: row.stake,
    challenge: row.challenge,
    player1: {
      id: row.player1_id,
      name: row.player1_name,
      plan: row.player1_plan,
      prompt: row.player1_prompt,
      score: row.player1_score,
    },
    player2: {
      id: row.player2_id,
      name: row.player2_name ?? "",
      plan: row.player2_plan ?? "free",
      prompt: row.player2_prompt,
      score: row.player2_score,
    },
    winnerSide: row.winner_side,
    roast: row.roast_for_loser,
    reason: row.judge_reason,
    judgeModel: row.judge_model,
    createdAt: row.created_at,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    source: "cloud",
  };
}

function mapRecent(row: RecentDuelRow): RecentDuel {
  return {
    code: row.room_code,
    player1Name: row.player1_name,
    player2Name: row.player2_name ?? "AI Boss",
    player1Score: row.player1_score,
    player2Score: row.player2_score,
    winnerSide: row.winner_side,
    stake: row.stake,
    mode: row.mode,
    challenge: row.challenge,
    finishedAt: row.finished_at,
  };
}

async function sessionClient() {
  return ensureCloudSession();
}

export async function cloudLoadProfile(
  username?: string,
): Promise<PlayerProfile | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  if (username && username.trim().length >= 2) {
    const { data, error } = await supabase.rpc("ensure_profile", {
      p_username: username.trim(),
    });

    if (error) throw new Error(error.message);
    return data ? mapProfile(data as ProfileRow) : null;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapProfile(data as ProfileRow) : null;
}

export async function cloudClaimDailyBonus(): Promise<PlayerProfile | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("claim_daily_bonus");
  if (error) throw new Error(error.message);
  return data ? mapProfile(data as ProfileRow) : null;
}

export async function cloudClaimRelief(): Promise<PlayerProfile | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("claim_relief");
  if (error) throw new Error(error.message);
  return data ? mapProfile(data as ProfileRow) : null;
}

export async function cloudCreatePvpDuel(
  challenge: string,
  stake: number,
): Promise<Duel | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("create_pvp_duel", {
    p_challenge: challenge,
    p_stake: stake,
  });

  if (error) throw new Error(error.message);
  return data ? mapDuel(data as DuelRow) : null;
}

export async function cloudCreateBossDuel(
  challenge: string,
  stake: number,
  bossName: string,
  bossPrompt: string,
): Promise<Duel | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("create_boss_duel", {
    p_challenge: challenge,
    p_stake: stake,
    p_boss_name: bossName,
    p_boss_prompt: bossPrompt,
  });

  if (error) throw new Error(error.message);
  return data ? mapDuel(data as DuelRow) : null;
}

export async function cloudJoinDuel(code: string): Promise<Duel | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("join_duel", {
    p_room_code: code,
  });

  if (error) throw new Error(error.message);
  return data ? mapDuel(data as DuelRow) : null;
}

export async function cloudGetDuel(code: string): Promise<Duel | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("duels")
    .select("*")
    .eq("room_code", code.trim().toUpperCase())
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapDuel(data as DuelRow) : null;
}

export async function cloudSubmitPrompt(
  code: string,
  prompt: string,
): Promise<Duel | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("submit_duel_prompt", {
    p_room_code: code,
    p_prompt: prompt,
  });

  if (error) throw new Error(error.message);
  return data ? mapDuel(data as DuelRow) : null;
}

export async function cloudClaimJudging(code: string): Promise<boolean | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("claim_judging", {
    p_room_code: code,
  });

  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function cloudFinishDuel(
  code: string,
  result: {
    p1Score: number;
    p2Score: number;
    winnerSide: WinnerSide;
    roast: string;
    reason: string;
    judgeModel: string;
  },
): Promise<Duel | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("finish_duel", {
    p_room_code: code,
    p1_score: result.p1Score,
    p2_score: result.p2Score,
    p_winner_side: result.winnerSide,
    p_roast: result.roast,
    p_reason: result.reason,
    p_model: result.judgeModel,
  });

  if (error) throw new Error(error.message);
  return data ? mapDuel(data as DuelRow) : null;
}

export async function cloudCancelDuel(code: string): Promise<Duel | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("cancel_waiting_duel", {
    p_room_code: code,
  });

  if (error) throw new Error(error.message);
  return data ? mapDuel(data as DuelRow) : null;
}

export async function cloudLeaderboard(): Promise<LeaderboardPlayer[] | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("leaderboard")
    .select("username, coins, rank, plan, created_at")
    .order("coins", { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);

  return ((data ?? []) as LeaderboardRow[]).map((row) => ({
    username: row.username,
    coins: row.coins,
    rank: row.rank,
    plan: row.plan,
    createdAt: row.created_at,
  }));
}

export async function cloudRecentDuels(): Promise<RecentDuel[] | null> {
  const supabase = await sessionClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("recent_duels")
    .select("*")
    .limit(6);

  if (error) throw new Error(error.message);
  return ((data ?? []) as RecentDuelRow[]).map(mapRecent);
}
