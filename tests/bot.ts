import { Combat } from '../src/core/combat';
import { DICE, forgeDie, makeDie, MAX_DICE } from '../src/core/dice';
import { pickEncounter } from '../src/core/enemies';
import { pickEvent } from '../src/core/events';
import { reachableFrom } from '../src/core/map';
import { generateReward, generateShop, randomRelic, BattleKind } from '../src/core/rewards';
import { RNG } from '../src/core/rng';
import { addDie, addGold, addRelic, hasRelic, healRun, newRun, nextAct, RunState } from '../src/core/run';
import { HeroId } from '../src/core/dice';

export function botFight(run: RunState, rng: RNG, enemies: string[]): boolean {
  const c = new Combat(run, enemies, rng);
  let guard = 0;
  c.startTurn();
  while (c.phase !== 'won' && c.phase !== 'lost' && guard++ < 300) {
    // Roll phase: keep dice that are part of a combo or rolled above average.
    while (c.phase === 'roll' && c.rerollsLeft > 0) {
      const inCombo = new Set(c.combos.filter(k => k.kind !== 'rainbow').flatMap(k => k.dice));
      c.dice.forEach((d, i) => {
        if (c.isFrozen(i)) return;
        const avg = d.faces.reduce((s, x) => s + x.v, 0) / 6;
        const keep = inCombo.has(i) || (c.rolled[i]!.k !== 'blank' && c.rolled[i]!.v >= avg);
        if (c.locked[i] !== keep) c.toggleLock(i);
      });
      if (!c.reroll()) break;
    }
    c.confirm();
    const target = () => {
      let best = -1;
      c.enemies.forEach((e, i) => { if (e.hp > 0 && (best < 0 || e.hp < c.enemies[best].hp)) best = i; });
      return best;
    };
    for (let i = 0; i < c.dice.length && c.phase === 'action'; i++) if (c.canUse(i)) c.useDie(i, target());
    while (c.canUseAbility()) c.useAbility(target());
    if (c.phase !== 'action') break;
    c.endTurn();
    const ph = () => c.phase as string;
    for (let i = 0; i < c.enemies.length && ph() === 'enemy'; i++) c.enemyAct(i);
    if (ph() === 'enemy') c.startTurn();
  }
  if (guard >= 300) throw new Error('combat did not terminate');
  if (c.phase === 'won') {
    addGold(run, c.goldGained);
    if (hasRelic(run, 'medkit')) healRun(run, 6);
  }
  return c.phase === 'won';
}

function takeReward(run: RunState, rng: RNG, kind: BattleKind): void {
  const r = generateReward(run, rng, kind);
  addGold(run, r.gold);
  if (r.relics.length) addRelic(run, r.relics[0]);
  const choice = r.choices[0];
  if (!choice) return;
  if (choice.type === 'die') addDie(run, makeDie(choice.id, rng));
  else if (choice.type === 'forge') forgeDie(rng.pick(run.dice));
  else {
    // Replace the weakest face of a random die.
    const die = rng.pick(run.dice);
    let worst = 0;
    die.faces.forEach((x, i) => { if (x.v < die.faces[worst].v) worst = i; });
    die.faces[worst] = { ...choice.face };
  }
}

export interface SimResult { won: boolean; act: number; floor: number; hp: number }

export function simulateRun(hero: HeroId, seed: number, heat = 0): SimResult {
  const run = newRun(hero, heat, seed);
  const rng = new RNG(seed ^ 0x9e3779b9);
  const seen: string[] = [];
  let floor = 0;
  for (let steps = 0; steps < 200; steps++) {
    const options = reachableFrom(run.map, run.nodeId);
    const node = rng.pick(options);
    run.nodeId = node.id;
    run.visited.push(node.id);
    floor = node.row + 1;
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      const kind: BattleKind = node.type === 'battle' ? (node.row < 2 ? 'weak' : 'normal') : node.type;
      if (!botFight(run, rng, pickEncounter(rng, run.act, kind))) return { won: false, act: run.act, floor, hp: 0 };
      takeReward(run, rng, kind);
      if (node.type === 'boss') {
        if (run.act === 3) return { won: true, act: 3, floor, hp: run.hp };
        nextAct(run, rng);
      }
    } else if (node.type === 'rest') {
      if (run.hp < run.maxHp * 0.6) healRun(run, Math.ceil(run.maxHp * 0.3));
      else forgeDie(rng.pick(run.dice));
    } else if (node.type === 'treasure') {
      const id = randomRelic(run, rng);
      if (id) addRelic(run, id);
    } else if (node.type === 'shop') {
      for (const item of generateShop(run, rng)) {
        if (item.price > run.gold) continue;
        if (item.kind === 'relic') { addGold(run, -item.price); addRelic(run, item.id); }
        else if (item.kind === 'die' && run.dice.length < MAX_DICE && DICE[item.id]) { addGold(run, -item.price); addDie(run, makeDie(item.id, rng)); }
      }
    } else if (node.type === 'event') {
      const ev = pickEvent(rng, seen);
      seen.push(ev.id);
      const opts = ev.options.filter(o => !o.can || o.can(run));
      const out = rng.pick(opts).act(run, rng);
      if (out.pick === 'forge') forgeDie(rng.pick(run.dice));
      if (out.pick === 'remove') run.dice.splice(rng.int(0, run.dice.length - 1), 1);
    }
  }
  throw new Error('run did not terminate');
}
