import { NextResponse } from "next/server";
import { judgeLocally } from "@/lib/fallback-judge";
import { judgeModelForPlan } from "@/lib/economy";
import type { JudgeResult, Plan, WinnerSide } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

interface JudgeBody {
  challenge?: unknown;
  p1Prompt?: unknown;
  p2Prompt?: unknown;
  p1Name?: unknown;
  p2Name?: unknown;
  plan?: unknown;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function planFrom(value: unknown): Plan {
  return value === "pro" || value === "god" ? value : "free";
}

function extractJson(raw: string): Record<string, unknown> | null {
  const cleaned = raw.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  try {
    const parsed: unknown = JSON.parse(cleaned.slice(start, end + 1));
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function score(value: unknown, fallback: number): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.min(100, Math.round(number)));
}

function validate(
  parsed: Record<string, unknown> | null,
  fallback: JudgeResult,
): JudgeResult {
  if (!parsed) return fallback;

  let p1 = score(parsed.p1_score, fallback.p1_score);
  let p2 = score(parsed.p2_score, fallback.p2_score);
  let winner: WinnerSide =
    parsed.winner === "p1" || parsed.winner === "p2"
      ? parsed.winner
      : p1 >= p2
        ? "p1"
        : "p2";

  if (p1 === p2) {
    if (winner === "p1") {
      if (p1 < 100) p1 += 1;
      else p2 = Math.max(0, p2 - 1);
    } else {
      if (p2 < 100) p2 += 1;
      else p1 = Math.max(0, p1 - 1);
    }
  } else {
    winner = p1 > p2 ? "p1" : "p2";
  }

  const roast =
    text(parsed.roast_for_loser, 420) || fallback.roast_for_loser;
  const reason = text(parsed.reason, 620) || fallback.reason;

  return {
    p1_score: p1,
    p2_score: p2,
    winner,
    roast_for_loser: roast.startsWith("Roast Mode")
      ? roast
      : `Roast Mode: ${roast}`,
    reason,
  };
}

function buildPrompt(input: {
  challenge: string;
  p1Prompt: string;
  p2Prompt: string;
  p1Name: string;
  p2Name: string;
}): string {
  return `You are "Judge Obodo", the hilarious and sharp Naija judge for a game called Prompt Duel.

The challenge both players were given:
"""${input.challenge}"""

Player 1 (${input.p1Name}) submitted this prompt:
"""${input.p1Prompt}"""

Player 2 (${input.p2Name}) submitted this prompt:
"""${input.p2Prompt}"""

Judge the PROMPTS, not the answers. The better prompt is the one most likely to make an AI produce a creative, clear, effective response to the challenge.

Score each prompt from 0 to 100 using these three things equally:
- Creativity: original angle, vivid specifics, memorable language.
- Clarity: easy to understand, focused, no confusion.
- Effectiveness: would the AI know exactly what to do and deliver something useful?

Personality:
- Funny, warm, confident Naija energy.
- Use light Nigerian flavour (jollof, danfo, NEPA, abeg, wahala) when it fits naturally.
- Roast the loser playfully, never with slurs, body-shaming, tribal attacks or real cruelty.
- Keep the roast to 1-2 sentences and the reason to 2-3 sentences.

Hard rules:
- Scores must be different. If they are tied, pick the prompt with the sharper hook and make its score one point higher.
- winner must be "p1" if p1_score is higher, otherwise "p2".
- Return ONLY valid JSON. No markdown fences, no commentary.
- The JSON must have exactly these keys:
{"p1_score": number, "p2_score": number, "winner": "p1" or "p2", "roast_for_loser": string, "reason": string}`;
}

async function callGemini(
  model: string,
  key: string,
  prompt: string,
): Promise<Record<string, unknown> | null> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 900,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              p1_score: { type: "INTEGER" },
              p2_score: { type: "INTEGER" },
              winner: { type: "STRING", enum: ["p1", "p2"] },
              roast_for_loser: { type: "STRING" },
              reason: { type: "STRING" },
            },
            required: [
              "p1_score",
              "p2_score",
              "winner",
              "roast_for_loser",
              "reason",
            ],
          },
        },
      }),
      signal: AbortSignal.timeout(20_000),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini ${model} returned ${response.status}`);
  }

  const data = (await response.json()) as GeminiResponse;
  const raw =
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("") ?? "";

  return extractJson(raw);
}

export async function POST(request: Request) {
  let body: JudgeBody;

  try {
    body = (await request.json()) as JudgeBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const challenge = text(body.challenge, 500);
  const p1Prompt = text(body.p1Prompt, 600);
  const p2Prompt = text(body.p2Prompt, 600);
  const p1Name = text(body.p1Name, 40) || "Player 1";
  const p2Name = text(body.p2Name, 40) || "Player 2";
  const plan = planFrom(body.plan);

  if (!challenge || !p1Prompt || !p2Prompt) {
    return NextResponse.json(
      { error: "challenge, p1Prompt and p2Prompt are required." },
      { status: 400 },
    );
  }

  const fallback = judgeLocally({
    challenge,
    p1Prompt,
    p2Prompt,
    p1Name,
    p2Name,
  });

  const key = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!key || key.includes("your-gemini")) {
    return NextResponse.json(fallback, {
      headers: {
        "x-judge-engine": "fallback",
        "x-judge-model": "local-judge",
      },
    });
  }

  const preferredModel = judgeModelForPlan(plan);
  const prompt = buildPrompt({
    challenge,
    p1Prompt,
    p2Prompt,
    p1Name,
    p2Name,
  });

  const models =
    preferredModel === "gemini-2.0-flash"
      ? [preferredModel]
      : [preferredModel, "gemini-2.0-flash"];

  for (const model of models) {
    try {
      const parsed = await callGemini(model, key, prompt);
      const result = validate(parsed, fallback);
      return NextResponse.json(result, {
        headers: {
          "x-judge-engine": "gemini",
          "x-judge-model": model,
        },
      });
    } catch (cause) {
      console.warn(`Gemini judge failed on ${model}.`, cause);
    }
  }

  return NextResponse.json(fallback, {
    headers: {
      "x-judge-engine": "fallback",
      "x-judge-model": "local-judge",
    },
  });
}
