import './style.css';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { ChangelogScene } from './scenes/ChangelogScene';
import { ChangelogViewScene } from './scenes/ChangelogViewScene';
import { WelcomeScene } from './scenes/WelcomeScene';
import { MenuScene } from './scenes/MenuScene';
import { AboutScene } from './scenes/AboutScene';
import { GameScene } from './scenes/GameScene';
import { Tutorial1CursorScene } from './scenes/Tutorial1CursorScene';
import { Tutorial2SwapScene } from './scenes/Tutorial2SwapScene';
import { Tutorial3SoldierScene } from './scenes/Tutorial3SoldierScene';
import { Tutorial4PositionsScene } from './scenes/Tutorial4PositionsScene';
import { Tutorial5MultiScene } from './scenes/Tutorial5MultiScene';
import { Tutorial6PracticeScene } from './scenes/Tutorial6PracticeScene';

export function isPortrait(): boolean {
  return window.innerHeight > window.innerWidth;
}

const portrait = isPortrait();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: portrait ? window.innerWidth : 800,
  height: portrait ? window.innerHeight : 600,
  pixelArt: true,
  scale: {
    mode: portrait ? Phaser.Scale.RESIZE : Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    ChangelogScene,
    ChangelogViewScene,
    WelcomeScene,
    MenuScene,
    AboutScene,
    Tutorial1CursorScene,
    Tutorial2SwapScene,
    Tutorial3SoldierScene,
    Tutorial4PositionsScene,
    Tutorial5MultiScene,
    Tutorial6PracticeScene,
    GameScene,
  ],
};

new Phaser.Game(config);
