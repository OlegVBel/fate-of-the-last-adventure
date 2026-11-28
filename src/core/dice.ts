import { Face, f } from './faces';
import { RNG } from './rng';

export type Rarity = 'common' | 'uncommon' | 'rare';
export type HeroId = 'knight' | 'rogue' | 'mage';

export interface Die {
  uid: string;
  id: string;
  name: string;
  faces: Face[];
  /** Forge level, shown as "+N" */
  plus: number;
}

export interface DieDef {
  name: string;
  faces: Face[];
  rarity: Rarity;
  hero?: HeroId;
}

export const MAX_DICE = 6;

export const DICE: Record<string, DieDef> = {
  // ── Knight ────────────────────────────────────────────
  sword: { name: 'Sword Die', rarity: 'common', hero: 'knight', faces: [f('atk', 2), f('atk', 3), f('atk', 3), f('atk', 4), f('atk', 5), f('blank')] },
  shield: { name: 'Shield Die', rarity: 'common', hero: 'knight', faces: [f('blk', 2), f('blk', 3), f('blk', 3), f('blk', 4), f('blk', 5), f('blank')] },
  squire: { name: 'Squire Die', rarity: 'common', hero: 'knight', faces: [f('atk', 2), f('blk', 2), f('heal', 2), f('mana', 1), f('mana', 1), f('blank')] },
  greatsword: { name: 'Greatsword', rarity: 'uncommon', hero: 'knight', faces: [f('atk', 5), f('atk', 6), f('sweep', 3), f('sweep', 4), f('atk', 8), f('blank')] },
  bulwark: { name: 'Bulwark', rarity: 'uncommon', hero: 'knight', faces: [f('blk', 4), f('blk', 5), f('thorns', 2), f('thorns', 2), f('blk', 7), f('heal', 3)] },
  paladin: { name: 'Paladin Die', rarity: 'rare', hero: 'knight', faces: [f('atk', 6), f('blk', 6), f('heal', 5), f('mana', 2), f('sweep', 5), f('atk', 9)] },

  // ── Rogue ─────────────────────────────────────────────
  dagger: { name: 'Dagger Die', rarity: 'common', hero: 'rogue', faces: [f('atk', 3), f('atk', 3), f('atk', 4), f('pierce', 4), f('pierce', 5), f('blank')] },
  venom: { name: 'Venom Die', rarity: 'common', hero: 'rogue', faces: [f('poison', 3), f('poison', 3), f('poison', 4), f('poison', 5), f('atk', 3), f('blank')] },
  trickster: { name: 'Trickster Die', rarity: 'common', hero: 'rogue', faces: [f('blk', 3), f('blk', 4), f('blk', 4), f('mana', 1), f('gold', 3), f('blank')] },
  fan: { name: 'Knife Fan', rarity: 'uncommon', hero: 'rogue', faces: [f('sweep', 2), f('sweep', 3), f('sweep', 3), f('pierce', 5), f('poison', 3), f('blank')] },
  shadow: { name: 'Shadow Die', rarity: 'uncommon', hero: 'rogue', faces: [f('pierce', 5), f('pierce', 6), f('weak', 2), f('blk', 4), f('poison', 5), f('blank')] },
  assassin: { name: 'Assassin Die', rarity: 'rare', hero: 'rogue', faces: [f('pierce', 7), f('pierce', 8), f('poison', 6), f('poison', 6), f('atk', 10), f('mana', 2)] },

  // ── Mage ──────────────────────────────────────────────
  arcane: { name: 'Arcane Die', rarity: 'common', hero: 'mage', faces: [f('atk', 3), f('atk', 4), f('atk', 5), f('mana', 1), f('mana', 2), f('blank')] },
  flame: { name: 'Flame Die', rarity: 'common', hero: 'mage', faces: [f('burn', 2), f('burn', 3), f('burn', 3), f('burn', 4), f('sweep', 2), f('blank')] },
  ward: { name: 'Ward Die', rarity: 'common', hero: 'mage', faces: [f('blk', 3), f('blk', 4), f('blk', 5), f('heal', 3), f('mana', 1), f('blank')] },
  frost: { name: 'Frost Die', rarity: 'uncommon', hero: 'mage', faces: [f('weak', 2), f('weak', 2), f('blk', 5), f('blk', 6), f('pierce', 5), f('mana', 2)] },
  inferno: { name: 'Inferno Die', rarity: 'uncommon', hero: 'mage', faces: [f('burn', 5), f('burn', 6), f('sweep', 4), f('sweep', 4), f('mana', 2), f('blank')] },
  archmage: { name: 'Archmage Die', rarity: 'rare', hero: 'mage', faces: [f('atk', 9), f('burn', 7), f('sweep', 6), f('mana', 3), f('mana', 3), f('blk', 8)] },

  // ── Neutral ───────────────────────────────────────────
  brawler: { name: 'Brawler Die', rarity: 'common', faces: [f('atk', 3), f('atk', 4), f('atk', 4), f('blk', 3), f('blk', 3), f('blank')] },
  cleric: { name: 'Cleric Die', rarity: 'common', faces: [f('heal', 3), f('heal', 3), f('blk', 3), f('blk', 4), f('mana', 1), f('blank')] },
  greed: { name: 'Greed Die', rarity: 'common', faces: [f('gold', 4), f('gold', 5), f('gold', 6), f('atk', 3), f('atk', 4), f('blank')] },
  thorn: { name: 'Briar Die', rarity: 'uncommon', faces: [f('thorns', 2), f('thorns', 3), f('blk', 4), f('blk', 5), f('poison', 3), f('blank')] },
  chaos: { name: 'Chaos Die', rarity: 'uncommon', faces: [f('atk', 8), f('burn', 5), f('poison', 5), f('weak', 3), f('heal', 6), f('blank')] },
  crown: { name: 'Royal Die', rarity: 'rare', faces: [f('atk', 7), f('blk', 7), f('heal', 5), f('mana', 2), f('gold', 10), f('pierce', 7)] },
};

