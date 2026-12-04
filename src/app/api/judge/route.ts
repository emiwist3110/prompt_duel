import { NextResponse } from "next/server";
import type { JudgeResponse, TeamSide } from "@/lib/types";

function scoreAnswer(answer: string): number {
  const text = answer.trim();
  const words = text.split(/\s+/).filter(Boolean).length;
  const sentences = (text.match(/[.!?]+/g) ?? []).length;

  let score = Math.min(words, 50) / 10;

  if (words >= 18) score += 1;
  if (words > 90) score -= 2;
  if (/\d/.test(text)) score += 0.75;
  if (/[!?]/.test(text)) score += 0.5;
  if (sentences >= 2 && sentences <= 5) score += 1;
  if (sentences > 8) score -= 0.5;
  if (/[“”"']/.test(text)) score += 0.25;

  return score;
}

const REASONS: Record<TeamSide, string[]> = {
  A: [
    "Team Yellow lands the sharper, more specific answer. Team Blue has energy, but Yellow gives the crowd a line worth repeating.",
    "Team Yellow wastes fewer words and sticks the landing. Blue’s answer is solid, just not as memorable.",
    "Team Yellow reads like it was written for this exact challenge. Blue brought a good answer to a sharper fight.",
  ],
  B: [
    "Team Blue has the sharper angle and the cleaner finish. Team Yellow is close, but Blue gives the crowd more to remember.",
    "Team Blue makes every word work harder. Yellow’s answer is fine; Blue’s is the one people will quote.",
    "Team Blue takes the risk and earns it. Team Yellow plays it safe, and the crowd rarely rewards safe.",
  ],
};

function pickReason(winner: TeamSide): string {
  const options = REASONS[winner];
  return options[Math.floor(Math.random() * options.length)];
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const fields = [body?.answerA, body?.answerB];

  if (!fields.every((value) => typeof value === "string" && value.trim() !== "")) {
    return NextResponse.json(
      { error: "answerA and answerB are required strings" },
      { status: 400 },
    );
  }

  const answerA: string = body.answerA;
  const answerB: string = body.answerB;
  const scoreA = scoreAnswer(answerA);
  const scoreB = scoreAnswer(answerB);

  let winner: TeamSide;
  if (Math.abs(scoreA - scoreB) < 0.01) {
    winner = Math.random() < 0.5 ? "A" : "B";
  } else {
    winner = scoreA > scoreB ? "A" : "B";
  }

  await new Promise((resolve) => setTimeout(resolve, 450 + Math.random() * 350));

  return NextResponse.json<JudgeResponse>({
    winner,
    reason: pickReason(winner),
  });
}
