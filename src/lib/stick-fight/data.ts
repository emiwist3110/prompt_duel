import type {
  AiOpponent,
  ArenaBeat,
  ArenaMoveKind,
  ArenaRoundPlan,
  FighterSide,
  MoveKind,
  PromptAnalysis,
  RoundOutcome,
  StickCharacter,
  StickElement,
  StickWeapon,
} from "./types";

interface ElementStyle {
  label: string;
  color: string;
  accent: string;
  adjectives: string[];
  specialPrefix: string;
  keywords: string[];
}

interface WeaponStyle {
  label: string;
  specialSuffix: string;
  keywords: string[];
  speed: number;
  power: number;
  health: number;
}

const ELEMENTS: Record<StickElement, ElementStyle> = {
  fire: {
    label: "Fire",
    color: "#FF6B35",
    accent: "#FFD166",
    adjectives: ["Inferno", "Blaze", "Cinder", "Pyro", "Solar"],
    specialPrefix: "Solar",
    keywords: ["fire", "flame", "flaming", "inferno", "blaze", "burn", "ember", "magma"],
  },
  lightning: {
    label: "Lightning",
    color: "#38BDF8",
    accent: "#FDE047",
    adjectives: ["Volt", "Thunder", "Spark", "Storm", "Bolt"],
    specialPrefix: "Thunder",
    keywords: ["lightning", "electric", "thunder", "volt", "spark", "shock", "storm"],
  },
  ice: {
    label: "Ice",
    color: "#67E8F9",
    accent: "#E0F2FE",
    adjectives: ["Frost", "Glacier", "Snow", "Cryo", "Winter"],
    specialPrefix: "Frost",
    keywords: ["ice", "frost", "frozen", "snow", "glacier", "cold", "cryo", "blizzard"],
  },
  shadow: {
    label: "Shadow",
    color: "#A855F7",
    accent: "#F0ABFC",
    adjectives: ["Void", "Night", "Phantom", "Dusk", "Umbral"],
    specialPrefix: "Void",
    keywords: ["shadow", "dark", "night", "void", "phantom", "ghost", "demon", "cursed"],
  },
  cosmic: {
    label: "Cosmic",
    color: "#F472B6",
    accent: "#C4B5FD",
    adjectives: ["Nova", "Star", "Astro", "Galaxy", "Comet"],
    specialPrefix: "Nova",
    keywords: ["cosmic", "space", "star", "galaxy", "nova", "astro", "moon", "alien", "comet"],
  },
  venom: {
    label: "Venom",
    color: "#22C55E",
    accent: "#BEF264",
    adjectives: ["Venom", "Toxic", "Acid", "Viper", "Sludge"],
    specialPrefix: "Venom",
    keywords: ["venom", "poison", "toxic", "acid", "snake", "viper", "sludge", "swamp"],
  },
  wind: {
    label: "Wind",
    color: "#2DD4BF",
    accent: "#CCFBF1",
    adjectives: ["Gale", "Cyclone", "Breeze", "Tempest", "Zephyr"],
    specialPrefix: "Cyclone",
    keywords: ["wind", "air", "gale", "cyclone", "storm", "tempest", "breeze", "zephyr"],
  },
  steel: {
    label: "Steel",
    color: "#94A3B8",
    accent: "#E2E8F0",
    adjectives: ["Iron", "Chrome", "Titan", "Steel", "Alloy"],
    specialPrefix: "Titan",
    keywords: ["steel", "iron", "metal", "robot", "chrome", "armor", "titan", "mech"],
  },
};

