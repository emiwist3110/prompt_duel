import type { JudgeResult, WinnerSide } from "./types";

const NAIJA_WORDS = [
  "jollof",
  "naija",
  "nigerian",
  "abeg",
  "wahala",
  "danfo",
  "suya",
  "zobo",
  "nepa",
  "lagos",
  "keke",
  "okada",
  "bukka",
  "pepper",
  "soup",
  "party",
  "owambe",
  "aso ebi",
  "hustle",
  "gen",
];

const STRENGTHS = [
  "a clear role for the AI",
  "tight, useful constraints",
  "a hook the crowd could repeat",
  "one vivid local example",
  "a clean structure from start to finish",
  "a specific audience and tone",
];

const GAPS = [
  "good vibes",
  "plenty of confidence",
  "one nice idea",
  "the right energy",
  "a strong opening line",
];

const ROASTS = [
  (name: string) =>
    `${name}, your prompt had confidence but no direction — like a danfo with no brakes.`,
  (name: string) =>
    `${name}, even NEPA gave more light than that prompt. We still dey wait for the bright idea.`,
  (name: string) =>
    `${name}, you wrote like the judge already owed you the win. Unfortunately, the judge only owes you feedback.`,
  (name: string) =>
    `${name}, your prompt packed plenty of seasoning but forgot the main ingredient: clarity.`,
  (name: string) =>
    `${name}, that prompt was doing press-ups but never left the ground. We saw effort. We did not see lift-off.`,
  (name: string) =>
    `${name}, you gave us a full plate of vibes and one small spoon of instruction. The judge remained hungry.`,
  (name: string) =>
    `${name}, your prompt entered the arena wearing slippers. Respect for the courage, but this is a speed round.`,
  (name: string) =>
    `${name}, the idea was there, but it was hiding behind too many words like a debtor at a wedding.`,
  (name: string) =>
    `${name}, your prompt said “trust me” and gave the judge no reason to. That is how group projects fail.`,
  (name: string) =>
    `${name}, the prompt was loud in the group chat and quiet on the details. We need specifics, not gist.`,
];

function hash(input: string): number {
  let value = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    value ^= input.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return Math.abs(value);
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function countMatches(text: string, pattern: RegExp): number {
  return (text.match(pattern) ?? []).length;
}

function challengeKeywords(challenge: string): string[] {
  const ignored = new Set([
    "the",
    "that",
    "this",
    "with",
    "your",
    "from",
    "into",
    "about",
    "make",
    "write",
    "tell",
    "convince",
    "persuade",
    "better",
    "than",
    "someone",
    "friend",
    "people",
  ]);

  return Array.from(
    new Set(
      challenge
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length > 3 && !ignored.has(word)),
    ),
  );
}

export function scorePrompt(
  prompt: string,
  challenge: string,
  salt = "",
): number {
  const text = prompt.trim();
  const lower = text.toLowerCase();
  const words = countWords(text);

  if (words === 0) return 12;

  let score = 30;

  if (words < 4) score -= 10;
  else if (words <= 12) score += 4;
  else if (words <= 35) score += 10;
  else if (words <= 70) score += 12;
  else if (words <= 110) score += 8;
  else score += 3;

  const keywords = challengeKeywords(challenge);
  const overlap = keywords.filter((word) => lower.includes(word)).length;
  score += Math.min(12, overlap * 2);

  if (/\b(act as|you are|imagine you|be a|role of|pretend)\b/i.test(text)) score += 6;
  if (/\b(audience|for (a|an|the)|target|listener|reader|mum|boss|landlord|customer)\b/i.test(text)) score += 4;
  if (/\b(funny|witty|serious|dramatic|naija|pidgin|playful|bold|emotional|warm)\b/i.test(text)) score += 4;
  if (/\b(under \d+|words|bullet|list|paragraph|sentence|format|step[- ]by[- ]step|json|table)\b/i.test(text)) score += 4;
  if (/\b(end with|call to action|close|hook|slogan|opening line|punchline)\b/i.test(text)) score += 5;
  if (/\b(specific|exactly|must|include|avoid|never|always)\b/i.test(text)) score += 3;

  score += Math.min(3, countMatches(text, /\d/g));
  score += Math.min(2, countMatches(text, /["“”']/g));
  score += Math.min(3, NAIJA_WORDS.filter((word) => lower.includes(word)).length);

  if (text.includes("\n")) score += 2;
  if (text.length > 40 && /[.!?]/.test(text)) score += 2;

  if (text.length > 20 && text.replace(/[^A-Z]/g, "").length / text.length > 0.6) {
    score -= 6;
  }
  if (/(.)\1{3,}/.test(text)) score -= 4;
  if (/\b(very very|really really|blah blah)\b/i.test(text)) score -= 2;

  const jitter = (hash(`${salt}:${text}`) % 5) - 2;
  return Math.max(15, Math.min(98, Math.round(score + jitter)));
}

export function judgeLocally(input: {
  challenge: string;
  p1Prompt: string;
  p2Prompt: string;
  p1Name: string;
  p2Name: string;
}): JudgeResult {
  const p1Score = scorePrompt(input.p1Prompt, input.challenge, "p1");
  const p2Score = scorePrompt(input.p2Prompt, input.challenge, "p2");

  let winner: WinnerSide;
  let finalP1 = p1Score;
  let finalP2 = p2Score;

  if (p1Score === p2Score) {
    const p1Wins = hash(`${input.p1Prompt}|${input.p2Prompt}`) % 2 === 0;
    winner = p1Wins ? "p1" : "p2";
    if (p1Wins) finalP1 = Math.min(99, finalP1 + 1);
    else finalP2 = Math.min(99, finalP2 + 1);
  } else {
    winner = p1Score > p2Score ? "p1" : "p2";
  }

  const winnerName = winner === "p1" ? input.p1Name : input.p2Name;
  const loserName = winner === "p1" ? input.p2Name : input.p1Name;
  const seed = hash(`${input.challenge}|${input.p1Prompt}|${input.p2Prompt}`);
  const strength = STRENGTHS[seed % STRENGTHS.length];
  const secondStrength = STRENGTHS[(seed + 3) % STRENGTHS.length];
  const gap = GAPS[(seed + 1) % GAPS.length];
  const roast = ROASTS[(seed + 2) % ROASTS.length](loserName || "My friend");

  return {
    p1_score: finalP1,
    p2_score: finalP2,
    winner,
    roast_for_loser: `Roast Mode: ${roast}`,
    reason: `${winnerName || "The winner"} gave the judge ${strength} and ${secondStrength}. ${
      loserName || "The other player"
    } brought ${gap}, but the prompt left too much to chance.`,
  };
}
