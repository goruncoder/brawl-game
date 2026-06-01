import Phaser from "phaser";
import { Fighter } from "../entities/Fighter";
import { AIController } from "../entities/AIController";
import { HUD } from "../systems/HUD";
import { TouchControls } from "../systems/TouchControls";
import { StageRenderer } from "../systems/StageRenderer";
import { FXManager } from "../systems/FXManager";
import type { CharacterDef, FighterState, InputCommand } from "../config/types";
import {
  GAME_WIDTH,
  FLOOR_Y,
  ROUNDS_TO_WIN,
  STAGE_LEFT,
  STAGE_RIGHT,
} from "../config/constants";

interface GameSceneData {
  p1Char: CharacterDef;
  p2Char: CharacterDef;
  vsAI: boolean;
  aiDifficulty?: "easy" | "medium" | "hard";
}

type MatchPhase = "intro" | "fight" | "ko" | "match_end";

export class GameScene extends Phaser.Scene {
  private p1!: Fighter;
  private p2!: Fighter;
  private ai: AIController | null = null;
  private hud!: HUD;
  private touch!: TouchControls;
  private stage!: StageRenderer;
  private fx!: FXManager;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private attackKeys!: Record<string, Phaser.Input.Keyboard.Key>;

  private phase: MatchPhase = "intro";
  private p1RoundWins = 0;
  private p2RoundWins = 0;
  private currentRound = 1;
  private vsAI = true;

