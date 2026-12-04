"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { getRandomChallenge } from "./challenges";
import {
  cloudCancelDuel,
  cloudClaimDailyBonus,
  cloudClaimJudging,
  cloudClaimRelief,
  cloudCreateBossDuel,
  cloudCreatePvpDuel,
  cloudFinishDuel,
  cloudGetDuel,
  cloudJoinDuel,
  cloudLeaderboard,
  cloudLoadProfile,
  cloudRecentDuels,
  cloudSubmitPrompt,
  cloudConfigured,
} from "./cloud";
import {
  cancelLocalDuel,
  claimLocalDailyBonus,
  claimLocalJudging,
  claimLocalRelief,
  createLocalBossDuel,
  createLocalPvpDuel,
  DUEL_EVENT,
  ensureLocalProfile,
  finishLocalDuel,
  getLocalProfile,
  joinLocalDuel,
  localDuel,
  localLeaderboard,
  localRecentDuels,
  submitLocalPrompt,
} from "./local-db";
import { ensureCloudSession } from "./supabase";
import type {
  Duel,
  DuelPlayer,
  LeaderboardPlayer,
  PlayerProfile,
  RecentDuel,
  WinnerSide,
} from "./types";

const SOURCE_HINT_PREFIX = "prompt-duel:duel-source:";