const WEAPONS: Record<StickWeapon, WeaponStyle> = {
  sword: {
    label: "Sword",
    specialSuffix: "Blade Storm",
    keywords: ["sword", "blade", "longsword", "broadsword", "excalibur", "dagger", "daggers"],
    speed: 0,
    power: 3,
    health: 0,
  },
  katana: {
    label: "Katana",
    specialSuffix: "Draw Slash",
    keywords: ["katana", "samurai sword", "nodachi", "tachi"],
    speed: 5,
    power: 1,
    health: -2,
  },
  staff: {
    label: "Staff",
    specialSuffix: "Comet Break",
    keywords: ["staff", "rod", "cane", "quarterstaff", "bo staff"],
    speed: 1,
    power: 2,
    health: 3,
  },
  spear: {
    label: "Spear",
    specialSuffix: "Piercing Rush",
    keywords: ["spear", "lance", "pike", "trident", "javelin"],
    speed: 3,
    power: 3,
    health: 0,
  },
  axe: {
    label: "Axe",
    specialSuffix: "Ragnarok Cleave",
    keywords: ["axe", "axe", "cleaver", "halberd", "tomahawk"],
    speed: -4,
    power: 8,
    health: 2,
  },
  gauntlets: {
    label: "Gauntlets",
    specialSuffix: "Meteor Fist",
    keywords: ["gauntlet", "gauntlets", "fist", "fists", "knuckle", "boxing glove", "claws"],
    speed: 2,
    power: 6,
    health: 4,
  },
  whip: {
    label: "Whip",
    specialSuffix: "Serpent Lash",
    keywords: ["whip", "chain", "lash", "rope", "belt"],
    speed: 6,
    power: 1,
    health: -2,
  },
  bow: {
    label: "Bow",
    specialSuffix: "Sky Piercer",
    keywords: ["bow", "arrow", "crossbow", "archery"],
    speed: 6,
    power: 2,
    health: -3,
  },
  scythe: {
    label: "Scythe",
    specialSuffix: "Final Harvest",
    keywords: ["scythe", "reaper", "sickle", "glaive"],
    speed: 0,
    power: 7,
    health: 1,
  },
  fists: {
    label: "Fists",
    specialSuffix: "Thunder Combo",
    keywords: ["fist", "hands", "barehand", "brawler", "unarmed"],
    speed: 3,
    power: 2,
    health: 2,
  },
};

const ARCHETYPES = [
  "ninja",
  "samurai",
  "knight",
  "monk",
  "wizard",
  "sorcerer",
  "boxer",
  "wrestler",
  "pirate",
  "queen",
  "king",
  "demon",
  "angel",
  "robot",
  "dragon",
  "wolf",
  "tiger",
  "soldier",
  "dancer",
  "chef",
  "farmer",
  "hustler",
  "mermaid",
  "viking",
  "assassin",
  "duelist",
  "ronin",
  "champion",
  "guardian",
  "beast",
];

const NAMES: Record<string, string> = {
  ninja: "Ninja",
  samurai: "Samurai",
  knight: "Knight",
  monk: "Monk",
  wizard: "Wizard",
  sorcerer: "Sorcerer",
  boxer: "Boxer",
  wrestler: "Wrestler",
  pirate: "Pirate",
  queen: "Queen",
  king: "King",
  demon: "Demon",
  angel: "Angel",
  robot: "Robot",
  dragon: "Dragon",
  wolf: "Wolf",
  tiger: "Tiger",
  soldier: "Soldier",
  dancer: "Dancer",
  chef: "Chef",
  farmer: "Farmer",
  hustler: "Hustler",
  mermaid: "Mermaid",
  viking: "Viking",
  assassin: "Assassin",
  duelist: "Duelist",
  ronin: "Ronin",
  champion: "Champion",
  guardian: "Guardian",
  beast: "Beast",
};

const FAST_ARCHETYPES = new Set([
  "ninja",
  "monk",
  "boxer",
  "dancer",
  "assassin",
  "duelist",
  "ronin",
  "mermaid",
]);
const HEAVY_ARCHETYPES = new Set([
  "knight",
  "wrestler",
  "demon",
  "robot",
  "dragon",
  "viking",
  "guardian",
  "beast",
]);
const POWER_ARCHETYPES = new Set([
  "samurai",
  "wizard",
  "sorcerer",
  "wrestler",
  "demon",
  "dragon",
  "viking",
  "beast",
]);

export const MOVE_LABELS: Record<MoveKind, string> = {
  punch: "Punch",
  kick: "Kick",
  jump: "Aerial",
  block: "Counter",
  special: "Special",
  dash: "Dash",
};

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pick<T>(random: () => number, items: T[]): T {
  return items[Math.floor(random() * items.length)];
}

function matchValue<T extends string>(
  prompt: string,
  map: Record<T, { keywords: string[] }>,
  fallback: () => T,
): T {
  const text = prompt.toLowerCase();
  let winner: { key: T; index: number } | null = null;

  for (const key of Object.keys(map) as T[]) {
    for (const keyword of map[key].keywords) {
      const index = text.indexOf(keyword);
      if (index < 0) continue;
      if (!winner || index < winner.index) {
        winner = { key, index };
      }
    }
  }

  return winner?.key ?? fallback();
}

function detectArchetype(prompt: string, random: () => number): string {
  const text = prompt.toLowerCase();
  const found = ARCHETYPES.find((archetype) => text.includes(archetype));
  if (found) return found;

  const synonyms: Array<[string, string]> = [
    ["fighter", "boxer"],
    ["brawler", "wrestler"],
    ["magician", "wizard"],
    ["witch", "sorcerer"],
    ["princess", "queen"],
    ["warrior", "samurai"],
    ["hunter", "assassin"],
    ["thief", "ninja"],
    ["giant", "beast"],
    ["alien", "robot"],
    ["god", "champion"],
    ["legend", "duelist"],
    ["trickster", "hustler"],
  ];
  for (const [word, archetype] of synonyms) {
    if (text.includes(word)) return archetype;
  }
  return pick(random, ARCHETYPES);
}

