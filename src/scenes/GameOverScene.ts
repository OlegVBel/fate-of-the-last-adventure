import Phaser from 'phaser';
import { PlayerState } from '../entities/player';

interface GameOverData {
  won: boolean;
  player: PlayerState;
}

export class GameOverScene extends Phaser.Scene {
  private sceneData?: GameOverData;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data: GameOverData): void {
    this.sceneData = data;
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#1a1a2e');

    const won = this.sceneData?.won ?? false;
    const player = this.sceneData?.player;

    this.add.text(width / 2, height / 3, won ? '🏆 VICTORY!' : '💀 GAME OVER', {
      fontSize: '40px',
      color: won ? '#ffd700' : '#e94560',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    if (player) {
      this.add.text(width / 2, height / 3 + 70, [
        `Class: ${player.className}`,
        `Final HP: ${player.hp}/${player.maxHp}`,
        `Gold: ${player.gold}`,
        `Items: ${player.items.length > 0 ? player.items.map(i => i.name).join(', ') : 'None'}`,
      ].join('\n'), {
        fontSize: '16px',
        color: '#eeeeee',
        align: 'center',
      }).setOrigin(0.5);
    }

    const msg = won
      ? 'You have conquered the Dragon and saved the realm!'
      : 'Your adventure ends here... but legends never die.';

    this.add.text(width / 2, height / 2 + 60, msg, {
      fontSize: '15px',
      color: '#aaaaaa',
      align: 'center',
      wordWrap: { width: 500 },
    }).setOrigin(0.5);

    const restartBtn = this.add.rectangle(width / 2, height - 100, 200, 50, 0xe94560).setInteractive({ useHandCursor: true });
    this.add.text(width / 2, height - 100, 'Play Again', { fontSize: '20px', color: '#fff' }).setOrigin(0.5);
    restartBtn.on('pointerover', () => restartBtn.setFillStyle(0xff6680));
    restartBtn.on('pointerout', () => restartBtn.setFillStyle(0xe94560));
    restartBtn.on('pointerdown', () => this.scene.start('MenuScene'));
  }
}
