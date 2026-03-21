export interface Item {
  id: string;
  name: string;
  description: string;
  effect: (player: import('../entities/player').PlayerState) => void;
}

export const ITEMS: Item[] = [
  {
    id: 'iron_sword',
    name: 'Iron Sword',
    description: '+2 damage',
    effect: (p) => { p.baseDamage += 2; },
  },
  {
    id: 'wooden_shield',
    name: 'Wooden Shield',
    description: '+2 block',
    effect: (p) => { p.baseBlock += 2; },
  },
  {
    id: 'lucky_ring',
    name: 'Lucky Ring',
    description: '+1 to all dice rolls',
    effect: (p) => { p.luckyRingBonus += 1; },
  },
  {
    id: 'health_potion',
    name: 'Health Potion',
    description: 'Heal 8 HP',
    effect: (p) => { p.hp = Math.min(p.maxHp, p.hp + 8); },
  },
  {
    id: 'cursed_amulet',
    name: 'Cursed Amulet',
    description: 'Risk: -3HP or +5 damage',
    effect: (p) => {
      if (Math.random() < 0.5) {
        p.hp = Math.max(1, p.hp - 3);
      } else {
        p.baseDamage += 5;
      }
    },
  },
  {
    id: 'steel_armor',
    name: 'Steel Armor',
    description: '+3 block',
    effect: (p) => { p.baseBlock += 3; },
  },
  {
    id: 'magic_staff',
    name: 'Magic Staff',
    description: '+3 damage (Mage)',
    effect: (p) => { if (p.className === 'Mage') p.baseDamage += 3; else p.baseDamage += 1; },
  },
  {
    id: 'thiefs_dagger',
    name: "Thief's Dagger",
    description: '+2 damage, +1 dodge (Rogue)',
    effect: (p) => { p.baseDamage += 2; if (p.className === 'Rogue') p.dodgeBonus += 1; },
  },
  {
    id: 'warriors_belt',
    name: "Warrior's Belt",
    description: '+5 max HP (Fighter)',
    effect: (p) => { if (p.className === 'Fighter') { p.maxHp += 5; p.hp += 5; } else p.maxHp += 2; },
  },
  {
    id: 'elixir_fortune',
    name: 'Elixir of Fortune',
    description: 'Reroll loot dice',
    effect: (p) => { p.hasElixir = true; },
  },
];

export function getRandomItem(excludeIds: string[] = []): Item {
  const available = ITEMS.filter(i => !excludeIds.includes(i.id));
  return available[Math.floor(Math.random() * available.length)];
}
