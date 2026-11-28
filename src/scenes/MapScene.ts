import Phaser from 'phaser';
import { ACT_NAMES } from '../core/enemies';
import { MapNode, NodeType, reachableFrom } from '../core/map';
import { RunState } from '../core/run';
import { saveRun } from '../core/save';
import { sfx } from '../gfx/audio';
import { BG_KEYS } from '../gfx/backgrounds';
import { addHud, ambient, C, enter, go, H, hintOnce, tip, txt, W } from '../gfx/ui';
import { currentRun } from '../state';

const NODE_INFO: Record<NodeType, { icon: string; name: string; desc: string; color: number }> = {
  battle: { icon: 'i_sword', name: 'Battle', desc: 'Fight enemies for gold and a reward.', color: 0xd9434f },
  elite: { icon: 'i_skull', name: 'Elite', desc: 'A dangerous foe. Drops a relic.', color: 0xc77dff },
  event: { icon: 'i_quest', name: 'Unknown', desc: 'Anything could happen.', color: 0x8fc1ff },
  shop: { icon: 'i_coin', name: 'Merchant', desc: 'Spend gold on dice, relics and services.', color: 0xffd34d },
  rest: { icon: 'i_camp', name: 'Campfire', desc: 'Heal, or forge a die.', color: 0xff9a3c },
  treasure: { icon: 'i_chest', name: 'Treasure', desc: 'A free relic.', color: 0xffd34d },
  boss: { icon: 'i_crown', name: 'Boss', desc: 'The guardian of this act.', color: 0xff2e4c },
};

export class MapScene extends Phaser.Scene {
  private run!: RunState;

  constructor() {
    super('MapScene');
  }

  create(): void {
    this.run = currentRun();
    const run = this.run;
    saveRun(run);
    const bg = BG_KEYS[run.act];
    enter(this, bg, 0.62);
    ambient(this, bg);
    addHud(this, run);

    txt(this, W / 2, 86, `ACT ${run.act}  ·  ${ACT_NAMES[run.act].toUpperCase()}`, 26, { bold: true, origin: 0.5, color: C.gold });

    const pos = (n: MapNode): [number, number] => {
      if (n.type === 'boss') return [1170, 368];
      const jitter = ((n.row * 37 + n.col * 91) % 17) - 8;
      return [110 + n.row * 114, 152 + n.col * 108 + jitter];
    };

    const reachable = new Set(reachableFrom(run.map, run.nodeId).map(n => n.id));
    const visited = new Set(run.visited);

    const g = this.add.graphics();
    for (const n of Object.values(run.map.nodes)) {
      const [x1, y1] = pos(n);
      for (const id of n.next) {
        const [x2, y2] = pos(run.map.nodes[id]);
        const walked = visited.has(n.id) && visited.has(id);
        const open = n.id === run.nodeId && reachable.has(id);
        const steps = Math.floor(Phaser.Math.Distance.Between(x1, y1, x2, y2) / 14);
        g.fillStyle(walked ? 0xffd34d : open ? 0xffffff : 0x8a82c0, walked || open ? 1 : 0.7);
        for (let s = 2; s < steps - 1; s++) {
          const t = s / steps;
          g.fillRect(x1 + (x2 - x1) * t - 2.5, y1 + (y2 - y1) * t - 2.5, 5, 5);
        }
      }
    }

    for (const n of Object.values(run.map.nodes)) {
      const [x, y] = pos(n);
      const info = NODE_INFO[n.type];
      const isBoss = n.type === 'boss';
      const r = isBoss ? 44 : 27;
      const can = reachable.has(n.id);
      const done = visited.has(n.id);
      const here = n.id === run.nodeId;

      const ng = this.add.graphics({ x, y });
      const draw = (hot: boolean) => {
        ng.clear();
        ng.fillStyle(0x000000, 0.4).fillCircle(2, 5, r);
        ng.fillStyle(done ? 0x2a2640 : hot ? 0x3a3466 : 0x1a1730, 1).fillCircle(0, 0, r);
        ng.lineStyle(can ? 4 : 3, done ? 0x5a5480 : info.color, can || isBoss ? 1 : 0.55).strokeCircle(0, 0, r);
      };
      draw(false);
      const icon = this.add.image(x, y, info.icon).setScale(isBoss ? 6 : 4);
      if (done) icon.setAlpha(0.35);
      else if (!can && !isBoss) icon.setAlpha(0.7);

      if (here) {
        const marker = this.add.image(x, y - r - 4, HERO_SPRITE(run)).setOrigin(0.5, 1).setScale(3);
        this.tweens.add({ targets: marker, y: marker.y - 6, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }

      const zone = this.add.zone(x, y, r * 2 + 8, r * 2 + 8).setInteractive({ useHandCursor: can });
      tip(this, zone, () => [info.name, info.desc]);
      if (can) {
        const ring = this.add.image(x, y, 'glow').setDisplaySize(r * 4.4, r * 4.4).setTint(info.color).setBlendMode('ADD').setAlpha(0.5).setDepth(-1);
        this.tweens.add({ targets: ring, alpha: 0.15, duration: 700, yoyo: true, repeat: -1 });
        this.tweens.add({ targets: icon, scale: icon.scale * 1.15, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        zone.on('pointerover', () => draw(true));
        zone.on('pointerout', () => draw(false));
        zone.on('pointerup', () => this.enterNode(n));
      }
    }

    // Legend
    const order: NodeType[] = ['battle', 'elite', 'event', 'shop', 'rest', 'treasure', 'boss'];
    order.forEach((t, i) => {
      const x = 250 + i * 122;
      this.add.image(x, H - 26, NODE_INFO[t].icon).setScale(2);
      txt(this, x + 16, H - 26, NODE_INFO[t].name, 15, { color: C.dim, origin: [0, 0.5] });
    });
    hintOnce(this, 'map', {
      title: 'Your quest',
      text: 'Cross three lands and slay the last dragon.\n\nThis is the map. You travel from left to right, towards the boss (the crown).\nClick one of the GLOWING rooms to enter it. After each room you choose which connected room comes next.\n\nSword = battle   Skull = tough elite\n? = random event   Coin = shop\nFire = rest and heal   Chest = free relic',
    });
    if (run.visited.length >= 1) hintOnce(this, 'dicebtn', {
      title: 'Your dice',
      target: [W - 116, 27, 110, 46],
      text: 'Press DICE at any time to look at all your dice and every face on them.',
    });
    if (run.nodeId === null) {
      const hint = txt(this, 24, 86, 'Choose where to start', 18, { color: C.text, origin: [0, 0.5] });
      this.tweens.add({ targets: hint, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });
    }
  }

  private enterNode(n: MapNode): void {
    const run = this.run;
    sfx.step();
    run.nodeId = n.id;
    run.visited.push(n.id);
    switch (n.type) {
      case 'battle': go(this, 'BattleScene', { kind: n.row < 2 ? 'weak' : 'normal' }); break;
      case 'elite': go(this, 'BattleScene', { kind: 'elite' }); break;
      case 'boss': go(this, 'BattleScene', { kind: 'boss' }); break;
      case 'shop': go(this, 'ShopScene'); break;
      default: go(this, 'RoomScene', { type: n.type });
    }
  }
}

const HERO_SPRITE = (run: RunState) => run.hero;
