import Phaser from 'phaser';
import { forgeDie } from '../core/dice';
import { EventOutcome, GameEvent, pickEvent } from '../core/events';
import { RELICS } from '../core/relics';
import { randomRelic } from '../core/rewards';
import { RNG } from '../core/rng';
import { addGold, addRelic, healRun, runRng, RunState, saveRng } from '../core/run';
import { sfx } from '../gfx/audio';
import { BG_KEYS } from '../gfx/backgrounds';
import { addHud, ambient, burst, Button, C, enter, go, hintOnce, Hud, panel, pickDie, txt, W, wait } from '../gfx/ui';
import { currentRun, session } from '../state';

type RoomType = 'rest' | 'treasure' | 'event';

/** Non-combat rooms: campfire, treasure chest and story events. */
export class RoomScene extends Phaser.Scene {
  private run!: RunState;
  private rng!: RNG;
  private type: RoomType = 'event';
  private hud!: Hud;
  private body!: Phaser.GameObjects.Text;
  private opts: Phaser.GameObjects.GameObject[] = [];
  private art!: Phaser.GameObjects.Image;

  constructor() {
    super('RoomScene');
  }

  init(data: { type?: RoomType }): void {
    this.type = data.type ?? 'event';
  }

  create(): void {
    this.run = currentRun();
    this.rng = runRng(this.run);
    this.opts = [];
    const bg = BG_KEYS[this.run.act];
    enter(this, bg, 0.7);
    ambient(this, bg);
    this.hud = addHud(this, this.run);
    panel(this, W / 2 - 430, 96, 860, 560);
    this.add.image(W / 2, 228, 'glow').setDisplaySize(260, 260).setAlpha(0.3).setBlendMode('ADD').setTint(0xffd34d);
    this.art = this.add.image(W / 2, 228, 'i_camp').setScale(12);
    this.tweens.add({ targets: this.art, y: 220, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.body = txt(this, W / 2, 372, '', 20, { origin: [0.5, 0], wrap: 760, align: 'center' });

    if (this.type === 'rest') this.rest();
    else if (this.type === 'treasure') this.treasure();
    else this.event(pickEvent(this.rng, session.seenEvents));
  }

  private title(s: string): void {
    txt(this, W / 2, 128, s, 34, { bold: true, origin: 0.5, color: C.gold });
  }

  private clearOpts(): void {
    this.opts.forEach(o => o.destroy());
    this.opts = [];
  }

  private option(i: number, n: number, label: string, hint: string, enabled: boolean, fn: () => void): void {
    const y = 648 - (n - i) * 66 + 26;
    const b = new Button(this, W / 2, y, 720, 54, '', enabled ? 0x4a4280 : 0x2a2640, fn, 20).setEnabled(enabled);
    b.label.setText(label).setX(-340).setOrigin(0, 0.5);
    const h = txt(this, W / 2 + 340, y - 2, hint, 16, { color: enabled ? C.gold : C.dim, origin: [1, 0.5] });
    this.opts.push(b, h);
  }

  private done(text: string): void {
    this.clearOpts();
    this.body.setText(text);
    this.hud.refresh();
    this.opts.push(new Button(this, W / 2, 606, 260, 54, 'CONTINUE', C.accent, () => { saveRng(this.run, this.rng); go(this, 'MapScene'); }));
  }

  // ── Campfire ─────────────────────────────────────────────

  private rest(): void {
    const run = this.run;
    this.title('CAMPFIRE');
    this.art.setTexture('i_camp');
    this.body.setText('The fire crackles. For a moment, the road ahead feels a little less dark.');
    const heal = Math.ceil(run.maxHp * (run.heat >= 5 ? 0.2 : 0.3));
    hintOnce(this, 'rest', { title: 'Campfire', text: 'A safe place. Choose ONE:\n\nREST heals you. Your health does not come back between battles, so this matters.\nFORGE permanently adds +1 to every face of one die.' });
    this.option(0, 2, 'Rest', `Heal ${heal} HP`, run.hp < run.maxHp, () => {
      const got = healRun(run, heal);
      sfx.heal();
      burst(this, W / 2, 228, 0x7ee08a, 24);
      this.done(`You sleep by the fire and recover ${got} HP.`);
    });
    this.option(1, 2, 'Forge', '+1 to every face of a die', true, () => {
      pickDie(this, run, {
        title: 'Forge a die', subtitle: 'Every face of the chosen die gets +1', mode: 'die', cancel: 'Back',
        onPick: d => { forgeDie(run.dice[d]); sfx.buy(); this.done(`You hammer your ${run.dice[d].name} by firelight. It is now +${run.dice[d].plus}.`); },
      });
    });
  }

  // ── Treasure ─────────────────────────────────────────────

  private treasure(): void {
    const run = this.run;
    this.title('TREASURE');
    this.art.setTexture('i_chest');
    this.body.setText('A chest, untouched by time, waits in the middle of the room.');
    this.option(0, 1, 'Open the chest', 'A relic awaits', true, () => {
      const id = randomRelic(run, this.rng);
      sfx.win();
      burst(this, W / 2, 228, 0xffd34d, 36, 320);
      if (!id) { addGold(run, 50); this.done('The chest holds 50 gold.'); return; }
      addRelic(run, id);
      const r = RELICS[id];
      this.art.setTexture(r.icon).setTint(r.tint);
      this.done(`You found ${r.name}!\n\n${r.desc}`);
    });
  }

  // ── Events ───────────────────────────────────────────────

  private event(ev: GameEvent): void {
    const run = this.run;
    session.seenEvents.push(ev.id);
    this.title(ev.title.toUpperCase());
    this.art.setTexture(ev.art);
    if (ev.art.startsWith('r_')) this.art.setTint(0xffd34d);
    if (!ev.art.startsWith('i_') && !ev.art.startsWith('r_')) this.art.setScale(8);
    this.body.setText(ev.text);
    ev.options.forEach((o, i) => {
      const can = !o.can || o.can(run);
      this.option(i, ev.options.length, o.label, o.hint, can, () => void this.resolve(o.act(run, this.rng)));
    });
  }

  private async resolve(out: EventOutcome): Promise<void> {
    const run = this.run;
    this.clearOpts();
    this.hud.refresh();
    if (out.roll !== undefined) {
      this.body.setText('');
      const die = txt(this, W / 2, 470, '?', 84, { bold: true, origin: 0.5, color: C.gold });
      sfx.roll();
      for (let i = 0; i < 12; i++) {
        die.setText(String(Phaser.Math.Between(1, 6))).setAngle(Phaser.Math.Between(-15, 15));
        await wait(this, 60);
      }
      die.setText(String(out.roll)).setAngle(0);
      sfx.land();
      this.tweens.add({ targets: die, scale: { from: 1.6, to: 1 }, duration: 250, ease: 'Back.out' });
      await wait(this, 800);
      die.destroy();
    }
    if (out.pick === 'forge') {
      pickDie(this, run, { title: 'Forge a die', subtitle: 'Every face of the chosen die gets +1', mode: 'die', onPick: d => { forgeDie(run.dice[d]); sfx.buy(); this.done(`${out.text}\n\nYour ${run.dice[d].name} is now +${run.dice[d].plus}.`); } });
    } else if (out.pick === 'remove') {
      pickDie(this, run, { title: 'Sell a die', subtitle: 'The chosen die is gone for good', mode: 'die', onPick: d => { const [gone] = run.dice.splice(d, 1); sfx.coin(); this.done(`${out.text}\n\nShe takes your ${gone.name} and counts out 45 gold.`); } });
    } else {
      this.done(out.text);
    }
  }
}
