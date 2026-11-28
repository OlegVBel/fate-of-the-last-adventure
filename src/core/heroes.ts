import { HeroId } from './dice';

export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  hp: number;
  dice: string[];
  rerolls: number;
  startMana: number;
  passive: string;
  ability: { name: string; cost: number; desc: string; targeted: boolean };
  sprite: string;
  color: number;
}

export const HEROES: Record<HeroId, HeroDef> = {
  knight: {
    id: 'knight',
    name: 'Knight',
    title: 'The Last Oath',
    hp: 46,
    dice: ['sword', 'sword', 'shield', 'squire'],
    rerolls: 2,
    startMana: 0,
    passive: 'Bulwark: Guard faces give +1 block.',
    ability: { name: 'Cleave', cost: 3, desc: 'Deal 8 damage to ALL enemies.', targeted: false },
    sprite: 'knight',
    color: 0x5b8cff,
  },
  rogue: {
    id: 'rogue',
    name: 'Rogue',
    title: 'The Grinning Blade',
    hp: 42,
    dice: ['dagger', 'dagger', 'venom', 'trickster'],
    rerolls: 3,
    startMana: 0,
    passive: 'Quick Hands: +1 reroll every turn.',
    ability: { name: 'Fan of Knives', cost: 2, desc: 'Apply 4 poison to ALL enemies.', targeted: false },
    sprite: 'rogue',
    color: 0x7ec850,
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    title: 'The Ember Scholar',
    hp: 36,
    dice: ['arcane', 'flame', 'ward', 'arcane'],
    rerolls: 2,
    startMana: 2,
    passive: 'Attunement: start combat with 2 mana; Focus faces give +1.',
    ability: { name: 'Meteor', cost: 4, desc: 'Deal 18 damage and apply 4 burn.', targeted: true },
    sprite: 'mage',
    color: 0xc77dff,
  },
};