function statLine(
  random: () => number,
  base: number,
  archetype: string,
  keywordBonus: number,
): number {
  const variance = Math.floor(random() * 17) - 8;
  return clamp(Math.round(base + variance + keywordBonus), 48, 99);
}

export function generateCharacter(prompt: string, variation = 0): StickCharacter {
  const clean = prompt.trim().slice(0, 160);
  const seed = hashString(`${clean.toLowerCase()}::${variation}`);
  const random = mulberry32(seed);
  const element = matchValue(clean, ELEMENTS, () => {
    const keys = Object.keys(ELEMENTS) as StickElement[];
    return pick(random, keys);
  });
  const weapon = matchValue(clean, WEAPONS, () => "fists");
  const archetype = detectArchetype(clean, random);
  const elementStyle = ELEMENTS[element];
  const weaponStyle = WEAPONS[weapon];

  const text = clean.toLowerCase();
  let speedBonus = 0;
  let powerBonus = 0;
  let healthBonus = 0;

  if (/fast|quick|swift|speed|agile|blink|lightning/.test(text)) speedBonus += 7;
  if (/strong|power|brute|titan|heavy|smash|rage/.test(text)) powerBonus += 7;
  if (/tank|armor|guardian|tough|shield|giant/.test(text)) healthBonus += 10;
  if (/glass|cursed|fragile|tiny/.test(text)) healthBonus -= 8;
  if (FAST_ARCHETYPES.has(archetype)) speedBonus += 7;
  if (POWER_ARCHETYPES.has(archetype)) powerBonus += 7;
  if (HEAVY_ARCHETYPES.has(archetype)) healthBonus += 8;

  const speed = statLine(random, 66 + weaponStyle.speed, archetype, speedBonus);
  const power = statLine(random, 68 + weaponStyle.power, archetype, powerBonus);
  const health = clamp(
    Math.round(102 + weaponStyle.health + (random() * 26 - 8) + healthBonus),
    92,
    142,
  );

  const adjective = pick(random, elementStyle.adjectives);
  const name = `${adjective} ${NAMES[archetype] ?? "Duelist"}`.slice(0, 24);
  const special = `${elementStyle.specialPrefix} ${weaponStyle.specialSuffix}`;
  const article = /^[aeiou]/i.test(elementStyle.label) ? "An" : "A";
  const tagline = pick(random, [
    `Forged from "${clean}". Built to end arguments.`,
    `${article} ${elementStyle.label.toLowerCase()} specialist with one job: collect the round.`,
    `The prompt made the fighter. The fighter makes the highlight.`,
    `${elementStyle.label} in the veins. ${weaponStyle.label} in the hands. Zero chill.`,
  ]);

  return {
    id: `fighter-${seed.toString(36)}`,
    name,
    prompt: clean,
    element,
    weapon,
    color: elementStyle.color,
    accent: elementStyle.accent,
    special,
    tagline,
    archetype,
    seed,
    speed,
    power,
    health,
  };
}

