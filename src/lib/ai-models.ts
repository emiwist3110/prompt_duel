import type { ChallengeCategory } from "./types";

export interface AIModelOption {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
}

export const AI_MODELS: AIModelOption[] = [
  {
    id: "gpt-4o",
    name: "GPT-4o",
    shortName: "GPT-4o",
    tagline: "Fast all-rounder",
  },
  {
    id: "claude-sonnet",
    name: "Claude Sonnet",
    shortName: "Claude",
    tagline: "Creative heavyweight",
  },
  {
    id: "gemini-pro",
    name: "Gemini Pro",
    shortName: "Gemini",
    tagline: "Bold wildcard",
  },
  {
    id: "llama-405b",
    name: "Llama 405B",
    shortName: "Llama",
    tagline: "Open-source rebel",
  },
];

export const DEFAULT_MODEL_ID = AI_MODELS[0].id;

export function getModel(modelId: string): AIModelOption {
  return AI_MODELS.find((model) => model.id === modelId) ?? AI_MODELS[0];
}

const RIVAL_NAMES = ["Nova", "Kai", "Zuri", "Dami", "Tobi", "Amara", "Riley"];

export function makeRival(): { name: string; aiModel: string } {
  const name = RIVAL_NAMES[Math.floor(Math.random() * RIVAL_NAMES.length)];
  const aiModel = AI_MODELS[Math.floor(Math.random() * AI_MODELS.length)].id;

  return { name, aiModel };
}

const STARTER_PROMPTS: Record<ChallengeCategory, string> = {
  "roast-battle":
    "You are a sharp stand-up comedian. Write one short roast with a clever setup and a punchline. Be specific, playful and PG-13. No generic insults.",
  "business-pitch":
    "You are a world-class copywriter. Write a punchy pitch with a hook, one concrete benefit and a closing line. Keep it under 60 words.",
  storytelling:
    "You are a master storyteller. Write a vivid story with a strong opening line, one surprising twist and a memorable last line. Use sensory detail.",
  "coding-fix":
    "You are a senior engineer. Answer in two clear sentences: explain the bug first, then give the corrected code. No fluff.",
  persuasion:
    "You are a persuasive communicator. Use one emotional hook, one practical benefit and a confident close. Keep it under 60 words.",
};

const RIVAL_PROMPTS: Record<ChallengeCategory, string> = {
  "roast-battle":
    "You are a battle-tested roast comic. Deliver one sharp, specific burn with a clean setup and a harder punchline. Keep it under 45 words.",
  "business-pitch":
    "You are a ruthless startup pitch coach. Sell the idea with a bold hook, one unmistakable benefit and a line that makes people lean in.",
  storytelling:
    "You are a cinematic short-story writer. Open with tension, add one vivid detail and land a twist the reader did not see coming.",
  "coding-fix":
    "You are a principal engineer reviewing a bug. Name the root cause, then give the exact corrected line. Be brief and precise.",
  persuasion:
    "You are a smooth negotiator. Make the ask irresistible using empathy, one concrete trade-off and a confident close.",
};

export function starterPrompt(category: ChallengeCategory): string {
  return STARTER_PROMPTS[category];
}

export function rivalPrompt(category: ChallengeCategory): string {
  return RIVAL_PROMPTS[category];
}
