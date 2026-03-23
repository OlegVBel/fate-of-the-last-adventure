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

/** Creates an enemy scaled to the given dungeon level (level 1 = base stats). */
export function createScaledEnemy(type: string, level: number): Enemy {
  if (level <= 1) return createEnemy(type);
  const mult = 1 + (level - 1) * 0.25;
  switch (type) {
    case 'goblin':    return new Enemy('Goblin',        Math.ceil(8  * mult), Math.ceil(3  * mult), 0, 0);
    case 'skeleton':  return new Enemy('Skeleton',      Math.ceil(12 * mult), Math.ceil(4  * mult), 2, 0);
    case 'orc':       return new Enemy('Orc',           Math.ceil(18 * mult), Math.ceil(7  * mult), 1, 0);
    case 'dark_mage': return new Enemy('Dark Mage',     Math.ceil(14 * mult), Math.ceil(5  * mult), 0, 1);
    case 'dragon':    return new Enemy('Dragon (Boss)', Math.ceil(40 * mult), Math.ceil(10 * mult), 3, 0);
    default:          return new Enemy('Goblin',        Math.ceil(8  * mult), Math.ceil(3  * mult), 0, 0);
  }
}
