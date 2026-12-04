export type TeamSide = "A" | "B";

export type RoomStatus = "lobby" | "dueling" | "voting" | "finished";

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

export interface User {
  id: string;
  username: string;
  createdAt: string;
}

export interface Room {
  id: string;
  code: string; // 6 digits
  hostId: string | null;
  status: RoomStatus;
  challengeId: string | null;
  createdAt: string;
}

export interface Team {
  id: string;
  roomId: string;
  side: TeamSide; // A = Team 1 (yellow), B = Team 2 (blue)
  userId: string;
  aiModel: string | null;
  prompt: string | null;
  answer: string | null;
}

export interface Vote {
  id: string;
  roomId: string;
  teamId: string;
  voterId: string;
  createdAt: string;
}

export interface DuelRequest {
  prompt: string;
  aiModel: string;
  challenge: string;
}

export interface DuelResponse {
  reply: string;
}

export interface JudgeRequest {
  answerA: string;
  answerB: string;
}

export interface JudgeResponse {
  winner: TeamSide;
  reason: string;
}
