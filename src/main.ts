import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { ClassSelectScene } from './scenes/ClassSelectScene';
import { MapScene } from './scenes/MapScene';
import { BattleScene } from './scenes/BattleScene';
import { EventScene } from './scenes/EventScene';
import { ShopScene } from './scenes/ShopScene';
import { GameOverScene } from './scenes/GameOverScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: '#1a1a2e',
  parent: 'game',
  scene: [MenuScene, ClassSelectScene, MapScene, BattleScene, EventScene, ShopScene, GameOverScene],
};

new Phaser.Game(config);
