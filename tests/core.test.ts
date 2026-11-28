import { describe, it, expect } from 'vitest';
import { evaluateCombos } from '../src/core/combo';
import { Combat } from '../src/core/combat';
import { DICE, dieOffers, faceOffers, forgeDie, makeDie } from '../src/core/dice';
import { ACT_POOLS, ENEMIES } from '../src/core/enemies';
import { EVENTS } from '../src/core/events';
import { f } from '../src/core/faces';
import { HEROES } from '../src/core/heroes';
import { generateMap, MAP_ROWS, reachableFrom, startNodes } from '../src/core/map';
import { RELICS, relicOffers } from '../src/core/relics';
import { generateReward, generateShop } from '../src/core/rewards';
import { RNG } from '../src/core/rng';
import { addRelic, newRun, runRng } from '../src/core/run';
import { simulateRun } from './bot';

describe('RNG', () => {
  it('is deterministic and resumable', () => {
    const a = new RNG(42); const b = new RNG(42);
    for (let i = 0; i < 20; i++) expect(a.next()).toBe(b.next());
    const c = new RNG(1); c.state = a.state;
    expect(c.next()).toBe(a.next());
  });
  it('int stays in range', () => {
    const r = new RNG(7);
    for (let i = 0; i < 500; i++) { const v = r.int(1, 6); expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(6); }
  });
});

describe('combos', () => {
  it('pair adds +2 to each', () => {
    const r = evaluateCombos([f('atk', 3), f('atk', 4), f('blk', 2)]);
    expect(r.values).toEqual([5, 6, 2]);
    expect(r.combos[0].label).toBe('Pair Strike');
  });
  it('triple doubles, quad triples', () => {
    expect(evaluateCombos([f('atk', 3), f('atk', 4), f('atk', 1)]).values).toEqual([6, 8, 2]);
    expect(evaluateCombos([f('blk', 1), f('blk', 1), f('blk', 1), f('blk', 2)]).values).toEqual([3, 3, 3, 6]);
  });
  it('blanks and frozen dice are ignored', () => {
    const r = evaluateCombos([f('blank'), f('blank'), null, f('atk', 2)]);
    expect(r.combos).toHaveLength(0);
    expect(r.values).toEqual([0, 0, 0, 2]);
  });
  it('rainbow needs 4 distinct kinds', () => {
    const r = evaluateCombos([f('atk', 1), f('blk', 1), f('heal', 1), f('mana', 1)]);
    expect(r.combos[0].kind).toBe('rainbow');
    expect(r.values).toEqual([3, 3, 3, 3]);
  });
  it('twin charm and hydra modifiers', () => {
    expect(evaluateCombos([f('atk', 3), f('atk', 3)], { pairBonus: 4 }).values).toEqual([7, 7]);
    expect(evaluateCombos([f('atk', 1), f('atk', 1), f('atk', 1)], { stepUp: true }).values).toEqual([3, 3, 3]);
  });
});

describe('content integrity', () => {
  it('every die has 6 faces', () => {
    for (const d of Object.values(DICE)) expect(d.faces).toHaveLength(6);
  });
  it('hero starting dice exist', () => {
    for (const h of Object.values(HEROES)) for (const id of h.dice) expect(DICE[id]).toBeDefined();
  });
  it('encounters and summons reference real enemies', () => {
    for (const p of Object.values(ACT_POOLS)) {
      for (const g of [...p.weak, ...p.normal, ...p.elite]) for (const id of g) expect(ENEMIES[id]).toBeDefined();
      expect(ENEMIES[p.boss].tier).toBe('boss');
    }
    for (const e of Object.values(ENEMIES)) for (const it of e.pattern) if (it.summon) expect(ENEMIES[it.summon]).toBeDefined();
  });
  it('offers are distinct and valid', () => {
    const rng = new RNG(3);
    const dice = dieOffers(rng, 'mage', 2, 3);
    expect(new Set(dice).size).toBe(3);
    dice.forEach(id => expect(!DICE[id].hero || DICE[id].hero === 'mage').toBe(true));
    expect(faceOffers(rng, 'rogue', 1, 3)).toHaveLength(3);
    expect(relicOffers(rng, ['clover'], ['common'], 3)).not.toContain('clover');
  });
  it('forge raises non-blank faces', () => {
    const die = makeDie('sword', new RNG(1));
    forgeDie(die);
    expect(die.faces.map(x => x.v)).toEqual([3, 4, 4, 5, 6, 0]);
    expect(die.plus).toBe(1);
  });
  it('events have usable options', () => {
    for (const e of EVENTS) expect(e.options.some(o => !o.can)).toBe(true);
  });
});

