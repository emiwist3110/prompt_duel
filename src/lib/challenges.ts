import type { Challenge, ChallengeCategory } from "./types";

export const CATEGORY_LABELS: Record<ChallengeCategory, string> = {
  "roast-battle": "Roast Battle",
  "business-pitch": "Business Pitch",
  storytelling: "Storytelling",
  "coding-fix": "Coding Fix",
  persuasion: "Persuasion",
};

export const CATEGORY_ICONS: Record<ChallengeCategory, string> = {
  "roast-battle": "🔥",
  "business-pitch": "💼",
  storytelling: "📖",
  "coding-fix": "🐛",
  persuasion: "🎯",
};

export const CATEGORY_TAGLINES: Record<ChallengeCategory, string> = {
  "roast-battle": "Sharp tongue. No survivors.",
  "business-pitch": "Sell it like the rent is due.",
  storytelling: "Make the crowd feel am.",
  "coding-fix": "Explain it like a senior dev.",
  persuasion: "Change a mind before the beat drops.",
};

const CHALLENGE_TEXTS: Record<ChallengeCategory, string[]> = {
  persuasion: [
    "Convince AI that Jollof is better than Fried Rice",
    "Persuade your landlord not to increase rent this year",
    "Convince your mum that a PS5 is a family investment",
    "Convince your boss to approve Friday remote work",
    "Convince your group chat to stop forwarding chain messages",
  ],
  "business-pitch": [
    "Write a prompt to make AI write an advert for suya",
    "Sell cold zobo to someone who hates zobo in 3 lines",
    "Pitch a power bank rental service for danfo passengers",
    "Sell an umbrella to someone in the middle of harmattan",
    "Plan a Lagos birthday party on a ₦20k budget",
    "Write an advert for a keke that has WiFi",
  ],
  "roast-battle": [
    "Roast a friend who always says “I’m on my way” while still in bed",
    "Roast a developer who tests directly in production",
    "Roast someone who replies “k” to a long message",
    "Roast a guy who charges his phone at 2%",
  ],
  storytelling: [
    "Write a 60-word thriller about a missing pot of soup",
    "Tell the story of the day NEPA gave light for a whole week",
    "Get AI to write a love letter to jollof rice",
    "Tell a 50-word story about a danfo driver who becomes a hero",
  ],
  "coding-fix": [
    "Explain why 0.1 + 0.2 !== 0.3 in JavaScript in 2 lines",
  ],
};

export const CATEGORIES = Object.keys(CHALLENGE_TEXTS) as ChallengeCategory[];

export const CHALLENGES: Challenge[] = CATEGORIES.flatMap((category) =>
  CHALLENGE_TEXTS[category].map((text, index) => ({
    id: `${category}-${index + 1}`,
    category,
    text,
  })),
);

export function getChallengesByCategory(category: ChallengeCategory): Challenge[] {
  return CHALLENGES.filter((challenge) => challenge.category === category);
}

export function getRandomChallenge(): Challenge {
  return CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];
}

export function getChallengeByText(text: string | null | undefined): Challenge | null {
  if (!text) return null;

  const clean = text.trim().toLowerCase();
  return CHALLENGES.find((challenge) => challenge.text.toLowerCase() === clean) ?? null;
}

export function getChallengeCategory(text: string | null | undefined): ChallengeCategory {
  return getChallengeByText(text)?.category ?? "persuasion";
}
