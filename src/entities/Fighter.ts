import Phaser from "phaser";
import type {
  CharacterDef,
  FighterState,
  FrameData,
  BufferedInput,
  InputCommand,
} from "../config/types";
import {
  FLOOR_Y,
  GRAVITY,
  STAGE_LEFT,
  STAGE_RIGHT,
  INPUT_BUFFER_FRAMES,
} from "../config/constants";

export class Fighter {
  scene: Phaser.Scene;
  def: CharacterDef;
  playerIndex: 0 | 1;
  x: number;
  y: number;
  velX = 0;
  velY = 0;
  facingRight: boolean;
  state: FighterState = "idle";
  stateFrame = 0;
  health: number;
  maxHealth: number;
  comboCount = 0;
  comboDamageScale = 1;
  hitThisAttack = false;
  grounded = true;
  inputBuffer: BufferedInput[] = [];
  motionBuffer: { dir: InputCommand; frame: number }[] = [];
  gameFrame = 0;
  opponent!: Fighter;
  sprite!: Phaser.GameObjects.Rectangle;
  hurtboxDebug?: Phaser.GameObjects.Rectangle;
  hitboxDebug?: Phaser.GameObjects.Rectangle;
  blockStunRemaining = 0;
  hitStunRemaining = 0;
  knockdownTimer = 0;
  hasHitDuringActive = false;

  // Projectile tracking
  projectile: {
    x: number;
    y: number;
    velX: number;
    active: boolean;
    sprite?: Phaser.GameObjects.Ellipse;
  } | null = null;

  constructor(
    scene: Phaser.Scene,
    def: CharacterDef,
    playerIndex: 0 | 1,
    startX: number
  ) {
    this.scene = scene;
    this.def = def;
    this.playerIndex = playerIndex;
    this.x = startX;
    this.y = FLOOR_Y;
    this.facingRight = playerIndex === 0;
    this.health = def.health;
    this.maxHealth = def.health;

    this.sprite = scene.add.rectangle(
      this.x,
      this.y - def.height / 2,
      def.width,
      def.height,
      def.color
    );
    this.sprite.setOrigin(0.5, 0.5);
  }

  setOpponent(opp: Fighter): void {
    this.opponent = opp;
  }

  reset(startX: number): void {
    this.x = startX;
    this.y = FLOOR_Y;
    this.velX = 0;
    this.velY = 0;
    this.health = this.def.health;
    this.state = "idle";
    this.stateFrame = 0;
    this.comboCount = 0;
    this.comboDamageScale = 1;
    this.hitThisAttack = false;
    this.grounded = true;
    this.inputBuffer = [];
    this.motionBuffer = [];
    this.blockStunRemaining = 0;
    this.hitStunRemaining = 0;
    this.knockdownTimer = 0;
    this.hasHitDuringActive = false;
    this.destroyProjectile();
  }

  get isAttacking(): boolean {
    return (
      this.state === "light_punch" ||
      this.state === "heavy_punch" ||
      this.state === "light_kick" ||
      this.state === "heavy_kick" ||
      this.state === "crouch_punch" ||
      this.state === "crouch_kick" ||
      this.state === "jump_punch" ||
      this.state === "jump_kick" ||
      this.state === "special1" ||
      this.state === "special2" ||
      this.state === "throw_startup" ||
      this.state === "throw_hit"
    );
  }

  get isInHitlag(): boolean {
    return this.state === "hitstun" || this.state === "blockstun";
  }

  get isActionable(): boolean {
    return (
      this.state === "idle" ||
      this.state === "walk_forward" ||
      this.state === "walk_back" ||
      this.state === "crouch"
    );
  }

  get isCrouching(): boolean {
    return (
      this.state === "crouch" ||
      this.state === "crouch_punch" ||
      this.state === "crouch_kick"
    );
  }

  get isAirborne(): boolean {
    return !this.grounded;
  }

  get currentMoveData(): FrameData | undefined {
    return this.def.moves[this.state];
  }

  get totalFrames(): number {
    const fd = this.currentMoveData;
    if (!fd) return 0;
    return fd.startup + fd.active + fd.recovery;
  }

  get isInActiveFrames(): boolean {
    const fd = this.currentMoveData;
    if (!fd) return false;
    return (
      this.stateFrame >= fd.startup &&
      this.stateFrame < fd.startup + fd.active
    );
  }

  get isInRecovery(): boolean {
    const fd = this.currentMoveData;
    if (!fd) return false;
    return this.stateFrame >= fd.startup + fd.active;
  }

