"use client";

import {
  DAILY_BONUS,
  NEW_PLAYER_COINS,
  RELIEF_AMOUNT,
  RELIEF_THRESHOLD,
  isSameDay,
  payoutForStake,
  rankForCoins,
} from "./economy";
import { getRandomChallenge } from "./challenges";
import type {
  Duel,
  DuelPlayer,
  LeaderboardPlayer,
  PlayerProfile,
  Plan,
  RecentDuel,
  WinnerSide,
} from "./types";

const PROFILES_KEY = "prompt-duel:profiles:v2";
const DUELS_KEY = "prompt-duel:duels:v2";
const ACTIVE_NAME_KEY = "prompt-duel:active-name";
const REMEMBERED_NAME_KEY = "prompt-duel:username";

export const DUEL_EVENT = "prompt-duel:duel-updated";
export const PROFILE_EVENT = "prompt-duel:profile-updated";

type ProfileMap = Record<string, PlayerProfile>;
type DuelMap = Record<string, Duel>;

function hasStorage(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function readJSON<T>(key: string, fallback: T): T {
  if (!hasStorage()) return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  if (!hasStorage()) return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode can block storage. The current screen still works.
  }
}

function emit(name: string, detail?: unknown): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function cleanName(name: string): string {
  return name.trim().slice(0, 20);
}

function profileMap(): ProfileMap {
  return readJSON<ProfileMap>(PROFILES_KEY, {});
}

function saveProfileMap(profiles: ProfileMap): void {
  writeJSON(PROFILES_KEY, profiles);
  emit(PROFILE_EVENT);
}

function duelMap(): DuelMap {
  return readJSON<DuelMap>(DUELS_KEY, {});
}

function saveDuelMap(duels: DuelMap): void {
  writeJSON(DUELS_KEY, duels);
}

function findProfileByName(name: string): PlayerProfile | null {
  const clean = cleanName(name).toLowerCase();
  if (!clean) return null;

  const profiles = Object.values(profileMap());
  return (
    profiles.find((profile) => profile.username.toLowerCase() === clean) ?? null
  );
}

function getProfileById(id: string): PlayerProfile | null {
  return profileMap()[id] ?? null;
}

function saveProfile(profile: PlayerProfile): PlayerProfile {
  const profiles = profileMap();
  const next = {
    ...profile,
    username: cleanName(profile.username),
    rank: rankForCoins(profile.coins),
    source: "local" as const,
  };
  profiles[next.id] = next;
  saveProfileMap(profiles);
  return next;
}

function rememberName(name: string): void {
  if (!hasStorage()) return;

  try {
    window.sessionStorage.setItem(ACTIVE_NAME_KEY, cleanName(name));
    window.localStorage.setItem(REMEMBERED_NAME_KEY, cleanName(name));
  } catch {
    // Ignore blocked storage.
  }
}

export function getRememberedName(): string {
  if (!hasStorage()) return "";

  try {
    return (
      window.sessionStorage.getItem(ACTIVE_NAME_KEY) ??
      window.localStorage.getItem(REMEMBERED_NAME_KEY) ??
      ""
    );
  } catch {
    return "";
  }
}

export function getLocalProfile(): PlayerProfile | null {
  const name = getRememberedName();
  if (!name) return null;

  const profile = findProfileByName(name);
  if (!profile) return null;

  const normalized: PlayerProfile = {
    ...profile,
    rank: profile.rank || rankForCoins(profile.coins),
    source: "local",
  };

  try {
    window.sessionStorage.setItem(ACTIVE_NAME_KEY, profile.username);
  } catch {
    // Ignore.
  }

  return normalized;
}

export function ensureLocalProfile(username: string): PlayerProfile {
  const clean = cleanName(username);
  if (clean.length < 2) {
    throw new Error("Choose a duel name with at least 2 characters.");
  }

  const existing = findProfileByName(clean);
  if (existing) {
    rememberName(existing.username);
    emit(PROFILE_EVENT);
    return existing;
  }

  const profile: PlayerProfile = {
    id: makeId(),
    username: clean,
    coins: NEW_PLAYER_COINS,
    rank: "Prompt Noob",
    plan: "free",
    lastBonusAt: null,
    lastReliefAt: null,
    createdAt: new Date().toISOString(),
    source: "local",
  };

  const profiles = profileMap();
  profiles[profile.id] = profile;
  saveProfileMap(profiles);
  rememberName(profile.username);
  emit(PROFILE_EVENT);
  return profile;
}

