import { CATEGORIES, getChallengesByCategory } from "./challenges";
import { DEFAULT_MODEL_ID, makeRival } from "./ai-models";
import type { ChallengeCategory, RoomStatus, TeamSide } from "./types";

export interface GameTeam {
  side: TeamSide;
  playerName: string;
  aiModel: string;
  isBot: boolean;
  prompt: string;
  answer: string;
}

export interface GameJudge {
  winner: TeamSide;
  reason: string;
}

export interface GameResult {
  votesA: number;
  votesB: number;
  judge: GameJudge;
  winner: TeamSide;
}

export interface GameRoom {
  code: string;
  hostName: string;
  status: RoomStatus;
  category: ChallengeCategory;
  challengeId: string | null;
  challengeText: string | null;
  teams: {
    A: GameTeam;
    B: GameTeam | null;
  };
  result: GameResult | null;
  demoMode: boolean;
  duelStartedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DuelHistoryEntry {
  code: string;
  category: ChallengeCategory;
  winnerName: string;
  loserName: string;
  winnerIsBot: boolean;
  loserIsBot: boolean;
  finishedAt: string;
}

export interface LeaderboardEntry {
  name: string;
  wins: number;
  points: number;
  games: number;
}

export const TEAM_NAMES: Record<TeamSide, string> = {
  A: "Team Yellow",
  B: "Team Blue",
};

export const ROOM_EVENT = "prompt-duel:room-updated";

const ROOM_PREFIX = "prompt-duel:room:";
const USERNAME_KEY = "prompt-duel:username";
const ACTIVE_NAME_KEY = "prompt-duel:active-name";
const HISTORY_KEY = "prompt-duel:history";

const SEED_LEADERBOARD: LeaderboardEntry[] = [
  { name: "Ada", wins: 7, points: 25, games: 10 },
  { name: "Tobi", wins: 6, points: 22, games: 9 },
  { name: "Zuri", wins: 5, points: 18, games: 8 },
  { name: "Kai", wins: 4, points: 14, games: 7 },
  { name: "Mide", wins: 2, points: 9, games: 5 },
];

function hasStorage(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function readJSON<T>(key: string): T | null {
  if (!hasStorage()) return null;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJSON(key: string, value: unknown): void {
  if (!hasStorage()) return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked in private mode. The UI still works in-memory.
  }
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function roomStorageKey(code: string): string {
  return `${ROOM_PREFIX}${code}`;
}

export function getRoom(code: string): GameRoom | null {
  if (!/^\d{6}$/.test(code)) return null;

  const room = readJSON<GameRoom>(roomStorageKey(code));
  if (!room || room.code !== code || !room.teams?.A) return null;

  return room;
}

export function saveRoom(room: GameRoom): GameRoom {
  const next: GameRoom = { ...room, updatedAt: new Date().toISOString() };
  writeJSON(roomStorageKey(next.code), next);

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(ROOM_EVENT, { detail: { code: next.code } }),
    );
  }

  return next;
}

export function getUsername(): string {
  if (!hasStorage()) return "";

  try {
    // Each tab keeps its own active duelist so two tabs on one browser can
    // play as different people without overwriting each other's identity.
    const active = window.sessionStorage.getItem(ACTIVE_NAME_KEY);
    if (active && active.trim().length >= 2) return active;

    const remembered = window.localStorage.getItem(USERNAME_KEY) ?? "";
    if (remembered.trim().length >= 2) {
      window.sessionStorage.setItem(ACTIVE_NAME_KEY, remembered.trim());
    }
    return remembered;
  } catch {
    return "";
  }
}

export function saveUsername(username: string): string {
  const clean = username.trim().slice(0, 20);

  if (hasStorage() && clean.length >= 2) {
    try {
      window.localStorage.setItem(USERNAME_KEY, clean);
      window.sessionStorage.setItem(ACTIVE_NAME_KEY, clean);
    } catch {
      // Ignore blocked storage.
    }
  }

  return clean;
}

export function findMySide(room: GameRoom, username: string): TeamSide | null {
  const clean = username.trim();
  if (!clean) return null;

  if (sameName(room.teams.A.playerName, clean)) return "A";
  if (room.teams.B && sameName(room.teams.B.playerName, clean)) return "B";

  return null;
}

function randomCode(): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (!getRoom(code)) return code;
  }

  return String(Date.now()).slice(-6);
}

function randomCategory(): ChallengeCategory {
  return CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
}