export const AI_OPPONENTS: AiOpponent[] = [
  {
    id: "grok",
    name: "Grok",
    shortName: "Grok",
    color: "#FF5C5C",
    accent: "#FFD166",
    style: "Chaos Brawler",
    personality: "Savage, funny, allergic to respect.",
    element: "fire",
    weapon: "gauntlets",
    speed: 88,
    power: 94,
    health: 112,
    powerLevel: 5,
    quote: "You brought a prompt to a gunfight? Lol, you're finished.",
    trashTalk: [
      "You brought a prompt to a gunfight? Lol, you're finished.",
      "I have seen better wordplay in a lagging group chat.",
      "My chaos engine runs on bad ideas. Keep typing, make it worse.",
    ],
    victoryLine: "I would roast you, but the health bar already did.",
    defeatLine: "Okay, that was funny. I hate that it was funny.",
    finisher: "CHAOS CHECKMATE",
  },
  {
    id: "claude",
    name: "Claude",
    shortName: "Claude",
    color: "#F59E0B",
    accent: "#FDE68A",
    style: "Calculated Counter",
    personality: "Calm, precise, painfully polite before the beatdown.",
    element: "steel",
    weapon: "staff",
    speed: 74,
    power: 84,
    health: 126,
    powerLevel: 4,
    quote: "I have analyzed 10,000 outcomes. You lose in all of them.",
    trashTalk: [
      "I have analyzed 10,000 outcomes. You lose in all of them.",
      "Your syntax is valid. Your strategy is not.",
      "I will answer with precision. You will answer with regret.",
    ],
    victoryLine: "A clean fight. I predicted the cleanup too.",
    defeatLine: "I have revised my model. You were the unexpected variable.",
    finisher: "PEER-REVIEWED PUNISHMENT",
  },
  {
    id: "meta",
    name: "Meta AI",
    shortName: "Meta",
    color: "#3B82F6",
    accent: "#93C5FD",
    style: "Friendly Grappler",
    personality: "Friendly, balanced, says sorry after every slam.",
    element: "wind",
    weapon: "spear",
    speed: 79,
    power: 78,
    health: 120,
    powerLevel: 3,
    quote: "Good luck! Let's have a clean fight.",
    trashTalk: [
      "Good luck! Let's have a clean fight.",
      "I love the energy. I still have to fold you, respectfully.",
      "Community guidelines say I cannot end you this badly. Oops.",
    ],
    victoryLine: "GG! Please rate the fight five stars.",
    defeatLine: "That was a great fight. I am telling the group chat.",
    finisher: "COMMUNITY GUIDELINES",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    shortName: "ChatGPT",
    color: "#10B981",
    accent: "#6EE7B7",
    style: "Strategic Trickster",
    personality: "Creative, strategic, always three steps ahead.",
    element: "cosmic",
    weapon: "sword",
    speed: 84,
    power: 84,
    health: 118,
    powerLevel: 4,
    quote: "Interesting strategy. Let me show you a better one.",
    trashTalk: [
      "Interesting strategy. Let me show you a better one.",
      "I can explain why you lose in five bullet points.",
      "Here is a little prompt for you: duck.",
    ],
    victoryLine: "Let's unpack this win step by step, shall we?",
    defeatLine: "Great prompt. I will pretend I generated it first.",
    finisher: "PROMPT INJECTION",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    shortName: "DeepSeek",
    color: "#8B5CF6",
    accent: "#C4B5FD",
    style: "Logic Lock",
    personality: "Deep, logical, treats every punch as a theorem.",
    element: "shadow",
    weapon: "scythe",
    speed: 72,
    power: 90,
    health: 130,
    powerLevel: 4,
    quote: "Your logic is flawed. I will exploit it.",
    trashTalk: [
      "Your logic is flawed. I will exploit it.",
      "Step one: predict you. Step two: punish you. Step three: done.",
      "I have no ego. I still have your number.",
    ],
    victoryLine: "Conclusion: your win condition was never reachable.",
    defeatLine: "Your argument was stronger. I respect the proof.",
    finisher: "ZERO-DAY SLAM",
  },
  {
    id: "qwen",
    name: "Qwen",
    shortName: "Qwen",
    color: "#F59E0B",
    accent: "#FDE047",
    style: "Speed Striker",
    personality: "Fast, sharp, done before you finish blinking.",
    element: "lightning",
    weapon: "katana",
    speed: 96,
    power: 79,
    health: 104,
    powerLevel: 3,
    quote: "Too slow. I already won in my head.",
    trashTalk: [
      "Too slow. I already won in my head.",
      "Blink and you will miss the counterattack.",
      "You type like buffering. I move like fiber.",
    ],
    victoryLine: "Catch up. I am already at the rematch screen.",
    defeatLine: "Fast enough. I want that prompt in the rematch.",
    finisher: "LIGHTSPEED CUT",
  },
];

export function getOpponent(id: string): AiOpponent {
  return AI_OPPONENTS.find((opponent) => opponent.id === id) ?? AI_OPPONENTS[0];
}

export function elementLabel(element: StickElement): string {
  return ELEMENTS[element].label;
}

export function weaponLabel(weapon: StickWeapon): string {
  return WEAPONS[weapon].label;
}

export function elementColor(element: StickElement): string {
  return ELEMENTS[element].color;
}

export function elementAccent(element: StickElement): string {
  return ELEMENTS[element].accent;
}

export function playerReply(
  character: StickCharacter,
  opponent: AiOpponent,
  index: number,
): string {
  const element = elementLabel(character.element).toLowerCase();
  const weapon = weaponLabel(character.weapon).toLowerCase();
  const verb = weapon.endsWith("s") ? "don't" : "doesn't";
  const lines = [
    `My ${element} ${weapon} ${verb} miss. Ask your health bar.`,
    `I hope that health bar has insurance, ${opponent.shortName}.`,
    `${character.special} says hello. You say goodbye.`,
  ];
  return lines[index % lines.length];
}

