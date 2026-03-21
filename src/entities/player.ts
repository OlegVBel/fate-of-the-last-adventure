import { Item } from '../content/items';

export interface PlayerState {
  className: string;
  hp: number;
  maxHp: number;
  baseDamage: number;
  baseBlock: number;
  gold: number;
  items: Item[];
  diceUsed: boolean;
  poisoned: boolean;
  luckyRingBonus: number;
  dodgeBonus: number;
  hasElixir: boolean;
}

export function createPlayer(className: string): PlayerState {
  switch (className) {
    case 'Fighter':
      return { className, hp: 30, maxHp: 30, baseDamage: 6, baseBlock: 3, gold: 0, items: [], diceUsed: false, poisoned: false, luckyRingBonus: 0, dodgeBonus: 0, hasElixir: false };
    case 'Rogue':
      return { className, hp: 22, maxHp: 22, baseDamage: 5, baseBlock: 2, gold: 0, items: [], diceUsed: false, poisoned: false, luckyRingBonus: 0, dodgeBonus: 0, hasElixir: false };
    case 'Mage':
    default:
      return { className, hp: 15, maxHp: 15, baseDamage: 8, baseBlock: 1, gold: 0, items: [], diceUsed: false, poisoned: false, luckyRingBonus: 0, dodgeBonus: 0, hasElixir: false };
  }
}