function makeTeam(
  side: TeamSide,
  playerName: string,
  aiModel: string,
  isBot = false,
): GameTeam {
  return {
    side,
    playerName,
    aiModel,
    isBot,
    prompt: "",
    answer: "",
  };
}

export function createRoom({
  username,
  aiModel = DEFAULT_MODEL_ID,
}: {
  username: string;
  aiModel?: string;
}): GameRoom {
  const clean = saveUsername(username);
  if (clean.length < 2) {
    throw new Error("Choose a duel name with at least 2 characters.");
  }

  const now = new Date().toISOString();
  const room: GameRoom = {
    code: randomCode(),
    hostName: clean,
    status: "lobby",
    category: randomCategory(),
    challengeId: null,
    challengeText: null,
    teams: {
      A: makeTeam("A", clean, aiModel),
      B: null,
    },
    result: null,
    demoMode: false,
    duelStartedAt: null,
    finishedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  return saveRoom(room);
}

export function joinRoom({
  code,
  username,
  aiModel = DEFAULT_MODEL_ID,
}: {
  code: string;
  username: string;
  aiModel?: string;
}): GameRoom {
  const clean = saveUsername(username);
  if (clean.length < 2) {
    throw new Error("Choose a duel name with at least 2 characters.");
  }
  if (!/^\d{6}$/.test(code)) {
    throw new Error("Enter the 6-digit room code.");
  }

  const existing = getRoom(code);

  if (!existing) {
    // Demo fallback: an unused code seats you against an AI rival so the
    // whole flow can be played without a database or a second device.
    const rival = makeRival();
    const now = new Date().toISOString();
    const room: GameRoom = {
      code,
      hostName: rival.name,
      status: "lobby",
      category: randomCategory(),
      challengeId: null,
      challengeText: null,
      teams: {
        A: makeTeam("A", rival.name, rival.aiModel, true),
        B: makeTeam("B", clean, aiModel),
      },
      result: null,
      demoMode: true,
      duelStartedAt: null,
      finishedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    return saveRoom(room);
  }

  const mySide = findMySide(existing, clean);
  if (mySide) return existing;

  if (existing.status !== "lobby") {
    throw new Error("That duel has already started.");
  }

  if (existing.teams.B) {
    throw new Error("That duel is already full.");
  }

  const joined: GameRoom = {
    ...existing,
    teams: {
      ...existing.teams,
      B: makeTeam("B", clean, aiModel),
    },
  };

  return saveRoom(joined);
}

export function setTeamModel(
  code: string,
  side: TeamSide,
  aiModel: string,
): GameRoom | null {
  const room = getRoom(code);
  if (!room || room.status !== "lobby") return null;

  const team = room.teams[side];
  if (!team || team.isBot) return null;

  const teams = {
    ...room.teams,
    [side]: { ...team, aiModel },
  } as GameRoom["teams"];

  return saveRoom({ ...room, teams });
}

export function addDemoOpponent(code: string): GameRoom | null {
  const room = getRoom(code);
  if (!room || room.status !== "lobby" || room.teams.B) return null;

  const rival = makeRival();
  const teamB = makeTeam("B", rival.name, rival.aiModel, true);

  return saveRoom({
    ...room,
    demoMode: true,
    teams: { ...room.teams, B: teamB },
  });
}

export function removeDemoOpponent(code: string): GameRoom | null {
  const room = getRoom(code);
  if (!room || room.status !== "lobby" || !room.teams.B?.isBot) return null;

  return saveRoom({
    ...room,
    demoMode: room.demoMode && room.teams.A.isBot,
    teams: { ...room.teams, B: null },
  });
}

export function rerollCategory(code: string): GameRoom | null {
  const room = getRoom(code);
  if (!room || room.status !== "lobby") return null;

  const options = CATEGORIES.filter((category) => category !== room.category);
  const category = options[Math.floor(Math.random() * options.length)];

  return saveRoom({ ...room, category });
}

export function startDuel(code: string): GameRoom {
  const room = getRoom(code);
  if (!room) throw new Error("Room not found.");
  if (room.status !== "lobby") throw new Error("This duel already started.");
  if (!room.teams.B) throw new Error("A rival must join before the duel starts.");

  const pool = getChallengesByCategory(room.category);
  const challenge = pool[Math.floor(Math.random() * pool.length)];
  const now = new Date().toISOString();

  const started: GameRoom = {
    ...room,
    status: "dueling",
    challengeId: challenge.id,
    challengeText: challenge.text,
    duelStartedAt: now,
    result: null,
    finishedAt: null,
    teams: {
      A: { ...room.teams.A, prompt: "", answer: "" },
      B: { ...room.teams.B, prompt: "", answer: "" },
    },
  };

  return saveRoom(started);
}

export function saveDuelAnswers(
  code: string,
  mySide: TeamSide,
  mine: { prompt: string; answer: string },
  rival: { prompt: string; answer: string },
): GameRoom | null {
  const room = getRoom(code);
  if (!room || room.status !== "dueling" || !room.teams.B) return null;

  const teams = {
    A:
      mySide === "A"
        ? { ...room.teams.A, ...mine }
        : { ...room.teams.A, ...rival },
    B:
      mySide === "B"
        ? { ...room.teams.B, ...mine }
        : { ...room.teams.B, ...rival },
  };

  return saveRoom({ ...room, teams });
}

export function saveTeamAnswer(
  code: string,
  side: TeamSide,
  answer: { prompt: string; answer: string },
): GameRoom | null {
  const room = getRoom(code);
  if (!room || room.status !== "dueling") return null;

  const team = room.teams[side];
  if (!team) return null;

  const teams = {
    ...room.teams,
    [side]: { ...team, ...answer },
  } as GameRoom["teams"];

  return saveRoom({ ...room, teams });
}

export function beginVoting(code: string): GameRoom | null {
  const room = getRoom(code);
  if (!room || room.status !== "dueling") return room;
  if (!room.teams.A.answer || !room.teams.B?.answer) return room;

  return saveRoom({ ...room, status: "voting" });
}

export function finishRoom(code: string, result: GameResult): GameRoom | null {
  const room = getRoom(code);
  if (!room) return null;

  return saveRoom({
    ...room,
    status: "finished",
    result,
    finishedAt: new Date().toISOString(),
  });
}

export function rematchRoom(code: string): GameRoom | null {
  const room = getRoom(code);
  if (!room) return null;

  return saveRoom({
    ...room,
    status: "lobby",
    challengeId: null,
    challengeText: null,
    result: null,
    duelStartedAt: null,
    finishedAt: null,
    teams: {
      A: { ...room.teams.A, prompt: "", answer: "" },
      B: room.teams.B ? { ...room.teams.B, prompt: "", answer: "" } : null,
    },
  });
}

export function getHistory(): DuelHistoryEntry[] {
  const raw = readJSON<DuelHistoryEntry[]>(HISTORY_KEY);
  if (!Array.isArray(raw)) return [];

  return [...raw].sort(
    (a, b) =>
      new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime(),
  );
}

export function recordResult(room: GameRoom): void {
  if (room.status !== "finished" || !room.result || !room.teams.B) return;

  const history = getHistory();
  const finishedAt = room.finishedAt ?? new Date().toISOString();
  const alreadyRecorded = history.some(
    (entry) => entry.code === room.code && entry.finishedAt === finishedAt,
  );
  if (alreadyRecorded) return;

  const winnerSide = room.result.winner;
  const loserSide: TeamSide = winnerSide === "A" ? "B" : "A";
  const winner = room.teams[winnerSide]!;
  const loser = room.teams[loserSide]!;

  history.unshift({
    code: room.code,
    category: room.category,
    winnerName: winner.playerName,
    loserName: loser.playerName,
    winnerIsBot: winner.isBot,
    loserIsBot: loser.isBot,
    finishedAt,
  });

  writeJSON(HISTORY_KEY, history.slice(0, 50));
}

export function getLeaderboard(): LeaderboardEntry[] {
  const board = new Map<string, LeaderboardEntry>();

  for (const entry of SEED_LEADERBOARD) {
    board.set(entry.name.toLowerCase(), { ...entry });
  }

  for (const entry of getHistory()) {
    if (!entry.winnerIsBot) {
      const key = entry.winnerName.toLowerCase();
      const current = board.get(key) ?? {
        name: entry.winnerName,
        wins: 0,
        points: 0,
        games: 0,
      };
      board.set(key, {
        ...current,
        wins: current.wins + 1,
        points: current.points + 3,
        games: current.games + 1,
      });
    }

    if (!entry.loserIsBot) {
      const key = entry.loserName.toLowerCase();
      const current = board.get(key) ?? {
        name: entry.loserName,
        wins: 0,
        points: 0,
        games: 0,
      };
      board.set(key, {
        ...current,
        points: current.points + 1,
        games: current.games + 1,
      });
    }
  }

  return Array.from(board.values()).sort(
    (a, b) =>
      b.points - a.points ||
      b.wins - a.wins ||
      a.name.localeCompare(b.name),
  );
}

export function isMyName(entryName: string, username: string): boolean {
  return sameName(entryName, username);
}