describe('map', () => {
  it('every node leads to the boss', () => {
    for (let seed = 1; seed < 40; seed++) {
      const map = generateMap(new RNG(seed));
      expect(startNodes(map).length).toBeGreaterThan(0);
      for (const n of Object.values(map.nodes)) {
        if (n.type === 'boss') continue;
        expect(n.next.length).toBeGreaterThan(0);
        n.next.forEach(id => expect(map.nodes[id].row).toBe(n.row + 1));
        if (n.row === MAP_ROWS - 1) expect(n.next).toEqual(['boss']);
        if (n.row === 0) expect(n.type).toBe('battle');
      }
      expect(reachableFrom(map, null)).toEqual(startNodes(map));
    }
  });
});

describe('combat', () => {
  const setup = (hero: 'knight' | 'rogue' | 'mage' = 'knight', enemies = ['slime']) => {
    const run = newRun(hero, 0, 123);
    const c = new Combat(run, enemies, new RNG(5));
    c.startTurn();
    return { run, c };
  };
  const force = (c: Combat, faces: ReturnType<typeof f>[]) => {
    c.rolled = faces.map(x => ({ ...x }));
    (c as unknown as { evaluate(): void }).evaluate();
  };

  it('starts in roll phase with rerolls', () => {
    const { c } = setup();
    expect(c.phase).toBe('roll');
    expect(c.rerollsLeft).toBe(2);
    expect(c.rolled.every(x => x !== null)).toBe(true);
  });
  it('rogue gets an extra reroll, mage starts with mana', () => {
    expect(setup('rogue').c.rerollsLeft).toBe(3);
    expect(setup('mage').c.player.mana).toBe(2);
  });
  it('locked dice keep their face on reroll', () => {
    const { c } = setup();
    c.toggleLock(0);
    const before = c.faceIdx[0];
    c.reroll(); c.reroll();
    expect(c.faceIdx[0]).toBe(before);
    expect(c.rerollsLeft).toBe(0);
    expect(c.reroll()).toBe(false);
  });
  it('attack respects block, pierce ignores it', () => {
    const { c } = setup();
    force(c, [f('atk', 5), f('pierce', 3), f('blank'), f('blank')]);
    c.confirm();
    c.enemies[0].block = 4;
    const hp = c.enemies[0].hp;
    c.useDie(0, 0);
    expect(c.enemies[0].hp).toBe(hp - 1);
    c.enemies[0].block = 10;
    c.useDie(1, 0);
    expect(c.enemies[0].hp).toBe(hp - 4);
    expect(c.canUse(0)).toBe(false);
    expect(c.canUse(2)).toBe(false);
  });
  it('knight guard faces get +1 and combos apply', () => {
    const { c } = setup();
    force(c, [f('blk', 3), f('blk', 3), f('blank'), f('blank')]);
    c.confirm();
    c.useDie(0);
    expect(c.player.block).toBe(6);
  });
  it('poison ticks on enemy turn and decays', () => {
    const { c } = setup('rogue');
    force(c, [f('poison', 3), f('blank'), f('blank'), f('blank')]);
    c.confirm();
    c.useDie(0, 0);
    const hp = c.enemies[0].hp;
    c.endTurn();
    c.enemyAct(0);
    expect(c.enemies[0].hp).toBe(hp - 3);
    expect(c.enemies[0].st.poison).toBe(2);
  });
  it('enemy attack is reduced by block and block resets next turn', () => {
    const { c } = setup();
    force(c, [f('blk', 4), f('blank'), f('blank'), f('blank')]);
    c.confirm();
    c.useDie(0);
    const hp = c.player.hp;
    c.endTurn();
    c.enemyAct(0); // slime: atk 6 vs 5 block
    expect(c.player.hp).toBe(hp - 1);
    c.startTurn();
    expect(c.player.block).toBe(0);
    expect(c.phase).toBe('roll');
  });
  it('killing all enemies wins and syncs hp', () => {
    const { c, run } = setup();
    force(c, [f('atk', 99), f('blank'), f('blank'), f('blank')]);
    c.confirm();
    c.useDie(0, 0);
    expect(c.phase).toBe('won');
    expect(run.hp).toBe(c.player.hp);
    expect(run.stats.kills).toBe(1);
  });
  it('sweep hits everyone; ability spends mana', () => {
    const { c } = setup('knight', ['bat', 'bat']);
    const hp = c.enemies.map(e => e.hp);
    force(c, [f('sweep', 2), f('mana', 3), f('blank'), f('blank')]);
    c.confirm();
    c.useDie(0);
    expect(c.enemies.map(e => e.hp)).toEqual(hp.map(h => h - 2));
    expect(c.canUseAbility()).toBe(false);
    c.useDie(1);
    expect(c.canUseAbility()).toBe(true);
    c.useAbility();
    expect(c.player.mana).toBe(0);
    expect(c.enemies.every(e => e.hp <= 0 || e.hp === hp[0] - 10 || e.hp === hp[1] - 10)).toBe(true);
  });
  it('freeze disables dice for one turn', () => {
    const { c } = setup();
    c.player.freeze = 2;
    c.confirm(); c.endTurn(); c.enemyAct(0); c.startTurn();
    expect(c.rolled.filter(x => x === null)).toHaveLength(2);
    const frozen = c.rolled.findIndex(x => x === null);
    expect(c.toggleLock(frozen)).toBe(false);
    c.confirm();
    expect(c.canUse(frozen)).toBe(false);
  });
  it('phoenix revives once', () => {
    const { c, run } = setup();
    addRelic(run, 'phoenix');
    c.player.hp = 1;
    c.confirm(); c.endTurn(); c.enemyAct(0);
    expect(c.phase).toBe('enemy');
    expect(c.player.hp).toBe(Math.floor(run.maxHp / 2));
    expect(run.phoenixUsed).toBe(true);
  });
  it('player death loses', () => {
    const { c } = setup();
    c.player.hp = 1;
    c.confirm(); c.endTurn(); c.enemyAct(0);
    expect(c.phase).toBe('lost');
  });
  it('boss summons into free slots', () => {
    const { c } = setup('knight', ['boneking']);
    c.confirm(); c.endTurn(); c.enemyAct(0);
    expect(c.enemies).toHaveLength(2);
    expect(c.enemies[1].defId).toBe('boneling');
  });
});

