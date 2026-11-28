import Phaser from 'phaser';
import { CEvent, Combat, EnemyInst, Side, Statuses } from '../core/combat';
import { Intent, pickEncounter, StatusKey } from '../core/enemies';
import { FACE_INFO } from '../core/faces';
import { BattleKind } from '../core/rewards';
import { RNG } from '../core/rng';
import { addGold, hasRelic, healRun, runRng, RunState, saveRng } from '../core/run';
import { hintSeen, markHint, recordRunEnd } from '../core/save';
import { sfx } from '../gfx/audio';
import { BG_KEYS } from '../gfx/backgrounds';
import { addHud, ambient, burst, Button, C, Coach, DieView, enter, faceTip, floatText, go, H, hideTip, Hud, panel, Rect, tip, txt, W, wait } from '../gfx/ui';
import { currentRun } from '../state';

const GROUND = 452;
const HERO_X = 300;
const DIE = 92;
const DIE_Y = 640;

const STATUS_INFO: Record<StatusKey | 'freeze', { icon: string; name: string; desc: string; color: string }> = {
  poison: { icon: 'i_drop', name: 'Poison', desc: 'Takes this much damage at the start of its turn, then drops by 1.', color: '#7ec850' },
  burn: { icon: 'i_flame', name: 'Burn', desc: 'Takes this much damage at the start of its turn, then halves.', color: '#ff9a3c' },
  weak: { icon: 'i_weak', name: 'Weak', desc: 'Deals 25% less damage. Lasts this many turns.', color: '#c9a0ff' },
  vuln: { icon: 'i_vuln', name: 'Vulnerable', desc: 'Takes 50% more damage. Lasts this many turns.', color: '#ffb347' },
  str: { icon: 'i_str', name: 'Strength', desc: 'Attacks deal this much extra damage.', color: '#ff6b6b' },
  thorns: { icon: 'i_thorns', name: 'Thorns', desc: 'Attackers take this much damage per hit.', color: '#a8c070' },
  freeze: { icon: 'i_snow', name: 'Freeze', desc: 'This many of your dice will be frozen next turn.', color: '#8fc1ff' },
};

interface Unit {
  side: Side;
  box: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  ui: Phaser.GameObjects.Container;
  bar: Phaser.GameObjects.Graphics;
  hpText: Phaser.GameObjects.Text;
  blockIcon: Phaser.GameObjects.Image;
  blockText: Phaser.GameObjects.Text;
  statusBox: Phaser.GameObjects.Container;
  intentBox?: Phaser.GameObjects.Container;
  hp: number;
  maxHp: number;
  block: number;
  height: number;
  barW: number;
  dead: boolean;
}

export class BattleScene extends Phaser.Scene {
  private run!: RunState;
  private rng!: RNG;
  private c!: Combat;
  private kind: BattleKind = 'normal';
  private hud!: Hud;
  private hero!: Unit;
  private foes: Unit[] = [];
  private dice: DieView[] = [];
  private target = 0;
  private busy = true;
  private reticle!: Phaser.GameObjects.Image;
  private banner!: Phaser.GameObjects.Text;
  private rerollBtn!: Button;
  private mainBtn!: Button;
  private abilityBtn!: Button;
  private manaText!: Phaser.GameObjects.Text;
  private coach!: Coach;
  /** Tutorial step; -1 when the tutorial is off. */
  private tut = -1;
  private tutRerolls = 0;

  constructor() {
    super('BattleScene');
  }

  init(data: { kind?: BattleKind }): void {
    this.kind = data.kind ?? 'normal';
  }