  private prevP1State: FighterState = "idle";
  private prevP2State: FighterState = "idle";

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: GameSceneData): void {
    this.p1 = new Fighter(this, data.p1Char, 0, GAME_WIDTH * 0.3);
    this.p2 = new Fighter(this, data.p2Char, 1, GAME_WIDTH * 0.7);
    this.p1.setOpponent(this.p2);
    this.p2.setOpponent(this.p1);
    this.vsAI = data.vsAI !== false;
    if (this.vsAI) {
      this.ai = new AIController(this.p2, data.aiDifficulty ?? "medium");
    }
    this.p1RoundWins = 0;
    this.p2RoundWins = 0;
    this.currentRound = 1;
  }

  create(): void {
    this.stage = new StageRenderer(this);
    this.stage.create();

    this.hud = new HUD(this);
    this.hud.create(this.p1, this.p2);

    this.touch = new TouchControls(this);
    this.touch.create();

    this.fx = new FXManager(this);

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey("W"),
        A: this.input.keyboard.addKey("A"),
        S: this.input.keyboard.addKey("S"),
        D: this.input.keyboard.addKey("D"),
      };
      this.attackKeys = {
        J: this.input.keyboard.addKey("J"),
        K: this.input.keyboard.addKey("K"),
        U: this.input.keyboard.addKey("U"),
        I: this.input.keyboard.addKey("I"),
      };
    }

    this.startRound();
  }

  private startRound(): void {
    this.phase = "intro";
    this.p1.reset(GAME_WIDTH * 0.3);
    this.p2.reset(GAME_WIDTH * 0.7);
    this.hud.showRound(this.currentRound);
    this.hud.setWins(this.p1RoundWins, this.p2RoundWins);
    this.hud.announce(`ROUND ${this.currentRound}`, 1500);

    this.time.delayedCall(1800, () => {
      this.hud.announce("FIGHT!", 800);
      this.time.delayedCall(400, () => {
        this.phase = "fight";
        this.hud.startTimer(() => this.onTimeout());
      });
    });
  }

  private onTimeout(): void {
    if (this.phase !== "fight") return;
    if (this.p1.health > this.p2.health) {
      this.endRound(0);
    } else if (this.p2.health > this.p1.health) {
      this.endRound(1);
    } else {
      this.endRound(0);
    }
  }

  private endRound(winner: 0 | 1): void {
    this.phase = "ko";
    this.hud.stopTimer();

    const loser = winner === 0 ? this.p2 : this.p1;
    const winnerFighter = winner === 0 ? this.p1 : this.p2;
    loser.enterState("knockdown");
    loser.knockdownTimer = 999;
    loser.velY = -200;
    loser.grounded = false;
    winnerFighter.enterState("victory");
    this.fx.knockdownFlash();

    if (winner === 0) this.p1RoundWins++;
    else this.p2RoundWins++;
    this.hud.setWins(this.p1RoundWins, this.p2RoundWins);

    this.hud.announce("K.O.!", 2000);

    this.time.delayedCall(2500, () => {
      if (
        this.p1RoundWins >= ROUNDS_TO_WIN ||
        this.p2RoundWins >= ROUNDS_TO_WIN
      ) {
        this.endMatch(winner);
      } else {
        this.currentRound++;
        this.startRound();
      }
    });
  }

  private endMatch(winner: 0 | 1): void {
    this.phase = "match_end";
    const winnerName =
      winner === 0 ? this.p1.def.displayName : this.p2.def.displayName;
    this.hud.announce(`${winnerName} WINS!`, 3000);

    this.time.delayedCall(4000, () => {
      this.p1.destroy();
      this.p2.destroy();
      this.hud.destroy();
      this.stage.destroy();
      this.scene.start("TitleScene");
    });
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.touch.update();

    if (this.phase === "fight") {
      this.handleP1Input();
      if (this.ai) {
        this.ai.update();
      } else {
        this.handleP2Input();
      }

      this.p1.update(dt);
      this.p2.update(dt);

      this.handlePush();
      this.checkHitEffects();
      this.checkKO();
    } else {
      this.p1.update(dt);
      this.p2.update(dt);
    }

    this.hud.update(this.p1, this.p2);
  }

  private handleP1Input(): void {
    const f = this.p1;
    if (!f.isActionable) {
      this.feedMotionInput(f);
      if (Phaser.Input.Keyboard.JustDown(this.attackKeys.J) || this.touch.input.punchJustPressed) {
        f.bufferInput("punch");
      }
      if (Phaser.Input.Keyboard.JustDown(this.attackKeys.K) || this.touch.input.kickJustPressed) {
        f.bufferInput("kick");
      }
      return;
    }

    const left = this.wasd.A.isDown || this.touch.input.left;
    const right = this.wasd.D.isDown || this.touch.input.right;
    const up = this.wasd.W.isDown || this.touch.input.up;
    const down = this.wasd.S.isDown || this.touch.input.down;
    const punchJust = Phaser.Input.Keyboard.JustDown(this.attackKeys.J) || this.touch.input.punchJustPressed;
    const kickJust = Phaser.Input.Keyboard.JustDown(this.attackKeys.K) || this.touch.input.kickJustPressed;

    this.feedMotionInput(f);

    if (punchJust) {
      f.bufferInput("punch");
      const sp = f.trySpecialMove();
      if (sp) {
        f.enterState(sp);
        return;
      }
    }
    if (kickJust) {
      f.bufferInput("kick");
      const sp = f.trySpecialMove();
      if (sp) {
        f.enterState(sp);
        return;
      }
    }

    if (punchJust && kickJust) {
      f.enterState("throw_startup");
      return;
    }

    if (punchJust) {
      if (down) f.enterState("crouch_punch");
      else if (!f.grounded) f.enterState("jump_punch");
      else f.enterState(f.consumeBuffer("punch") ? "heavy_punch" : "light_punch");
      return;
    }
    if (kickJust) {
      if (down) f.enterState("crouch_kick");
      else if (!f.grounded) f.enterState("jump_kick");
      else f.enterState(f.consumeBuffer("kick") ? "heavy_kick" : "light_kick");
      return;
    }

    if (up && f.grounded) {
      if (left && !f.facingRight || right && f.facingRight) {
        f.enterState("jump_forward");
      } else if (left && f.facingRight || right && !f.facingRight) {
        f.enterState("jump_back");
      } else {
        f.enterState("jump");
      }
      f.velY = f.def.jumpVelY;
      f.grounded = false;
      if (f.state === "jump_forward") f.velX = f.def.jumpVelX * (f.facingRight ? 1 : -1);
      else if (f.state === "jump_back") f.velX = f.def.jumpVelX * (f.facingRight ? -1 : 1);
      this.fx.dustPuff(f.x, FLOOR_Y);
      return;
    }

    if (down) {
      f.enterState("crouch");
    } else if (right) {
      f.enterState(f.facingRight ? "walk_forward" : "walk_back");
    } else if (left) {
      f.enterState(f.facingRight ? "walk_back" : "walk_forward");
    } else {
      f.enterState("idle");
    }
  }

  private handleP2Input(): void {
    const f = this.p2;
    if (!f.isActionable) {
      if (Phaser.Input.Keyboard.JustDown(this.attackKeys.U)) {
        f.bufferInput("punch");
      }
      if (Phaser.Input.Keyboard.JustDown(this.attackKeys.I)) {
        f.bufferInput("kick");
      }
      return;
    }

    const left = this.cursors.left.isDown;
    const right = this.cursors.right.isDown;
    const up = this.cursors.up.isDown;
    const down = this.cursors.down.isDown;
    const punchJust = Phaser.Input.Keyboard.JustDown(this.attackKeys.U);
    const kickJust = Phaser.Input.Keyboard.JustDown(this.attackKeys.I);

    this.feedMotionInputP2(f, left, right, down);

    if (punchJust) {
      f.bufferInput("punch");
      const sp = f.trySpecialMove();
      if (sp) { f.enterState(sp); return; }
    }
    if (kickJust) {
      f.bufferInput("kick");
      const sp = f.trySpecialMove();
      if (sp) { f.enterState(sp); return; }
    }

    if (punchJust && kickJust) { f.enterState("throw_startup"); return; }

    if (punchJust) {
      if (down) f.enterState("crouch_punch");
      else if (!f.grounded) f.enterState("jump_punch");
      else f.enterState("light_punch");
      return;
    }
    if (kickJust) {
      if (down) f.enterState("crouch_kick");
      else if (!f.grounded) f.enterState("jump_kick");
      else f.enterState("light_kick");
      return;
    }

    if (up && f.grounded) {
      f.enterState("jump");
      f.velY = f.def.jumpVelY;
      f.grounded = false;
      if (right && f.facingRight) { f.enterState("jump_forward"); f.velX = f.def.jumpVelX * (f.facingRight ? 1 : -1); }
      else if (left && !f.facingRight) { f.enterState("jump_forward"); f.velX = f.def.jumpVelX * (f.facingRight ? 1 : -1); }
      else if (left && f.facingRight) { f.enterState("jump_back"); f.velX = f.def.jumpVelX * (f.facingRight ? -1 : 1); }
      else if (right && !f.facingRight) { f.enterState("jump_back"); f.velX = f.def.jumpVelX * (f.facingRight ? -1 : 1); }
      this.fx.dustPuff(f.x, FLOOR_Y);
      return;
    }

    if (down) f.enterState("crouch");
    else if (right) f.enterState(f.facingRight ? "walk_forward" : "walk_back");
    else if (left) f.enterState(f.facingRight ? "walk_back" : "walk_forward");
    else f.enterState("idle");
  }

  private feedMotionInput(f: Fighter): void {
    const left = this.wasd.A.isDown || this.touch.input.left;
    const right = this.wasd.D.isDown || this.touch.input.right;
    const down = this.wasd.S.isDown || this.touch.input.down;

    let dir: InputCommand | null = null;
    if (down && (f.facingRight ? right : left)) dir = "down_forward";
    else if (down && (f.facingRight ? left : right)) dir = "down_back";
    else if (down) dir = "down";
    else if (f.facingRight ? right : left) dir = "forward";
    else if (f.facingRight ? left : right) dir = "back";

    if (dir) f.bufferMotion(dir);
  }

  private feedMotionInputP2(f: Fighter, left: boolean, right: boolean, down: boolean): void {
    let dir: InputCommand | null = null;
    if (down && (f.facingRight ? right : left)) dir = "down_forward";
    else if (down && (f.facingRight ? left : right)) dir = "down_back";
    else if (down) dir = "down";
    else if (f.facingRight ? right : left) dir = "forward";
    else if (f.facingRight ? left : right) dir = "back";

    if (dir) f.bufferMotion(dir);
  }

  private handlePush(): void {
    const overlap =
      (this.p1.def.width / 2 + this.p2.def.width / 2) -
      Math.abs(this.p1.x - this.p2.x);
    if (overlap > 0) {
      const push = overlap / 2 + 1;
      if (this.p1.x < this.p2.x) {
        this.p1.x -= push;
        this.p2.x += push;
      } else {
        this.p1.x += push;
        this.p2.x -= push;
      }
      this.p1.x = Phaser.Math.Clamp(this.p1.x, STAGE_LEFT, STAGE_RIGHT);
      this.p2.x = Phaser.Math.Clamp(this.p2.x, STAGE_LEFT, STAGE_RIGHT);
    }
  }

  private checkHitEffects(): void {
    if (this.p1.state !== this.prevP1State) {
      if (this.prevP1State !== "hitstun" && this.p1.state === "hitstun") {
        this.fx.hitSpark(
          (this.p1.x + this.p2.x) / 2,
          this.p1.y - this.p1.def.height / 2
        );
      }
      if (this.prevP1State !== "blockstun" && this.p1.state === "blockstun") {
        this.fx.blockSpark(
          (this.p1.x + this.p2.x) / 2,
          this.p1.y - this.p1.def.height / 2
        );
      }
      if (this.prevP1State !== "knockdown" && this.p1.state === "knockdown") {
        this.fx.knockdownFlash();
      }
    }
    if (this.p2.state !== this.prevP2State) {
      if (this.prevP2State !== "hitstun" && this.p2.state === "hitstun") {
        this.fx.hitSpark(
          (this.p1.x + this.p2.x) / 2,
          this.p2.y - this.p2.def.height / 2
        );
      }
      if (this.prevP2State !== "blockstun" && this.p2.state === "blockstun") {
        this.fx.blockSpark(
          (this.p1.x + this.p2.x) / 2,
          this.p2.y - this.p2.def.height / 2
        );
      }
      if (this.prevP2State !== "knockdown" && this.p2.state === "knockdown") {
        this.fx.knockdownFlash();
      }
    }
    this.prevP1State = this.p1.state;
    this.prevP2State = this.p2.state;
  }

  private checkKO(): void {
    if (this.phase !== "fight") return;
    if (this.p1.health <= 0) {
      this.endRound(1);
    } else if (this.p2.health <= 0) {
      this.endRound(0);
    }
  }
}
