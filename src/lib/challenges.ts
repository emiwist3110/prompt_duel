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
  "roast-battle": "Sharp tongues. No survivors.",
  "business-pitch": "Sell it like the rent is due.",
  storytelling: "Make the crowd feel it.",
  "coding-fix": "Explain it like a senior dev.",
  persuasion: "Change a mind in 60 words.",
};

const CHALLENGE_TEXTS: Record<ChallengeCategory, string[]> = {
  "roast-battle": [
    "Roast a guy who charges his phone at 2%",
    "Roast a friend who always says \"I'm on my way\" while still in bed",
    "Roast someone who replies a long message with just \"k\"",
    "Roast a person who brings an empty cooler to a party",
    "Roast a developer who tests directly in production",
  ],
  "business-pitch": [
    "Sell cold zobo to someone who hates zobo in 3 lines",
    "Pitch a power bank rental service for danfo passengers in 4 lines",
    "Sell an umbrella to someone in the middle of harmattan in 3 lines",
    "Pitch a jollof rice subscription to a busy banker in 50 words",
    "Convince an investor to fund an app that finds parking in Lagos, in 3 lines",
  ],
  storytelling: [
    "Tell a Lagos traffic story in 100 words",
    "Tell the story of the day NEPA light stayed on for a whole week, in 100 words",
    "Write a 60-word thriller about a missing pot of soup",
    "Tell a story where a keke driver saves the day, in 100 words",
    "Describe a first day at a new job that goes completely wrong, in 80 words",
  ],
  "coding-fix": [
    "Explain why this JS code returns NaN in 2 lines: const total = undefined + 5;",
    "Explain why 0.1 + 0.2 !== 0.3 in JavaScript in 2 lines",
    "Fix this in one line: for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));",
    "Explain why [10, 1, 5].sort() returns [1, 10, 5] and fix it",
    "Explain why [\"1\", \"2\", \"3\"].map(parseInt) returns [1, NaN, NaN] in 2 lines",
  ],
  persuasion: [
    "Convince your mum to let you buy a PS5",
    "Persuade your boss to approve Friday remote work in 3 lines",
    "Convince your landlord not to raise the rent this year",
    "Persuade a friend to wake up at 5am to go jogging",
    "Convince your group chat to split the bill equally",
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
