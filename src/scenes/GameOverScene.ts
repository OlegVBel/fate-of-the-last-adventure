import Phaser from 'phaser';
import { Player } from '../entities/player';
import { createPlayer } from '../entities/player';

interface GameOverData {
  won: boolean;
  player: Player;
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
    const level = player?.level ?? 1;

    this.add.text(width / 2, height / 3 - 20, won ? '🏆 VICTORY!' : '💀 GAME OVER', {
      fontSize: '40px',
      color: won ? '#ffd700' : '#e94560',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    if (player) {
      this.add.text(width / 2, height / 3 + 50, [
        `Class: ${player.className}  •  Level reached: ${level}`,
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

    this.add.text(width / 2, height / 2 + 50, msg, {
      fontSize: '15px',
      color: '#aaaaaa',
      align: 'center',
      wordWrap: { width: 500 },
    }).setOrigin(0.5);

    // "Continue from Level X" — restarts same class at the same level
    if (!won && player && level > 1) {
      const contY = height - 145;
      const contBtn = this.add.rectangle(width / 2, contY, 260, 46, 0x335599)
        .setInteractive({ useHandCursor: true });
      this.add.text(width / 2, contY, `↩ Continue from Level ${level}`, {
        fontSize: '17px', color: '#aaddff',
      }).setOrigin(0.5);
      contBtn.on('pointerover', () => contBtn.setFillStyle(0x4477bb));
      contBtn.on('pointerout', () => contBtn.setFillStyle(0x335599));
      contBtn.on('pointerdown', () => {
        const fresh = createPlayer(player.className);
        fresh.level = level;
        // Start directly in MapScene at the same level (fresh rooms)
        this.scene.start('MapScene', { player: fresh });
      });
    }

    // "New Game" button
    const ngY = height - 88;
    const restartBtn = this.add.rectangle(width / 2, ngY, 200, 46, 0xe94560)
      .setInteractive({ useHandCursor: true });
    this.add.text(width / 2, ngY, won ? 'Play Again' : 'New Game', { fontSize: '20px', color: '#fff' }).setOrigin(0.5);
    restartBtn.on('pointerover', () => restartBtn.setFillStyle(0xff6680));
    restartBtn.on('pointerout', () => restartBtn.setFillStyle(0xe94560));
    restartBtn.on('pointerdown', () => this.scene.start('MenuScene'));
  }
}
