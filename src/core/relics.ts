import { RNG } from './rng';

export type RelicRarity = 'common' | 'uncommon' | 'rare' | 'boss';

export interface RelicDef {
  name: string;
  desc: string;
  rarity: RelicRarity;
  icon: string;
  tint: number;
}

/**
 * Relic effects are implemented where they apply (combat, rewards, shop, run),
 * by checking `hasRelic(run, id)`. Keeping them as plain ids makes runs serialisable.
 */
export const RELICS: Record<string, RelicDef> = {
  clover: { name: 'Four-Leaf Clover', desc: '+1 reroll every turn.', rarity: 'common', icon: 'r_leaf', tint: 0x6fdc6f },
  whetstone: { name: 'Whetstone', desc: 'Strike, Pierce and Sweep faces deal +1.', rarity: 'common', icon: 'r_gem', tint: 0xb0b8c8 },
  ironskin: { name: 'Iron Skin Tonic', desc: 'Start each combat with 8 block.', rarity: 'common', icon: 'r_potion', tint: 0x9aa3b5 },
  fang: { name: 'Vampire Fang', desc: 'Heal 3 HP whenever an enemy dies.', rarity: 'common', icon: 'r_fang', tint: 0xff6b6b },
  flask: { name: 'Plague Flask', desc: 'Venom faces apply +1 poison.', rarity: 'common', icon: 'r_potion', tint: 0x7ec850 },
  ember: { name: 'Eternal Ember', desc: 'Ignite faces apply +1 burn.', rarity: 'common', icon: 'r_gem', tint: 0xff7a1a },
  medkit: { name: 'Field Bandages', desc: 'Heal 6 HP after each combat.', rarity: 'common', icon: 'r_scroll', tint: 0xf4f1e8 },
  idol: { name: 'Golden Idol', desc: '+30% gold from combat. Loot faces +2.', rarity: 'uncommon', icon: 'r_idol', tint: 0xffd34d },
  twin: { name: 'Twin Charm', desc: 'Pair combos give +4 instead of +2.', rarity: 'uncommon', icon: 'r_ring', tint: 0xc9a0ff },
  thornmail: { name: 'Thorn Mail', desc: 'Start each combat with 3 thorns.', rarity: 'uncommon', icon: 'r_shield', tint: 0x8a9a5b },
  crystal: { name: 'Mana Crystal', desc: 'Start each combat with +2 mana.', rarity: 'uncommon', icon: 'r_gem', tint: 0x40c8e0 },
  drum: { name: 'War Drum', desc: 'Start each combat with 2 strength.', rarity: 'uncommon', icon: 'r_drum', tint: 0xd08a4a },
  snowflake: { name: 'Frost Sigil', desc: 'Your dice can no longer be frozen.', rarity: 'uncommon', icon: 'r_ring', tint: 0x8fc1ff },
  horseshoe: { name: 'Lucky Horseshoe', desc: 'Blank faces become Strike 3.', rarity: 'uncommon', icon: 'r_horseshoe', tint: 0xc8c8d0 },
  coupon: { name: 'Merchant Seal', desc: 'Shop prices are 25% lower.', rarity: 'uncommon', icon: 'r_scroll', tint: 0xffd34d },
  executioner: { name: "Executioner's Axe", desc: 'Deal double damage to enemies below 30% HP.', rarity: 'rare', icon: 'r_axe', tint: 0xd9434f },
  echo: { name: 'Echo Stone', desc: 'The first die you use each turn triggers twice.', rarity: 'rare', icon: 'r_gem', tint: 0xc9a0ff },
  phoenix: { name: 'Phoenix Feather', desc: 'Once per run, revive at 50% HP.', rarity: 'rare', icon: 'r_feather', tint: 0xff9a3c },
  hourglass: { name: 'Sand Hourglass', desc: 'Keep half of your block between turns.', rarity: 'rare', icon: 'r_hourglass', tint: 0xe8c07a },
  giant: { name: "Giant's Heart", desc: '+14 max HP.', rarity: 'rare', icon: 'r_heart', tint: 0xff4d6d },
  // Boss relics
  sundial: { name: 'Sundial', desc: 'Gain 1 mana at the start of every turn.', rarity: 'boss', icon: 'r_sun', tint: 0xffd34d },
  loaded: { name: 'Loaded Dice', desc: '+2 rerolls every turn.', rarity: 'boss', icon: 'r_die', tint: 0xf4f1e8 },
  glass: { name: 'Glass Cannon', desc: 'All damage faces +3. -10 max HP.', rarity: 'boss', icon: 'r_gem', tint: 0xe0f4ff },
  hydra: { name: 'Hydra Scale', desc: 'Triple+ combos multiply one step higher.', rarity: 'boss', icon: 'r_shield', tint: 0x3fae5a },
};

export function relicOffers(rng: RNG, owned: string[], rarities: RelicRarity[], count: number): string[] {
  const pool = Object.entries(RELICS)
    .filter(([id, r]) => rarities.includes(r.rarity) && !owned.includes(id))
    .map(([id]) => id);
  return rng.sample(pool, count);
}

export function randomRelicRarity(rng: RNG): RelicRarity {
  return rng.weighted<RelicRarity>([['common', 55], ['uncommon', 33], ['rare', 12]]);
}