export function makeDie(id: string, rng: RNG): Die {
  const def = DICE[id];
  return {
    uid: `${id}_${rng.int(0, 1e9).toString(36)}`,
    id,
    name: def.name,
    faces: def.faces.map(x => ({ ...x })),
    plus: 0,
  };
}

/** Forge: +1 to every non-blank face. */
export function forgeDie(die: Die): void {
  die.faces = die.faces.map(x => (x.k === 'blank' ? x : { ...x, v: x.v + 1 }));
  die.plus += 1;
}

export function dieOffers(rng: RNG, hero: HeroId, act: number, count: number, exclude: string[] = []): string[] {
  const pool = Object.entries(DICE).filter(([id, d]) => (!d.hero || d.hero === hero) && !exclude.includes(id));
  const rareW = act === 1 ? 0.06 : act === 2 ? 0.14 : 0.24;
  const uncW = act === 1 ? 0.3 : 0.42;
  const chosen: string[] = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const roll = rng.next();
    const rarity: Rarity = roll < rareW ? 'rare' : roll < rareW + uncW ? 'uncommon' : 'common';
    const candidates = pool.filter(([id, d]) => d.rarity === rarity && !chosen.includes(id));
    if (!candidates.length) continue;
    // Hero dice are twice as likely as neutral ones.
    const [id] = rng.weighted(candidates.map(c => [c, c[1].hero ? 2 : 1] as [typeof c, number]));
    chosen.push(id);
  }
  return chosen;
}

/** Faces offered by "enchant" rewards: replace one face of a die. */
export function faceOffers(rng: RNG, hero: HeroId, act: number, count: number): Face[] {
  const b = act - 1;
  const common: Face[] = [
    f('atk', 5 + b * 2), f('blk', 5 + b * 2), f('heal', 4 + b), f('mana', 2), f('gold', 6 + b * 2),
    f('pierce', 4 + b * 2), f('sweep', 3 + b), f('poison', 3 + b), f('burn', 4 + b), f('weak', 2), f('thorns', 2 + b),
  ];
  const heroBias: Record<HeroId, Face[]> = {
    knight: [f('atk', 6 + b * 2), f('blk', 6 + b * 2), f('sweep', 4 + b)],
    rogue: [f('pierce', 5 + b * 2), f('poison', 4 + b), f('poison', 5 + b)],
    mage: [f('burn', 5 + b), f('mana', 3), f('atk', 7 + b * 2)],
  };
  return rng.sample([...common, ...heroBias[hero]], count);
}
