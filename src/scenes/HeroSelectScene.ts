import Phaser from 'phaser';
import { DICE, HeroId } from '../core/dice';
import { HEROES } from '../core/heroes';
import { HEAT_DESC, newRun } from '../core/run';
import { clearRun, loadMeta } from '../core/save';
import { ambient, Button, C, dieFaces, enter, faceTip, go, tip, txt, W } from '../gfx/ui';
import { session } from '../state';

export class HeroSelectScene extends Phaser.Scene {
  private selected: HeroId = 'knight';
  private heat = 0;
  private cards: { id: HeroId; g: Phaser.GameObjects.Graphics; sprite: Phaser.GameObjects.Image }[] = [];
  private heatText!: Phaser.GameObjects.Text;
  private heatDesc!: Phaser.GameObjects.Text;

  constructor() {
    super('HeroSelectScene');
  }

  create(): void {
    enter(this, 'bg_menu', 0.6);
    ambient(this, 'bg_menu');
    this.cards = [];
    this.heat = 0;
    txt(this, W / 2, 50, 'CHOOSE YOUR HERO', 40, { bold: true, origin: 0.5, color: C.gold });

    const ids: HeroId[] = ['knight', 'rogue', 'mage'];
    const cw = 380;
    const ch = 480;
    ids.forEach((id, i) => {
      const hero = HEROES[id];
      const cx = W / 2 + (i - 1) * (cw + 24);
      const top = 92;
      const g = this.add.graphics();
      const sprite = this.add.image(cx - 118, top + 150, hero.sprite).setOrigin(0.5, 1).setScale(7);
      txt(this, cx - 30, top + 26, hero.name.toUpperCase(), 32, { bold: true });
      txt(this, cx - 30, top + 64, hero.title, 17, { color: C.dim });
      this.add.image(cx - 18, top + 108, 'i_heart').setScale(3);
      txt(this, cx, top + 96, `${hero.hp} HP`, 22, { bold: true, color: C.red });
      txt(this, cx + 96, top + 96, `${hero.rerolls} rerolls`, 18, { color: C.blue });

      txt(this, cx - cw / 2 + 22, top + 166, hero.passive, 16, { wrap: cw - 44, color: C.text });
      txt(this, cx - cw / 2 + 22, top + 214, `${hero.ability.name} (${hero.ability.cost} mana)`, 17, { bold: true, color: C.cyan });
      txt(this, cx - cw / 2 + 22, top + 238, hero.ability.desc, 16, { wrap: cw - 44 });

      txt(this, cx - cw / 2 + 22, top + 276, 'STARTING DICE', 14, { bold: true, color: C.dim });
      hero.dice.forEach((dieId, k) => {
        const y = top + 314 + k * 42;
        txt(this, cx - cw / 2 + 22, y, DICE[dieId].name, 15, { origin: [0, 0.5] });
        const { views } = dieFaces(this, DICE[dieId], cx + 62, y, 34, 4);
        views.forEach((v, fi) => { v.setInteractive(); tip(this, v, () => faceTip(DICE[dieId].faces[fi])); });
      });

      const zone = this.add.zone(cx, top + ch / 2, cw, ch).setInteractive({ useHandCursor: true }).setDepth(-1);
      zone.on('pointerup', () => this.select(id));
      this.cards.push({ id, g, sprite });
      this.tweens.add({ targets: sprite, scaleY: 7.3, duration: 650 + i * 80, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    const maxHeat = () => loadMeta().heat[this.selected];
    this.heatText = txt(this, W / 2 - 170, 622, '', 22, { bold: true, origin: 0.5, color: C.red });
    this.heatDesc = txt(this, W / 2 - 170, 652, '', 15, { origin: 0.5, color: C.dim });
    new Button(this, W / 2 - 300, 624, 44, 40, '<', 0x4a4280, () => { this.heat = Math.max(0, this.heat - 1); this.refresh(); });
    new Button(this, W / 2 - 40, 624, 44, 40, '>', 0x4a4280, () => { this.heat = Math.min(maxHeat(), this.heat + 1); this.refresh(); });

    new Button(this, W / 2 + 220, 632, 280, 60, 'BEGIN ADVENTURE', C.accent, () => {
      clearRun();
      session.run = newRun(this.selected, this.heat);
      session.seenEvents = [];
      go(this, 'MapScene');
    }, 24);
    new Button(this, 80, 50, 110, 40, 'BACK', 0x4a4280, () => go(this, 'MenuScene'), 18);

    this.select('knight');
  }

  private select(id: HeroId): void {
    this.selected = id;
    this.heat = Math.min(this.heat, loadMeta().heat[id]);
    this.refresh();
  }

  private refresh(): void {
    const cw = 380;
    const ch = 480;
    this.cards.forEach((c, i) => {
      const cx = W / 2 + (i - 1) * (cw + 24);
      const on = c.id === this.selected;
      c.g.clear();
      c.g.fillStyle(0x000000, 0.35).fillRoundedRect(cx - cw / 2 + 4, 98, cw, ch, 14);
      c.g.fillStyle(on ? C.panelHi : C.panel, on ? 0.97 : 0.88).fillRoundedRect(cx - cw / 2, 92, cw, ch, 14);
      c.g.lineStyle(on ? 4 : 2, on ? HEROES[c.id].color : C.line, 1).strokeRoundedRect(cx - cw / 2, 92, cw, ch, 14);
      c.g.setDepth(-2);
    });
    const max = loadMeta().heat[this.selected];
    this.heatText.setText(`HEAT ${this.heat}`);
    this.heatDesc.setText(this.heat === 0 && max === 0 ? 'Win a run to unlock higher heat.' : HEAT_DESC.slice(1, this.heat + 1).join(' ') || HEAT_DESC[0]);
    this.heatDesc.setWordWrapWidth(330).setAlign('center');
  }
}
