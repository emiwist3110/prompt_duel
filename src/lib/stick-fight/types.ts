export type StickElement =
  | "fire"
  | "lightning"
  | "ice"
  | "shadow"
  | "cosmic"
  | "venom"
  | "wind"
  | "steel";

export type StickWeapon =
  | "sword"
  | "katana"
  | "staff"
  | "spear"
  | "axe"
  | "gauntlets"
  | "whip"
  | "bow"
  | "scythe"
  | "fists";

export type MoveKind =
  | "punch"
  | "kick"
  | "jump"
  | "block"
  | "special"
  | "dash";

export type ArenaMoveKind =
  | "light"
  | "heavy"
  | "kick"
  | "uppercut"
  | "special";

export type FighterSide = "player" | "ai";

export type StickFightPhase =
  | "create"
  | "opponent"
  | "intro"
  | "dialogue"
  | "fight"
  | "finish"
  | "result";

export interface FighterStats {
  speed: number;
  power: number;
  health: number;
}

export interface StickCharacter extends FighterStats {
  id: string;
  name: string;
  prompt: string;
  element: StickElement;
  weapon: StickWeapon;
  color: string;
  accent: string;
  special: string;
  tagline: string;
  archetype: string;
  seed: number;
}

export interface AiOpponent extends FighterStats {
  id: string;
  name: string;
  shortName: string;
  color: string;
  accent: string;
  style: string;
  personality: string;
  element: StickElement;
  weapon: StickWeapon;
  powerLevel: number;
  quote: string;
  trashTalk: string[];
  victoryLine: string;
  defeatLine: string;
  finisher: string;
}

export interface PromptAnalysis {
  prompt: string;
  score: number;
  move: MoveKind;
  special: boolean;
  breakdown: string[];
}

export interface RoundOutcome {
  round: number;
  playerPrompt: string;
  aiPrompt: string;
  playerScore: number;
  aiScore: number;
  winner: FighterSide;
  damage: number;
  move: MoveKind;
  special: boolean;
  summary: string;
  playerHealth: number;
  aiHealth: number;
  playerRounds: number;
  aiRounds: number;
  playerDamage: number;
  aiDamage: number;
  ko: boolean;
  timeout: boolean;
  maxCombo: number;
  plan: ArenaRoundPlan;
}

export interface ArenaBeat {
  id: number;
  attacker: FighterSide;
  move: ArenaMoveKind;
  /** Damage after blocking is applied. */
  damage: number;
  blocked: boolean;
  perfectBlock: boolean;
  /** 0 for a normal hit, 2/3 for a combo hit. */
  combo: number;
  /** Milliseconds from the start of the round. */
  at: number;
  /** Visual wind-up + recovery length. */
  duration: number;
  special: boolean;
}

export interface ArenaRoundPlan {
  id: string;
  round: number;
  winner: FighterSide;
  playerScore: number;
  aiScore: number;
  playerMaxHealth: number;
  aiMaxHealth: number;
  playerFinalHealth: number;
  aiFinalHealth: number;
  beats: ArenaBeat[];
  maxCombo: number;
  duration: number;
  fatality: boolean;
  playerSpecial: boolean;
  aiSpecial: boolean;
}

export interface ArenaRoundEnd {
  winner: FighterSide;
  playerHealth: number;
  aiHealth: number;
  ko: boolean;
  timeout: boolean;
  maxCombo: number;
  duration: number;
}

export interface MatchResult {
  winner: FighterSide;
  rounds: RoundOutcome[];
  playerRounds: number;
  aiRounds: number;
  playerHealth: number;
  aiHealth: number;
  fatality: boolean;
  specialFinish: boolean;
  finalMove: MoveKind;
}

export interface ArenaFighter {
  name: string;
  color: string;
  accent: string;
  element: StickElement;
  weapon: StickWeapon;
  speed: number;
  power: number;
  health: number;
}

export interface ArenaSettings {
  musicOn: boolean;
  sfxOn: boolean;
  dialogueOn: boolean;
}