export function claimLocalDailyBonus(profileId: string): PlayerProfile {
  const profile = getProfileById(profileId);
  if (!profile) throw new Error("Profile not found.");
  if (isSameDay(profile.lastBonusAt)) {
    throw new Error("Daily bonus already claimed today.");
  }

  return saveProfile({
    ...profile,
    coins: profile.coins + DAILY_BONUS,
    lastBonusAt: new Date().toISOString(),
  });
}

export function claimLocalRelief(profileId: string): PlayerProfile {
  const profile = getProfileById(profileId);
  if (!profile) throw new Error("Profile not found.");
  if (profile.coins >= RELIEF_THRESHOLD) {
    throw new Error("Free coins are only available below 50 coins.");
  }
  if (isSameDay(profile.lastReliefAt)) {
    throw new Error("Free coins already claimed today.");
  }

  return saveProfile({
    ...profile,
    coins: profile.coins + RELIEF_AMOUNT,
    lastReliefAt: new Date().toISOString(),
  });
}

export function localDuel(code: string): Duel | null {
  const clean = code.trim().toUpperCase();
  return duelMap()[clean] ?? null;
}

function saveLocalDuel(duel: Duel): Duel {
  const duels = duelMap();
  duels[duel.code] = duel;
  saveDuelMap(duels);
  emit(DUEL_EVENT, { code: duel.code });
  return duel;
}

function makeCode(): string {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const code = `DUEL-${String(Math.floor(1000 + Math.random() * 9000))}`;
    if (!duelMap()[code]) return code;
  }

  return `DUEL-${String(Date.now()).slice(-4)}`;
}

function emptyPlayer(name = "", plan: Plan = "free"): DuelPlayer {
  return {
    id: null,
    name,
    plan,
    prompt: null,
    score: null,
  };
}

function playerFromProfile(profile: PlayerProfile): DuelPlayer {
  return {
    id: profile.id,
    name: profile.username,
    plan: profile.plan,
    prompt: null,
    score: null,
  };
}

function spend(profile: PlayerProfile, amount: number): PlayerProfile {
  if (profile.coins < amount) {
    throw new Error("Not enough coins for this stake.");
  }

  return saveProfile({ ...profile, coins: profile.coins - amount });
}

export function createLocalPvpDuel(
  profile: PlayerProfile,
  stake: number,
  challenge = getRandomChallenge().text,
): Duel {
  const fresh = getProfileById(profile.id);
  if (!fresh) throw new Error("Profile not found.");
  if (fresh.coins < stake) throw new Error("Not enough coins for this stake.");

  const duel: Duel = {
    code: makeCode(),
    mode: "pvp",
    status: "waiting",
    stake,
    challenge,
    player1: playerFromProfile(fresh),
    player2: emptyPlayer(),
    winnerSide: null,
    roast: null,
    reason: null,
    judgeModel: null,
    createdAt: new Date().toISOString(),
    startedAt: null,
    finishedAt: null,
    source: "local",
  };

  return saveLocalDuel(duel);
}

export function createLocalBossDuel(
  profile: PlayerProfile,
  stake: number,
  challenge = getRandomChallenge().text,
  boss?: { name: string; prompt: string },
): Duel {
  const fresh = getProfileById(profile.id);
  if (!fresh) throw new Error("Profile not found.");
  const afterStake = spend(fresh, stake);

  const duel: Duel = {
    code: makeCode(),
    mode: "boss",
    status: "active",
    stake,
    challenge,
    player1: playerFromProfile(afterStake),
    player2: {
      id: null,
      name: boss?.name ?? "AI Boss",
      plan: "god",
      prompt: boss?.prompt ?? "Win the crowd with a sharper prompt.",
      score: null,
    },
    winnerSide: null,
    roast: null,
    reason: null,
    judgeModel: null,
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    finishedAt: null,
    source: "local",
  };

  return saveLocalDuel(duel);
}

