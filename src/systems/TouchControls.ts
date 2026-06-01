import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/constants";

export interface TouchInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  punch: boolean;
  kick: boolean;
  punchJustPressed: boolean;
  kickJustPressed: boolean;
}

export class TouchControls {
  scene: Phaser.Scene;
  visible = false;
  input: TouchInput = {
    left: false,
    right: false,
    up: false,
    down: false,
    punch: false,
    kick: false,
    punchJustPressed: false,
    kickJustPressed: false,
  };

  private dpad!: Phaser.GameObjects.Container;
  private buttons!: Phaser.GameObjects.Container;
  private dpadBg!: Phaser.GameObjects.Arc;
  private dpadKnob!: Phaser.GameObjects.Arc;
  private punchBtn!: Phaser.GameObjects.Arc;
  private kickBtn!: Phaser.GameObjects.Arc;
  private prevPunch = false;
  private prevKick = false;
  private dpadCenter = { x: 0, y: 0 };
  private dpadRadius = 28;
  private dpadPointerId: number | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  create(): void {
    if (!this.scene.sys.game.device.input.touch) return;
    this.visible = true;

    const dpadX = 55;
    const dpadY = GAME_HEIGHT - 45;
    this.dpadCenter = { x: dpadX, y: dpadY };

    this.dpad = this.scene.add.container(0, 0);
    this.dpadBg = this.scene.add
      .circle(dpadX, dpadY, this.dpadRadius + 6, 0x222222, 0.5)
      .setStrokeStyle(1, 0x555555);
    this.dpadKnob = this.scene.add.circle(dpadX, dpadY, 12, 0x888888, 0.7);
    this.dpad.add([this.dpadBg, this.dpadKnob]);
    this.dpad.setDepth(100);

    const btnX = GAME_WIDTH - 55;
    const btnY = GAME_HEIGHT - 50;
    this.buttons = this.scene.add.container(0, 0);

    this.punchBtn = this.scene.add
      .circle(btnX - 22, btnY - 10, 16, 0xcc3333, 0.6)
      .setStrokeStyle(1, 0xff5555)
      .setInteractive();
    this.kickBtn = this.scene.add
      .circle(btnX + 22, btnY + 10, 16, 0x3333cc, 0.6)
      .setStrokeStyle(1, 0x5555ff)
      .setInteractive();

    const pLabel = this.scene.add
      .text(btnX - 22, btnY - 10, "P", {
        fontSize: "10px",
        fontFamily: "monospace",
        color: "#ffffff",
      })
      .setOrigin(0.5);
    const kLabel = this.scene.add
      .text(btnX + 22, btnY + 10, "K", {
        fontSize: "10px",
        fontFamily: "monospace",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.buttons.add([this.punchBtn, this.kickBtn, pLabel, kLabel]);
    this.buttons.setDepth(100);

    this.punchBtn.on("pointerdown", () => {
      this.input.punch = true;
    });
    this.punchBtn.on("pointerup", () => {
      this.input.punch = false;
    });
    this.punchBtn.on("pointerout", () => {
      this.input.punch = false;
    });

    this.kickBtn.on("pointerdown", () => {
      this.input.kick = true;
    });
    this.kickBtn.on("pointerup", () => {
      this.input.kick = false;
    });
    this.kickBtn.on("pointerout", () => {
      this.input.kick = false;
    });

    this.scene.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.x < GAME_WIDTH / 2) {
        this.dpadPointerId = pointer.id;
        this.updateDpad(pointer.x, pointer.y);
      }
    });
    this.scene.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (pointer.id === this.dpadPointerId) {
        this.updateDpad(pointer.x, pointer.y);
      }
    });
    this.scene.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      if (pointer.id === this.dpadPointerId) {
        this.dpadPointerId = null;
        this.input.left = false;
        this.input.right = false;
        this.input.up = false;
        this.input.down = false;
        this.dpadKnob.setPosition(this.dpadCenter.x, this.dpadCenter.y);
      }
    });
  }

  private updateDpad(px: number, py: number): void {
    const dx = px - this.dpadCenter.x;
    const dy = py - this.dpadCenter.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = this.dpadRadius;

    const clampedDx = dist > maxDist ? (dx / dist) * maxDist : dx;
    const clampedDy = dist > maxDist ? (dy / dist) * maxDist : dy;
    this.dpadKnob.setPosition(
      this.dpadCenter.x + clampedDx,
      this.dpadCenter.y + clampedDy
    );

    const deadZone = 8;
    this.input.left = dx < -deadZone;
    this.input.right = dx > deadZone;
    this.input.up = dy < -deadZone;
    this.input.down = dy > deadZone;
  }

  update(): void {
    this.input.punchJustPressed = this.input.punch && !this.prevPunch;
    this.input.kickJustPressed = this.input.kick && !this.prevKick;
    this.prevPunch = this.input.punch;
    this.prevKick = this.input.kick;
  }
}