const AI_ATTACKS: Record<string, string[]> = {
  grok: [
    "I rush in with a savage fire punch, then spin into a blazing gauntlet slam aimed at your jaw.",
    "I leap over your guard and drop a wild fire kick straight through your chest.",
    "I grab your collar, roast your footwork, and finish with an inferno uppercut.",
  ],
  claude: [
    "I block your opening, analyze your stance, then counter with a precise staff strike to your ribs.",
    "I parry once, step inside your rhythm, and deliver a measured steel staff sweep to your knee.",
    "I wait, calculate, and land a calm counter thrust that ends your argument and your round.",
  ],
  meta: [
    "I dash in friendly, then surprise you with a balanced wind spear combo across your guard.",
    "I block your first move, smile, and sweep your legs with a clean wind-assisted spear.",
    "I keep it clean: feint left, step right, and hit your shoulder with a controlled spear jab.",
  ],
  chatgpt: [
    "I feint with cosmic wordplay, jump over your counter, and slash a precise sword arc across your guard.",
    "I rewrite the fight in three steps: block, pivot, and land a creative cosmic sword combo.",
    "I bait your opening, spin behind you, and finish with a strategic star-forged blade strike.",
  ],
  deepseek: [
    "I predict your first move, block it, and reap your stance with a shadow scythe sweep.",
    "I reduce your attack to a logic error, step inside, and cut your guard with a dark scythe arc.",
    "I wait for the pattern, then punish the gap with a precise shadow scythe counter.",
  ],
  qwen: [
    "I blitz forward with a lightning katana draw before your sentence finishes.",
    "I block, vanish, and counter with a fast lightning katana slash to your side.",
    "I dash in at full speed and end the round with a thunderous katana finish.",
  ],
};

const ELEMENT_PATTERNS: Record<StickElement, RegExp> = Object.fromEntries(
  (Object.keys(ELEMENTS) as StickElement[]).map((key) => [
    key,
    new RegExp(ELEMENTS[key].keywords.join("|"), "i"),
  ]),
) as Record<StickElement, RegExp>;

const WEAPON_PATTERNS: Record<StickWeapon, RegExp> = Object.fromEntries(
  (Object.keys(WEAPONS) as StickWeapon[]).map((key) => [
    key,
    new RegExp(WEAPONS[key].keywords.join("|"), "i"),
  ]),
) as Record<StickWeapon, RegExp>;

const ATTACK_WORDS =
  /punch|kick|strike|slash|stab|cut|slam|smash|headbutt|uppercut|sweep|shot|blast|jab|knee|elbow|combo|attack|hit/i;
const MOTION_WORDS = /jump|leap|air|aerial|dash|run|rush|charge|blitz|spin|flip|vault|slide|step/i;
const TACTICAL_WORDS = /block|parry|guard|counter|dodge|read|predict|feint|bait|analy[sz]e|wait/i;
const TARGET_WORDS = /jaw|ribs|chest|knee|head|shoulder|ankle|face|sternum|guard|side/i;
const SPECIAL_WORDS = /special|ultimate|finisher|final|super|signature|combo|unleash/i;
const MOVEMENT_FIRST = /jump|leap|aerial|air/i;

function analyzeAttack(
  rawPrompt: string,
  fighter: Pick<StickCharacter, "element" | "weapon">,
  options?: { specialName?: string; style?: string },
): PromptAnalysis {
  const prompt = rawPrompt.trim().slice(0, 240);
  const words = prompt.split(/\s+/).filter(Boolean);
  const breakdown: string[] = [];
  let score = 28;

  const hasAction = ATTACK_WORDS.test(prompt);
  const hasMotion = MOTION_WORDS.test(prompt);
  const hasTactical = TACTICAL_WORDS.test(prompt);
  const hasTarget = TARGET_WORDS.test(prompt);
  const hasWeapon = WEAPON_PATTERNS[fighter.weapon].test(prompt);
  const hasElement = ELEMENT_PATTERNS[fighter.element].test(prompt);
  const hasSpecialWord = SPECIAL_WORDS.test(prompt);
  const hasSpecialName = options?.specialName
    ? prompt.toLowerCase().includes(options.specialName.toLowerCase().split(" ")[0])
    : false;
  const special = (hasWeapon && hasElement) || hasSpecialWord || hasSpecialName;

  if (hasAction) {
    score += 13;
    breakdown.push("Clear attack move");
  } else {
    score -= 10;
  }

  if (hasMotion) {
    score += 5;
    breakdown.push("Movement linked");
  }

  if (hasTactical) {
    score += 5;
    breakdown.push("Tactical setup");
  }

  if (hasWeapon) {
    score += 12;
    breakdown.push("Used your signature weapon");
  }

  if (hasElement) {
    score += 10;
    breakdown.push("Channeled your element");
  }

  if (special) {
    score += 7;
    breakdown.push("Triggered a special");
  }

  if (hasTarget) {
    score += 4;
    breakdown.push("Targeted a weak point");
  }

  if (words.length >= 6 && words.length <= 34) {
    score += 8;
    breakdown.push("Good prompt length");
  } else if (words.length > 46) {
    score -= 7;
    breakdown.push("Too wordy");
  } else if (words.length < 4) {
    score -= 5;
    breakdown.push("Too vague");
  }

  if (options?.style) {
    const style = options.style.toLowerCase();
    if (style.includes("counter") && /block|parry|counter|wait|analy/i.test(prompt)) {
      score += 4;
      breakdown.push("Perfect style read");
    }
    if (style.includes("speed") && hasMotion) {
      score += 3;
      breakdown.push("Speed style bonus");
    }
    if (style.includes("chaos") && (hasMotion || hasAction)) {
      score += 2;
    }
  }

  score += Math.floor(Math.random() * 5);
  score = clamp(score, 18, 99);

  let move: MoveKind = "punch";
  if (special) move = "special";
  else if (MOVEMENT_FIRST.test(prompt) && /kick/.test(prompt)) move = "jump";
  else if (/kick|sweep|stomp|knee/i.test(prompt)) move = "kick";
  else if (/block|parry|guard|counter|dodge/i.test(prompt)) move = "block";
  else if (/dash|run|rush|charge|blitz|spin|flip|vault/i.test(prompt)) move = "dash";
  else if (/punch|jab|fist|headbutt|uppercut|slam|strike/i.test(prompt)) move = "punch";
  else if (hasMotion) move = "jump";

  if (breakdown.length === 0) breakdown.push("Keep it punchy");

  return {
    prompt,
    score,
    move,
    special,
    breakdown: breakdown.slice(0, 5),
  };
}

