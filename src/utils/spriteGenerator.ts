export function generateFighterSprite(
  scene: Phaser.Scene,
  key: string,
  bodyColor: number,
  accentColor: number,
  w: number,
  h: number
): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  // Body
  g.fillStyle(bodyColor);
  g.fillRoundedRect(2, 2, w - 4, h - 4, 4);

  // Belt / accent stripe
  g.fillStyle(accentColor);
  g.fillRect(4, h * 0.42, w - 8, 4);

  // Head circle
  g.fillStyle(0xf0d6b8);
  g.fillCircle(w / 2, h * 0.18, h * 0.12);

  // Eyes
  g.fillStyle(0x222222);
  g.fillCircle(w / 2 - 3, h * 0.17, 1.5);
  g.fillCircle(w / 2 + 3, h * 0.17, 1.5);

  // Fists
  g.fillStyle(0xf0d6b8);
  g.fillCircle(4, h * 0.38, 4);
  g.fillCircle(w - 4, h * 0.38, 4);

  g.generateTexture(key, w, h);
  g.destroy();
}

export function generateStageFloor(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  // Stone floor pattern
  g.fillStyle(0x2c3e50);
  g.fillRect(0, 0, 480, 50);
  g.fillStyle(0x34495e);
  for (let x = 0; x < 480; x += 24) {
    g.fillRect(x + 1, 1, 22, 24);
    g.fillRect(x + 13, 26, 22, 23);
  }

  g.generateTexture("floor", 480, 50);
  g.destroy();
}

export function generateHealthBarBg(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x111111);
  g.fillRoundedRect(0, 0, 190, 14, 3);
  g.lineStyle(1, 0x555555);
  g.strokeRoundedRect(0, 0, 190, 14, 3);
  g.generateTexture("hpbar_bg", 190, 14);
  g.destroy();
}

export function generateComboSpark(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xffff00);
  g.fillCircle(8, 8, 8);
  g.fillStyle(0xffffff);
  g.fillCircle(8, 8, 4);
  g.generateTexture("spark", 16, 16);
  g.destroy();
}

export function generateProjectileSprite(scene: Phaser.Scene, key: string, color: number): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(color, 0.8);
  g.fillEllipse(10, 8, 20, 16);
  g.fillStyle(0xffffff, 0.5);
  g.fillEllipse(10, 8, 10, 8);
  g.generateTexture(key, 20, 16);
  g.destroy();
}