function hasStorage(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function readSourceHint(code: string): "cloud" | "local" | null {
  if (!hasStorage()) return null;

  try {
    const value = window.localStorage.getItem(`${SOURCE_HINT_PREFIX}${code}`);
    return value === "cloud" || value === "local" ? value : null;
  } catch {
    return null;
  }
}

function rememberSource(code: string, source: "cloud" | "local"): void {
  if (!hasStorage()) return;

  try {
    window.localStorage.setItem(`${SOURCE_HINT_PREFIX}${code}`, source);
  } catch {
    // Ignore blocked storage.
  }
}

export function cloudEnabled(): boolean {
  return cloudConfigured();
}

export function normalizeCode(input: string): string | null {
  const digits = input.toUpperCase().replace(/[^0-9]/g, "");
  return /^\d{4}$/.test(digits) ? `DUEL-${digits}` : null;
}

export function sameId(a: string | null | undefined, b: string | null | undefined): boolean {
  return Boolean(a && b && a === b);
}

export function sideOf(duel: Duel, profile: PlayerProfile): WinnerSide | null {
  if (sameId(duel.player1.id, profile.id)) return "p1";
  if (sameId(duel.player2.id, profile.id)) return "p2";
  return null;
}

export function playerForSide(duel: Duel, side: WinnerSide): DuelPlayer {
  return side === "p1" ? duel.player1 : duel.player2;
}

export function opponentForSide(duel: Duel, side: WinnerSide): DuelPlayer {
  return side === "p1" ? duel.player2 : duel.player1;
}

export async function loadProfile(): Promise<PlayerProfile | null> {
  if (cloudConfigured()) {
    try {
      const profile = await cloudLoadProfile();
      if (profile) return profile;
    } catch (cause) {
      console.warn("Could not load the cloud profile; trying local mode.", cause);
    }
  }

  return getLocalProfile();
}

export async function ensureProfile(username: string): Promise<PlayerProfile> {
  const clean = username.trim().slice(0, 20);
  if (clean.length < 2) {
    throw new Error("Choose a duel name with at least 2 characters.");
  }

  if (cloudConfigured()) {
    try {
      const profile = await cloudLoadProfile(clean);
      if (profile) return profile;
    } catch (cause) {
      console.warn("Cloud profile setup failed; using local mode.", cause);
    }
  }

  return ensureLocalProfile(clean);
}

export async function claimDailyBonus(profile: PlayerProfile): Promise<PlayerProfile> {
  if (profile.source === "cloud") {
    const updated = await cloudClaimDailyBonus();
    if (!updated) throw new Error("Cloud session expired. Refresh and try again.");
    return updated;
  }

  return claimLocalDailyBonus(profile.id);
}

export async function claimRelief(profile: PlayerProfile): Promise<PlayerProfile> {
  if (profile.source === "cloud") {
    const updated = await cloudClaimRelief();
    if (!updated) throw new Error("Cloud session expired. Refresh and try again.");
    return updated;
  }

  return claimLocalRelief(profile.id);
}

export async function createPvpDuel(
  profile: PlayerProfile,
  stake: number,
  challenge: string,
): Promise<Duel> {
  const text = challenge.trim() || getRandomChallenge().text;

  if (profile.source === "cloud") {
    const duel = await cloudCreatePvpDuel(text, stake);
    if (!duel) throw new Error("Could not reach the duel server. Refresh and try again.");
    rememberSource(duel.code, "cloud");
    return duel;
  }

  const duel = createLocalPvpDuel(profile, stake, text);
  rememberSource(duel.code, "local");
  return duel;
}

export async function createBossDuel(
  profile: PlayerProfile,
  stake: number,
  challenge: string,
  boss: { name: string; prompt: string },
): Promise<Duel> {
  const text = challenge.trim() || getRandomChallenge().text;

  if (profile.source === "cloud") {
    const duel = await cloudCreateBossDuel(text, stake, boss.name, boss.prompt);
    if (!duel) throw new Error("Could not reach the duel server. Refresh and try again.");
    rememberSource(duel.code, "cloud");
    return duel;
  }

  const duel = createLocalBossDuel(profile, stake, text, boss);
  rememberSource(duel.code, "local");
  return duel;
}

export async function joinDuel(profile: PlayerProfile, rawCode: string): Promise<Duel> {
  const code = normalizeCode(rawCode);
  if (!code) throw new Error("Enter a valid room code like DUEL-4821.");

  if (profile.source === "cloud") {
    const duel = await cloudJoinDuel(code);
    if (!duel) throw new Error("Could not reach the duel server. Refresh and try again.");
    rememberSource(duel.code, "cloud");
    return duel;
  }

  const duel = joinLocalDuel(code, profile);
  rememberSource(duel.code, "local");
  return duel;
}

export async function getDuel(rawCode: string): Promise<Duel | null> {
  const code = normalizeCode(rawCode);
  if (!code) return null;

  const hint = readSourceHint(code);

  if (hint === "local") {
    return localDuel(code);
  }

  if (cloudConfigured()) {
    try {
      const duel = await cloudGetDuel(code);
      if (duel) {
        if (!hint) rememberSource(code, "cloud");
        return duel;
      }
    } catch (cause) {
      console.warn("Could not load the cloud duel.", cause);
    }
  }

  const local = localDuel(code);
  if (local && !hint) rememberSource(code, "local");
  return local;
}

export async function submitPrompt(
  duel: Duel,
  profile: PlayerProfile,
  prompt: string,
): Promise<Duel> {
  if (duel.source === "cloud") {
    const updated = await cloudSubmitPrompt(duel.code, prompt);
    if (!updated) throw new Error("Cloud session expired. Refresh and try again.");
    return updated;
  }

  return submitLocalPrompt(duel.code, profile.id, prompt);
}

export async function claimJudging(duel: Duel): Promise<boolean> {
  if (duel.source === "cloud") {
    return Boolean(await cloudClaimJudging(duel.code));
  }

  return claimLocalJudging(duel.code);
}

export async function finishDuel(
  duel: Duel,
  result: {
    p1Score: number;
    p2Score: number;
    winnerSide: WinnerSide;
    roast: string;
    reason: string;
    judgeModel: string;
  },
): Promise<Duel> {
  if (duel.source === "cloud") {
    const updated = await cloudFinishDuel(duel.code, result);
    if (!updated) throw new Error("Cloud session expired. Refresh and try again.");
    return updated;
  }

  return finishLocalDuel(duel.code, result);
}

export async function cancelDuel(duel: Duel): Promise<Duel> {
  if (duel.source === "cloud") {
    const updated = await cloudCancelDuel(duel.code);
    if (!updated) throw new Error("Cloud session expired. Refresh and try again.");
    return updated;
  }

  return cancelLocalDuel(duel.code, duel.player1.id ?? "");
}

export async function getLeaderboard(): Promise<LeaderboardPlayer[]> {
  if (cloudConfigured()) {
    try {
      const board = await cloudLeaderboard();
      if (board) return board;
    } catch (cause) {
      console.warn("Could not load the cloud leaderboard.", cause);
    }
  }

  return localLeaderboard();
}

export async function getRecentDuels(): Promise<RecentDuel[]> {
  if (cloudConfigured()) {
    try {
      const recent = await cloudRecentDuels();
      if (recent) return recent;
    } catch (cause) {
      console.warn("Could not load recent cloud duels.", cause);
    }
  }

  return localRecentDuels();
}

/**
 * Watches a duel through Supabase Realtime when available, with a polling
 * fallback so a dropped socket never freezes the game. Local duels use the
 * same-tab event plus cross-tab storage events.
 */
export function watchDuel(
  rawCode: string,
  onUpdate: (duel: Duel | null) => void,
): () => void {
  const code = normalizeCode(rawCode);
  if (!code) {
    onUpdate(null);
    return () => {};
  }

  let active = true;
  let channel: RealtimeChannel | null = null;

  const refresh = async () => {
    try {
      const duel = await getDuel(code);
      if (active) onUpdate(duel);
    } catch (cause) {
      console.warn("Duel refresh failed.", cause);
      if (active) onUpdate(null);
    }
  };

  void refresh();

  const interval = window.setInterval(() => {
    void refresh();
  }, 2500);

  const onLocalUpdate = () => {
    void refresh();
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith("prompt-duel:")) {
      void refresh();
    }
  };

  window.addEventListener(DUEL_EVENT, onLocalUpdate);
  window.addEventListener("storage", onStorage);

  if (cloudConfigured()) {
    void (async () => {
      const supabase = await ensureCloudSession();
      if (!active || !supabase) return;

      channel = supabase
        .channel(`duel:${code}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "duels",
            filter: `room_code=eq.${code}`,
          },
          () => {
            void refresh();
          },
        )
        .subscribe();
    })();
  }

  return () => {
    active = false;
    window.clearInterval(interval);
    window.removeEventListener(DUEL_EVENT, onLocalUpdate);
    window.removeEventListener("storage", onStorage);
    if (channel) {
      void channel.unsubscribe();
    }
  };
}