  getHitboxWorld(): { x: number; y: number; w: number; h: number } | null {
    const fd = this.currentMoveData;
    if (!fd || !this.isInActiveFrames) return null;
    const hb = fd.hitbox;
    const dir = this.facingRight ? 1 : -1;
    return {
      x: this.x + hb.offsetX * dir - (this.facingRight ? 0 : hb.width),
      y: this.y + hb.offsetY,
      w: hb.width,
      h: hb.height,
    };
  }

  getHurtboxWorld(): { x: number; y: number; w: number; h: number } {
    const hb = this.isCrouching
      ? this.def.hurtboxCrouching
      : this.def.hurtboxStanding;
    return {
      x: this.x + hb.offsetX,
      y: this.y + hb.offsetY,
      w: hb.width,
      h: hb.height,
    };
  }

  bufferInput(command: string): void {
    this.inputBuffer.push({ command, frame: this.gameFrame });
  }

  bufferMotion(dir: InputCommand): void {
    this.motionBuffer.push({ dir, frame: this.gameFrame });
    if (this.motionBuffer.length > 20) {
      this.motionBuffer.shift();
    }
  }

  consumeBuffer(command: string): boolean {
    const cutoff = this.gameFrame - INPUT_BUFFER_FRAMES;
    const idx = this.inputBuffer.findIndex(
      (b) => b.command === command && b.frame >= cutoff
    );
    if (idx >= 0) {
      this.inputBuffer.splice(idx, 1);
      return true;
    }
    return false;
  }

  checkMotionInput(sequence: InputCommand[]): boolean {
    const cutoff = this.gameFrame - 20;
    const recent = this.motionBuffer.filter((m) => m.frame >= cutoff);
    let seqIdx = 0;
    for (const m of recent) {
      const needed = sequence[seqIdx];
      const flipped = this.facingRight ? needed : flipDir(needed);
      if (m.dir === flipped) {
        seqIdx++;
        if (seqIdx >= sequence.length) return true;
      }
    }
    return false;
  }

  trySpecialMove(): FighterState | null {
    for (const sp of this.def.specialInputs) {
      const buttonNeeded = sp.sequence[sp.sequence.length - 1];
      const motionPart = sp.sequence.slice(0, -1);
      if (this.consumeBuffer(buttonNeeded)) {
        if (this.checkMotionInput(motionPart as InputCommand[])) {
          return sp.name;
        }
        this.inputBuffer.push({ command: buttonNeeded, frame: this.gameFrame });
      }
    }
    return null;
  }

  enterState(newState: FighterState): void {
    this.state = newState;
    this.stateFrame = 0;
    this.hasHitDuringActive = false;

    if (newState === "special1" && this.def.name === "ryu") {
      this.fireProjectile();
    }
    if (newState === "special1" && this.def.name === "ken") {
      this.fireProjectile();
    }
  }

  fireProjectile(): void {
    this.destroyProjectile();
    const dir = this.facingRight ? 1 : -1;
    const px = this.x + 30 * dir;
    const py = this.y - this.def.height / 2;
    const spr = this.scene.add.ellipse(px, py, 16, 12, this.def.accentColor);
    this.projectile = {
      x: px,
      y: py,
      velX: 220 * dir,
      active: true,
      sprite: spr,
    };
  }

  destroyProjectile(): void {
    if (this.projectile?.sprite) {
      this.projectile.sprite.destroy();
    }
    this.projectile = null;
  }

  updateProjectile(dt: number): void {
    if (!this.projectile || !this.projectile.active) return;
    this.projectile.x += this.projectile.velX * dt;
    if (this.projectile.sprite) {
      this.projectile.sprite.setPosition(this.projectile.x, this.projectile.y);
    }
    if (this.projectile.x < STAGE_LEFT - 30 || this.projectile.x > STAGE_RIGHT + 30) {
      this.destroyProjectile();
      return;
    }
    const oppHurt = this.opponent.getHurtboxWorld();
    if (
      this.projectile.x > oppHurt.x &&
      this.projectile.x < oppHurt.x + oppHurt.w &&
      this.projectile.y > oppHurt.y &&
      this.projectile.y < oppHurt.y + oppHurt.h
    ) {
      const fd = this.def.moves.special1;
      if (fd) {
        const isBlocking = this.opponent.isBlocking(this.x);
        if (isBlocking) {
          this.opponent.applyBlockstun(fd);
        } else {
          this.opponent.applyHitstun(fd, this.facingRight, this.comboCount);
        }
      }
      this.destroyProjectile();
    }
  }

