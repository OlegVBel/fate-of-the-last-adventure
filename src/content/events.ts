export interface GameEvent {
  id: string;
  name: string;
  description: string;
  requiresDice: boolean;
}

export const EVENTS: GameEvent[] = [
  {
    id: 'mysterious_chest',
    name: 'Mysterious Chest',
    description: 'A chest sits in the corner. Roll the dice to see what\'s inside!',
    requiresDice: true,
  },
  {
    id: 'dark_ritual',
    name: 'Dark Ritual',
    description: 'Ancient symbols glow on the floor. Do you participate? Roll the dice!',
    requiresDice: true,
  },
  {
    id: 'traveling_merchant',
    name: 'Traveling Merchant',
    description: 'A merchant offers a random item for 15 gold.',
    requiresDice: false,
  },
  {
    id: 'ancient_shrine',
    name: 'Ancient Shrine',
    description: 'A glowing shrine radiates healing energy. Gain 5 HP.',
    requiresDice: false,
  },
  {
    id: 'cursed_fog',
    name: 'Cursed Fog',
    description: 'Thick fog surrounds you. Roll the dice to see its effect!',
    requiresDice: true,
  },
];

export function getRandomEvent(): GameEvent {
  return EVENTS[Math.floor(Math.random() * EVENTS.length)];
}
