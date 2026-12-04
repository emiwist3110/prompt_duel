import type { DuelMode, Plan } from "./types";
import { formatCoins } from "./economy";

export interface WinCardData {
  winnerName: string;
  loserName: string;
  winnerScore: number;
  loserScore: number;
  challenge: string;
  roast: string;
  stake: number;
  payout: number;
  rank: string;
  plan: Plan;
  mode: DuelMode;
}

export type ShareOutcome = "shared" | "downloaded" | "cancelled";

const WIDTH = 1080;
const HEIGHT = 1350;

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function wrapLines(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }

  if (current) lines.push(current);
  return lines;
}

function drawParagraph(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const lines = wrapLines(context, text, maxWidth).slice(0, maxLines);
  let cursor = y;

  for (const line of lines) {
    context.fillText(line, x, cursor);
    cursor += lineHeight;
  }

  return cursor;
}

export async function buildWinCard(data: WinCardData): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available in this browser.");

  const background = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
  background.addColorStop(0, "#111114");
  background.addColorStop(0.55, "#0A0A0B");
  background.addColorStop(1, "#0E1420");
  context.fillStyle = background;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const yellowGlow = context.createRadialGradient(140, 80, 0, 140, 80, 620);
  yellowGlow.addColorStop(0, "rgba(255,214,10,0.20)");
  yellowGlow.addColorStop(1, "rgba(255,214,10,0)");
  context.fillStyle = yellowGlow;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const blueGlow = context.createRadialGradient(960, 1120, 0, 960, 1120, 560);
  blueGlow.addColorStop(0, "rgba(59,130,246,0.22)");
  blueGlow.addColorStop(1, "rgba(59,130,246,0)");
  context.fillStyle = blueGlow;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  roundedRect(context, 40, 40, WIDTH - 80, HEIGHT - 80, 48);
  context.strokeStyle = "rgba(255,255,255,0.12)";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#FFD60A";
  context.font = '900 34px "Arial Black", Arial, sans-serif';
  context.fillText("PROMPT DUEL", 92, 132);

  context.fillStyle = "rgba(255,255,255,0.45)";
  context.font = '700 22px Arial, sans-serif';
  context.fillText(
    data.mode === "boss" ? "AI BOSS DEFEATED" : "DUEL VICTORY",
    92,
    174,
  );

  context.fillStyle = "#FFFFFF";
  context.font = '900 92px "Arial Black", Arial, sans-serif';
  const nameLines = wrapLines(context, data.winnerName.toUpperCase(), 760);
  let nameY = 300;
  for (const line of nameLines.slice(0, 2)) {
    context.fillText(line, 92, nameY);
    nameY += 96;
  }

  context.fillStyle = "#FFD60A";
  context.font = '900 210px "Arial Black", Arial, sans-serif';
  context.fillText(String(data.winnerScore), 92, nameY + 150);

  context.fillStyle = "rgba(255,255,255,0.25)";
  context.font = '900 100px "Arial Black", Arial, sans-serif';
  context.fillText("—", 360, nameY + 140);

  context.fillStyle = "#3B82F6";
  context.font = '900 120px "Arial Black", Arial, sans-serif';
  context.fillText(String(data.loserScore), 470, nameY + 145);

  const scoreBottom = nameY + 205;

  context.fillStyle = "rgba(255,255,255,0.45)";
  context.font = '700 22px Arial, sans-serif';
  context.fillText("CHALLENGE", 92, scoreBottom + 55);

  context.fillStyle = "#FFFFFF";
  context.font = '700 36px Arial, sans-serif';
  const challengeBottom = drawParagraph(
    context,
    data.challenge,
    92,
    scoreBottom + 100,
    896,
    48,
    4,
  );

  roundedRect(context, 92, challengeBottom + 30, 896, 250, 30);
  context.fillStyle = "rgba(255,255,255,0.045)";
  context.fill();
  context.strokeStyle = "rgba(255,255,255,0.10)";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#FFD60A";
  context.font = '900 22px Arial, sans-serif';
  context.fillText("ROAST MODE", 128, challengeBottom + 86);

  context.fillStyle = "rgba(255,255,255,0.82)";
  context.font = 'italic 600 30px Georgia, serif';
  drawParagraph(
    context,
    data.roast.replace(/^Roast Mode:\s*/i, ""),
    128,
    challengeBottom + 136,
    820,
    42,
    3,
  );

  const footerY = HEIGHT - 210;

  context.fillStyle = "rgba(255,255,255,0.50)";
  context.font = '700 22px Arial, sans-serif';
  context.fillText("STAKE", 92, footerY);
  context.fillText("PAYOUT", 330, footerY);
  context.fillText("RANK", 620, footerY);

  context.fillStyle = "#FFFFFF";
  context.font = '900 36px Arial, sans-serif';
  context.fillText(formatCoins(data.stake), 92, footerY + 44);
  context.fillStyle = "#FFD60A";
  context.fillText(`+${formatCoins(data.payout)}`, 330, footerY + 44);
  context.fillStyle = "#FFFFFF";
  context.font = '800 30px Arial, sans-serif';
  context.fillText(data.rank, 620, footerY + 42);

  context.fillStyle = "rgba(255,255,255,0.28)";
  context.font = '700 22px Arial, sans-serif';
  context.fillText("Out-prompt. Out-play. Out-smart.", 92, HEIGHT - 100);

  context.fillStyle = "rgba(255,255,255,0.18)";
  context.font = '700 20px Arial, sans-serif';
  context.textAlign = "right";
  context.fillText(
    `${data.winnerName} vs ${data.loserName}`,
    WIDTH - 92,
    HEIGHT - 100,
  );
  context.textAlign = "left";

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not build the win card."));
    }, "image/png");
  });
}

export async function shareWinCard(data: WinCardData): Promise<ShareOutcome> {
  const blob = await buildWinCard(data);
  const filename = `prompt-duel-${data.winnerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}.png`;
  const file = new File([blob], filename, { type: "image/png" });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    typeof navigator.share === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: "Prompt Duel win card",
        text: `${data.winnerName} just won a Prompt Duel: ${data.winnerScore} — ${data.loserScore}. ${data.roast}`,
      });
      return "shared";
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "downloaded";
}
