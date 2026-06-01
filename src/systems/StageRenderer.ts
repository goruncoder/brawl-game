import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT, FLOOR_Y, STAGE_LEFT, STAGE_RIGHT } from "../config/constants";

export class StageRenderer {
  scene: Phaser.Scene;
  private bgElements: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  create(): void {
    // Sky gradient
    const skyGrad = this.scene.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x0f0f23
    );
    skyGrad.setDepth(-10);
    this.bgElements.push(skyGrad);

    // Distant mountains
    const mountains = this.scene.add.graphics();
    mountains.fillStyle(0x16213e, 0.8);
    mountains.beginPath();
    mountains.moveTo(0, FLOOR_Y);
    mountains.lineTo(40, FLOOR_Y - 60);
    mountains.lineTo(90, FLOOR_Y - 30);
    mountains.lineTo(140, FLOOR_Y - 80);
    mountains.lineTo(200, FLOOR_Y - 40);
    mountains.lineTo(260, FLOOR_Y - 70);
    mountains.lineTo(320, FLOOR_Y - 35);
    mountains.lineTo(380, FLOOR_Y - 55);
    mountains.lineTo(430, FLOOR_Y - 25);
    mountains.lineTo(480, FLOOR_Y - 65);
    mountains.lineTo(480, FLOOR_Y);
    mountains.closePath();
    mountains.fillPath();
    mountains.setDepth(-9);
    this.bgElements.push(mountains);

    // Moon
    const moon = this.scene.add.circle(380, 50, 18, 0xf5f5dc, 0.7);
    moon.setDepth(-8);
    this.bgElements.push(moon);

    // Stars
    for (let i = 0; i < 30; i++) {
      const sx = Phaser.Math.Between(0, GAME_WIDTH);
      const sy = Phaser.Math.Between(5, FLOOR_Y - 90);
      const star = this.scene.add.circle(sx, sy, Phaser.Math.Between(1, 2), 0xffffff, Phaser.Math.FloatBetween(0.3, 0.8));
      star.setDepth(-8);
      this.bgElements.push(star);
      this.scene.tweens.add({
        targets: star,
        alpha: Phaser.Math.FloatBetween(0.1, 0.4),
        duration: Phaser.Math.Between(1000, 3000),
        yoyo: true,
        repeat: -1,
      });
    }

    // Floor
    const floor = this.scene.add.rectangle(
      GAME_WIDTH / 2,
      FLOOR_Y + 25,
      GAME_WIDTH,
      50,
      0x2c3e50
    );
    floor.setDepth(-1);
    this.bgElements.push(floor);

    // Floor detail lines
    const floorLines = this.scene.add.graphics();
    floorLines.lineStyle(1, 0x34495e);
    for (let x = STAGE_LEFT; x <= STAGE_RIGHT; x += 24) {
      floorLines.lineBetween(x, FLOOR_Y, x, FLOOR_Y + 50);
    }
    floorLines.lineStyle(1, 0x3d566e);
    floorLines.lineBetween(STAGE_LEFT, FLOOR_Y, STAGE_RIGHT, FLOOR_Y);
    floorLines.setDepth(-1);
    this.bgElements.push(floorLines);

    // Stage boundary pillars
    const pillarLeft = this.scene.add.rectangle(
      STAGE_LEFT - 4,
      FLOOR_Y - 30,
      8,
      60,
      0x1a1a2e
    );
    pillarLeft.setStrokeStyle(1, 0x444466);
    pillarLeft.setDepth(-1);
    this.bgElements.push(pillarLeft);

    const pillarRight = this.scene.add.rectangle(
      STAGE_RIGHT + 4,
      FLOOR_Y - 30,
      8,
      60,
      0x1a1a2e
    );
    pillarRight.setStrokeStyle(1, 0x444466);
    pillarRight.setDepth(-1);
    this.bgElements.push(pillarRight);
  }

  destroy(): void {
    for (const el of this.bgElements) {
      el.destroy();
    }
    this.bgElements = [];
  }
}
