import Phaser from 'phaser';
import { DICE, forgeDie, makeDie } from '../core/dice';
import { FACE_INFO, faceLabel } from '../core/faces';
import { RELICS } from '../core/relics';
import { BattleKind, generateReward, Reward, RewardChoice } from '../core/rewards';
import { RNG } from '../core/rng';
import { addDie, addGold, addRelic, nextAct, runRng, RunState, saveRng } from '../core/run';
import { recordRunEnd } from '../core/save';
import { sfx } from '../gfx/audio';
import { BG_KEYS } from '../gfx/backgrounds';
import { addHud, ambient, Button, C, DieView, enter, faceTip, go, H, hintOnce, Hud, pickDie, tip, txt, W } from '../gfx/ui';
import { currentRun } from '../state';

const RARITY_COLOR: Record<string, string> = { common: '#c9c2b0', uncommon: '#7ee08a', rare: '#ffd34d', boss: '#ff6b6b' };

export class RewardScene extends Phaser.Scene {
  private run!: RunState;
  private rng!: RNG;
  private kind: BattleKind = 'normal';
  private reward!: Reward;
  private hud!: Hud;
  private layer!: Phaser.GameObjects.Container;

  constructor() {
    super('RewardScene');
  }

  init(data: { kind?: BattleKind }): void {
    this.kind = data.kind ?? 'normal';
  }

  create(): void {
    this.run = currentRun();
    const run = this.run;
    this.rng = runRng(run);
    this.reward = generateReward(run, this.rng, this.kind);
    const bg = BG_KEYS[run.act];
    enter(this, bg, 0.7);
    ambient(this, bg);
    this.hud = addHud(this, run);

    txt(this, W / 2, 104, this.kind === 'boss' ? 'BOSS DEFEATED!' : 'VICTORY!', 48, { bold: true, origin: 0.5, color: C.gold });
    const goldT = txt(this, W / 2, 156, `+${this.reward.gold} gold`, 26, { bold: true, origin: 0.5, color: C.gold });
    this.tweens.add({ targets: goldT, scale: { from: 1.5, to: 1 }, duration: 300, ease: 'Back.out' });
    addGold(run, this.reward.gold);
    sfx.coin();
    this.hud.refresh();

    this.layer = this.add.container(0, 0);
    if (this.reward.relics.length) this.showRelics(); else this.showChoices();
  }

