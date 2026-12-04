import { NextResponse } from "next/server";
import type { BossReply } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

const BOSSES = [
  "Boss Burna",
  "Mama G",
  "Odogwu",
  "Zazu the Trickster",
  "Chief API",
];

const FALLBACKS = [
  (challenge: string) =>
    `Act as a sharp Nigerian creative director. For this challenge: "${challenge}" — open with a shocking one-liner, use one vivid Lagos example, give three punchy reasons, and close with a slogan people will repeat. Keep it under 120 words, make it funny, and end with a direct call to action.`,
  (challenge: string) =>
    `You are a world-class copywriter with serious Naija flavour. Solve this challenge: "${challenge}". Start with a question the audience cannot ignore, add one specific local detail, build a three-step argument, and finish with a line worth screenshotting. Tone: confident, warm, playful. Maximum 130 words.`,
  (challenge: string) =>
    `Pretend you are the smartest person in a Lagos group chat. Challenge: "${challenge}". Reply with a bold claim, one story from everyday Nigerian life, three clear reasons, and a funny closing warning. Use short sentences, no jargon, and make the final line quotable.`,
  (challenge: string) =>
    `Act as a Naija storyteller and strategist. Challenge: "${challenge}". Write a response that opens in the middle of the action, uses one vivid sensory detail, makes a surprising point, and lands a clean takeaway. Keep it under 140 words with a warm, witty tone and one memorable Nigerian reference.`,
];

function hash(input: string): number {
  let value = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    value ^= input.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return Math.abs(value);
}

function fallback(challenge: string): BossReply {
  const seed = hash(challenge);
  return {
    name: BOSSES[seed % BOSSES.length],
    prompt: FALLBACKS[seed % FALLBACKS.length](challenge),
    engine: "fallback",
  };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

function extractPrompt(raw: string): string | null {
  const cleaned = raw.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(cleaned.slice(start, end + 1)) as {
        prompt?: unknown;
      };
      if (typeof parsed.prompt === "string") return parsed.prompt.trim();
    } catch {
      // Fall through to treating the response as plain text.
    }
  }

  const plain = cleaned.replace(/^["']|["']$/g, "").trim();
  return plain.length > 20 ? plain : null;
}

export async function POST(request: Request) {
  let body: { challenge?: unknown; plan?: unknown };

  try {
    body = (await request.json()) as { challenge?: unknown; plan?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const challenge =
    typeof body.challenge === "string"
      ? body.challenge.trim().slice(0, 500)
      : "";

  if (challenge.length < 5) {
    return NextResponse.json(
      { error: "A challenge is required." },
      { status: 400 },
    );
  }

  const fallbackReply = fallback(challenge);
  const key = (process.env.GEMINI_API_KEY ?? "").trim();

  if (!key || key.includes("your-gemini")) {
    return NextResponse.json(fallbackReply);
  }

  const model =
    body.plan === "pro" || body.plan === "god"
      ? "gemini-1.5-pro"
      : "gemini-2.0-flash";

  const bossName =
    BOSSES[hash(`${challenge}:boss`) % BOSSES.length] ?? "Boss Burna";

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model,
      )}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `You are ${bossName}, the reigning Prompt Duel AI boss. You win by writing brilliant PROMPTS, not by answering the challenge yourself.

Challenge given to both players:
"""${challenge}"""

Write ONE prompt that would make an AI produce a winning response to that challenge.

Rules:
- It must be a prompt, not the final answer.
- Give the AI a role, audience, tone, structure and at least one specific constraint.
- Add a light Nigerian flavour where it fits naturally.
- Make it 60-280 characters, punchy, and impossible to ignore.
- Return ONLY valid JSON: {"prompt": "your prompt here"}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.95,
            maxOutputTokens: 400,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: { prompt: { type: "STRING" } },
              required: ["prompt"],
            },
          },
        }),
        signal: AbortSignal.timeout(15_000),
      },
    );

    if (!response.ok) {
      throw new Error(`Gemini boss returned ${response.status}`);
    }

    const data = (await response.json()) as GeminiResponse;
    const raw =
      data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("") ?? "";
    const prompt = extractPrompt(raw);

    if (!prompt) throw new Error("Gemini boss returned no usable prompt.");

    return NextResponse.json({
      name: bossName,
      prompt: prompt.slice(0, 600),
      engine: "gemini",
    } satisfies BossReply);
  } catch (cause) {
    console.warn("Boss generation failed; using the local boss.", cause);
    return NextResponse.json(fallbackReply);
  }
}