  create(): void {
    this.run = currentRun();
    const run = this.run;
    this.rng = runRng(run);
    this.c = new Combat(run, pickEncounter(this.rng, run.act, this.kind), this.rng);
    const c = this.c;
    this.foes = [];
    this.dice = [];
    this.busy = true;
    this.target = 0;

    const bg = BG_KEYS[run.act];
    enter(this, bg);
    ambient(this, bg);
    this.hud = addHud(this, run, () => this.hero?.hp ?? run.hp);

    // Units
    this.hero = this.makeUnit('player', HERO_X, c.hero.sprite, 9, false, c.player.hp, c.player.maxHp, 170);
    this.hero.block = c.player.block;
    c.enemies.forEach((_, i) => this.foes.push(this.makeFoe(i)));
    this.layoutFoes(false);

    this.reticle = this.add.image(0, 0, 'i_weak').setScale(3).setTintFill(0xffd34d).setDepth(300);
    this.tweens.add({ targets: this.reticle, scale: 3.6, duration: 450, yoyo: true, repeat: -1 });

    // Tray
    panel(this, 16, 574, W - 32, 136, { alpha: 0.9 });
    this.banner = txt(this, W / 2, 546, '', 24, { bold: true, origin: 0.5, color: C.gold }).setDepth(350);
    const n = c.dice.length;
    const gap = 16;
    const total = n * DIE + (n - 1) * gap;
    c.dice.forEach((die, i) => {
      const v = new DieView(this, W / 2 - total / 2 + DIE / 2 + i * (DIE + gap), DIE_Y, DIE).setDepth(360);
      v.setInteractive({ useHandCursor: true });
      v.on('pointerup', () => this.clickDie(i));
      tip(this, v, () => {
        const [t, d] = faceTip(c.rolled[i], c.effectiveValue(i));
        return [t, `${d}\n${die.name}${die.plus ? ` +${die.plus}` : ''}${c.phase === 'roll' && !c.isFrozen(i) ? ' · click to hold' : ''}`];
      });
      this.dice.push(v);
    });

    const ab = c.hero.ability;
    this.add.image(64, 600, 'i_star').setScale(3);
    this.manaText = txt(this, 84, 600, '', 20, { bold: true, color: C.cyan, origin: [0, 0.5] });
    this.abilityBtn = new Button(this, 160, 664, 250, 56, `${ab.name} (${ab.cost})`, 0x1f8aa0, () => void this.useAbility(), 20);
    tip(this, this.abilityBtn, () => [ab.name, `${ab.desc}\nCosts ${ab.cost} mana. Gain mana from Focus faces.`]);
    this.rerollBtn = new Button(this, W - 150, 614, 240, 50, 'REROLL', 0x4a4280, () => void (this.c.phase === 'action' ? this.useAll() : this.reroll()), 20);
    tip(this, this.rerollBtn, () => (this.c.phase === 'action' ? ['Use all  [A]', 'Uses every remaining die, left to right, on the targeted enemy.'] : ['Reroll  [R]', 'Rerolls every die that is not held.']));
    this.mainBtn = new Button(this, W - 150, 674, 240, 56, 'FIGHT!', C.accent, () => this.mainAction(), 24);

    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '6') this.clickDie(Number(e.key) - 1);
      else if (e.key === 'r' || e.key === 'R') void this.reroll();
      else if (e.key === ' ' || e.key === 'Enter') this.mainAction();
      else if (e.key === 'a' || e.key === 'A') void this.useAll();
      else if (e.key === 'q' || e.key === 'Q') void this.useAbility();
      else if (e.key === 'Tab') { e.preventDefault(); this.cycleTarget(); }
    });

    if (this.kind === 'boss' || this.kind === 'elite') {
      const label = txt(this, W / 2, 250, this.kind === 'boss' ? c.enemies[0].name.toUpperCase() : 'ELITE ENCOUNTER', 52, { bold: true, origin: 0.5, color: C.red }).setDepth(800);
      this.tweens.add({ targets: label, alpha: 0, scale: 1.3, delay: 900, duration: 500, onComplete: () => label.destroy() });
    }

    this.coach = new Coach(this);
    this.tut = hintSeen('battle') ? -1 : 0;

    this.refresh();
    void this.beginTurn(true);
  }

  // ── Units ────────────────────────────────────────────────

  private makeUnit(side: Side, x: number, key: string, scale: number, flip: boolean, hp: number, maxHp: number, barW: number, name?: string): Unit {
    const box = this.add.container(x, GROUND).setDepth(side === 'player' ? 200 : 100 + (side as number));
    const sprite = this.add.image(0, 0, key).setOrigin(0.5, 1).setScale(scale).setFlipX(flip);
    const shadow = this.add.ellipse(0, 2, sprite.displayWidth * 0.8, 22, 0x000000, 0.35);
    shadow.setName('shadow');
    this.tweens.add({ targets: sprite, scaleY: scale * 1.04, duration: 800 + Math.random() * 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const ui = this.add.container(0, 0);
    const bar = this.add.graphics();
    const hpText = txt(this, 0, 25, '', 16, { bold: true, origin: 0.5 });
    const blockIcon = this.add.image(-barW / 2 - 6, 25, 'i_shield').setScale(4).setVisible(false);
    const blockText = txt(this, -barW / 2 - 6, 25, '', 17, { bold: true, origin: 0.5 }).setVisible(false);
    const statusBox = this.add.container(0, name ? 76 : 54);
    ui.add([bar, hpText, blockIcon, blockText, statusBox]);
    if (name) ui.add(txt(this, 0, 48, name, 15, { origin: 0.5, color: C.dim }));
    box.add([shadow, sprite, ui]);
    return { side, box, sprite, ui, bar, hpText, blockIcon, blockText, statusBox, hp, maxHp, block: 0, height: sprite.displayHeight, barW, dead: false };
  }

  private makeFoe(i: number): Unit {
    const e = this.c.enemies[i];
    const u = this.makeUnit(i, W + 200, e.sprite, Math.round(8 * e.scale), true, e.hp, e.maxHp, 150, e.name);
    u.block = e.block;
    u.intentBox = this.add.container(0, -u.height - 34);
    u.box.add(u.intentBox);
    const zone = this.add.zone(0, -u.height / 2, Math.max(140, u.sprite.displayWidth), u.height + 20).setInteractive({ useHandCursor: true });
    u.box.add(zone);
    zone.on('pointerup', () => {
      if (this.c.enemies[i].hp > 0) { this.target = i; sfx.hover(); this.refresh(); }
    });
    tip(this, zone, () => (this.c.enemies[i].hp > 0 ? [this.c.enemies[i].name, this.intentText(this.c.enemies[i])] : null));
    return u;
  }

  private layoutFoes(animate = true): void {
    const n = this.foes.length;
    const xs = n === 1 ? [930] : n === 2 ? [820, 1075] : [735, 930, 1125];
    this.foes.forEach((u, i) => {
      if (animate) this.tweens.add({ targets: u.box, x: xs[i], duration: 350, ease: 'Cubic.out' });
      else this.tweens.add({ targets: u.box, x: xs[i], duration: 450, delay: i * 120, ease: 'Back.out' });
    });
  }

  private unit(side: Side): Unit {
    return side === 'player' ? this.hero : this.foes[side];
  }

  private center(u: Unit): [number, number] {
    return [u.box.x, GROUND - u.height / 2];
  }

  private drawBar(u: Unit): void {
    const w = u.barW;
    const g = u.bar;
    const frac = Phaser.Math.Clamp(u.hp / u.maxHp, 0, 1);
    g.clear();
    g.fillStyle(0x0d0b1a, 1).fillRoundedRect(-w / 2 - 2, 13, w + 4, 24, 7);
    g.fillStyle(0x3a1a26, 1).fillRoundedRect(-w / 2, 15, w, 20, 5);
    if (frac > 0) {
      g.fillStyle(u.block > 0 ? 0x4a8ae0 : u.side === 'player' ? 0x3fae5a : 0xd9434f, 1).fillRoundedRect(-w / 2, 15, Math.max(8, w * frac), 20, 5);
      g.fillStyle(0xffffff, 0.18).fillRoundedRect(-w / 2 + 2, 17, Math.max(4, w * frac - 4), 6, 3);
    }
    u.hpText.setText(`${Math.max(0, u.hp)}/${u.maxHp}`);
    u.blockIcon.setVisible(u.block > 0);
    u.blockText.setVisible(u.block > 0).setText(String(u.block));
  }

  private drawStatuses(u: Unit, st: Statuses, freeze = 0): void {
    u.statusBox.removeAll(true);
    const items: [StatusKey | 'freeze', number][] = (Object.keys(st) as StatusKey[]).filter(k => st[k] > 0).map(k => [k, st[k]]);
    if (freeze > 0) items.push(['freeze', freeze]);
    const step = 50;
    items.forEach(([k, v], i) => {
      const info = STATUS_INFO[k];
      const x = (i - (items.length - 1) / 2) * step;
      const icon = this.add.image(x - 10, 0, info.icon).setScale(2).setInteractive();
      const t = txt(this, x + 4, 0, String(v), 17, { bold: true, color: info.color, origin: [0, 0.5] });
      tip(this, icon, () => [`${info.name} ${v}`, info.desc]);
      u.statusBox.add([icon, t]);
    });
  }

  private intentParts(e: EnemyInst): { icon: string; text: string; color: string }[] {
    const it: Intent = e.intent;
    const parts: { icon: string; text: string; color: string }[] = [];
    if (it.atk !== undefined) {
      const d = this.c.intentDamage(e);
      parts.push({ icon: 'i_sword', text: it.times && it.times > 1 ? `${d}×${it.times}` : `${d}`, color: C.red });
    }
    if (it.blk) parts.push({ icon: 'i_shield', text: `${it.blk}`, color: C.blue });
    if (it.str) parts.push({ icon: 'i_str', text: `+${it.str}`, color: C.red });
    if (it.heal) parts.push({ icon: 'i_heart', text: `${it.heal}`, color: C.green });
    if (it.apply) parts.push({ icon: STATUS_INFO[it.apply.s].icon, text: `${it.apply.v}`, color: STATUS_INFO[it.apply.s].color });
    if (it.summon) parts.push({ icon: 'i_skull', text: '+', color: C.purple });
    return parts;
  }

  private intentText(e: EnemyInst): string {
    const it = e.intent;
    const lines: string[] = [];
    if (it.atk !== undefined) lines.push(`Attacks for ${this.c.intentDamage(e)}${it.times && it.times > 1 ? ` × ${it.times}` : ''}.`);
    if (it.blk) lines.push(`Gains ${it.blk} block.`);
    if (it.str) lines.push(`Gains ${it.str} strength.`);
    if (it.heal) lines.push(`Heals ${it.heal} HP.`);
    if (it.apply) lines.push(it.apply.s === 'freeze' ? `Freezes ${it.apply.v} of your dice.` : `Applies ${it.apply.v} ${STATUS_INFO[it.apply.s].name.toLowerCase()} to you.`);
    if (it.summon) lines.push('Summons an ally.');
    return 'Next turn: ' + lines.join(' ');
  }

  private drawIntent(u: Unit, e: EnemyInst): void {
    const box = u.intentBox!;
    box.removeAll(true);
    if (e.hp <= 0) return;
    const parts = this.intentParts(e);
    const widths = parts.map(p => 30 + p.text.length * 13);
    const total = widths.reduce((a, b) => a + b, 0) + (parts.length - 1) * 8;
    const g = this.add.graphics();
    g.fillStyle(0x0d0b1a, 0.85).fillRoundedRect(-total / 2 - 10, -19, total + 20, 38, 10);
    g.lineStyle(2, 0x4a4280, 1).strokeRoundedRect(-total / 2 - 10, -19, total + 20, 38, 10);
    box.add(g);
    let x = -total / 2;
    parts.forEach((p, i) => {
      box.add(this.add.image(x + 11, 0, p.icon).setScale(2.5));
      box.add(txt(this, x + 27, 0, p.text, 20, { bold: true, color: p.color, origin: [0, 0.5] }));
      x += widths[i] + 8;
    });
  }

  // ── Refresh ──────────────────────────────────────────────

  private refreshDie(i: number): void {
    const c = this.c;
    const face = c.rolled[i];
    const blank = face?.k === 'blank';
    const locked = c.locked[i] && c.phase === 'roll';
    this.dice[i].setFace(face, c.effectiveValue(i), {
      locked,
      used: c.used[i] || (c.phase !== 'roll' && (blank || face === null)),
      boosted: c.combos.some(k => k.dice.includes(i)),
    });
    this.dice[i].setY(DIE_Y - (locked ? 16 : 0)).setAngle(0);
  }

  private refresh(): void {
    const c = this.c;
    const p = c.player;
    // Sync displayed numbers with the real state.
    this.hero.hp = p.hp;
    this.hero.block = p.block;
    this.drawBar(this.hero);
    this.drawStatuses(this.hero, p.st, p.freeze);
    this.foes.forEach((u, i) => {
      const e = c.enemies[i];
      u.hp = e.hp;
      u.block = e.block;
      this.drawBar(u);
      this.drawStatuses(u, e.st);
      this.drawIntent(u, e);
    });
    this.dice.forEach((_, i) => this.refreshDie(i));

    if (!(c.enemies[this.target]?.hp > 0)) this.target = Math.max(0, c.firstAliveIndex());
    const tu = this.foes[this.target];
    const showReticle = c.alive.length > 0 && (c.phase === 'roll' || c.phase === 'action');
    this.reticle.setVisible(showReticle);
    if (tu && showReticle) this.reticle.setPosition(tu.box.x, GROUND - tu.height - 74);

    this.manaText.setText(`${p.mana} mana`);
    const playerPhase = (c.phase === 'roll' || c.phase === 'action') && !this.busy;
    this.abilityBtn.setEnabled(playerPhase && c.canUseAbility());
    const anyUsable = c.dice.some((_, i) => c.canUse(i));
    if (c.phase === 'action') this.rerollBtn.setText('USE ALL').setColor(0x2f7a4a).setEnabled(playerPhase && anyUsable);
    else this.rerollBtn.setText(`REROLL (${c.rerollsLeft})`).setColor(0x4a4280).setEnabled(playerPhase && c.canReroll());
    this.mainBtn.setText(c.phase === 'roll' ? 'FIGHT!' : 'END TURN').setEnabled(playerPhase);
    const allSpent = c.phase === 'action' && c.dice.every((_, i) => !c.canUse(i)) && !c.canUseAbility();
    this.mainBtn.setColor(c.phase === 'roll' ? C.accent : allSpent ? 0x3fae5a : 0x8a5a2a);

    if (c.turn > 0 && c.combos.length && (c.phase === 'roll' || c.phase === 'action')) {
      this.banner.setColor(C.gold).setText(c.combos.map(k => `${k.label.toUpperCase()} ${k.mult > 1 ? `×${k.mult}` : `+${k.add}`}`).join('   ·   '));
    } else if (c.turn === 0 || this.busy) {
      this.banner.setText('');
    } else if (c.phase === 'roll') {
      this.banner.setColor(C.dim).setText(c.rerollsLeft > 0 ? 'Click dice to HOLD them, then REROLL the rest — match faces for combos' : 'Press FIGHT!');
    } else if (c.phase === 'action') {
      this.banner.setColor(C.dim).setText(allSpent ? 'Nothing left to do — END TURN' : 'Click a die to use it · click an enemy to change target');
    } else this.banner.setText('');
    this.hud.refresh();
    this.coachUpdate();
  }

  // ── Tutorial (first battle only) ─────────────────────────

  private coachUpdate(): void {
    const c = this.c;
    if (this.tut < 0 || this.busy || (c.phase !== 'roll' && c.phase !== 'action')) return;
    const n = c.dice.length;
    const diceRect: Rect = [W / 2, DIE_Y - 4, n * DIE + (n - 1) * 16 + 40, DIE + 60];
    if (this.tut === 0) return this.tutorialIntro(diceRect);

    const allSpent = c.phase === 'action' && c.dice.every((_, i) => !c.canUse(i));
    if (c.turn >= 2 && this.tut < 7) this.tut = 7;
    if (c.phase === 'action' && this.tut < 4) this.tut = 4;
    if (this.tut === 1 && c.locked.some(Boolean)) this.tut = 2;
    if (this.tut <= 2 && (c.rerollsLeft < this.tutRerolls || !c.canReroll())) this.tut = 3;
    if (this.tut === 4 && c.used.some(Boolean)) this.tut = 5;
    if ((this.tut === 4 || this.tut === 5) && allSpent) this.tut = 6;

    switch (this.tut) {
      case 1:
        this.coach.show('t1', { pos: [W / 2 - 230, 70], title: 'Hold dice', step: 'Step 1 of 5', target: diceRect, text: 'Click a die you want to KEEP. It gets a lock and will not be rerolled.\nTip: two dice with the same icon make a combo.' });
        break;
      case 2:
        this.coach.show('t2', { title: 'Reroll', step: 'Step 2 of 5', target: [W - 150, 614, 256, 64], text: 'Now press REROLL. Only the dice you did not lock are rolled again.' });
        break;
      case 3:
        this.coach.show('t3', { title: 'Lock in', step: 'Step 3 of 5', target: [W - 150, 676, 256, 70], text: 'You can hold and reroll again while rerolls remain. When you like your dice, press FIGHT!' });
        break;
      case 4:
        this.coach.show('t4', { pos: [W / 2 - 230, 70], title: 'Use your dice', step: 'Step 4 of 5', target: diceRect, text: 'Click a die to USE it. Swords hit the enemy under the yellow arrow. Shields give you block against its attack.' });
        break;
      case 5:
        this.coach.show('t5', { pos: [W / 2 - 230, 70], title: 'Use your dice', step: 'Step 4 of 5', target: diceRect, text: 'Keep going: use the rest of your dice, or press USE ALL on the right to use them all at once. Faded dice are spent or blank.' });
        break;
      case 6:
        this.coach.show('t6', { title: 'End your turn', step: 'Step 5 of 5', target: [W - 150, 676, 256, 70], text: 'No dice left. Press END TURN: the enemy does what its badge shows, then you roll all your dice again.' });
        break;
      case 7:
        this.busy = true;
        this.refreshButtonsBusy();
        this.coach.show('t7', {
          title: 'You have got it!',
          text: 'Roll  >  hold and reroll  >  FIGHT  >  use dice  >  END TURN. That is the whole loop.\n\nMatching faces make combos: Pair +2 each, Triple x2. Star faces give mana for your ability (bottom left).\n\nHover over anything to see what it does.',
          button: 'PLAY',
          onNext: () => this.endTutorial(),
        });
        break;
    }
  }

  private tutorialIntro(diceRect: Rect): void {
    const c = this.c;
    this.busy = true;
    this.refreshButtonsBusy();
    const foe = this.foes[Math.max(0, c.firstAliveIndex())];
    const foeRect: Rect = [foe.box.x, GROUND - foe.height / 2 - 24, Math.max(200, foe.sprite.displayWidth + 40), foe.height + 150];
    const heroRect: Rect = [HERO_X, GROUND - 56, 250, 300];
    const done = () => {
      this.tut = 1;
      this.tutRerolls = c.rerollsLeft;
      this.busy = false;
      this.refresh();
    };
    const third = () => this.coach.show('i3', { title: 'The enemy', target: foeRect, button: 'NEXT', onNext: done, text: `The badge above an enemy shows what it will do on ITS turn.\nThis one: ${this.intentText(c.enemies[Math.max(0, c.firstAliveIndex())]).replace('Next turn: ', '')}\nDefeat every enemy to win the battle.` });
    const second = () => this.coach.show('i2', { title: 'This is you', target: heroRect, button: 'NEXT', onNext: third, text: 'The bar under your hero is your health. If it runs out, the adventure is over.' });
    this.coach.show('i1', {
      title: 'Welcome, adventurer!',
      target: diceRect,
      button: 'NEXT',
      onNext: second,
      text: 'You fight with DICE. Every turn all of them are rolled.\nThe icon shows WHAT a die does, the number shows HOW MUCH:\nSword = damage   Shield = block\nHeart = heal   Star = mana',
    });
  }

  private endTutorial(): void {
    markHint('battle');
    this.tut = -1;
    this.coach.hide();
    this.busy = false;
    this.refresh();
  }

  // ── Player input ─────────────────────────────────────────

  private clickDie(i: number): void {
    const c = this.c;
    if (this.busy || i >= this.dice.length) return;
    if (c.phase === 'roll') {
      if (c.toggleLock(i)) { sfx.lock(); this.refresh(); } else this.deny(i);
    } else if (c.phase === 'action') {
      if (c.canUse(i)) void this.useDie(i); else this.deny(i);
    }
  }

  private deny(i: number): void {
    sfx.deny();
    const v = this.dice[i];
    this.tweens.add({ targets: v, x: v.x + 6, duration: 40, yoyo: true, repeat: 2 });
  }

  private cycleTarget(): void {
    const c = this.c;
    for (let k = 1; k <= c.enemies.length; k++) {
      const idx = (this.target + k) % c.enemies.length;
      if (c.enemies[idx].hp > 0) { this.target = idx; break; }
    }
    this.refresh();
  }

  private mainAction(): void {
    if (this.busy) return;
    if (this.c.phase === 'roll') this.confirm();
    else if (this.c.phase === 'action') void this.endTurn();
  }

  private confirm(): void {
    const c = this.c;
    c.confirm();
    this.refresh();
    if (c.combos.length) {
      sfx.combo();
      this.tweens.add({ targets: this.banner, scale: { from: 1.6, to: 1 }, duration: 320, ease: 'Back.out' });
      c.combos.forEach(k => k.dice.forEach(i => this.dice[i].pop()));
    } else sfx.click();
  }

  private async reroll(): Promise<void> {
    const c = this.c;
    if (this.busy || !c.canReroll()) return;
    this.busy = true;
    hideTip(this);
    const idx = c.dice.map((_, i) => i).filter(i => !c.locked[i] && !c.isFrozen(i));
    c.reroll();
    this.refreshButtonsBusy();
    await this.animateRoll(idx);
    this.busy = false;
    this.refresh();
    if (c.rerollsLeft === 0) this.confirm();
  }

  private refreshButtonsBusy(): void {
    this.rerollBtn.setEnabled(false);
    this.mainBtn.setEnabled(false);
    this.abilityBtn.setEnabled(false);
  }

  private animateRoll(indices: number[]): Promise<void[]> {
    sfx.roll();
    return Promise.all(indices.map((i, n) => new Promise<void>(res => {
      const v = this.dice[i];
      const faces = this.c.dice[i].faces;
      const total = 6 + n * 2;
      let ticks = 0;
      this.time.addEvent({
        delay: 55,
        repeat: total,
        callback: () => {
          ticks++;
          if (ticks <= total) {
            v.setFace(Phaser.Utils.Array.GetRandom(faces));
            v.setAngle(Phaser.Math.Between(-20, 20)).setY(DIE_Y - Phaser.Math.Between(6, 26));
          } else {
            this.refreshDie(i);
            v.pop();
            sfx.land();
            res();
          }
        },
      });
    })));
  }

  private async fly(fromX: number, fromY: number, to: [number, number], icon: string): Promise<void> {
    if (!icon) return;
    const im = this.add.image(fromX, fromY, icon).setScale(5).setDepth(700);
    await new Promise<void>(res => this.tweens.add({
      targets: im, x: to[0], y: to[1], scale: 3, duration: 200, ease: 'Cubic.in',
      onComplete: () => { im.destroy(); res(); },
    }));
  }

  private async useDie(i: number): Promise<void> {
    const c = this.c;
    this.busy = true;
    hideTip(this);
    const face = c.rolled[i]!;
    const info = FACE_INFO[face.k];
    const v = this.dice[i];
    const dest: [number, number] = info.targeted ? this.center(this.foes[this.target]) : face.k === 'sweep' ? [930, GROUND - 90] : this.center(this.hero);
    const events = c.useDie(i, this.target);
    this.refreshDie(i);
    this.refreshButtonsBusy();
    await this.fly(v.x, v.y, dest, info.icon);
    await this.play(events);
    this.busy = false;
    this.afterAction();
  }

  /** Use every remaining die, left to right, on the current target. */
  private async useAll(): Promise<void> {
    const c = this.c;
    if (this.busy || c.phase !== 'action') return;
    for (let i = 0; i < c.dice.length; i++) {
      if (this.busy || c.phase !== 'action') break;
      if (c.canUse(i)) await this.useDie(i);
    }
  }

  private async useAbility(): Promise<void> {
    const c = this.c;
    if (this.busy || !c.canUseAbility()) return;
    this.busy = true;
    hideTip(this);
    const events = c.useAbility(this.target);
    this.refreshButtonsBusy();
    this.cameras.main.flash(160, 64, 200, 224);
    await this.play(events);
    this.busy = false;
    this.afterAction();
  }

  private afterAction(): void {
    if (this.c.phase === 'won') void this.win();
    else if (this.c.phase === 'lost') void this.lose();
    else this.refresh();
  }

  // ── Turn flow ────────────────────────────────────────────

  private async beginTurn(first = false): Promise<void> {
    const c = this.c;
    this.busy = true;
    if (first) await wait(this, this.kind === 'boss' || this.kind === 'elite' ? 1300 : 650);
    const events = c.startTurn();
    await this.play(events);
    if (c.phase === 'lost') return void this.lose();
    if (c.phase === 'won') return void this.win();
    this.dice.forEach((_, i) => this.refreshDie(i));
    this.refreshButtonsBusy();
    await this.animateRoll(c.dice.map((_, i) => i).filter(i => !c.isFrozen(i)));
    this.busy = false;
    this.refresh();
    if (c.rerollsLeft === 0) this.confirm();
  }

  private async endTurn(): Promise<void> {
    const c = this.c;
    this.busy = true;
    hideTip(this);
    this.coach.hide();
    c.endTurn();
    this.refresh();
    await wait(this, 250);
    for (let i = 0; i < c.enemies.length; i++) {
      if ((c.phase as string) !== 'enemy') break;
      if (c.enemies[i].hp <= 0) continue;
      const events = c.enemyAct(i);
      await this.play(events);
      this.refresh();
      await wait(this, 260);
    }
    if ((c.phase as string) === 'lost') return void this.lose();
    if ((c.phase as string) === 'won') return void this.win();
    await this.beginTurn();
  }

  // ── Event playback ───────────────────────────────────────

  private async play(events: CEvent[]): Promise<void> {
    for (const e of events) {
      switch (e.t) {
        case 'attack': {
          const u = this.unit(e.from);
          const dir = e.from === 'player' ? 1 : -1;
          this.tweens.add({ targets: u.sprite, x: dir * 56, duration: 90, yoyo: true, ease: 'Quad.out' });
          await wait(this, 100);
          break;
        }
        case 'dmg': {
          const u = this.unit(e.to);
          const [x, y] = this.center(u);
          u.hp -= e.amount;
          u.block = Math.max(0, u.block - e.blocked);
          this.drawBar(u);
          if (e.amount > 0) {
            const color = e.kind === 'poison' ? '#7ec850' : e.kind === 'burn' ? '#ff9a3c' : e.kind === 'thorns' ? '#a8c070' : '#ff5a5a';
            floatText(this, x, y - 30, `-${e.amount}`, color, e.amount >= 15 ? 46 : 34);
            u.sprite.setTintFill(0xffffff);
            this.time.delayedCall(90, () => u.sprite.clearTint());
            this.tweens.add({ targets: u.sprite, x: e.to === 'player' ? -12 : 12, duration: 50, yoyo: true, repeat: 1 });
            burst(this, x, y, e.kind === 'poison' ? 0x7ec850 : e.kind === 'burn' ? 0xff7a1a : 0xff5a5a, Math.min(26, 6 + e.amount));
            if (e.kind === 'poison') sfx.poison(); else if (e.kind === 'burn') sfx.burn(); else if (e.amount >= 12) sfx.bigHit(); else sfx.hit();
            if (e.to === 'player') this.cameras.main.shake(140, 0.004 + Math.min(0.012, e.amount * 0.0006));
            else if (e.amount >= 12) this.cameras.main.shake(100, 0.005);
          } else if (e.blocked > 0) {
            floatText(this, x, y - 30, 'Blocked', C.blue, 26);
            sfx.block();
          }
          await wait(this, 230);
          break;
        }
        case 'block': {
          const u = this.unit(e.to);
          const [x, y] = this.center(u);
          u.block += e.amount;
          this.drawBar(u);
          floatText(this, x, y - 30, `+${e.amount} block`, C.blue, 26);
          sfx.block();
          await wait(this, 170);
          break;
        }
        case 'heal': {
          const u = this.unit(e.to);
          const [x, y] = this.center(u);
          u.hp = Math.min(u.maxHp, u.hp + e.amount);
          this.drawBar(u);
          if (e.amount > 0) { floatText(this, x, y - 30, `+${e.amount}`, C.green, 32); burst(this, x, y, 0x7ee08a, 10, 140); sfx.heal(); }
          await wait(this, 170);
          break;
        }
        case 'status': {
          const u = this.unit(e.to);
          const [x, y] = this.center(u);
          const info = STATUS_INFO[e.status];
          floatText(this, x, y - 50, `${info.name} ${e.amount}`, info.color, 24);
          if (e.status === 'str' || e.status === 'thorns') sfx.mana(); else sfx.debuff();
          await wait(this, 190);
          break;
        }
        case 'mana': {
          const [x, y] = this.center(this.hero);
          floatText(this, x, y - 40, `+${e.amount} mana`, C.cyan, 26);
          this.manaText.setText(`${this.c.player.mana} mana`);
          sfx.mana();
          await wait(this, 150);
          break;
        }
        case 'gold': {
          const [x, y] = this.center(this.hero);
          floatText(this, x, y - 40, `+${e.amount} gold`, C.gold, 26);
          sfx.coin();
          await wait(this, 150);
          break;
        }
        case 'text': {
          const [x, y] = this.center(this.unit(e.to));
          floatText(this, x, y - 90, e.text, e.color ?? C.text, 30);
          await wait(this, 200);
          break;
        }
        case 'death': {
          const u = this.unit(e.to);
          if (e.to !== 'player' && !u.dead) {
            u.dead = true;
            const [x, y] = this.center(u);
            sfx.death();
            burst(this, x, y, 0xffffff, 24, 300);
            this.tweens.killTweensOf(u.sprite);
            this.tweens.add({ targets: u.sprite, alpha: 0, y: 24, duration: 380 });
            this.tweens.add({ targets: [u.ui, u.box.getByName('shadow')], alpha: 0, duration: 250 });
            u.intentBox?.removeAll(true);
            await wait(this, 300);
          }
          break;
        }
        case 'summon': {
          const old = this.foes[e.idx];
          if (old) old.box.destroy();
          const u = this.makeFoe(e.idx);
          this.foes[e.idx] = u;
          this.layoutFoes();
          sfx.debuff();
          await wait(this, 400);
          const [x, y] = this.center(u);
          burst(this, x, y, 0xc9a0ff, 16);
          break;
        }
      }
    }
  }

  // ── End ──────────────────────────────────────────────────

  private async win(): Promise<void> {
    const run = this.run;
    this.busy = true;
    hideTip(this);
    this.coach.hide();
    if (this.tut >= 0) markHint('battle');
    this.refresh();
    this.refreshButtonsBusy();
    await wait(this, 450);
    sfx.win();
    const t = txt(this, W / 2, 280, 'VICTORY', 96, { bold: true, origin: 0.5, color: C.gold }).setDepth(900).setScale(0.2);
    this.tweens.add({ targets: t, scale: 1, duration: 420, ease: 'Back.out' });
    burst(this, W / 2, 280, 0xffd34d, 40, 420);
    addGold(run, this.c.goldGained);
    if (hasRelic(run, 'medkit')) healRun(run, 6);
    saveRng(run, this.rng);
    await wait(this, 1100);
    go(this, 'RewardScene', { kind: this.kind });
  }

  private async lose(): Promise<void> {
    const run = this.run;
    this.busy = true;
    hideTip(this);
    this.coach.hide();
    this.refresh();
    this.refreshButtonsBusy();
    sfx.lose();
    this.tweens.killTweensOf(this.hero.sprite);
    this.tweens.add({ targets: this.hero.sprite, angle: -90, alpha: 0.4, duration: 600, ease: 'Cubic.in' });
    this.add.rectangle(0, 0, W, H, 0x200008, 0).setOrigin(0).setDepth(880);
    const t = txt(this, W / 2, 280, 'DEFEATED', 96, { bold: true, origin: 0.5, color: C.red }).setDepth(900).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 700 });
    run.over = true;
    run.won = false;
    recordRunEnd(run);
    await wait(this, 1700);
    go(this, 'EndScene', { unlocked: false });
  }
}
