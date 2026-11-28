import Phaser from 'phaser';
import { loadMeta, loadRun, resetHints } from '../core/save';
import { ambient, Button, C, DieView, enter, go, H, panel, txt, W } from '../gfx/ui';
import { FaceKind } from '../core/faces';
import { session } from '../state';

const HOW_TO = [
  ['ROLL', 'Every turn all your dice are rolled. Click dice to HOLD them, then reroll the rest.'],
  ['COMBO', 'Matching faces power up: Pair +2 each, Triple ×2, Quad ×3. Four different faces make a Rainbow (+2 each).'],
  ['FIGHT', 'Press FIGHT, then click dice to use them. Click an enemy to change target. Enemies show what they will do next.'],
  ['BUILD', 'Win dice, enchant faces, forge upgrades and collect relics. Beat three acts to finish the adventure.'],
];

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(): void {
    enter(this, 'bg_menu');
    ambient(this, 'bg_menu');
    const meta = loadMeta();
    const saved = loadRun();

    const title1 = txt(this, W / 2, 128, 'FATE OF THE', 44, { bold: true, origin: 0.5, color: C.purple });
    const title2 = txt(this, W / 2, 200, 'LAST ADVENTURE', 92, { bold: true, origin: 0.5, color: C.gold });
    title2.setShadow(0, 8, '#8a3a1a', 0, true, true);
    txt(this, W / 2, 268, 'a dice-forging roguelike', 24, { origin: 0.5, color: C.text });
    this.tweens.add({ targets: [title1, title2], y: '+=8', duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // Floating dice
    const kinds: FaceKind[] = ['atk', 'blk', 'burn', 'poison', 'mana', 'heal'];
    kinds.forEach((k, i) => {
      const x = 130 + (i % 3) * 90 + (i >= 3 ? W - 440 : 0);
      const d = new DieView(this, x, 420 + (i % 2) * 40, 64).setFace({ k, v: 3 + i });
      d.setAngle(Phaser.Math.Between(-14, 14)).setAlpha(0.9);
      this.tweens.add({ targets: d, y: d.y - 18, angle: -d.angle, duration: 1800 + i * 260, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    // Heroes
    ['knight', 'rogue', 'mage'].forEach((key, i) => {
      const s = this.add.image(W / 2 - 150 + i * 150, 690, key).setOrigin(0.5, 1).setScale(7);
      this.tweens.add({ targets: s, scaleY: 7.3, duration: 700 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    let y = 350;
    if (saved) {
      new Button(this, W / 2, y, 300, 58, 'CONTINUE RUN', 0x3fae5a, () => { session.run = saved; go(this, 'MapScene'); }, 24);
      y += 72;
    }
    new Button(this, W / 2, y, 300, 58, 'NEW RUN', C.accent, () => go(this, 'HeroSelectScene'), 24);
    y += 72;
    new Button(this, W / 2, y, 300, 50, 'HOW TO PLAY', 0x4a4280, () => this.showHelp(), 20);

    txt(this, 16, H - 14, `Runs ${meta.runs}  ·  Wins ${meta.wins}`, 16, { color: C.dim, origin: [0, 1] });
    txt(this, W - 16, H - 14, 'v2.0', 16, { color: C.dim, origin: [1, 1] });
  }

  private showHelp(): void {
    const layer = this.add.container(0, 0).setDepth(2000);
    layer.add(this.add.rectangle(0, 0, W, H, 0x06040e, 0.85).setOrigin(0).setInteractive());
    layer.add(panel(this, W / 2 - 400, 110, 800, 500));
    layer.add(txt(this, W / 2, 150, 'HOW TO PLAY', 34, { bold: true, origin: 0.5, color: C.gold }));
    HOW_TO.forEach(([head, body], i) => {
      layer.add(txt(this, W / 2 - 360, 205 + i * 84, head, 22, { bold: true, color: C.cyan }));
      layer.add(txt(this, W / 2 - 250, 205 + i * 84, body, 19, { wrap: 600 }));
    });
    layer.add(new Button(this, W / 2 - 130, 560, 180, 48, 'GOT IT', C.accent, () => layer.destroy()));
    const again = new Button(this, W / 2 + 130, 560, 240, 48, 'REPLAY TUTORIAL', 0x4a4280, () => { resetHints(); again.setText('TUTORIAL IS ON').setEnabled(false); }, 18);
    layer.add(again);
  }
}