describe('run & economy', () => {
  it('run state survives JSON round-trip with rng', () => {
    const run = newRun('mage', 0, 99);
    const copy = JSON.parse(JSON.stringify(run));
    expect(runRng(copy).next()).toBe(runRng(run).next());
    expect(copy.dice).toHaveLength(4);
  });
  it('rewards and shop generate valid content', () => {
    const run = newRun('knight', 0, 5);
    const rng = new RNG(8);
    const r = generateReward(run, rng, 'elite');
    expect(r.choices).toHaveLength(3);
    expect(r.relics).toHaveLength(2);
    r.relics.forEach(id => expect(RELICS[id]).toBeDefined());
    expect(generateReward(run, rng, 'boss').relics.every(id => RELICS[id].rarity === 'boss')).toBe(true);
    const shop = generateShop(run, rng);
    expect(shop).toHaveLength(9);
    shop.forEach(i => expect(i.price).toBeGreaterThan(0));
  });
  it('relic pickups modify the run', () => {
    const run = newRun('knight', 0, 5);
    addRelic(run, 'giant');
    expect(run.maxHp).toBe(HEROES.knight.hp + 14);
    addRelic(run, 'giant');
    expect(run.relics).toHaveLength(1);
  });
});

describe('full run simulation', () => {
  it('bot runs terminate for every hero', () => {
    for (const hero of ['knight', 'rogue', 'mage'] as const) {
      for (let seed = 1; seed <= 25; seed++) {
        const res = simulateRun(hero, seed * 7919);
        expect(res.act).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