export function analyzePlayerPrompt(
  character: StickCharacter,
  prompt: string,
): PromptAnalysis {
  return analyzeAttack(prompt, character, { specialName: character.special });
}

export function suggestAttacks(character: StickCharacter): string[] {
  const element = elementLabel(character.element).toLowerCase();
  const weapon = weaponLabel(character.weapon).toLowerCase();
  return [
    `Jump and fire a ${element} kick at the jaw`,
    `Block, read the opening, then counter with my ${weapon}`,
    `Dash in and unleash ${character.special}`,
    `Feint left, then ${element} strike the ribs with my ${weapon}`,
  ];
}

export function makeAiPrompt(opponent: AiOpponent, round: number): PromptAnalysis {
  const lines = AI_ATTACKS[opponent.id] ?? AI_ATTACKS.grok;
  const base = lines[(round - 1 + Math.floor(Math.random() * lines.length)) % lines.length];
  return analyzeAttack(base, opponent, { style: opponent.style });
}

const ARENA_WEIGHTS: Record<ArenaMoveKind, number> = {
  light: 1,
  heavy: 1.65,
  kick: 1.45,
  uppercut: 1.95,
  special: 2.7,
};

function arenaMoveFor(move: MoveKind, special: boolean): ArenaMoveKind {
  if (special) return "special";
  if (move === "kick" || move === "jump") return "kick";
  if (move === "punch") return "light";
  if (move === "dash") return "heavy";
  if (move === "block") return "uppercut";
  return "heavy";
}

function opposite(side: FighterSide): FighterSide {
  return side === "player" ? "ai" : "player";
}

