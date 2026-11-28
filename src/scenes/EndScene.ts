import Phaser from 'phaser';
import { ACT_NAMES } from '../core/enemies';
import { HEROES } from '../core/heroes';
import { RELICS } from '../core/relics';
import { sfx } from '../gfx/audio';
import { ambient, Button, C, enter, go, panel, tip, txt, W } from '../gfx/ui';
import { currentRun, session } from '../state';

export class EndScene extends Phaser.Scene {
  private unlocked = false;

  constructor() {
    super('EndScene');
  }

  init(data: { unlocked?: boolean }): void {
    this.unlocked = !!data.unlocked;
  }

  create(): void {
    const run = currentRun();
    const hero = HEROES[run.hero];
    enter(this, 'bg_menu', run.won ? 0.3 : 0.75);
    ambient(this, 'bg_menu');
    if (run.won) sfx.win();

    const title = txt(this, W / 2, 96, run.won ? 'THE ADVENTURE ENDS' : 'YOUR FATE IS SEALED', 60, { bold: true, origin: 0.5, color: run.won ? C.gold : C.red });
    this.tweens.add({ targets: title, scale: { from: 0.6, to: 1 }, duration: 500, ease: 'Back.out' });
    const node = run.nodeId ? run.map.nodes[run.nodeId] : null;
    txt(this, W / 2, 152, run.won
      ? `${hero.name} slew the last dragon. Songs will be sung.`
      : `${hero.name} fell in ${ACT_NAMES[run.act]}${node ? `, floor ${node.row + 1}` : ''}.`, 22, { origin: 0.5 });

    panel(this, W / 2 - 360, 196, 720, 330);
    const sprite = this.add.image(W / 2 - 250, 440, hero.sprite).setOrigin(0.5, 1).setScale(11);
    if (!run.won) sprite.setTint(0x777788).setAngle(-8);
    else this.tweens.add({ targets: sprite, y: 430, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const stats: [string, string][] = [
      ['Act reached', `${run.act} / 3`],
      ['Enemies slain', String(run.stats.kills)],
      ['Damage dealt', String(run.stats.damage)],
      ['Biggest hit', String(run.stats.bestHit)],
      ['Best combo', run.stats.bestCombo || '—'],
      ['Gold earned', String(run.stats.gold)],
      ['Turns taken', String(run.stats.turns)],
    ];
    stats.forEach(([k, v], i) => {
      txt(this, W / 2 - 110, 222 + i * 34, k, 20, { color: C.dim });
      txt(this, W / 2 + 320, 222 + i * 34, v, 20, { bold: true, origin: [1, 0], color: C.text });
    });
    run.relics.forEach((id, i) => {
      const r = RELICS[id];
      const im = this.add.image(W / 2 - 100 + (i % 12) * 36, 482 + Math.floor(i / 12) * 30, r.icon).setScale(3).setTint(r.tint).setInteractive();
      tip(this, im, () => [r.name, r.desc]);
    });

    if (this.unlocked) {
      const t = txt(this, W / 2, 556, `HEAT ${run.heat + 1} UNLOCKED FOR ${hero.name.toUpperCase()}`, 26, { bold: true, origin: 0.5, color: C.red });
      this.tweens.add({ targets: t, alpha: 0.5, duration: 500, yoyo: true, repeat: -1 });
    }

    new Button(this, W / 2 - 150, 632, 260, 58, 'NEW RUN', C.accent, () => { session.run = null; go(this, 'HeroSelectScene'); }, 24);
    new Button(this, W / 2 + 150, 632, 260, 58, 'MAIN MENU', 0x4a4280, () => { session.run = null; go(this, 'MenuScene'); }, 24);
  }
}
