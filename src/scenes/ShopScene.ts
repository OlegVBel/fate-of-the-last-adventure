import Phaser from 'phaser';
import { DICE, forgeDie, makeDie, MAX_DICE } from '../core/dice';
import { RELICS } from '../core/relics';
import { generateShop, ShopItem } from '../core/rewards';
import { RNG } from '../core/rng';
import { addDie, addGold, addRelic, healRun, runRng, RunState, saveRng } from '../core/run';
import { sfx } from '../gfx/audio';
import { BG_KEYS } from '../gfx/backgrounds';
import { addHud, ambient, Button, C, dieFaces as faceRow, enter, faceTip, go, H, hintOnce, Hud, panel, pickDie, tip, txt, W } from '../gfx/ui';
import { currentRun } from '../state';


const SERVICES = {
  forge: { name: 'Forge', desc: '+1 to every face of a die', icon: 'r_axe', tint: 0xff9a3c },
  remove: { name: 'Scrap', desc: 'Remove a die from your set', icon: 'r_die', tint: 0xff6b6b },
  heal: { name: 'Hot Meal', desc: 'Heal 30% of max HP', icon: 'i_heart', tint: 0xffffff },
};

export class ShopScene extends Phaser.Scene {
  private run!: RunState;
  private rng!: RNG;
  private items: ShopItem[] = [];
  private hud!: Hud;
  private buttons: { item: ShopItem; btn: Button }[] = [];

  constructor() {
    super('ShopScene');
  }

  create(): void {
    this.run = currentRun();
    const run = this.run;
    this.rng = runRng(run);
    this.items = generateShop(run, this.rng);
    this.buttons = [];
    const bg = BG_KEYS[run.act];
    enter(this, bg, 0.72);
    ambient(this, bg);
    this.hud = addHud(this, run);

    txt(this, W / 2, 88, 'THE MERCHANT', 34, { bold: true, origin: 0.5, color: C.gold });
    txt(this, W / 2, 120, '"Everything has a price, adventurer."', 17, { origin: 0.5, color: C.dim });

    const cw = 380;
    const rowH = 158;
    this.items.forEach((item, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = W / 2 + (col - 1) * (cw + 20);
      const top = 146 + row * (rowH + 8);
      panel(this, cx - cw / 2, top, cw, rowH);
      if (item.kind === 'die') {
        const def = DICE[item.id];
        txt(this, cx - cw / 2 + 18, top + 12, def.name, 20, { bold: true, color: def.rarity === 'rare' ? C.gold : def.rarity === 'uncommon' ? C.green : C.text });
        txt(this, cx - cw / 2 + 18, top + 38, `${def.rarity} die`, 14, { color: C.dim });
        const { views } = faceRow(this, def, cx - 0, top + 90, 46, 6);
        views.forEach((v, fi) => { v.setInteractive(); tip(this, v, () => faceTip(def.faces[fi])); });
      } else if (item.kind === 'relic') {
        const r = RELICS[item.id];
        this.add.image(cx - cw / 2 + 52, top + 86, r.icon).setScale(7).setTint(r.tint);
        txt(this, cx - cw / 2 + 100, top + 14, r.name, 20, { bold: true, color: r.rarity === 'rare' ? C.gold : r.rarity === 'uncommon' ? C.green : C.text });
        txt(this, cx - cw / 2 + 100, top + 42, r.desc, 16, { wrap: cw - 120 });
      } else {
        const s = SERVICES[item.id];
        this.add.image(cx - cw / 2 + 52, top + 86, s.icon).setScale(7).setTint(s.tint);
        txt(this, cx - cw / 2 + 100, top + 14, s.name, 20, { bold: true, color: C.cyan });
        txt(this, cx - cw / 2 + 100, top + 42, s.desc, 16, { wrap: cw - 120 });
      }
      const btn = new Button(this, cx + cw / 2 - 74, top + rowH - 30, 124, 38, `${item.price} g`, 0xb8860b, () => this.buy(item), 18);
      this.buttons.push({ item, btn });
    });

    new Button(this, W / 2, H - 28, 220, 40, 'LEAVE SHOP', C.accent, () => { saveRng(run, this.rng); go(this, 'MapScene'); }, 18);
    this.refresh();
    hintOnce(this, 'shop', { title: 'The merchant', text: 'Spend the gold you earn in battles.\n\nTop row: new dice. Middle row: relics (permanent bonuses). Bottom row: services. Forge makes a die stronger, Scrap removes a weak die, Hot Meal heals you.\n\nPress LEAVE SHOP when you are done.' });
  }

  private blocked(item: ShopItem): string | null {
    const run = this.run;
    if (item.sold) return 'SOLD';
    if (item.kind === 'die' && run.dice.length >= MAX_DICE) return 'FULL';
    if (item.kind === 'service' && item.id === 'remove' && run.dice.length <= 3) return 'MIN 3';
    if (item.kind === 'service' && item.id === 'heal' && run.hp >= run.maxHp) return 'FULL HP';
    return null;
  }

  private refresh(): void {
    for (const { item, btn } of this.buttons) {
      const why = this.blocked(item);
      btn.setText(why ?? `${item.price} g`).setEnabled(!why && this.run.gold >= item.price);
    }
    this.hud.refresh();
  }

  private buy(item: ShopItem): void {
    const run = this.run;
    if (this.blocked(item) || run.gold < item.price) { sfx.deny(); return; }
    const pay = () => { addGold(run, -item.price); item.sold = true; sfx.buy(); this.refresh(); };
    if (item.kind === 'die') { addDie(run, makeDie(item.id, this.rng)); pay(); }
    else if (item.kind === 'relic') { addRelic(run, item.id); pay(); }
    else if (item.id === 'heal') { healRun(run, Math.ceil(run.maxHp * 0.3)); pay(); }
    else if (item.id === 'forge') {
      pickDie(this, run, { title: 'Forge a die', subtitle: 'Every face of the chosen die gets +1', mode: 'die', cancel: 'Cancel', onPick: d => { forgeDie(run.dice[d]); pay(); } });
    } else {
      pickDie(this, run, { title: 'Scrap a die', subtitle: 'The chosen die is removed for good', mode: 'die', cancel: 'Cancel', onPick: d => { run.dice.splice(d, 1); pay(); } });
    }
  }
}