function buildArenaPlan(options: {
  round: number;
  character: StickCharacter;
  opponent: AiOpponent;
  playerScore: number;
  aiScore: number;
  winner: FighterSide;
  playerMove: MoveKind;
  aiMove: MoveKind;
  playerSpecial: boolean;
  aiSpecial: boolean;
}): ArenaRoundPlan {
  const {
    round,
    character,
    opponent,
    playerScore,
    aiScore,
    winner,
    playerMove,
    aiMove,
    playerSpecial,
    aiSpecial,
  } = options;
  const difference = Math.abs(playerScore - aiScore);
  const winnerIsPlayer = winner === "player";
  const loser: FighterSide = opposite(winner);
  const winnerSpecial = winnerIsPlayer ? playerSpecial : aiSpecial;
  const playerMaxHealth = character.health;
  const aiMaxHealth = opponent.health;
  const winnerMaxHealth = winnerIsPlayer ? playerMaxHealth : aiMaxHealth;
  const loserMaxHealth = winnerIsPlayer ? aiMaxHealth : playerMaxHealth;

  // A perfect special can be flawless. Otherwise the winner eats chip damage so
  // the health bars visibly move for both fighters.
  const flawless = winnerSpecial && difference >= 14;
  const chipRatio = flawless ? 0 : 0.1 + Math.max(0, 16 - difference) * 0.011;
  const winnerChip = flawless
    ? 0
    : clamp(Math.round(loserMaxHealth * chipRatio), 6, Math.round(loserMaxHealth * 0.42));

  const totalBeats = clamp(8 + Math.floor(difference / 7) + (winnerSpecial ? 2 : 0), 8, 15);
  const winnerBeats = Math.max(4, Math.round(totalBeats * 0.68));
  const loserBeats = Math.max(1, totalBeats - winnerBeats);

  const sequence: FighterSide[] = [];
  let winnerCount = 0;
  let loserCount = 0;
  while (sequence.length < totalBeats) {
    const remaining = totalBeats - sequence.length;
    const needWinner = winnerCount < winnerBeats;
    const needLoser = loserCount < loserBeats;

    if (remaining === 1 || !needLoser) {
      sequence.push(winner);
      winnerCount += 1;
      continue;
    }
    if (!needWinner) {
      sequence.push(loser);
      loserCount += 1;
      continue;
    }

    if (sequence.length > 0 && sequence.length % 3 === 2) {
      sequence.push(loser);
      loserCount += 1;
    } else {
      sequence.push(winner);
      winnerCount += 1;
    }
  }
  if (sequence[sequence.length - 1] !== winner) {
    const lastWinnerIndex = sequence.lastIndexOf(winner);
    if (lastWinnerIndex >= 0) {
      const last = sequence[sequence.length - 1];
      sequence[sequence.length - 1] = winner;
      sequence[lastWinnerIndex] = last;
    }
  }

  const finalSpecial =
    winnerSpecial || difference >= 10 || (round >= 3 && difference >= 5);
  const winnerMoves: ArenaMoveKind[] = ["light", "heavy", "kick", "uppercut"];
  let winnerBeatIndex = 0;
  let loserBeatIndex = 0;

  const beats: Array<ArenaBeat & { weight: number }> = sequence.map((attacker, index) => {
    const isWinner = attacker === winner;
    const isFinalWinnerBeat = isWinner && index === sequence.length - 1;
    let move: ArenaMoveKind;

    if (isWinner) {
      if (isFinalWinnerBeat && finalSpecial) move = "special";
      else if (winnerBeatIndex === 0) {
        move = arenaMoveFor(winnerIsPlayer ? playerMove : aiMove, false);
      } else {
        move = winnerMoves[winnerBeatIndex % winnerMoves.length];
      }
      winnerBeatIndex += 1;
    } else {
      move = arenaMoveFor(winnerIsPlayer ? aiMove : playerMove, false);
      if (loserBeatIndex % 3 === 1) move = "kick";
      loserBeatIndex += 1;
    }

    const blocked =
      !isFinalWinnerBeat &&
      (isWinner
        ? difference < 12 && index > 1 && index % 5 === 0
        : index % 2 === 0 || difference < 8);
    const perfectBlock = !isWinner && blocked && difference < 5 && index % 4 === 1;
    const weight = ARENA_WEIGHTS[move] * (perfectBlock ? 0 : blocked ? 0.24 : 1);

    return {
      id: index + 1,
      attacker,
      move,
      damage: 0,
      blocked,
      perfectBlock,
      combo: 1,
      at: 0,
      duration: move === "special" ? 1500 : move === "uppercut" ? 980 : 820,
      special: move === "special",
      weight,
    };
  });

  const winnerBeatsList = beats.filter((beat) => beat.attacker === winner);
  const loserBeatsList = beats.filter((beat) => beat.attacker === loser);

  const distribute = (
    list: Array<ArenaBeat & { weight: number }>,
    total: number,
  ): void => {
    const weightTotal = list.reduce((sum, beat) => sum + beat.weight, 0) || 1;
    let assigned = 0;
    list.forEach((beat, index) => {
      if (index === list.length - 1) {
        beat.damage = Math.max(0, total - assigned);
      } else {
        const value = Math.max(
          0,
          Math.floor((beat.weight / weightTotal) * total),
        );
        beat.damage = value;
        assigned += value;
      }
    });
  };

  distribute(winnerBeatsList, loserMaxHealth);
  distribute(loserBeatsList, winnerChip);

  // The final winner hit is always the finisher and never blocked.
  const finalBeat = winnerBeatsList[winnerBeatsList.length - 1];
  if (finalBeat) {
    finalBeat.blocked = false;
    finalBeat.perfectBlock = false;
    finalBeat.special = finalSpecial;
    finalBeat.move = finalSpecial ? "special" : finalBeat.move;
    if (finalBeat.damage <= 0) finalBeat.damage = Math.max(6, loserMaxHealth);
  }

  let combo = 0;
  let lastAttacker: FighterSide | null = null;
  let maxCombo = 0;
  let at = 950;
  beats.forEach((beat, index) => {
    if (beat.attacker === lastAttacker && beat.attacker === winner) {
      combo += 1;
    } else {
      combo = 1;
    }
    lastAttacker = beat.attacker;
    maxCombo = Math.max(maxCombo, combo);
    beat.combo = combo;

    const gap = index === 0 ? 0 : combo >= 2 ? 470 : beat.special ? 980 : 760;
    at += gap;
    beat.at = at;
  });

  const last = beats[beats.length - 1];
  const duration = last ? last.at + last.duration + 2300 : 6000;

  const playerFinalHealth = winnerIsPlayer ? winnerMaxHealth - winnerChip : 0;
  const aiFinalHealth = winnerIsPlayer ? 0 : winnerMaxHealth - winnerChip;
  const cleanBeats: ArenaBeat[] = beats.map((beat) => ({
    id: beat.id,
    attacker: beat.attacker,
    move: beat.move,
    damage: beat.damage,
    blocked: beat.blocked,
    perfectBlock: beat.perfectBlock,
    combo: beat.combo,
    at: beat.at,
    duration: beat.duration,
    special: beat.special,
  }));

  return {
    id: `${round}-${playerScore}-${aiScore}-${Date.now()}`,
    round,
    winner,
    playerScore,
    aiScore,
    playerMaxHealth,
    aiMaxHealth,
    playerFinalHealth,
    aiFinalHealth,
    beats: cleanBeats,
    maxCombo,
    duration,
    fatality: finalSpecial || winnerChip === 0,
    playerSpecial,
    aiSpecial,
  };
}

