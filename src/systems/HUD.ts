import Phaser from "phaser";
import type { Fighter } from "../entities/Fighter";
import { GAME_WIDTH, ROUND_TIME, ROUNDS_TO_WIN } from "../config/constants";

export class HUD {
  scene: Phaser.Scene;
  p1HealthBar!: Phaser.GameObjects.Rectangle;
  p2HealthBar!: Phaser.GameObjects.Rectangle;
  p1HealthBg!: Phaser.GameObjects.Rectangle;
  p2HealthBg!: Phaser.GameObjects.Rectangle;
  p1Name!: Phaser.GameObjects.Text;
  p2Name!: Phaser.GameObjects.Text;
  timerText!: Phaser.GameObjects.Text;
  roundText!: Phaser.GameObjects.Text;
  comboText!: Phaser.GameObjects.Text;
  p1Wins: Phaser.GameObjects.Ellipse[] = [];
  p2Wins: Phaser.GameObjects.Ellipse[] = [];
  announceText!: Phaser.GameObjects.Text;
  roundTime = ROUND_TIME;
  roundTimerEvent?: Phaser.Time.TimerEvent;

  private readonly barWidth = 180;
  private readonly barHeight = 10;
  private readonly barY = 14;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  create(p1: Fighter, p2: Fighter): void {
    const mid = GAME_WIDTH / 2;

    // Health bar backgrounds
    this.p1HealthBg = this.scene.add
      .rectangle(mid - 8, this.barY, this.barWidth, this.barHeight, 0x333333)
      .setOrigin(1, 0.5);
    this.p2HealthBg = this.scene.add
      .rectangle(mid + 8, this.barY, this.barWidth, this.barHeight, 0x333333)
      .setOrigin(0, 0.5);

    // Health bars
    this.p1HealthBar = this.scene.add
      .rectangle(mid - 8, this.barY, this.barWidth, this.barHeight, 0x2ecc71)
      .setOrigin(1, 0.5);
    this.p2HealthBar = this.scene.add
      .rectangle(mid + 8, this.barY, this.barWidth, this.barHeight, 0x2ecc71)
      .setOrigin(0, 0.5);

    // Borders
    this.scene.add
      .rectangle(mid - 8, this.barY, this.barWidth + 2, this.barHeight + 2)
      .setOrigin(1, 0.5)
      .setStrokeStyle(1, 0x888888)
      .setFillStyle();
    this.scene.add
      .rectangle(mid + 8, this.barY, this.barWidth + 2, this.barHeight + 2)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0x888888)
      .setFillStyle();

    // Names
    this.p1Name = this.scene.add
      .text(10, 4, p1.def.displayName, {
        fontSize: "9px",
        fontFamily: "monospace",
        color: "#ffffff",
      })
      .setOrigin(0, 0);
    this.p2Name = this.scene.add
      .text(GAME_WIDTH - 10, 4, p2.def.displayName, {
        fontSize: "9px",
        fontFamily: "monospace",
        color: "#ffffff",
      })
      .setOrigin(1, 0);

    // Timer
    this.timerText = this.scene.add
      .text(mid, this.barY, String(ROUND_TIME), {
        fontSize: "12px",
        fontFamily: "monospace",
        color: "#ffcc00",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0.5);

    // Round indicator
    this.roundText = this.scene.add
      .text(mid, 28, "ROUND 1", {
        fontSize: "8px",
        fontFamily: "monospace",
        color: "#aaaaaa",
      })
      .setOrigin(0.5, 0);

    // Win dots
    for (let i = 0; i < ROUNDS_TO_WIN; i++) {
      const dot1 = this.scene.add
        .ellipse(mid - 20 - i * 12, 28, 6, 6, 0x444444)
        .setStrokeStyle(1, 0x666666);
      this.p1Wins.push(dot1);
      const dot2 = this.scene.add
        .ellipse(mid + 20 + i * 12, 28, 6, 6, 0x444444)
        .setStrokeStyle(1, 0x666666);
      this.p2Wins.push(dot2);
    }

    // Combo counter
    this.comboText = this.scene.add
      .text(mid, 50, "", {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#ff6600",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);

    // Announce text
    this.announceText = this.scene.add
      .text(mid, 110, "", {
        fontSize: "18px",
        fontFamily: "monospace",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setAlpha(0);
  }

  startTimer(onTimeout: () => void): void {
    this.roundTime = ROUND_TIME;
    this.roundTimerEvent = this.scene.time.addEvent({
      delay: 1000,
      callback: () => {
        this.roundTime--;
        if (this.roundTime <= 0) {
          this.roundTime = 0;
          onTimeout();
        }
      },
      loop: true,
    });
  }

  stopTimer(): void {
    this.roundTimerEvent?.destroy();
  }

  update(p1: Fighter, p2: Fighter): void {
    const p1Pct = p1.health / p1.maxHealth;
    const p2Pct = p2.health / p2.maxHealth;
    this.p1HealthBar.width = this.barWidth * p1Pct;
    this.p2HealthBar.width = this.barWidth * p2Pct;

    const p1Color = p1Pct > 0.5 ? 0x2ecc71 : p1Pct > 0.25 ? 0xf39c12 : 0xe74c3c;
    const p2Color = p2Pct > 0.5 ? 0x2ecc71 : p2Pct > 0.25 ? 0xf39c12 : 0xe74c3c;
    this.p1HealthBar.setFillStyle(p1Color);
    this.p2HealthBar.setFillStyle(p2Color);

    this.timerText.setText(String(this.roundTime));
    if (this.roundTime <= 10) {
      this.timerText.setColor("#ff3300");
    } else {
      this.timerText.setColor("#ffcc00");
    }

    const maxCombo = Math.max(p1.comboCount, p2.comboCount);
    if (maxCombo >= 2) {
      this.comboText.setText(`${maxCombo} HIT COMBO!`);
      this.comboText.setAlpha(1);
    } else {
      this.comboText.setAlpha(0);
    }
  }

  showRound(round: number): void {
    this.roundText.setText(`ROUND ${round}`);
  }

  setWins(p1Wins: number, p2Wins: number): void {
    for (let i = 0; i < this.p1Wins.length; i++) {
      this.p1Wins[i].setFillStyle(i < p1Wins ? 0xf1c40f : 0x444444);
    }
    for (let i = 0; i < this.p2Wins.length; i++) {
      this.p2Wins[i].setFillStyle(i < p2Wins ? 0xf1c40f : 0x444444);
    }
  }

  announce(text: string, duration = 2000): void {
    this.announceText.setText(text);
    this.announceText.setAlpha(1);
    this.announceText.setScale(1.5);
    this.scene.tweens.add({
      targets: this.announceText,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: "Back.easeOut",
    });
    this.scene.time.delayedCall(duration, () => {
      this.scene.tweens.add({
        targets: this.announceText,
        alpha: 0,
        duration: 400,
      });
    });
  }

  destroy(): void {
    this.stopTimer();
  }
}