  private card(cx: number, cy: number, w: number, h: number, onClick: () => void, border = C.line): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    const draw = (hot: boolean) => {
      g.clear();
      g.fillStyle(0x000000, 0.35).fillRoundedRect(cx - w / 2 + 4, cy - h / 2 + 6, w, h, 14);
      g.fillStyle(hot ? C.panelHi : C.panel, 0.97).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 14);
      g.lineStyle(hot ? 4 : 2, hot ? 0xffd34d : border, 1).strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 14);
    };
    draw(false);
    const zone = this.add.zone(cx, cy, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => { draw(true); sfx.hover(); });
    zone.on('pointerout', () => draw(false));
    zone.on('pointerup', () => { sfx.click(); onClick(); });
    this.layer.add([g, zone]);
    return g;
  }

  private showRelics(): void {
    this.layer.removeAll(true);
    this.layer.add(txt(this, W / 2, 214, 'Choose a relic', 24, { origin: 0.5 }));
    hintOnce(this, 'relic', { title: 'Relics', text: 'Relics are permanent bonuses that last for the whole run. Pick one. Your relics are shown in the top bar; hover them to read what they do.' });
    const ids = this.reward.relics;
    const cw = 290;
    ids.forEach((id, i) => {
      const r = RELICS[id];
      const cx = W / 2 + (i - (ids.length - 1) / 2) * (cw + 26);
      const cy = 410;
      this.card(cx, cy, cw, 300, () => {
        addRelic(this.run, id);
        sfx.buy();
        this.hud.refresh();
        this.showChoices();
      });
      const icon = this.add.image(cx, cy - 76, r.icon).setScale(9).setTint(r.tint);
      this.tweens.add({ targets: icon, y: icon.y - 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.layer.add([
        this.add.image(cx, cy - 76, 'glow').setDisplaySize(190, 190).setTint(r.tint).setAlpha(0.35).setBlendMode('ADD'),
        icon,
        txt(this, cx, cy + 8, r.name, 22, { bold: true, origin: 0.5, color: RARITY_COLOR[r.rarity] }),
        txt(this, cx, cy + 36, r.rarity.toUpperCase(), 13, { origin: 0.5, color: C.dim }),
        txt(this, cx, cy + 58, r.desc, 17, { origin: [0.5, 0], wrap: cw - 40, align: 'center' }),
      ]);
    });
  }

  private showChoices(): void {
    this.layer.removeAll(true);
    this.layer.add(txt(this, W / 2, 214, 'Choose one reward', 24, { origin: 0.5 }));
    hintOnce(this, 'reward', {
      title: 'Rewards',
      text: 'After every battle you pick ONE reward. This is how you grow stronger.\n\nNEW DIE: one more die to roll every turn (you can hold up to 6).\nENCHANT: replace one face of a die you own with a better one. Great for getting rid of blank faces.\n\nHover a face to see what it does.',
    });
    const cw = 300;
    const ch = 320;
    const choices = this.reward.choices;
    choices.forEach((choice, i) => {
      const cx = W / 2 + (i - (choices.length - 1) / 2) * (cw + 26);
      const cy = 420;
      this.card(cx, cy, cw, ch, () => this.take(choice));
      if (choice.type === 'die') {
        const def = DICE[choice.id];
        this.layer.add([
          txt(this, cx, cy - 132, 'NEW DIE', 14, { origin: 0.5, color: C.dim, bold: true }),
          txt(this, cx, cy - 104, def.name, 24, { bold: true, origin: 0.5, color: RARITY_COLOR[def.rarity] }),
          txt(this, cx, cy + 130, def.rarity.toUpperCase(), 14, { origin: 0.5, color: C.dim }),
        ]);
        def.faces.forEach((face, k) => {
          const v = new DieView(this, cx + ((k % 3) - 1) * 82, cy - 30 + Math.floor(k / 3) * 84, 70).setFace(face);
          v.setInteractive();
          tip(this, v, () => faceTip(face));
          this.layer.add(v);
        });
      } else if (choice.type === 'face') {
        const v = new DieView(this, cx, cy - 20, 120).setFace(choice.face);
        this.tweens.add({ targets: v, angle: { from: -5, to: 5 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.layer.add([
          txt(this, cx, cy - 132, 'ENCHANT', 14, { origin: 0.5, color: C.dim, bold: true }),
          txt(this, cx, cy - 104, faceLabel(choice.face), 24, { bold: true, origin: 0.5, color: C.purple }),
          v,
          txt(this, cx, cy + 68, `Replace one face of a die.\n${FACE_INFO[choice.face.k].desc(choice.face.v)}`, 16, { origin: [0.5, 0], wrap: cw - 40, align: 'center' }),
        ]);
      } else {
        const icon = this.add.image(cx, cy - 20, 'r_axe').setScale(11).setTint(0xff9a3c);
        this.layer.add([
          txt(this, cx, cy - 132, 'FORGE', 14, { origin: 0.5, color: C.dim, bold: true }),
          txt(this, cx, cy - 104, 'Sharpen a Die', 24, { bold: true, origin: 0.5, color: '#ff9a3c' }),
          icon,
          txt(this, cx, cy + 68, 'Choose a die: every face gets +1.', 16, { origin: [0.5, 0], wrap: cw - 40, align: 'center' }),
        ]);
      }
    });
    this.layer.add(new Button(this, W / 2, H - 56, 220, 46, 'SKIP  (+8 gold)', 0x4a4280, () => {
      addGold(this.run, 8);
      this.finish();
    }, 18));
  }

  private take(choice: RewardChoice): void {
    const run = this.run;
    if (choice.type === 'die') {
      addDie(run, makeDie(choice.id, this.rng));
      sfx.buy();
      this.finish();
    } else if (choice.type === 'face') {
      pickDie(this, run, {
        title: `Enchant: ${faceLabel(choice.face)}`,
        mode: 'face',
        cancel: 'Back',
        onPick: (d, fi) => { run.dice[d].faces[fi] = { ...choice.face }; sfx.buy(); this.finish(); },
      });
    } else {
      pickDie(this, run, {
        title: 'Forge a die',
        subtitle: 'Every face of the chosen die gets +1',
        mode: 'die',
        cancel: 'Back',
        onPick: d => { forgeDie(run.dice[d]); sfx.buy(); this.finish(); },
      });
    }
  }

  private finish(): void {
    const run = this.run;
    if (this.kind === 'boss') {
      if (run.act >= 3) {
        run.over = true;
        run.won = true;
        saveRng(run, this.rng);
        const unlocked = recordRunEnd(run);
        go(this, 'EndScene', { unlocked });
        return;
      }
      nextAct(run, this.rng);
    }
    saveRng(run, this.rng);
    go(this, 'MapScene');
  }
}
