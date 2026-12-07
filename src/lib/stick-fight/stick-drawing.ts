import type { StickElement, StickWeapon } from "./types";

export type StickPose =
  | "idle"
  | "run"
  | "jump"
  | "punch"
  | "kick"
  | "block"
  | "special"
  | "hurt"
  | "dash"
  | "crouch"
  | "uppercut"
  | "ko"
  | "victory";

interface Point {
  x: number;
  y: number;
}

interface PoseJoints {
  lean: number;
  crouch: number;
  elbowL: Point;
  handL: Point;
  elbowR: Point;
  handR: Point;
  kneeL: Point;
  footL: Point;
  kneeR: Point;
  footR: Point;
  headTilt: number;
  aura: number;
}

export interface DrawStickOptions {
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  color: string;
  accent: string;
  element: StickElement;
  weapon: StickWeapon;
  pose: StickPose;
  time: number;
  /** 0..1 progress inside an attack. */
  progress?: number;
  /** Pixel lift for jumps and knockback. */
  lift?: number;
  alpha?: number;
  glow?: number;
  showRibbon?: boolean;
  showShadow?: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function joints(pose: StickPose, progress: number, time: number): PoseJoints {
  const t = clamp01(progress);
  const extension = Math.sin(Math.PI * t);

  const base: PoseJoints = {
    lean: 0,
    crouch: 0,
    elbowL: { x: -22, y: -36 },
    handL: { x: -30, y: -8 },
    elbowR: { x: 22, y: -36 },
    handR: { x: 30, y: -8 },
    kneeL: { x: -12, y: 44 },
    footL: { x: -22, y: 90 },
    kneeR: { x: 12, y: 44 },
    footR: { x: 22, y: 90 },
    headTilt: 0,
    aura: 0,
  };

  switch (pose) {
    case "punch":
      return {
        ...base,
        lean: 0.09 * extension,
        elbowR: { x: 20 + 12 * extension, y: -52 },
        handR: { x: 26 + 40 * extension, y: -50 },
        elbowL: { x: -20, y: -42 },
        handL: { x: -18, y: -22 },
        kneeL: { x: -20, y: 42 },
        footL: { x: -28, y: 88 },
        kneeR: { x: 24, y: 42 },
        footR: { x: 34, y: 88 },
      };
    case "kick":
      return {
        ...base,
        lean: -0.14 * extension,
        kneeR: { x: 16 + 20 * extension, y: 44 - 24 * extension },
        footR: { x: 24 + 54 * extension, y: 90 - 102 * extension },
        kneeL: { x: -16, y: 38 },
        footL: { x: -30, y: 88 },
        elbowL: { x: -28, y: -38 },
        handL: { x: -18, y: -30 },
        elbowR: { x: 24, y: -48 },
        handR: { x: 18, y: -26 },
      };
    case "block":
      return {
        ...base,
        crouch: 7,
        lean: -0.04,
        elbowL: { x: -18, y: -38 },
        handL: { x: -8, y: -18 },
        elbowR: { x: 18, y: -38 },
        handR: { x: 8, y: -18 },
        kneeL: { x: -18, y: 40 },
        footL: { x: -27, y: 84 },
        kneeR: { x: 18, y: 40 },
        footR: { x: 27, y: 84 },
        headTilt: 0.08,
      };
    case "special": {
      const charge = clamp01(t / 0.45);
      const strike = clamp01((t - 0.45) / 0.55);
      return {
        ...base,
        lean: 0.04 + 0.1 * strike,
        crouch: 2,
        elbowL: { x: -30 - 8 * strike, y: -28 },
        handL: { x: -46 - 8 * strike, y: -12 + 6 * strike },
        elbowR: { x: 24, y: -62 + 8 * strike },
        handR: { x: 28 + 28 * strike, y: -92 + 38 * strike },
        kneeL: { x: -20, y: 42 },
        footL: { x: -32, y: 88 },
        kneeR: { x: 22, y: 42 },
        footR: { x: 38, y: 88 },
        aura: Math.max(charge, strike),
      };
    }
    case "jump":
      return {
        ...base,
        lean: 0.08,
        elbowL: { x: -24, y: -48 },
        handL: { x: -20, y: -76 },
        elbowR: { x: 22, y: -44 },
        handR: { x: 38, y: -66 },
        kneeL: { x: -18, y: 28 },
        footL: { x: -8, y: 48 },
        kneeR: { x: 22, y: 24 },
        footR: { x: 36, y: 42 },
      };
    case "hurt":
      return {
        ...base,
        lean: -0.3,
        headTilt: -0.16,
        elbowL: { x: -32, y: -48 },
        handL: { x: -50, y: -30 },
        elbowR: { x: 20, y: -64 },
        handR: { x: 34, y: -82 },
        kneeL: { x: -22, y: 38 },
        footL: { x: -36, y: 86 },
        kneeR: { x: 10, y: 46 },
        footR: { x: 24, y: 88 },
        aura: 0.2,
      };
    case "dash":
      return {
        ...base,
        lean: 0.23,
        elbowL: { x: -28, y: -26 },
        handL: { x: -42, y: -38 },
        elbowR: { x: 18, y: -54 },
        handR: { x: 34, y: -58 },
        kneeL: { x: -28, y: 30 },
        footL: { x: -44, y: 84 },
        kneeR: { x: 24, y: 26 },
        footR: { x: 46, y: 82 },
      };
    case "run":
      return {
        ...base,
        lean: 0.17,
        elbowL: { x: -30, y: -30 },
        handL: { x: -40, y: -46 },
        elbowR: { x: 24, y: -48 },
        handR: { x: 38, y: -36 },
        kneeL: { x: -20 + Math.sin(time * 10) * 12, y: 44 },
        footL: { x: -34 + Math.sin(time * 10) * 22, y: 88 },
        kneeR: { x: 20 - Math.sin(time * 10) * 12, y: 44 },
        footR: { x: 34 - Math.sin(time * 10) * 22, y: 88 },
      };
    case "uppercut":
      return {
        ...base,
        lean: -0.1 + 0.16 * extension,
        crouch: 8 * (1 - extension),
        elbowR: { x: 16 + 10 * extension, y: -42 - 22 * extension },
        handR: { x: 20 + 22 * extension, y: -54 - 48 * extension },
        elbowL: { x: -22, y: -36 },
        handL: { x: -16, y: -16 },
        kneeL: { x: -20, y: 40 },
        footL: { x: -32, y: 86 },
        kneeR: { x: 20, y: 38 },
        footR: { x: 34, y: 84 },
      };
    case "crouch":
      return {
        ...base,
        crouch: 28,
        lean: 0.04,
        elbowL: { x: -24, y: -26 },
        handL: { x: -20, y: -8 },
        elbowR: { x: 24, y: -26 },
        handR: { x: 20, y: -8 },
        kneeL: { x: -22, y: 30 },
        footL: { x: -30, y: 62 },
        kneeR: { x: 22, y: 30 },
        footR: { x: 30, y: 62 },
      };
    case "ko":
      return {
        ...base,
        lean: -1.36,
        crouch: 64,
        headTilt: -0.3,
        elbowL: { x: -30, y: -50 },
        handL: { x: -56, y: -44 },
        elbowR: { x: 18, y: -60 },
        handR: { x: 44, y: -72 },
        kneeL: { x: -18, y: 38 },
        footL: { x: -46, y: 52 },
        kneeR: { x: 24, y: 34 },
        footR: { x: 52, y: 44 },
      };
    case "victory": {
      const pump = Math.sin(time * 5) * 8;
      return {
        ...base,
        lean: -0.02,
        elbowL: { x: -24, y: -58 },
        handL: { x: -30, y: -92 - pump },
        elbowR: { x: 26, y: -60 },
        handR: { x: 34, y: -96 + pump },
        kneeL: { x: -16, y: 44 },
        footL: { x: -26, y: 90 },
        kneeR: { x: 16, y: 44 },
        footR: { x: 26, y: 90 },
      };
    }
    case "idle":
    default: {
      const sway = Math.sin(time * 1.8);
      return {
        ...base,
        lean: sway * 0.015,
        elbowL: { x: -24 + sway * 2, y: -35 },
        handL: { x: -32 + sway * 3, y: -6 },
        elbowR: { x: 24 - sway * 2, y: -35 },
        handR: { x: 32 - sway * 3, y: -6 },
        headTilt: sway * 0.03,
      };
    }
  }
}

function drawFigurePath(
  ctx: CanvasRenderingContext2D,
  path: Point[],
  color: string,
  width = 5,
  glow = 0,
): void {
  if (path.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let index = 1; index < path.length; index += 1) {
    ctx.lineTo(path[index].x, path[index].y);
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(3, 4, 9, 0.92)";
  ctx.lineWidth = width + 4.5;
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  head: Point,
  element: StickElement,
  color: string,
  accent: string,
  tilt: number,
): void {
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(tilt);

  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fillStyle = "#08080f";
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.5;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (element === "shadow") {
    ctx.moveTo(-11, -13);
    ctx.lineTo(-19, -28);
    ctx.lineTo(-5, -20);
    ctx.moveTo(11, -13);
    ctx.lineTo(19, -28);
    ctx.lineTo(5, -20);
  } else if (element === "lightning") {
    ctx.moveTo(-14, -22);
    ctx.lineTo(-4, -32);
    ctx.lineTo(-8, -22);
    ctx.lineTo(2, -26);
  } else if (element === "ice") {
    ctx.moveTo(0, -28);
    ctx.lineTo(6, -20);
    ctx.lineTo(0, -12);
    ctx.lineTo(-6, -20);
    ctx.closePath();
    ctx.fill();
  } else if (element === "fire") {
    ctx.moveTo(-10, -18);
    ctx.quadraticCurveTo(-16, -32, -4, -28);
    ctx.quadraticCurveTo(-2, -40, 4, -30);
    ctx.quadraticCurveTo(12, -38, 10, -20);
    ctx.fill();
  } else if (element === "cosmic") {
    ctx.ellipse(0, -23, 22, 7, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (element === "venom") {
    ctx.arc(-8, -22, 3, 0, Math.PI * 2);
    ctx.arc(2, -27, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (element === "wind") {
    ctx.beginPath();
    ctx.arc(0, -24, 13, Math.PI * 0.05, Math.PI * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, -30, 8, Math.PI * 0.1, Math.PI * 0.8);
    ctx.stroke();
  } else {
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -34);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -35, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Visor glint.
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(tilt);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(2, -2);
  ctx.lineTo(10, -2);
  ctx.stroke();
  ctx.restore();
}

function drawWeapon(
  ctx: CanvasRenderingContext2D,
  weapon: StickWeapon,
  hand: Point,
  angle: number,
  color: string,
  accent: string,
  time: number,
  glow: number,
): void {
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(angle);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.shadowColor = accent;
  ctx.shadowBlur = glow;

  switch (weapon) {
    case "sword":
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(0, 0);
      ctx.moveTo(-6, -7);
      ctx.lineTo(-6, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(58, -4);
      ctx.lineTo(68, 0);
      ctx.lineTo(58, 4);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      break;
    case "katana":
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(2, 0);
      ctx.moveTo(-2, -6);
      ctx.lineTo(-2, 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, -3);
      ctx.quadraticCurveTo(34, -10, 64, -2);
      ctx.quadraticCurveTo(36, 2, 2, 3);
      ctx.closePath();
      ctx.fill();
      break;
    case "staff":
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(56, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-42, 0, 5, 0, Math.PI * 2);
      ctx.arc(58, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(58, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "spear":
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-28, 0);
      ctx.lineTo(52, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(52, -8);
      ctx.lineTo(72, 0);
      ctx.lineTo(52, 8);
      ctx.closePath();
      ctx.fill();
      break;
    case "axe":
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(50, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(34, -4);
      ctx.quadraticCurveTo(58, -34, 64, -6);
      ctx.quadraticCurveTo(54, 6, 34, 4);
      ctx.closePath();
      ctx.fill();
      break;
    case "gauntlets":
      ctx.beginPath();
      ctx.arc(4, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(9, -8);
      ctx.lineTo(17, -14);
      ctx.moveTo(10, 0);
      ctx.lineTo(20, 0);
      ctx.moveTo(9, 8);
      ctx.lineTo(17, 14);
      ctx.stroke();
      break;
    case "whip": {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(24, -16, 42, 18, 68, -2);
      ctx.bezierCurveTo(80, -16, 86, 8, 92, time % 2 > 1 ? -8 : 6);
      ctx.stroke();
      break;
    }
    case "bow":
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(12, 0, 28, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(12, -28);
      ctx.lineTo(12, 28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(34, 0);
      ctx.stroke();
      break;
    case "scythe":
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(50, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(48, 0);
      ctx.quadraticCurveTo(56, -36, 28, -34);
      ctx.quadraticCurveTo(48, -22, 48, 0);
      ctx.fill();
      break;
    case "fists":
    default:
      ctx.beginPath();
      ctx.arc(4, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  ctx.restore();
}

export function drawFighterShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
  lift = 0,
): void {
  const compression = Math.max(0.35, 1 - lift / 240);
  ctx.save();
  ctx.translate(x, y + 2);
  ctx.scale(1, 0.28);
  const gradient = ctx.createRadialGradient(0, 0, 2, 0, 0, 48 * scale * compression);
  gradient.addColorStop(0, `${color}55`);
  gradient.addColorStop(0.5, "rgba(0,0,0,0.42)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 48 * scale * compression, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStickFigure(
  ctx: CanvasRenderingContext2D,
  options: DrawStickOptions,
): void {
  const {
    x,
    y,
    scale = 1,
    facing = 1,
    color,
    accent,
    element,
    weapon,
    pose,
    time,
    progress = 0.45,
    lift = 0,
    alpha = 1,
    glow = 12,
    showRibbon = true,
    showShadow = true,
  } = options;

  if (alpha <= 0) return;

  const poseData = joints(pose, progress, time);
  const bob = pose === "idle" ? Math.sin(time * 2.2) * 2 : 0;
  const bounce = pose === "run" ? Math.abs(Math.sin(time * 10)) * 3 : 0;

  if (showShadow) {
    drawFighterShadow(ctx, x, y, scale, color, lift + (pose === "jump" ? 40 : 0));
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y - lift - poseData.crouch - bob - bounce);
  ctx.scale(facing * scale, scale);
  ctx.rotate(poseData.lean);

  if (showRibbon) {
    const wave = Math.sin(time * 3.1) * 8;
    ctx.beginPath();
    ctx.moveTo(-2, -66);
    ctx.bezierCurveTo(-28, -54 + wave, -42, -34 - wave, -60, -48 + wave * 0.5);
    ctx.strokeStyle = `${accent}AA`;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.shadowColor = accent;
    ctx.shadowBlur = glow;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  if (poseData.aura > 0) {
    const auraRadius = 38 + poseData.aura * 30;
    const aura = ctx.createRadialGradient(0, -50, 4, 0, -50, auraRadius * 1.45);
    aura.addColorStop(0, `${accent}AA`);
    aura.addColorStop(0.35, `${color}55`);
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -50, auraRadius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `${accent}BB`;
    ctx.lineWidth = 2;
    for (let ring = 0; ring < 3; ring += 1) {
      const ringRadius = 24 + ring * 14 + Math.sin(time * 4 + ring) * 4;
      ctx.beginPath();
      ctx.arc(0, -50, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (pose === "dash" || pose === "run") {
    ctx.strokeStyle = `${accent}55`;
    ctx.lineWidth = 2;
    for (let line = 0; line < 3; line += 1) {
      ctx.beginPath();
      ctx.moveTo(-58 - line * 14, -88 + line * 24);
      ctx.lineTo(-24 - line * 10, -88 + line * 24);
      ctx.stroke();
    }
  }

  const hip = { x: 0, y: 0 };
  const chest = { x: 0, y: -66 };
  const head = { x: 0, y: -94 };

  // Legs first so the torso sits over the hip joint.
  drawFigurePath(ctx, [hip, poseData.kneeL, poseData.footL], color, 5, glow);
  drawFigurePath(ctx, [hip, poseData.kneeR, poseData.footR], color, 5, glow);
  // Torso.
  drawFigurePath(ctx, [hip, chest], color, 5.5, glow);
  // Arms.
  drawFigurePath(ctx, [chest, poseData.elbowL, poseData.handL], color, 4.5, glow);
  drawFigurePath(ctx, [chest, poseData.elbowR, poseData.handR], color, 4.5, glow);

  // Fists.
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(poseData.handL.x, poseData.handL.y, 4, 0, Math.PI * 2);
  ctx.arc(poseData.handR.x, poseData.handR.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  drawHead(
    ctx,
    { x: head.x, y: head.y },
    element,
    color,
    accent,
    poseData.headTilt,
  );

  let weaponAngle = 0.82;
  if (pose === "special") weaponAngle = -0.4 - Math.sin(time * 8) * 0.04;
  else if (pose === "punch") weaponAngle = 0.05;
  else if (pose === "kick") weaponAngle = 0.55;
  else if (pose === "block") weaponAngle = -0.75;
  else if (pose === "hurt") weaponAngle = -0.3;
  else if (pose === "jump") weaponAngle = -0.2;
  else if (pose === "uppercut") weaponAngle = -1.1;
  else if (pose === "crouch") weaponAngle = -0.2;
  else if (pose === "ko") weaponAngle = -0.9;
  else if (pose === "victory") weaponAngle = -1.35;

  drawWeapon(
    ctx,
    weapon,
    poseData.handR,
    weaponAngle,
    color,
    accent,
    time,
    poseData.aura > 0 ? 26 : 12,
  );

  if (pose === "block") {
    ctx.strokeStyle = `${accent}CC`;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(3, -34, 34, -1.2, 1.2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  if (pose === "special") {
    const charge = clamp01(progress / 0.45);
    const strike = clamp01((progress - 0.45) / 0.55);
    ctx.strokeStyle = `${accent}DD`;
    ctx.lineWidth = 2;
    for (let spark = 0; spark < 5; spark += 1) {
      const angle = time * 2 + (spark * Math.PI * 2) / 5;
      const radius = 38 + charge * 12 + strike * 16;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * radius, -55 + Math.sin(angle) * radius);
      ctx.lineTo(Math.cos(angle) * (radius + 8), -55 + Math.sin(angle) * (radius + 8));
      ctx.stroke();
    }

    if (strike > 0.1) {
      const beam = ctx.createLinearGradient(poseData.handR.x, 0, poseData.handR.x + 280 * strike, 0);
      beam.addColorStop(0, `${accent}CC`);
      beam.addColorStop(0.45, `${color}66`);
      beam.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(poseData.handR.x, poseData.handR.y - 8);
      ctx.lineTo(poseData.handR.x + 280 * strike, poseData.handR.y - 44 * strike);
      ctx.lineTo(poseData.handR.x + 280 * strike, poseData.handR.y + 34 * strike);
      ctx.lineTo(poseData.handR.x, poseData.handR.y + 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}
