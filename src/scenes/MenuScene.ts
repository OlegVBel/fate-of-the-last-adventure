import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#1a1a2e');

    // Title
    this.add.text(width / 2, height / 3, 'Fate of the Last Adventure', {
      fontSize: '32px',
      color: '#e94560',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 3 + 50, 'A Roguelike Adventure', {
      fontSize: '18px',
      color: '#aaaaaa',
    }).setOrigin(0.5);

    // New Game button
    const btnBg = this.add.rectangle(width / 2, height / 2 + 60, 200, 50, 0xe94560).setInteractive({ useHandCursor: true });
    const btnText = this.add.text(width / 2, height / 2 + 60, 'New Game', {
      fontSize: '22px',
      color: '#ffffff',
    }).setOrigin(0.5);

    btnBg.on('pointerover', () => btnBg.setFillStyle(0xff6680));
    btnBg.on('pointerout', () => btnBg.setFillStyle(0xe94560));
    btnBg.on('pointerdown', () => {
      void btnText;
      this.scene.start('ClassSelectScene');
    });

    this.add.text(width / 2, height - 40, 'Use your wits, dice, and courage to survive!', {
      fontSize: '14px',
      color: '#555577',
    }).setOrigin(0.5);
  }
}
