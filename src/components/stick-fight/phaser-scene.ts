import Phaser from "phaser";
import {
  buildFighterAtlas,
  FIGHTER_FEET_Y,
  FIGHTER_FRAME_HEIGHT,
} from "./phaser-textures";
import type {
  ArenaBeat,
  ArenaFighter,
  ArenaMoveKind,
  ArenaRoundEnd,
  ArenaRoundPlan,
  FighterSide,
} from "@/lib/stick-fight/types";

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 560;
const GROUND = 470;
const HOME_PLAYER = 402;
const HOME_AI = 558;
const START_PLAYER = 246;
const START_AI = 714;

export type ArenaSfx =
  | "whoosh"
  | "punch"
  | "kick"
  | "block"
  | "special"
  | "ko"
  | "crowd";

export interface PhaserBridge {
  onReady?: () => void;
  onHit?: (beat: ArenaBeat) => void;
  onHealth?: (playerHealth: number, aiHealth: number) => void;
  onClock?: (seconds: number) => void;
  onRoundEnd?: (result: ArenaRoundEnd) => void;
  onSfx?: (kind: ArenaSfx) => void;
  onCombo?: (combo: number, side: FighterSide) => void;
}

export type PhaserBridgeRef = { current: PhaserBridge };

type FighterState = "idle" | "attack" | "hurt" | "block" | "ko" | "victory" | "stun";

const ANIMATION_FOR_MOVE: Record<ArenaMoveKind, string> = {
  light: "punch",
  heavy: "punch",
  kick: "kick",
  uppercut: "uppercut",
  special: "special",
};

