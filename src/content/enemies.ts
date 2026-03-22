import { Enemy } from '../entities/enemy';

export function createEnemy(type: string): Enemy {
  switch (type) {
    case 'goblin':     return new Enemy('Goblin',        8,  3, 0, 0);
    case 'skeleton':   return new Enemy('Skeleton',     12,  4, 2, 0);
    case 'orc':        return new Enemy('Orc',           18,  7, 1, 0);
    case 'dark_mage':  return new Enemy('Dark Mage',    14,  5, 0, 1);
    case 'dragon':     return new Enemy('Dragon (Boss)', 40, 10, 3, 0);
    default:           return new Enemy('Goblin',        8,  3, 0, 0);
  }
}

export const BATTLE_ENEMIES = ['goblin', 'skeleton', 'orc', 'dark_mage'];
