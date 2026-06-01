import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/constants";

export class TitleScene extends Phaser.Scene {
  constructor() {
    super({ key: "TitleScene" });
  }

  create(): void {
    // Background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0a0a1a);

    // Decorative lines
    const g = this.add.graphics();
    g.lineStyle(1, 0x333355, 0.4);
    for (let y = 20; y < GAME_HEIGHT; y += 20) {
      g.lineBetween(0, y, GAME_WIDTH, y);
    }

    // Title
    const title = this.add
      .text(GAME_WIDTH / 2, 60, "BRAWL", {
        fontSize: "40px",
        fontFamily: "monospace",
        color: "#ff4444",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: title,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Subtitle
    this.add
      .text(GAME_WIDTH / 2, 100, "2D FIGHTING GAME", {
        fontSize: "10px",
        fontFamily: "monospace",
        color: "#888888",
        letterSpacing: 4,
      })
      .setOrigin(0.5);

    // Menu options
    const menuY = 145;
    const vsAI = this.add
      .text(GAME_WIDTH / 2, menuY, "VS CPU", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#ffffff",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const vsP2 = this.add
      .text(GAME_WIDTH / 2, menuY + 28, "VS PLAYER", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#ffffff",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    [vsAI, vsP2].forEach((btn) => {
      btn.on("pointerover", () => btn.setColor("#ff6644"));
      btn.on("pointerout", () => btn.setColor("#ffffff"));
    });

    vsAI.on("pointerdown", () => {
      this.scene.start("CharSelectScene", { vsAI: true });
    });
    vsP2.on("pointerdown", () => {
      this.scene.start("CharSelectScene", { vsAI: false });
    });

    // Controls info
    const controlsY = 215;
    this.add
      .text(GAME_WIDTH / 2, controlsY, "P1: WASD + J/K  |  P2: ARROWS + U/I", {
        fontSize: "7px",
        fontFamily: "monospace",
        color: "#555555",
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, controlsY + 14, "DOWN-FORWARD + PUNCH = FIREBALL  |  FORWARD-DOWN-DOWNFWD + KICK = UPPERCUT", {
        fontSize: "6px",
        fontFamily: "monospace",
        color: "#444444",
      })
      .setOrigin(0.5);

    // Prompt
    const prompt = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 18, "SELECT A MODE TO BEGIN", {
        fontSize: "8px",
        fontFamily: "monospace",
        color: "#666666",
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: prompt,
      alpha: 0.3,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });
  }
}