function hex(value: string): number {
  return Number.parseInt(value.replace("#", ""), 16);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

class Fighter {
  readonly scene: StickFightScene;
  readonly side: FighterSide;
  readonly data: ArenaFighter;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly visual: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Ellipse;
  readonly animations: Record<string, string[]>;
  health: number;
  maxHealth: number;
  state: FighterState = "idle";
  stateStarted = 0;
  stateUntil = 0;
  attackStarted = 0;
  attackDuration = 800;
  attackMove: ArenaMoveKind = "light";
  attackBeat: ArenaBeat | null = null;

  constructor(
    scene: StickFightScene,
    side: FighterSide,
    data: ArenaFighter,
    body: Phaser.GameObjects.Rectangle,
    visual: Phaser.GameObjects.Sprite,
    shadow: Phaser.GameObjects.Ellipse,
    animations: Record<string, string[]>,
  ) {
    this.scene = scene;
    this.side = side;
    this.data = data;
    this.body = body;
    this.visual = visual;
    this.shadow = shadow;
    this.animations = animations;
    this.health = data.health;
    this.maxHealth = data.health;
  }

  get arcade(): Phaser.Physics.Arcade.Body {
    return this.body.body as Phaser.Physics.Arcade.Body;
  }

  reset(x: number): void {
    this.health = this.maxHealth;
    this.state = "idle";
    this.stateStarted = 0;
    this.stateUntil = 0;
    this.attackStarted = 0;
    this.attackBeat = null;
    this.body.setPosition(x, GROUND);
    this.arcade.reset(x, GROUND);
    this.arcade.setVelocity(0, 0);
    this.arcade.setDragX(1400);
    this.arcade.setCollideWorldBounds(true);
    this.visual.setPosition(x, GROUND);
    this.visual.setAngle(0).setAlpha(1).setFrame("idle-0");
    this.shadow.setPosition(x, GROUND + 5).setAlpha(0.42).setScale(1);
  }

  faceOpponent(opponentX: number): void {
    this.visual.setFlipX(this.side === "ai");
    void opponentX;
  }

  startAttack(beat: ArenaBeat, elapsed: number, opponentX: number): void {
    this.state = "attack";
    this.stateStarted = elapsed;
    this.attackStarted = elapsed;
    this.attackDuration = beat.duration;
    this.attackMove = beat.move;
    this.attackBeat = beat;
    this.faceOpponent(opponentX);

    const direction = opponentX > this.body.x ? 1 : -1;
    if (Math.abs(opponentX - this.body.x) > 96) {
      this.arcade.setVelocityX(direction * (beat.special ? 720 : 620));
    } else {
      this.arcade.setVelocityX(0);
    }
    if (beat.move === "uppercut") {
      this.arcade.setVelocityY(-430);
    }
  }

  setHurt(elapsed: number, duration = 440): void {
    this.state = "hurt";
    this.stateStarted = elapsed;
    this.stateUntil = elapsed + duration;
  }

  setStun(elapsed: number): void {
    this.state = "stun";
    this.stateStarted = elapsed;
    this.stateUntil = elapsed + 760;
  }

  setBlock(elapsed: number, duration = 520): void {
    if (this.state === "ko" || this.state === "victory") return;
    this.state = "block";
    this.stateStarted = elapsed;
    this.stateUntil = elapsed + duration;
    this.arcade.setVelocityX(0);
  }

  setKO(): void {
    this.state = "ko";
    this.stateStarted = this.scene.fightElapsed;
    this.stateUntil = Number.POSITIVE_INFINITY;
    this.arcade.setVelocityY(-360);
  }

  setVictory(): void {
    this.state = "victory";
    this.stateStarted = this.scene.fightElapsed;
    this.stateUntil = Number.POSITIVE_INFINITY;
    this.arcade.setVelocityX(0);
  }

  updateState(elapsed: number): void {
    if (this.state === "attack" && elapsed >= this.attackStarted + this.attackDuration) {
      this.state = "idle";
      this.attackBeat = null;
    }
    if (
      (this.state === "hurt" || this.state === "block" || this.state === "stun") &&
      elapsed >= this.stateUntil
    ) {
      this.state = "idle";
    }
  }

  updateVisual(elapsed: number): void {
    const arcade = this.arcade;
    const airborne = arcade.bottom < GROUND - 3;
    const height = Math.max(0, GROUND - arcade.bottom);
    const compression = clamp(1 - height / 260, 0.35, 1);

    this.visual.setPosition(this.body.x, this.body.y + 2);
    this.visual.setFlipX(this.side === "ai");
    this.shadow
      .setPosition(this.body.x, GROUND + 5)
      .setScale(compression, compression)
      .setAlpha(0.42 * compression);

    let frame = "idle-0";
    if (this.state === "ko") {
      frame = "ko-0";
    } else if (this.state === "victory") {
      frame = `victory-${Math.floor(elapsed / 180) % 3}`;
    } else if (this.state === "block") {
      frame = "block-0";
    } else if (this.state === "hurt" || this.state === "stun") {
      frame = `hurt-${Math.min(1, Math.floor((elapsed - this.stateStarted) / 150))}`;
    } else if (this.state === "attack") {
      const list = this.animations[ANIMATION_FOR_MOVE[this.attackMove]] ?? this.animations.punch;
      if (list && list.length > 0) {
        const progress = clamp(
          (elapsed - this.attackStarted) / Math.max(1, this.attackDuration),
          0,
          1,
        );
        frame = list[Math.min(list.length - 1, Math.floor(progress * list.length))];
      }
    } else if (airborne) {
      frame = `jump-${Math.floor(elapsed / 90) % 4}`;
    } else if (Math.abs(arcade.velocity.x) > 30) {
      frame = `run-${Math.floor(elapsed / 80) % 6}`;
    } else {
      frame = `idle-${Math.floor(elapsed / 220) % 4}`;
    }

    this.visual.setFrame(frame);
  }
}

export class StickFightScene extends Phaser.Scene {
  private readonly bridge: PhaserBridgeRef;
  private readonly playerData: ArenaFighter;
  private readonly aiData: ArenaFighter;

  player!: Fighter;
  ai!: Fighter;
  plan: ArenaRoundPlan | null = null;
  state: "idle" | "fighting" | "ko" = "idle";
  fightElapsed = 0;
  clock = 60;
  timeScale = 1;
  hitstopUntil = 0;
  koEndsAt = 0;
  roundEndEmitted = false;
  timeoutRound = false;
  nextAttackIndex = 0;
  nextHitIndex = 0;
  private koGroup!: Phaser.GameObjects.Group;
  private spotlights: Phaser.GameObjects.Graphics | null = null;

  constructor(
    bridge: PhaserBridgeRef,
    player: ArenaFighter,
    ai: ArenaFighter,
  ) {
    super("StickFightScene");
    this.bridge = bridge;
    this.playerData = player;
    this.aiData = ai;
  }

  create(): void {
    this.physics.world.setBounds(0, 0, ARENA_WIDTH, GROUND + 2);
    this.cameras.main.setBounds(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    this.cameras.main.setBackgroundColor("#05060b");

    this.createBackground();
    this.koGroup = this.add.group();

    this.player = this.createFighter("player", this.playerData, START_PLAYER);
    this.ai = this.createFighter("ai", this.aiData, START_AI);
    this.physics.add.collider(this.player.body, this.ai.body);

    this.player.updateVisual(0);
    this.ai.updateVisual(0);

    this.bridge.current.onReady?.();
  }

  loadRound(plan: ArenaRoundPlan): void {
    this.plan = plan;
    this.state = "fighting";
    this.fightElapsed = 0;
    this.clock = 60;
    this.timeScale = 1;
    this.hitstopUntil = 0;
    this.koEndsAt = 0;
    this.roundEndEmitted = false;
    this.timeoutRound = false;
    this.nextAttackIndex = 0;
    this.nextHitIndex = 0;

    this.physics.world.resume();
    this.physics.world.timeScale = 1;
    this.tweens.timeScale = 1;
    this.cameras.main.resetFX();
    this.cameras.main.setZoom(1);
    this.koGroup.clear(true, true);

    this.player.reset(START_PLAYER);
    this.ai.reset(START_AI);
    this.player.health = plan.playerMaxHealth;
    this.ai.health = plan.aiMaxHealth;

    this.bridge.current.onHealth?.(plan.playerMaxHealth, plan.aiMaxHealth);
    this.bridge.current.onClock?.(60);
    this.player.updateVisual(0);
    this.ai.updateVisual(0);
  }

  resetRound(): void {
    if (!this.player || !this.ai) return;
    this.plan = null;
    this.state = "idle";
    this.fightElapsed = 0;
    this.clock = 60;
    this.timeScale = 1;
    this.hitstopUntil = 0;
    this.koEndsAt = 0;
    this.roundEndEmitted = false;
    this.timeoutRound = false;
    this.nextAttackIndex = 0;
    this.nextHitIndex = 0;

    this.physics.world.resume();
    this.physics.world.timeScale = 1;
    this.tweens.timeScale = 1;
    this.cameras.main.resetFX();
    this.cameras.main.setZoom(1);
    this.koGroup.clear(true, true);

    this.player.reset(START_PLAYER);
    this.ai.reset(START_AI);
    this.bridge.current.onHealth?.(this.player.maxHealth, this.ai.maxHealth);
    this.bridge.current.onClock?.(60);
    this.player.updateVisual(0);
    this.ai.updateVisual(0);
  }

  update(_time: number, delta: number): void {
    if (!this.player || !this.ai) return;

    const now = this.game.loop.time;
    if (this.hitstopUntil > 0 && now >= this.hitstopUntil) {
      this.hitstopUntil = 0;
      this.physics.world.resume();
    }

    const frozen = this.hitstopUntil > now;
    if (!frozen) {
      const scaled = Math.min(50, delta) * this.timeScale;
      if (this.plan) {
        this.fightElapsed += scaled;

        if (this.state === "fighting") {
          this.updateClock();
          this.updateBeats();
          this.updateFighters();
        } else if (this.state === "ko") {
          this.updateFighters();
          if (!this.roundEndEmitted && now >= this.koEndsAt) {
            this.emitRoundEnd();
          }
        }
      } else {
        // Keep the fighters breathing and the crowd lights moving while the
        // player writes a prompt or the round intro is on screen.
        this.fightElapsed += Math.min(50, delta);
      }
    }

    this.player.updateState(this.fightElapsed);
    this.ai.updateState(this.fightElapsed);
    this.player.updateVisual(this.fightElapsed);
    this.ai.updateVisual(this.fightElapsed);
    this.animateBackdrop(now);
  }

  private createBackground(): void {
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0x05060b, 0x05060b, 0x090b13, 0x030407, 1);
    g.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    const playerColor = hex(this.playerData.color);
    const aiColor = hex(this.aiData.color);

    for (const [x, color, radius] of [
      [260, playerColor, 290],
      [700, aiColor, 290],
    ] as const) {
      for (let ring = 6; ring >= 1; ring -= 1) {
        g.fillStyle(color, 0.012 + (6 - ring) * 0.006);
        g.fillCircle(x, 350, (radius * ring) / 6);
      }
    }

    this.spotlights = this.add.graphics().setDepth(1);
    this.drawSpotlights(1);

    // City silhouette.
    g.fillStyle(0x0b0d16, 1);
    const skyline = [
      [0, 70, 94, 190],
      [102, 34, 62, 226],
      [172, 92, 88, 168],
      [268, 52, 54, 208],
      [330, 112, 100, 148],
      [438, 46, 74, 214],
      [520, 84, 88, 176],
      [616, 40, 66, 220],
      [690, 102, 104, 158],
      [802, 56, 62, 204],
      [872, 88, 92, 172],
    ];
    skyline.forEach(([x, , width, height], index) => {
      g.fillStyle(0x0b0d16, 1);
      g.fillRect(x, GROUND - 30 - height, width, height);
      g.fillStyle(0xffffff, 0.04);
      for (let row = 0; row < 4; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          if ((row + column + index) % 4 === 0) {
            g.fillRect(x + 12 + column * 24, GROUND - 30 - height + 18 + row * 30, 5, 8);
          }
        }
      }
    });

    // Floor.
    g.fillGradientStyle(0x0a0a11, 0x0a0a11, 0x10101b, 0x05050a, 1);
    g.fillRect(0, GROUND, ARENA_WIDTH, ARENA_HEIGHT - GROUND);
    g.lineStyle(1, 0xffffff, 0.055);
    for (let line = 0; line < 6; line += 1) {
      const y = GROUND + 16 + line * 18;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(ARENA_WIDTH, y);
      g.strokePath();
    }
    for (let line = -8; line <= 8; line += 1) {
      g.beginPath();
      g.moveTo(ARENA_WIDTH / 2 + line * 42, GROUND + 4);
      g.lineTo(ARENA_WIDTH / 2 + line * 135, ARENA_HEIGHT);
      g.strokePath();
    }

    // Ring platform.
    g.fillStyle(0x0e0e17, 0.95);
    g.fillEllipse(ARENA_WIDTH / 2, GROUND + 28, 820, 118);
    g.lineStyle(4, 0xffd60a, 0.22);
    g.strokeEllipse(ARENA_WIDTH / 2, GROUND + 28, 760, 104);
    g.lineStyle(2, 0x3b82f6, 0.18);
    g.strokeEllipse(ARENA_WIDTH / 2, GROUND + 28, 800, 112);

    // Hanging arena signage.
    g.fillStyle(0xffffff, 0.045);
    g.fillRect(24, 24, 6, 64);
    g.fillRect(ARENA_WIDTH - 30, 24, 6, 64);
    this.add
      .text(42, 34, "PROMPT DUEL", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#ffffff",
      })
      .setAlpha(0.2)
      .setDepth(1);
    this.add
      .text(42, 52, "STICK FIGHT", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#ffffff",
      })
      .setAlpha(0.09)
      .setDepth(1);
    this.add
      .text(ARENA_WIDTH - 42, 34, "NEON ARENA", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#ffffff",
      })
      .setOrigin(1, 0)
      .setAlpha(0.16)
      .setDepth(1);
    this.add
      .text(ARENA_WIDTH - 42, 52, "BEST OF 3", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#ffffff",
      })
      .setOrigin(1, 0)
      .setAlpha(0.08)
      .setDepth(1);

    this.add
      .text(ARENA_WIDTH / 2, 220, "DUEL", {
        fontFamily: "Arial Black, sans-serif",
        fontSize: "120px",
        fontStyle: "bold",
        color: "#ffffff",
      })
      .setOrigin(0.5)
      .setAlpha(0.022)
      .setDepth(1);

    // Crowd lights.
    for (let index = 0; index < 34; index += 1) {
      const x = (index * 173 + 91) % ARENA_WIDTH;
      const y = GROUND - 78 + ((index * 67) % 72);
      const dot = this.add
        .circle(x, y, index % 4 === 0 ? 2.4 : 1.4, index % 5 === 0 ? aiColor : 0xffffff, 0.18)
        .setDepth(1);
      this.tweens.add({
        targets: dot,
        alpha: { from: 0.08, to: 0.48 },
        duration: 900 + (index % 7) * 180,
        delay: index * 40,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  private drawSpotlights(alpha: number): void {
    if (!this.spotlights) return;
    const g = this.spotlights;
    g.clear();
    const colors = [hex(this.playerData.color), hex(this.aiData.color)];
    const spots = [235, 725];
    for (let index = 0; index < spots.length; index += 1) {
      const x = spots[index];
      g.fillStyle(colors[index], 0.055 * alpha);
      g.fillTriangle(x - 22, 0, x + 22, 0, x + 150, GROUND);
      g.fillStyle(colors[index], 0.025 * alpha);
      g.fillTriangle(x - 10, 0, x + 10, 0, x + 90, GROUND);
    }
  }

  private animateBackdrop(now: number): void {
    if (this.spotlights) {
      this.drawSpotlights(0.75 + Math.sin(now / 900) * 0.25);
    }
  }

  private createFighter(side: FighterSide, data: ArenaFighter, x: number): Fighter {
    const key = `fighter-${side}`;
    if (this.textures.exists(key)) this.textures.remove(key);
    const atlas = buildFighterAtlas(data);
    const texture = this.textures.addCanvas(key, atlas.canvas);
    if (texture) {
      atlas.frames.forEach((frame) => {
        texture.add(frame.name, 0, frame.x, frame.y, frame.width, frame.height);
      });
      texture.refresh();
    }

    const visual = this.add
      .sprite(x, GROUND, key, "idle-0")
      .setOrigin(0.5, FIGHTER_FEET_Y / FIGHTER_FRAME_HEIGHT)
      .setScale(1.34)
      .setDepth(10);
    const body = this.add
      .rectangle(x, GROUND, 48, 116, 0xffffff, 0)
      .setOrigin(0.5, 1)
      .setDepth(5);
    this.physics.add.existing(body);
    const arcade = body.body as Phaser.Physics.Arcade.Body;
    arcade.setSize(48, 116);
    arcade.setOffset(0, 0);
    arcade.setCollideWorldBounds(true);
    arcade.setDragX(1400);
    arcade.setMaxVelocity(680, 1250);
    arcade.setBounce(0);

    const shadow = this.add
      .ellipse(x, GROUND + 5, 100, 24, 0x000000, 0.42)
      .setDepth(2);

    return new Fighter(this, side, data, body, visual, shadow, atlas.animations);
  }

  private updateClock(): void {
    const remaining = Math.max(0, Math.ceil(60 - this.fightElapsed / 1000));
    if (remaining !== this.clock) {
      this.clock = remaining;
      this.bridge.current.onClock?.(remaining);
    }
    if (remaining <= 0) {
      this.triggerTimeout();
    }
  }

  private updateBeats(): void {
    const plan = this.plan;
    if (!plan) return;

    while (
      this.nextAttackIndex < plan.beats.length &&
      this.fightElapsed >= plan.beats[this.nextAttackIndex].at - 330
    ) {
      const beat = plan.beats[this.nextAttackIndex];
      this.nextAttackIndex += 1;
      this.beginAttack(beat);
    }

    while (
      this.nextHitIndex < plan.beats.length &&
      this.fightElapsed >= plan.beats[this.nextHitIndex].at
    ) {
      const beat = plan.beats[this.nextHitIndex];
      this.nextHitIndex += 1;
      this.applyBeat(beat);
    }
  }

  private beginAttack(beat: ArenaBeat): void {
    const attacker = beat.attacker === "player" ? this.player : this.ai;
    const defender = beat.attacker === "player" ? this.ai : this.player;
    attacker.startAttack(beat, this.fightElapsed, defender.body.x);
    if (beat.blocked || beat.perfectBlock) {
      defender.setBlock(this.fightElapsed, 560);
    }
    if (beat.special) {
      this.bridge.current.onSfx?.("whoosh");
      this.elementCharge(attacker);
    }
  }

  private applyBeat(beat: ArenaBeat): void {
    if (this.state !== "fighting") return;
    const attacker = beat.attacker === "player" ? this.player : this.ai;
    const defender = beat.attacker === "player" ? this.ai : this.player;
    attacker.arcade.setVelocityX(0);

    const facing = defender.body.x >= attacker.body.x ? 1 : -1;
    const hitX = defender.body.x - facing * 24;
    const hitY = GROUND - 126;

    if (beat.perfectBlock) {
      defender.setBlock(this.fightElapsed, 620);
      attacker.setStun(this.fightElapsed);
      this.spark(hitX, hitY, 0xffffff, 26, true);
      this.popup(hitX, hitY, "PERFECT BLOCK", "#FDE047");
      this.bridge.current.onSfx?.("block");
      this.cameras.main.shake(130, 0.004);
      this.freeze(110);
      return;
    }

    if (beat.blocked) {
      defender.setBlock(this.fightElapsed, 560);
      defender.health = Math.max(0, defender.health - beat.damage);
      this.spark(hitX, hitY, hex(attacker.data.accent), 13, false);
      this.popup(hitX, hitY, "BLOCK", "#93C5FD");
      this.damageText(hitX, hitY, `-${beat.damage}`, "#93C5FD", 22);
      this.bridge.current.onSfx?.("block");
      this.freeze(60);
    } else {
      defender.setHurt(this.fightElapsed, beat.special ? 680 : 440);
      defender.health = Math.max(0, defender.health - beat.damage);
      const knockback = beat.special ? 520 : 310;
      defender.arcade.setVelocityX(facing * knockback);
      defender.arcade.setVelocityY(beat.special ? -360 : -190);

      this.spark(hitX, hitY, hex(attacker.data.accent), beat.special ? 44 : 22, beat.special);
      this.elementBurst(hitX, hitY, attacker.data, beat.special);
      this.damageText(
        hitX,
        hitY,
        `-${beat.damage}`,
        beat.special ? "#FFD60A" : attacker.data.accent,
        beat.special ? 40 : 30,
      );
      this.bridge.current.onSfx?.(beat.move === "kick" ? "kick" : "punch");
      this.cameras.main.shake(beat.special ? 320 : 140, beat.special ? 0.012 : 0.005);
      if (beat.special) {
        this.cameras.main.flash(160, 255, 214, 10);
        this.bridge.current.onSfx?.("special");
      }
      this.freeze(beat.special ? 130 : 80);

      if (beat.combo >= 2) {
        this.comboText(attacker, beat.combo);
        this.bridge.current.onCombo?.(beat.combo, attacker.side);
      }
    }

    this.bridge.current.onHealth?.(this.player.health, this.ai.health);
    this.bridge.current.onHit?.(beat);

    if (defender.health <= 0) {
      this.triggerKO(attacker, defender, beat);
    }
  }

  private freeze(duration: number): void {
    this.hitstopUntil = this.game.loop.time + duration;
    this.physics.world.pause();
  }

  private updateFighters(): void {
    const player = this.player;
    const ai = this.ai;

    if (this.state === "fighting" && this.fightElapsed < 900) {
      this.moveToward(player, HOME_PLAYER, 280);
      this.moveToward(ai, HOME_AI, 280);
      return;
    }

    if (this.state !== "fighting") return;

    const distance = Math.abs(ai.body.x - player.body.x);
    if (distance > 210) {
      if (player.state === "idle") player.arcade.setVelocityX(120);
      if (ai.state === "idle") ai.arcade.setVelocityX(-120);
    }

    if (player.body.x > ai.body.x - 82) {
      player.body.x = ai.body.x - 82;
      player.arcade.updateFromGameObject();
    }
    if (player.body.x < 90) {
      player.body.x = 90;
      player.arcade.updateFromGameObject();
    }
    if (ai.body.x > ARENA_WIDTH - 90) {
      ai.body.x = ARENA_WIDTH - 90;
      ai.arcade.updateFromGameObject();
    }
  }

  private moveToward(fighter: Fighter, target: number, speed: number): void {
    const delta = target - fighter.body.x;
    if (Math.abs(delta) > 8) {
      fighter.arcade.setVelocityX(Math.sign(delta) * speed);
    } else {
      fighter.arcade.setVelocityX(0);
    }
  }

  private triggerKO(winner: Fighter, loser: Fighter, beat: ArenaBeat): void {
    if (this.state === "ko") return;
    this.state = "ko";
    this.physics.world.resume();
    this.timeScale = 0.22;
    this.physics.world.timeScale = 5;
    this.tweens.timeScale = 0.35;
    this.timeoutRound = false;

    winner.setVictory();
    loser.setKO();
    loser.arcade.setVelocityX((loser.side === "player" ? -1 : 1) * 460);
    loser.arcade.setVelocityY(-390);

    this.cameras.main.shake(430, 0.014);
    this.cameras.main.flash(220, 255, 214, 10);
    this.cameras.main.zoomTo(1.09, 900, "Sine.easeInOut");
    this.showKO(winner, loser, this.plan?.fatality ?? false);
    this.bridge.current.onSfx?.("ko");
    this.bridge.current.onSfx?.("crowd");
    this.elementBurst(loser.body.x, GROUND - 120, winner.data, true);
    this.koEndsAt = this.game.loop.time + 2900;
    this.roundEndEmitted = false;
    void beat;
  }

  private triggerTimeout(): void {
    if (this.state !== "fighting") return;
    this.state = "ko";
    this.timeScale = 0.3;
    this.physics.world.timeScale = 4;
    this.tweens.timeScale = 0.4;
    this.timeoutRound = true;
    this.cameras.main.shake(260, 0.008);
    this.cameras.main.zoomTo(1.05, 700, "Sine.easeInOut");

    const winner = this.player.health >= this.ai.health ? this.player : this.ai;
    const loser = winner === this.player ? this.ai : this.player;
    winner.setVictory();
    loser.setHurt(this.fightElapsed, 1200);
    this.showBanner("TIME", `${winner.data.name.toUpperCase()} WINS ON HEALTH`);
    this.bridge.current.onSfx?.("crowd");
    this.koEndsAt = this.game.loop.time + 2400;
    this.roundEndEmitted = false;
  }

  private emitRoundEnd(): void {
    const plan = this.plan;
    if (!plan || this.roundEndEmitted) return;
    this.roundEndEmitted = true;

    const result: ArenaRoundEnd = {
      winner: this.timeoutRound
        ? this.player.health >= this.ai.health
          ? "player"
          : "ai"
        : plan.winner,
      playerHealth: this.timeoutRound
        ? Math.max(0, Math.round(this.player.health))
        : plan.playerFinalHealth,
      aiHealth: this.timeoutRound
        ? Math.max(0, Math.round(this.ai.health))
        : plan.aiFinalHealth,
      ko: !this.timeoutRound,
      timeout: this.timeoutRound,
      maxCombo: plan.maxCombo,
      duration: Math.round(this.fightElapsed),
    };
    this.bridge.current.onRoundEnd?.(result);
  }

  private showKO(winner: Fighter, loser: Fighter, fatality: boolean): void {
    const overlay = this.add
      .rectangle(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, ARENA_WIDTH, ARENA_HEIGHT, 0x000000, 0.34)
      .setDepth(35);
    const ko = this.add
      .text(ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 24, "K.O.", {
        fontFamily: "Arial Black, Impact, sans-serif",
        fontSize: "150px",
        fontStyle: "bold",
        color: "#FFD60A",
        stroke: "#05060b",
        strokeThickness: 18,
      })
      .setOrigin(0.5)
      .setDepth(40)
      .setScale(2.8)
      .setAlpha(0);

    const subtitle = this.add
      .text(
        ARENA_WIDTH / 2,
        ARENA_HEIGHT / 2 + 88,
        fatality
          ? "FATALITY"
          : `${winner.data.name.toUpperCase()} WINS`,
        {
          fontFamily: "Arial Black, Impact, sans-serif",
          fontSize: fatality ? "34px" : "22px",
          fontStyle: "bold",
          color: fatality ? "#EF4444" : "#FFFFFF",
          stroke: "#05060b",
          strokeThickness: 6,
        },
      )
      .setOrigin(0.5)
      .setDepth(40)
      .setAlpha(0);

    this.koGroup.add(overlay);
    this.koGroup.add(ko);
    this.koGroup.add(subtitle);

    this.tweens.add({
      targets: ko,
      alpha: 1,
      scale: 1,
      duration: 430,
      ease: "Back.easeOut",
    });
    this.tweens.add({
      targets: subtitle,
      alpha: 1,
      y: ARENA_HEIGHT / 2 + 72,
      duration: 320,
      delay: 380,
      ease: "Cubic.easeOut",
    });

    const koLabel = this.add
      .text(
        loser.body.x,
        GROUND - 250,
        fatality ? "FINISH HIM" : "KNOCKED OUT",
        {
          fontFamily: "monospace",
          fontSize: "14px",
          fontStyle: "bold",
          color: fatality ? "#EF4444" : "#93C5FD",
          stroke: "#05060b",
          strokeThickness: 4,
        },
      )
      .setOrigin(0.5)
      .setDepth(40)
      .setAlpha(0.8);
    this.koGroup.add(koLabel);
  }

  private showBanner(title: string, subtitle: string): void {
    const overlay = this.add
      .rectangle(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, ARENA_WIDTH, ARENA_HEIGHT, 0x000000, 0.32)
      .setDepth(35);
    const text = this.add
      .text(ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 20, title, {
        fontFamily: "Arial Black, Impact, sans-serif",
        fontSize: "120px",
        fontStyle: "bold",
        color: "#FFD60A",
        stroke: "#05060b",
        strokeThickness: 16,
      })
      .setOrigin(0.5)
      .setDepth(40)
      .setScale(1.8)
      .setAlpha(0);
    const sub = this.add
      .text(ARENA_WIDTH / 2, ARENA_HEIGHT / 2 + 76, subtitle, {
        fontFamily: "monospace",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#FFFFFF",
        stroke: "#05060b",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(40)
      .setAlpha(0);
    this.koGroup.add(overlay);
    this.koGroup.add(text);
    this.koGroup.add(sub);
    this.tweens.add({ targets: text, alpha: 1, scale: 1, duration: 360, ease: "Back.easeOut" });
    this.tweens.add({ targets: sub, alpha: 1, duration: 260, delay: 300 });
  }

  private spark(x: number, y: number, color: number, count: number, special: boolean): void {
    for (let index = 0; index < count; index += 1) {
      const size = Phaser.Math.Between(2, special ? 7 : 4);
      const dot = this.add
        .circle(x, y, size, color, 1)
        .setDepth(20)
        .setBlendMode(Phaser.BlendModes.ADD);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const distance = Phaser.Math.Between(50, special ? 220 : 130);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance - 30,
        alpha: 0,
        scale: 0.15,
        duration: Phaser.Math.Between(240, special ? 680 : 480),
        ease: "Cubic.easeOut",
        onComplete: () => dot.destroy(),
      });
    }

    const ring = this.add.circle(x, y, 14).setStrokeStyle(3, color, 0.9).setDepth(19);
    this.tweens.add({
      targets: ring,
      scale: special ? 8 : 5,
      alpha: 0,
      duration: special ? 520 : 340,
      ease: "Cubic.easeOut",
      onComplete: () => ring.destroy(),
    });
  }

  private elementCharge(fighter: Fighter): void {
    const color = hex(fighter.data.accent);
    const ring = this.add.circle(fighter.body.x, GROUND - 92, 34).setStrokeStyle(3, color, 0.9).setDepth(18);
    this.tweens.add({
      targets: ring,
      scale: 2.4,
      alpha: 0,
      duration: 420,
      ease: "Cubic.easeOut",
      onComplete: () => ring.destroy(),
    });
  }

  private elementBurst(x: number, y: number, fighter: ArenaFighter, special: boolean): void {
    const color = hex(fighter.accent);
    if (fighter.element === "lightning") {
      const bolt = this.add.graphics().setDepth(21);
      bolt.lineStyle(4, color, 1);
      bolt.beginPath();
      bolt.moveTo(x - 130, y - 70);
      let cursorX = x - 130;
      let cursorY = y - 70;
      for (let index = 0; index < 6; index += 1) {
        cursorX += 30;
        cursorY += Phaser.Math.Between(-34, 34);
        bolt.lineTo(cursorX, cursorY);
      }
      bolt.strokePath();
      this.tweens.add({ targets: bolt, alpha: 0, duration: 220, onComplete: () => bolt.destroy() });
    }

    if (fighter.element === "fire" || fighter.element === "cosmic" || special) {
      for (let index = 0; index < (special ? 24 : 10); index += 1) {
        const ember = this.add
          .circle(x + Phaser.Math.Between(-40, 40), y + Phaser.Math.Between(-30, 30), Phaser.Math.Between(2, 5), color, 0.9)
          .setDepth(19)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
          targets: ember,
          y: ember.y - Phaser.Math.Between(50, 140),
          x: ember.x + Phaser.Math.Between(-40, 40),
          alpha: 0,
          duration: Phaser.Math.Between(350, 800),
          ease: "Cubic.easeOut",
          onComplete: () => ember.destroy(),
        });
      }
    }

    if (fighter.element === "ice" || fighter.element === "steel") {
      for (let index = 0; index < (special ? 18 : 8); index += 1) {
        const shard = this.add
          .rectangle(
            x + Phaser.Math.Between(-30, 30),
            y + Phaser.Math.Between(-20, 20),
            Phaser.Math.Between(3, 6),
            Phaser.Math.Between(10, 20),
            color,
            0.9,
          )
          .setDepth(19)
          .setAngle(Phaser.Math.Between(0, 180));
        this.tweens.add({
          targets: shard,
          x: shard.x + Phaser.Math.Between(-100, 100),
          y: shard.y + Phaser.Math.Between(-100, 80),
          alpha: 0,
          angle: shard.angle + Phaser.Math.Between(-120, 120),
          duration: Phaser.Math.Between(300, 650),
          ease: "Cubic.easeOut",
          onComplete: () => shard.destroy(),
        });
      }
    }
  }

  private damageText(
    x: number,
    y: number,
    text: string,
    color: string,
    size = 30,
  ): void {
    const label = this.add
      .text(x, y - 140, text, {
        fontFamily: "monospace",
        fontSize: `${size}px`,
        fontStyle: "bold",
        color,
        stroke: "#05060b",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(30);
    this.tweens.add({
      targets: label,
      y: y - 220,
      alpha: 0,
      scale: 1.2,
      duration: 760,
      ease: "Cubic.easeOut",
      onComplete: () => label.destroy(),
    });
  }

  private popup(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y - 110, text, {
        fontFamily: "monospace",
        fontSize: "18px",
        fontStyle: "bold",
        color,
        stroke: "#05060b",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(30)
      .setScale(0.6)
      .setAlpha(0);
    this.tweens.add({
      targets: label,
      alpha: 1,
      scale: 1,
      y: y - 150,
      duration: 260,
      ease: "Back.easeOut",
      onComplete: () => {
        this.tweens.add({
          targets: label,
          alpha: 0,
          duration: 260,
          delay: 220,
          onComplete: () => label.destroy(),
        });
      },
    });
  }

  private comboText(attacker: Fighter, combo: number): void {
    const color = attacker.data.accent;
    const label = this.add
      .text(attacker.body.x, GROUND - 250, `${combo} HIT COMBO`, {
        fontFamily: "Arial Black, Impact, sans-serif",
        fontSize: "26px",
        fontStyle: "bold",
        color,
        stroke: "#05060b",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(31)
      .setScale(0.5)
      .setAlpha(0);
    this.tweens.add({
      targets: label,
      alpha: 1,
      scale: 1.08,
      duration: 180,
      ease: "Back.easeOut",
      onComplete: () => {
        this.tweens.add({
          targets: label,
          alpha: 0,
          y: label.y - 34,
          duration: 380,
          delay: 220,
          onComplete: () => label.destroy(),
        });
      },
    });
  }
}

export function createStickFightGame(
  parent: HTMLElement,
  bridge: PhaserBridgeRef,
  player: ArenaFighter,
  ai: ArenaFighter,
): { game: Phaser.Game; scene: StickFightScene } {
  const scene = new StickFightScene(bridge, player, ai);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    backgroundColor: "#05060b",
    banner: false,
    audio: { noAudio: true },
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 1550 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: "high-performance",
    },
    scene: [scene],
  });
  return { game, scene };
}
