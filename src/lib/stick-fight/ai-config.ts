/**
 * Live model keys are intentionally inactive in this build.
 *
 * The Stick Fight mode simulates every opponent locally so the game is fully
 * playable without secrets. When these keys are connected later, move the
 * opponent generation and dialogue into a server route (never call these
 * providers from the browser) and keep the same response shapes used in
 * `src/lib/stick-fight/data.ts`.
 */
export const STICK_FIGHT_AI_KEYS = {
  openai: process.env.OPENAI_KEY ?? "",
  anthropic: process.env.ANTHROPIC_KEY ?? "",
  xai: process.env.XAI_KEY ?? "",
  deepseek: process.env.DEEPSEEK_KEY ?? "",
  qwen: process.env.QWEN_KEY ?? "",
} as const;

export const STICK_FIGHT_AI_ENDPOINTS = {
  openai: "https://api.openai.com/v1/chat/completions",
  anthropic: "https://api.anthropic.com/v1/messages",
  xai: "https://api.x.ai/v1/chat/completions",
  deepseek: "https://api.deepseek.com/chat/completions",
  qwen: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions",
} as const;

export function hasAnyLiveAiKey(): boolean {
  return Object.values(STICK_FIGHT_AI_KEYS).some((key) => key.trim().length > 0);
}