  isBlocking(_attackerX: number): boolean {
    if (this.isAirborne) return false;
    if (this.isAttacking) return false;
    if (this.state === "hitstun" || this.state === "knockdown") return false;
    const holdingBack = this.facingRight
      ? this.velX < -1
      : this.velX > 1;
    const crouchBlocking = this.isCrouching;
    return holdingBack || crouchBlocking;
  }

  applyHitstun(fd: FrameData, fromRight: boolean, _attackerCombo: number): void {
    if (fd.knockdown) {
      this.enterState("knockdown");
      this.knockdownTimer = 40;
      this.velX = fromRight ? 80 : -80;
      this.velY = -150;
      this.grounded = false;
    } else {
      this.enterState("hitstun");
      this.hitStunRemaining = fd.hitstun;
      const dir = fromRight ? 1 : -1;
      this.velX = fd.pushback * dir;
    }
    const dmg = Math.floor(fd.damage * this.opponent.comboDamageScale);
    this.health = Math.max(0, this.health - dmg);
    this.opponent.comboCount++;
    this.opponent.comboDamageScale = Math.max(0.2, 1 - this.opponent.comboCount * 0.1);

    if (fd.juggle && fd.launchVelY) {
      this.velY = fd.launchVelY;
      this.grounded = false;
    }
  }

  applyBlockstun(fd: FrameData): void {
    this.enterState("blockstun");
    this.blockStunRemaining = fd.blockstun;
    const dir = this.facingRight ? -1 : 1;
    this.velX = fd.blockPushback * dir;
    const chip = fd.chipDamage;
    this.health = Math.max(1, this.health - chip);
  }

  update(dt: number): void {
    this.gameFrame++;
    this.stateFrame++;

    this.inputBuffer = this.inputBuffer.filter(
      (b) => this.gameFrame - b.frame <= INPUT_BUFFER_FRAMES * 2
    );

    this.updateFacing();
    this.updateProjectile(dt);

    switch (this.state) {
      case "idle":
      case "walk_forward":
      case "walk_back":
      case "crouch":
        break;
      case "jump":
      case "jump_forward":
      case "jump_back":
        this.updateAirborne(dt);
        break;
      case "light_punch":
      case "heavy_punch":
      case "light_kick":
      case "heavy_kick":
      case "crouch_punch":
      case "crouch_kick":
      case "special1":
      case "special2":
      case "throw_startup":
        this.updateAttack();
        break;
      case "jump_punch":
      case "jump_kick":
        this.updateAirborne(dt);
        this.updateAttack();
        break;
      case "throw_hit":
        if (this.stateFrame >= 30) this.enterState("idle");
        break;
      case "hitstun":
        this.hitStunRemaining--;
        if (this.hitStunRemaining <= 0) {
          this.enterState("idle");
          this.opponent.comboCount = 0;
          this.opponent.comboDamageScale = 1;
        }
        break;
      case "blockstun":
        this.blockStunRemaining--;
        if (this.blockStunRemaining <= 0) this.enterState("idle");
        break;
      case "knockdown":
        this.knockdownTimer--;
        this.updateAirborne(dt);
        if (this.grounded && this.knockdownTimer <= 0) {
          this.enterState("getup");
        }
        break;
      case "getup":
        if (this.stateFrame >= 20) {
          this.enterState("idle");
          this.opponent.comboCount = 0;
          this.opponent.comboDamageScale = 1;
        }
        break;
      case "thrown":
        if (this.stateFrame >= 30) this.enterState("getup");
        break;
      case "victory":
      case "defeat":
        break;
    }

    this.applyVelocity(dt);
    this.clampPosition();
    this.updateVisuals();
  }

  private updateFacing(): void {
    if (this.isAttacking || this.isInHitlag || this.state === "knockdown") return;
    this.facingRight = this.x < this.opponent.x;
  }

