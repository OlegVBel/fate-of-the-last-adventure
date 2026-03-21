import { EnemyState } from '../entities/enemy';

export function createEnemy(type: string): EnemyState {
  switch (type) {
    case 'goblin':
      return { name: 'Goblin', hp: 8, maxHp: 8, damage: 3, block: 0, poison: 0, aiIndex: 0, currentAction: 'attack' };
    case 'skeleton':
      return { name: 'Skeleton', hp: 12, maxHp: 12, damage: 4, block: 2, poison: 0, aiIndex: 0, currentAction: 'attack' };
    case 'orc':
      return { name: 'Orc', hp: 18, maxHp: 18, damage: 7, block: 1, poison: 0, aiIndex: 0, currentAction: 'attack' };
    case 'dark_mage':
      return { name: 'Dark Mage', hp: 14, maxHp: 14, damage: 5, block: 0, poison: 1, aiIndex: 0, currentAction: 'attack' };
    case 'dragon':
      return { name: 'Dragon (Boss)', hp: 40, maxHp: 40, damage: 10, block: 3, poison: 0, aiIndex: 0, currentAction: 'attack' };
    default:
      return { name: 'Goblin', hp: 8, maxHp: 8, damage: 3, block: 0, poison: 0, aiIndex: 0, currentAction: 'attack' };
  }
}

export const BATTLE_ENEMIES = ['goblin', 'skeleton', 'orc', 'dark_mage'];
