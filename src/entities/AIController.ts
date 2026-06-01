import type { Fighter } from "./Fighter";
import type { FighterState, InputCommand } from "../config/types";

type AIDifficulty = "easy" | "medium" | "hard";

export class AIController {
  fighter: Fighter;
  difficulty: AIDifficulty;
  decisionTimer = 0;
  decisionInterval = 10;
  currentPlan: AIAction = "idle";
  reactionDelay = 0;
  blockChance: number;
  aggroChance: number;
  specialChance: number;
  throwChance: number;
  antiAirChance: number;

  constructor(fighter: Fighter, difficulty: AIDifficulty = "medium") {
    this.fighter = fighter;
    this.difficulty = difficulty;

    switch (difficulty) {
      case "easy":
        this.blockChance = 0.2;
        this.aggroChance = 0.3;
        this.specialChance = 0.1;
        this.throwChance = 0.05;
        this.antiAirChance = 0.1;
        this.decisionInterval = 18;
        this.reactionDelay = 8;
        break;
      case "hard":
        this.blockChance = 0.7;
        this.aggroChance = 0.55;
        this.specialChance = 0.35;
        this.throwChance = 0.2;
        this.antiAirChance = 0.7;
        this.decisionInterval = 6;
        this.reactionDelay = 2;
        break;
      default:
        this.blockChance = 0.45;
        this.aggroChance = 0.4;
        this.specialChance = 0.2;
        this.throwChance = 0.1;
        this.antiAirChance = 0.35;
        this.decisionInterval = 12;
        this.reactionDelay = 5;
    }
  }

  update(): void {
    this.decisionTimer++;
    if (this.decisionTimer < this.decisionInterval) return;
    this.decisionTimer = 0;

    const opp = this.fighter.opponent;
    const dist = Math.abs(this.fighter.x - opp.x);
    const isFarAway = dist > 160;
    const isMidRange = dist > 80 && dist <= 160;
    const isCloseRange = dist <= 80;

    if (opp.isAttacking && opp.isInActiveFrames) {
      if (Math.random() < this.blockChance) {
        this.currentPlan = "block";
        this.executePlan();
        return;
      }
    }

    if (opp.isAirborne && isCloseRange && Math.random() < this.antiAirChance) {
      this.currentPlan = "anti_air";
      this.executePlan();
      return;
    }

    if (
      this.fighter.state === "hitstun" ||
      this.fighter.state === "blockstun" ||
      this.fighter.state === "knockdown" ||
      this.fighter.state === "getup" ||
      this.fighter.state === "thrown"
    ) {
      return;
    }

    if (isFarAway) {
      if (Math.random() < this.specialChance) {
        this.currentPlan = "fireball";
      } else {
        this.currentPlan = "approach";
      }
    } else if (isMidRange) {
      const roll = Math.random();
      if (roll < this.aggroChance * 0.5) {
        this.currentPlan = "poke";
      } else if (roll < this.aggroChance) {
        this.currentPlan = "approach";
      } else if (roll < this.aggroChance + this.specialChance) {
        this.currentPlan = "fireball";
      } else {
        this.currentPlan = "idle";
      }
    } else {
      const roll = Math.random();
      if (roll < this.throwChance) {
        this.currentPlan = "throw";
      } else if (roll < this.throwChance + this.aggroChance * 0.3) {
        this.currentPlan = "combo";
      } else if (roll < this.throwChance + this.aggroChance * 0.7) {
        this.currentPlan = "poke";
      } else if (roll < this.throwChance + this.aggroChance * 0.7 + this.specialChance) {
        this.currentPlan = "dp";
      } else {
        this.currentPlan = "block";
      }
    }

    this.executePlan();
  }

  private executePlan(): void {
    const f = this.fighter;
    if (!f.isActionable && this.currentPlan !== "block") return;

    switch (this.currentPlan) {
      case "approach":
        this.doWalkForward();
        break;
      case "block":
        this.doBlock();
        break;
      case "poke":
        this.doPoke();
        break;
      case "combo":
        this.doCombo();
        break;
      case "fireball":
        this.doSpecialMotion("special1", "punch");
        break;
      case "dp":
        this.doSpecialMotion("special2", "kick");
        break;
      case "throw":
        this.doThrow();
        break;
      case "anti_air":
        this.doAntiAir();
        break;
      case "idle":
        break;
    }
  }

  private doWalkForward(): void {
    const f = this.fighter;
    if (f.isActionable) {
      f.enterState("walk_forward");
    }
  }

  private doBlock(): void {
    const f = this.fighter;
    if (f.isActionable || f.state === "walk_back") {
      f.enterState("walk_back");
      f.velX = f.facingRight ? -20 : 20;
    }
  }

  private doPoke(): void {
    const f = this.fighter;
    if (!f.isActionable) return;
    const dist = Math.abs(f.x - f.opponent.x);
    if (dist < 60) {
      const attacks: FighterState[] = ["light_punch", "light_kick", "crouch_punch"];
      f.enterState(attacks[Math.floor(Math.random() * attacks.length)]);
    } else {
      const attacks: FighterState[] = ["heavy_punch", "heavy_kick"];
      f.enterState(attacks[Math.floor(Math.random() * attacks.length)]);
    }
  }

  private doCombo(): void {
    const f = this.fighter;
    if (!f.isActionable) return;
    f.enterState("light_punch");
    f.bufferInput("punch");
    setTimeout(() => {
      f.bufferInput("kick");
    }, 150);
  }

  private doSpecialMotion(_special: FighterState, button: string): void {
    const f = this.fighter;
    if (!f.isActionable) return;
    const dirs: InputCommand[] = ["down", "down_forward", "forward"];
    for (const d of dirs) {
      f.bufferMotion(f.facingRight ? d : flipDirForAI(d));
    }
    f.bufferInput(button);
    const sp = f.trySpecialMove();
    if (sp) {
      f.enterState(sp);
    } else {
      f.enterState("heavy_punch");
    }
  }

  private doThrow(): void {
    const f = this.fighter;
    if (!f.isActionable) return;
    f.enterState("throw_startup");
  }

  private doAntiAir(): void {
    const f = this.fighter;
    if (!f.isActionable) return;
    this.doSpecialMotion("special2", "kick");
  }
}

type AIAction =
  | "idle"
  | "approach"
  | "block"
  | "poke"
  | "combo"
  | "fireball"
  | "dp"
  | "throw"
  | "anti_air";

function flipDirForAI(dir: InputCommand): InputCommand {
  switch (dir) {
    case "forward": return "back";
    case "back": return "forward";
    case "down_forward": return "down_back";
    case "down_back": return "down_forward";
    default: return dir;
  }
}