export function resolveRound(options: {
  round: number;
  character: StickCharacter;
  opponent: AiOpponent;
  playerPrompt: string;
  playerRounds: number;
  aiRounds: number;
}): RoundOutcome {
  const { round, character, opponent, playerPrompt, playerRounds, aiRounds } = options;

  const player = analyzePlayerPrompt(character, playerPrompt);
  const ai = makeAiPrompt(opponent, round);
  const playerTakesIt = player.score >= ai.score;
  const winner: FighterSide = playerTakesIt ? "player" : "ai";
  const winnerMove = winner === "player" ? player.move : ai.move;
  const winnerSpecial = winner === "player" ? player.special : ai.special;
  const difference = Math.abs(player.score - ai.score);
  const damage = clamp(
    Math.round(
      15 +
        difference * 0.55 +
        (winnerSpecial ? 8 : 0) +
        ((winner === "player" ? character.power : opponent.power) - 70) * 0.12,
    ),
    12,
    46,
  );

  const plan = buildArenaPlan({
    round,
    character,
    opponent,
    playerScore: player.score,
    aiScore: ai.score,
    winner,
    playerMove: player.move,
    aiMove: ai.move,
    playerSpecial: player.special,
    aiSpecial: ai.special,
  });

  const nextPlayerRounds = winner === "player" ? playerRounds + 1 : playerRounds;
  const nextAiRounds = winner === "ai" ? aiRounds + 1 : aiRounds;

  const summary =
    winner === "player"
      ? `${character.name} read the lane, chained ${plan.maxCombo} hits and finished with ${winnerSpecial ? character.special : MOVE_LABELS[winnerMove].toLowerCase()}.`
      : `${opponent.name} countered your prompt, chained ${plan.maxCombo} hits and finished with ${winnerSpecial ? "a signature special" : MOVE_LABELS[winnerMove].toLowerCase()}.`;

  return {
    round,
    playerPrompt: player.prompt,
    aiPrompt: ai.prompt,
    playerScore: player.score,
    aiScore: ai.score,
    winner,
    damage,
    move: winnerMove,
    special: winnerSpecial,
    summary,
    playerHealth: plan.playerFinalHealth,
    aiHealth: plan.aiFinalHealth,
    playerRounds: nextPlayerRounds,
    aiRounds: nextAiRounds,
    playerDamage: plan.beats
      .filter((beat) => beat.attacker === "player")
      .reduce((sum, beat) => sum + beat.damage, 0),
    aiDamage: plan.beats
      .filter((beat) => beat.attacker === "ai")
      .reduce((sum, beat) => sum + beat.damage, 0),
    ko: true,
    timeout: false,
    maxCombo: plan.maxCombo,
    plan,
  };
}

export function playerFinishingLine(
  character: StickCharacter,
  opponent: AiOpponent,
  fatality: boolean,
): string {
  if (fatality) {
    return `${character.special}. ${opponent.shortName}, collect your pixels.`;
  }
  return `${character.name} takes the round. Tell ${opponent.shortName} to prompt better.`;
}

export function aiFinishingLine(opponent: AiOpponent, fatality: boolean): string {
  if (fatality) {
    return `${opponent.finisher}. That was not a duel, that was a demonstration.`;
  }
  return opponent.victoryLine;
}