export function joinLocalDuel(code: string, profile: PlayerProfile): Duel {
  const duel = localDuel(code);
  if (!duel) throw new Error("Room not found.");
  if (duel.player1.id === profile.id || duel.player2.id === profile.id) {
    return duel;
  }
  if (duel.mode !== "pvp" || duel.status !== "waiting" || duel.player2.id) {
    throw new Error("That room is no longer open.");
  }

  const me = getProfileById(profile.id);
  const host = duel.player1.id ? getProfileById(duel.player1.id) : null;
  if (!me) throw new Error("Profile not found.");
  if (!host) throw new Error("The host profile is missing.");
  if (me.coins < duel.stake) {
    throw new Error(`You need ${duel.stake} coins to join this room.`);
  }
  if (host.coins < duel.stake) {
    throw new Error("The host no longer has enough coins.");
  }

  spend(me, duel.stake);
  spend(host, duel.stake);

  const joined: Duel = {
    ...duel,
    status: "active",
    player2: playerFromProfile(me),
    startedAt: new Date().toISOString(),
  };

  return saveLocalDuel(joined);
}

export function submitLocalPrompt(
  code: string,
  profileId: string,
  prompt: string,
): Duel {
  const duel = localDuel(code);
  if (!duel) throw new Error("Room not found.");
  if (duel.status !== "active") {
    throw new Error("This duel is not accepting prompts.");
  }

  const clean = prompt.trim().slice(0, 600);
  if (clean.length < 1) throw new Error("Write a prompt first.");

  if (duel.player1.id === profileId) {
    return saveLocalDuel({
      ...duel,
      player1: { ...duel.player1, prompt: clean },
    });
  }

  if (duel.player2.id === profileId) {
    return saveLocalDuel({
      ...duel,
      player2: { ...duel.player2, prompt: clean },
    });
  }

  throw new Error("You are not in this duel.");
}

export function claimLocalJudging(code: string): boolean {
  const duel = localDuel(code);
  if (!duel) return false;
  if (duel.status !== "active") return false;
  if (!duel.player1.prompt || !duel.player2.prompt) return false;

  saveLocalDuel({ ...duel, status: "judging" });
  return true;
}

export function finishLocalDuel(
  code: string,
  result: {
    p1Score: number;
    p2Score: number;
    winnerSide: WinnerSide;
    roast: string;
    reason: string;
    judgeModel: string;
  },
): Duel {
  const duel = localDuel(code);
  if (!duel) throw new Error("Room not found.");
  if (duel.status === "finished") return duel;
  if (duel.status !== "active" && duel.status !== "judging") {
    throw new Error("This duel cannot be finished yet.");
  }
  if (!duel.player1.prompt || !duel.player2.prompt) {
    throw new Error("Both prompts must be submitted first.");
  }

  const winner = result.winnerSide === "p1" ? duel.player1 : duel.player2;
  const payout = payoutForStake(duel.stake);

  if (winner.id) {
    const profile = getProfileById(winner.id);
    if (profile) {
      saveProfile({ ...profile, coins: profile.coins + payout });
    }
  }

  const finished: Duel = {
    ...duel,
    status: "finished",
    player1: { ...duel.player1, score: result.p1Score },
    player2: { ...duel.player2, score: result.p2Score },
    winnerSide: result.winnerSide,
    roast: result.roast,
    reason: result.reason,
    judgeModel: result.judgeModel,
    finishedAt: new Date().toISOString(),
  };

  return saveLocalDuel(finished);
}

export function cancelLocalDuel(code: string, profileId: string): Duel {
  const duel = localDuel(code);
  if (!duel) throw new Error("Room not found.");
  if (duel.player1.id !== profileId || duel.status !== "waiting") {
    throw new Error("That room cannot be cancelled.");
  }

  return saveLocalDuel({ ...duel, status: "cancelled" });
}

export function localLeaderboard(): LeaderboardPlayer[] {
  return Object.values(profileMap())
    .map((profile) => ({
      username: profile.username,
      coins: profile.coins,
      rank: rankForCoins(profile.coins),
      plan: profile.plan,
      createdAt: profile.createdAt,
    }))
    .sort((a, b) => b.coins - a.coins || a.username.localeCompare(b.username));
}

export function localRecentDuels(): RecentDuel[] {
  return Object.values(duelMap())
    .filter((duel) => duel.status === "finished")
    .sort(
      (a, b) =>
        new Date(b.finishedAt ?? 0).getTime() -
        new Date(a.finishedAt ?? 0).getTime(),
    )
    .slice(0, 20)
    .map((duel) => ({
      code: duel.code,
      player1Name: duel.player1.name,
      player2Name: duel.player2.name,
      player1Score: duel.player1.score,
      player2Score: duel.player2.score,
      winnerSide: duel.winnerSide,
      stake: duel.stake,
      mode: duel.mode,
      challenge: duel.challenge,
      finishedAt: duel.finishedAt ?? duel.createdAt,
    }));
}
