import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT, BG_COLOR } from "./config/constants";
import { TitleScene } from "./scenes/TitleScene";
import { CharSelectScene } from "./scenes/CharSelectScene";
import { GameScene } from "./scenes/GameScene";

new Phaser.Game({
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: "game-container",
  backgroundColor: BG_COLOR,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [TitleScene, CharSelectScene, GameScene],
  input: {
    activePointers: 4,
  },
});
