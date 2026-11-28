import Phaser from 'phaser';
import { H, W } from './gfx/ui';
import { BattleScene } from './scenes/BattleScene';
import { BootScene } from './scenes/BootScene';
import { EndScene } from './scenes/EndScene';
import { HeroSelectScene } from './scenes/HeroSelectScene';
import { MapScene } from './scenes/MapScene';
import { MenuScene } from './scenes/MenuScene';
import { RewardScene } from './scenes/RewardScene';
import { RoomScene } from './scenes/RoomScene';
import { ShopScene } from './scenes/ShopScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: W,
  height: H,
  backgroundColor: '#0d0b1a',
  parent: 'game',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, roundPixels: true },
  scene: [BootScene, MenuScene, HeroSelectScene, MapScene, BattleScene, RewardScene, ShopScene, RoomScene, EndScene],
});

// Handy for debugging from the browser console.
(window as unknown as { game: Phaser.Game }).game = game;
