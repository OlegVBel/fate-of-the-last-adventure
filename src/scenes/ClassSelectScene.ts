import Phaser from 'phaser';
import { createPlayer } from '../entities/player';

const CLASSES = [
  { name: 'Fighter', hp: 30, damage: 6, block: 3, desc: 'High HP warrior.\nAbility: Power Strike' },
  { name: 'Rogue', hp: 22, damage: 5, block: 2, desc: 'Agile trickster.\nAbility: Shadow Strike' },
  { name: 'Mage', hp: 15, damage: 8, block: 1, desc: 'Powerful spellcaster.\nAbility: Fireball' },
];

export class ClassSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ClassSelectScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#1a1a2e');

    this.add.text(width / 2, 50, 'Choose Your Class', {
      fontSize: '28px',
      color: '#e94560',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const panelW = 200;
    const panelH = 220;
    const startX = width / 2 - (CLASSES.length - 1) * (panelW / 2 + 20);

    CLASSES.forEach((cls, i) => {
      const x = startX + i * (panelW + 20);
      const y = height / 2;

      const panel = this.add.rectangle(x, y, panelW, panelH, 0x16213e).setInteractive({ useHandCursor: true });
      const border = this.add.rectangle(x, y, panelW + 4, panelH + 4, 0x334466);
      border.setDepth(-1);

      this.add.text(x, y - panelH / 2 + 20, cls.name, {
        fontSize: '22px',
        color: '#e94560',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      this.add.text(x, y - 30, `HP: ${cls.hp}\nDMG: ${cls.damage}\nBLK: ${cls.block}`, {
        fontSize: '16px',
        color: '#eeeeee',
        align: 'center',
      }).setOrigin(0.5);

      this.add.text(x, y + 50, cls.desc, {
        fontSize: '13px',
        color: '#aaaaaa',
        align: 'center',
        wordWrap: { width: panelW - 20 },
      }).setOrigin(0.5);

      panel.on('pointerover', () => { panel.setFillStyle(0x1e3a5f); border.setFillStyle(0xe94560); });
      panel.on('pointerout', () => { panel.setFillStyle(0x16213e); border.setFillStyle(0x334466); });
      panel.on('pointerdown', () => {
        const player = createPlayer(cls.name);
        this.scene.start('MapScene', { player });
      });
    });

    this.add.text(width / 2, height - 40, 'Click a class to begin your adventure!', {
      fontSize: '14px',
      color: '#555577',
    }).setOrigin(0.5);
  }
}
