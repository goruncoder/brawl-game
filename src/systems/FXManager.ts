import Phaser from "phaser";

export class FXManager {
  scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  hitSpark(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const spark = this.scene.add.circle(
        x,
        y,
        Phaser.Math.Between(2, 5),
        Phaser.Math.RND.pick([0xffff00, 0xff8800, 0xffffff]),
        1
      );
      spark.setDepth(50);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.Between(40, 120);
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: Phaser.Math.Between(200, 400),
        ease: "Quad.easeOut",
        onComplete: () => spark.destroy(),
      });
    }
  }

  blockSpark(x: number, y: number): void {
    for (let i = 0; i < 4; i++) {
      const spark = this.scene.add.circle(
        x,
        y,
        Phaser.Math.Between(2, 4),
        0x88bbff,
        0.8
      );
      spark.setDepth(50);
      const angle = Phaser.Math.FloatBetween(-Math.PI * 0.5, Math.PI * 0.5);
      const speed = Phaser.Math.Between(30, 80);
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        duration: 300,
        onComplete: () => spark.destroy(),
      });
    }
  }

  knockdownFlash(): void {
    const flash = this.scene.add.rectangle(
      this.scene.cameras.main.centerX,
      this.scene.cameras.main.centerY,
      480,
      270,
      0xffffff,
      0.3
    );
    flash.setDepth(90);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 200,
      onComplete: () => flash.destroy(),
    });
  }

  dustPuff(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const dust = this.scene.add.circle(
        x + Phaser.Math.Between(-8, 8),
        y,
        Phaser.Math.Between(3, 6),
        0x8b7355,
        0.5
      );
      dust.setDepth(5);
      this.scene.tweens.add({
        targets: dust,
        y: y - Phaser.Math.Between(10, 25),
        alpha: 0,
        scaleX: 2,
        scaleY: 2,
        duration: Phaser.Math.Between(300, 500),
        onComplete: () => dust.destroy(),
      });
    }
  }
}
