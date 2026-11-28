import { dieOffers, faceOffers, MAX_DICE, DICE } from './dice';
import { Face } from './faces';
import { RELICS, relicOffers, randomRelicRarity } from './relics';
import { RNG } from './rng';
import { hasRelic, RunState } from './run';

export type RewardChoice =
  | { type: 'die'; id: string }
  | { type: 'face'; face: Face }
  | { type: 'forge' };

export interface Reward {
  gold: number;
  choices: RewardChoice[];
  relics: string[];
}

export type BattleKind = 'weak' | 'normal' | 'elite' | 'boss';

export function generateReward(run: RunState, rng: RNG, kind: BattleKind, bonusGold = 0): Reward {
  let gold = kind === 'boss' ? rng.int(60, 80) : kind === 'elite' ? rng.int(28, 40) : rng.int(12, 20);
  if (hasRelic(run, 'idol')) gold = Math.round(gold * 1.3);
  if (run.heat >= 5) gold = Math.round(gold * 0.75);
  gold += bonusGold;

  const choices: RewardChoice[] = [];
  const full = run.dice.length >= MAX_DICE;
  const nDice = full ? 0 : 2;
  for (const id of dieOffers(rng, run.hero, run.act + (kind === 'elite' ? 1 : 0), nDice)) choices.push({ type: 'die', id });
  for (const face of faceOffers(rng, run.hero, run.act, full ? 2 : 1)) choices.push({ type: 'face', face });
  if (full) choices.push({ type: 'forge' });

  let relics: string[] = [];
  if (kind === 'elite') relics = relicOffers(rng, run.relics, ['common', 'uncommon', 'rare'], 2);
  if (kind === 'boss') relics = relicOffers(rng, run.relics, ['boss'], 3);
  return { gold, choices, relics };
}

export function randomRelic(run: RunState, rng: RNG): string | null {
  for (let i = 0; i < 5; i++) {
    const [id] = relicOffers(rng, run.relics, [randomRelicRarity(rng)], 1);
    if (id) return id;
  }
  const [any] = relicOffers(rng, run.relics, ['common', 'uncommon', 'rare'], 1);
  return any ?? null;
}

// ── Shop ───────────────────────────────────────────────────

export type ShopItem =
  | { kind: 'die'; id: string; price: number; sold: boolean }
  | { kind: 'relic'; id: string; price: number; sold: boolean }
  | { kind: 'service'; id: 'forge' | 'remove' | 'heal'; price: number; sold: boolean };

export function generateShop(run: RunState, rng: RNG): ShopItem[] {
  const mult = hasRelic(run, 'coupon') ? 0.75 : 1;
  const price = (base: number) => Math.round((base + rng.int(-5, 5)) * mult);
  const items: ShopItem[] = [];
  for (const id of dieOffers(rng, run.hero, run.act + 1, 3)) {
    const base = { common: 45, uncommon: 70, rare: 110 }[DICE[id].rarity];
    items.push({ kind: 'die', id, price: price(base), sold: false });
  }
  for (const id of relicOffers(rng, run.relics, ['common', 'uncommon', 'rare'], 3)) {
    const base = { common: 85, uncommon: 120, rare: 165, boss: 250 }[RELICS[id].rarity];
    items.push({ kind: 'relic', id, price: price(base), sold: false });
  }
  items.push({ kind: 'service', id: 'forge', price: price(60), sold: false });
  items.push({ kind: 'service', id: 'remove', price: price(50), sold: false });
  items.push({ kind: 'service', id: 'heal', price: price(35), sold: false });
  return items;
}
