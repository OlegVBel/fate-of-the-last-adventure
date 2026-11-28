import { Die, HeroId, makeDie, MAX_DICE } from './dice';
import { HEROES } from './heroes';
import { ActMap, generateMap } from './map';
import { RNG } from './rng';

export interface RunStats {
  kills: number;
  damage: number;
  gold: number;
  turns: number;
  bestCombo: string;
  bestHit: number;
}

export interface RunState {
  version: 1;
  seed: number;
  rngState: number;
  hero: HeroId;
  heat: number;
  hp: number;
  maxHp: number;
  gold: number;
  dice: Die[];
  relics: string[];
  act: number;
  map: ActMap;
  nodeId: string | null;
  visited: string[];
  phoenixUsed: boolean;
  stats: RunStats;
  over: boolean;
  won: boolean;
}

export function newRun(hero: HeroId, heat: number, seed = Date.now() % 2147483647): RunState {
  const rng = new RNG(seed);
  const def = HEROES[hero];
  const run: RunState = {
    version: 1,
    seed,
    rngState: 0,
    hero,
    heat,
    hp: def.hp,
    maxHp: def.hp,
    gold: 25,
    dice: def.dice.map(id => makeDie(id, rng)),
    relics: [],
    act: 1,
    map: generateMap(rng),
    nodeId: null,
    visited: [],
    phoenixUsed: false,
    stats: { kills: 0, damage: 0, gold: 0, turns: 0, bestCombo: '', bestHit: 0 },
    over: false,
    won: false,
  };
  if (heat >= 3) { run.maxHp -= 5; run.hp -= 5; }
  run.rngState = rng.state;
  return run;
}

/** Each run keeps a single RNG stream in its state so saved runs resume deterministically. */
export function runRng(run: RunState): RNG {
  const r = new RNG(1);
  r.state = run.rngState;
  return r;
}

export function saveRng(run: RunState, rng: RNG): void {
  run.rngState = rng.state;
}

export const hasRelic = (run: Pick<RunState, 'relics'>, id: string) => run.relics.includes(id);

export function addRelic(run: RunState, id: string): void {
  if (run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'giant') { run.maxHp += 14; run.hp += 14; }
  if (id === 'glass') { run.maxHp = Math.max(1, run.maxHp - 10); run.hp = Math.min(run.hp, run.maxHp); }
}

export function addDie(run: RunState, die: Die): boolean {
  if (run.dice.length >= MAX_DICE) return false;
  run.dice.push(die);
  return true;
}

export function healRun(run: RunState, amount: number): number {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return run.hp - before;
}

export function addGold(run: RunState, amount: number): void {
  run.gold = Math.max(0, run.gold + amount);
  if (amount > 0) run.stats.gold += amount;
}

export function nextAct(run: RunState, rng: RNG): void {
  run.act += 1;
  run.map = generateMap(rng);
  run.nodeId = null;
  run.visited = [];
  run.hp = run.maxHp;
}

/** Heat (difficulty) modifiers. */
export const HEAT_DESC = [
  'Standard run.',
  'Enemies have +10% HP.',
  'Enemies deal +15% damage.',
  'Start with 5 less max HP.',
  'Elites and bosses have +20% HP.',
  'Rest sites heal less; gold rewards -25%.',
];

export function enemyHpMult(heat: number, tier: string): number {
  let m = 1;
  if (heat >= 1) m += 0.1;
  if (heat >= 4 && (tier === 'elite' || tier === 'boss')) m += 0.2;
  return m;
}

export function enemyDmgMult(heat: number): number {
  return heat >= 2 ? 1.15 : 1;
}
