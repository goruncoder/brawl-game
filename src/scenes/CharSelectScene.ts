import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/constants";
import { ALL_CHARACTERS } from "../config/characters";
import type { CharacterDef } from "../config/types";

interface CharSelectData {
  vsAI: boolean;
}

export class CharSelectScene extends Phaser.Scene {
  private vsAI = true;
  private p1Selection = 0;
  private p2Selection = 1;
  private p1Confirmed = false;
  private p2Confirmed = false;
  private p1Cursor!: Phaser.GameObjects.Rectangle;
  private p2Cursor!: Phaser.GameObjects.Rectangle;
  private p1Label!: Phaser.GameObjects.Text;
  private p2Label!: Phaser.GameObjects.Text;
  private aiDifficulty: "easy" | "medium" | "hard" = "medium";
  private diffText!: Phaser.GameObjects.Text;
  private portraits: Phaser.GameObjects.Rectangle[] = [];

  constructor() {
    super({ key: "CharSelectScene" });
  }

  init(data: CharSelectData): void {
    this.vsAI = data.vsAI;
    this.p1Selection = 0;
    this.p2Selection = 1;
    this.p1Confirmed = false;
    this.p2Confirmed = false;
    this.aiDifficulty = "medium";
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0f0f1e);

    this.add
      .text(GAME_WIDTH / 2, 20, "SELECT YOUR FIGHTER", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    const startX = GAME_WIDTH / 2 - ((ALL_CHARACTERS.length - 1) * 80) / 2;
    const portraitY = 90;

    ALL_CHARACTERS.forEach((char, i) => {
      const px = startX + i * 80;
      const portrait = this.add
        .rectangle(px, portraitY, 60, 70, char.color)
        .setStrokeStyle(2, 0x555555)
        .setInteractive({ useHandCursor: true });
      this.portraits.push(portrait);

      this.add
        .text(px, portraitY + 44, char.displayName, {
          fontSize: "8px",
          fontFamily: "monospace",
          color: "#ffffff",
        })
        .setOrigin(0.5);

      // Simple face on portrait
      this.add.circle(px, portraitY - 8, 12, 0xf0d6b8);
      this.add.circle(px - 4, portraitY - 10, 2, 0x222222);
      this.add.circle(px + 4, portraitY - 10, 2, 0x222222);
      this.add.rectangle(px, portraitY + 12, 30, 3, char.accentColor);

      portrait.on("pointerdown", () => {
        if (!this.p1Confirmed) {
          this.p1Selection = i;
          this.p1Confirmed = true;
          if (this.vsAI) {
            this.p2Confirmed = true;
            this.p2Selection = i === 0 ? 1 : 0;
          }
          this.updateCursors();
          this.checkReady();
        } else if (!this.p2Confirmed && !this.vsAI) {
          this.p2Selection = i;
          this.p2Confirmed = true;
          this.updateCursors();
          this.checkReady();
        }
      });
    });

    // Selection cursors
    this.p1Cursor = this.add
      .rectangle(startX, portraitY, 66, 76)
      .setStrokeStyle(2, 0x3498db)
      .setFillStyle();
    this.p2Cursor = this.add
      .rectangle(startX + 80, portraitY, 66, 76)
      .setStrokeStyle(2, 0xe74c3c)
      .setFillStyle();

    this.p1Label = this.add
      .text(startX, portraitY - 46, "P1", {
        fontSize: "8px",
        fontFamily: "monospace",
        color: "#3498db",
      })
      .setOrigin(0.5);
    this.p2Label = this.add
      .text(startX + 80, portraitY - 46, this.vsAI ? "CPU" : "P2", {
        fontSize: "8px",
        fontFamily: "monospace",
        color: "#e74c3c",
      })
      .setOrigin(0.5);

    // AI Difficulty selector
    if (this.vsAI) {
      this.add
        .text(GAME_WIDTH / 2, 160, "DIFFICULTY:", {
          fontSize: "9px",
          fontFamily: "monospace",
          color: "#888888",
        })
        .setOrigin(0.5);

      this.diffText = this.add
        .text(GAME_WIDTH / 2, 175, this.aiDifficulty.toUpperCase(), {
          fontSize: "12px",
          fontFamily: "monospace",
          color: "#ffcc00",
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      this.diffText.on("pointerdown", () => {
        const diffs: ("easy" | "medium" | "hard")[] = ["easy", "medium", "hard"];
        const idx = diffs.indexOf(this.aiDifficulty);
        this.aiDifficulty = diffs[(idx + 1) % diffs.length];
        this.diffText.setText(this.aiDifficulty.toUpperCase());
      });

      const leftArrow = this.add
        .text(GAME_WIDTH / 2 - 50, 175, "<", {
          fontSize: "12px",
          fontFamily: "monospace",
          color: "#ffffff",
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      const rightArrow = this.add
        .text(GAME_WIDTH / 2 + 50, 175, ">", {
          fontSize: "12px",
          fontFamily: "monospace",
          color: "#ffffff",
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      leftArrow.on("pointerdown", () => {
        const diffs: ("easy" | "medium" | "hard")[] = ["easy", "medium", "hard"];
        const idx = diffs.indexOf(this.aiDifficulty);
        this.aiDifficulty = diffs[(idx + 2) % diffs.length];
        this.diffText.setText(this.aiDifficulty.toUpperCase());
      });
      rightArrow.on("pointerdown", () => {
        const diffs: ("easy" | "medium" | "hard")[] = ["easy", "medium", "hard"];
        const idx = diffs.indexOf(this.aiDifficulty);
        this.aiDifficulty = diffs[(idx + 1) % diffs.length];
        this.diffText.setText(this.aiDifficulty.toUpperCase());
      });
    }

    // Character stats display
    this.add
      .text(GAME_WIDTH / 2, 200, "CLICK A PORTRAIT TO SELECT", {
        fontSize: "8px",
        fontFamily: "monospace",
        color: "#555555",
      })
      .setOrigin(0.5);

    // Keyboard controls
    if (this.input.keyboard) {
      this.input.keyboard.on("keydown-A", () => this.moveP1Selection(-1));
      this.input.keyboard.on("keydown-D", () => this.moveP1Selection(1));
      this.input.keyboard.on("keydown-J", () => this.confirmP1());
      this.input.keyboard.on("keydown-LEFT", () => this.moveP2Selection(-1));
      this.input.keyboard.on("keydown-RIGHT", () => this.moveP2Selection(1));
      this.input.keyboard.on("keydown-U", () => this.confirmP2());
    }

    this.updateCursors();
  }

  private moveP1Selection(dir: number): void {
    if (this.p1Confirmed) return;
    this.p1Selection = Phaser.Math.Wrap(
      this.p1Selection + dir,
      0,
      ALL_CHARACTERS.length
    );
    this.updateCursors();
  }

  private moveP2Selection(dir: number): void {
    if (this.p2Confirmed || this.vsAI) return;
    this.p2Selection = Phaser.Math.Wrap(
      this.p2Selection + dir,
      0,
      ALL_CHARACTERS.length
    );
    this.updateCursors();
  }

  private confirmP1(): void {
    if (this.p1Confirmed) return;
    this.p1Confirmed = true;
    if (this.vsAI) {
      this.p2Confirmed = true;
      this.p2Selection = this.p1Selection === 0 ? 1 : 0;
    }
    this.updateCursors();
    this.checkReady();
  }

  private confirmP2(): void {
    if (this.p2Confirmed || this.vsAI) return;
    this.p2Confirmed = true;
    this.updateCursors();
    this.checkReady();
  }

  private updateCursors(): void {
    const startX = GAME_WIDTH / 2 - ((ALL_CHARACTERS.length - 1) * 80) / 2;
    this.p1Cursor.setPosition(startX + this.p1Selection * 80, 90);
    this.p2Cursor.setPosition(startX + this.p2Selection * 80, 90);
    this.p1Label.setPosition(startX + this.p1Selection * 80, 44);
    this.p2Label.setPosition(startX + this.p2Selection * 80, 44);

    this.p1Cursor.setStrokeStyle(2, this.p1Confirmed ? 0x2ecc71 : 0x3498db);
    this.p2Cursor.setStrokeStyle(2, this.p2Confirmed ? 0x2ecc71 : 0xe74c3c);
  }

  private checkReady(): void {
    if (this.p1Confirmed && this.p2Confirmed) {
      this.time.delayedCall(600, () => {
        const p1Char: CharacterDef = ALL_CHARACTERS[this.p1Selection];
        const p2Char: CharacterDef = ALL_CHARACTERS[this.p2Selection];
        this.scene.start("GameScene", {
          p1Char,
          p2Char,
          vsAI: this.vsAI,
          aiDifficulty: this.aiDifficulty,
        });
      });
    }
  }
}
