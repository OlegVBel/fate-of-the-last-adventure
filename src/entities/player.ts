import { Item } from '../content/items';

export class Player {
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

  level: number;

  constructor(
    className: string,
    hp: number,
    maxHp: number,
    baseDamage: number,
    baseBlock: number,
    level = 1,
  ) {
    this.className = className;
    this.hp = hp;
    this.maxHp = maxHp;
    this.baseDamage = baseDamage;
    this.baseBlock = baseBlock;
    this.gold = 0;
    this.items = [];
    this.diceUsed = false;
    this.poisoned = false;
    this.luckyRingBonus = 0;
    this.dodgeBonus = 0;
    this.hasElixir = false;
    this.level = level;
  }

  takeDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
  }

  heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  addGold(amount: number): void {
    this.gold = Math.max(0, this.gold + amount);
  }

  addItem(item: Item): void {
    item.effect(this);
    this.items.push(item);
  }

  applyPoison(): void {
    this.takeDamage(1);
  }

  isAlive(): boolean {
    return this.hp > 0;
  }

  resetForBattle(): void {
    this.diceUsed = false;
  }
}

/** Backward-compatible alias used by scenes. */
export type PlayerState = Player;

export function createPlayer(className: string): Player {
  switch (className) {
    case 'Fighter':
      return new Player(className, 30, 30, 6, 3);
    case 'Rogue':
      return new Player(className, 22, 22, 5, 2);
    case 'Mage':
    default:
      return new Player(className, 15, 15, 8, 1);
  }
}