  private updateAirborne(dt: number): void {
    if (!this.grounded) {
      this.velY += GRAVITY * dt;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.velY = 0;
        this.grounded = true;
        if (
          this.state === "jump" ||
          this.state === "jump_forward" ||
          this.state === "jump_back" ||
          this.state === "jump_punch" ||
          this.state === "jump_kick"
        ) {
          this.enterState("idle");
        }
      }
    }
  }

  private updateAttack(): void {
    const fd = this.currentMoveData;
    if (!fd) {
      this.enterState("idle");
      return;
    }
    const total = fd.startup + fd.active + fd.recovery;

    if (this.isInActiveFrames && !this.hasHitDuringActive) {
      this.checkHit();
    }

    if (this.isInRecovery && fd.cancelInto) {
      for (const cancel of fd.cancelInto) {
        const button = cancelToButton(cancel);
        if (button && this.consumeBuffer(button)) {
          this.enterState(cancel);
          return;
        }
      }
    }

    if (this.stateFrame >= total) {
      if (this.isAirborne) return;
      this.enterState("idle");
    }
  }

  private checkHit(): void {
    const hitbox = this.getHitboxWorld();
    if (!hitbox) return;

    if (this.state === "throw_startup") {
      this.checkThrow(hitbox);
      return;
    }

    const oppHurt = this.opponent.getHurtboxWorld();
    if (boxOverlap(hitbox, oppHurt)) {
      this.hasHitDuringActive = true;
      const fd = this.currentMoveData!;
      const isBlocking = this.opponent.isBlocking(this.x);
      if (isBlocking) {
        this.opponent.applyBlockstun(fd);
      } else {
        this.opponent.applyHitstun(fd, this.facingRight, this.comboCount);
      }
    }
  }

  private checkThrow(hitbox: { x: number; y: number; w: number; h: number }): void {
    const oppHurt = this.opponent.getHurtboxWorld();
    if (
      boxOverlap(hitbox, oppHurt) &&
      !this.opponent.isAirborne &&
      !this.opponent.isAttacking
    ) {
      this.hasHitDuringActive = true;
      this.enterState("throw_hit");
      this.opponent.enterState("thrown");
      const throwFd = this.def.moves.throw_hit;
      if (throwFd) {
        const dmg = throwFd.damage;
        this.opponent.health = Math.max(0, this.opponent.health - dmg);
        const dir = this.facingRight ? 1 : -1;
        this.opponent.velX = throwFd.pushback * dir;
        this.opponent.velY = -120;
        this.opponent.grounded = false;
      }
    }
  }

  private applyVelocity(dt: number): void {
    if (this.state === "walk_forward") {
      const dir = this.facingRight ? 1 : -1;
      this.x += this.def.walkSpeed * dir * dt;
    } else if (this.state === "walk_back") {
      const dir = this.facingRight ? -1 : 1;
      this.x += this.def.backWalkSpeed * dir * dt;
    }

    if (this.velX !== 0) {
      this.x += this.velX * dt;
      this.velX *= 0.88;
      if (Math.abs(this.velX) < 2) this.velX = 0;
    }
    if (!this.grounded) {
      this.y += this.velY * dt;
    }
  }

  private clampPosition(): void {
    this.x = Phaser.Math.Clamp(this.x, STAGE_LEFT, STAGE_RIGHT);
    if (this.y > FLOOR_Y) {
      this.y = FLOOR_Y;
      this.velY = 0;
      this.grounded = true;
    }
  }

  updateVisuals(): void {
    const drawH = this.isCrouching ? this.def.height * 0.6 : this.def.height;
    const drawW = this.def.width;
    this.sprite.setPosition(this.x, this.y - drawH / 2);
    this.sprite.setSize(drawW, drawH);

    let color = this.def.color;
    if (this.state === "hitstun" || this.state === "thrown") {
      color = 0xffffff;
    } else if (this.state === "blockstun") {
      color = 0x88bbff;
    } else if (this.state === "knockdown" || this.state === "getup") {
      color = Phaser.Display.Color.ValueToColor(this.def.color)
        .darken(30)
        .color;
    } else if (this.isAttacking && this.isInActiveFrames) {
      color = this.def.accentColor;
    }
    this.sprite.setFillStyle(color);

    if (!this.facingRight) {
      this.sprite.setScale(-1, 1);
    } else {
      this.sprite.setScale(1, 1);
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.destroyProjectile();
  }
}

function flipDir(dir: InputCommand): InputCommand {
  switch (dir) {
    case "forward": return "back";
    case "back": return "forward";
    case "down_forward": return "down_back";
    case "down_back": return "down_forward";
    default: return dir;
  }
}

function cancelToButton(state: FighterState): string | null {
  switch (state) {
    case "light_punch": return "punch";
    case "heavy_punch": return "punch";
    case "light_kick": return "kick";
    case "heavy_kick": return "kick";
    case "special1": return "punch";
    case "special2": return "kick";
    default: return null;
  }
}

function boxOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}
