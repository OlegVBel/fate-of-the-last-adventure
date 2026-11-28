import { forgeDie } from './dice';
import { RELICS } from './relics';
import { randomRelic } from './rewards';
import { RNG } from './rng';
import { addGold, addRelic, healRun, RunState } from './run';

export interface EventOutcome {
  text: string;
  /** d6 result to animate before showing the text. */
  roll?: number;
  /** Follow-up: let the player pick a die. */
  pick?: 'forge' | 'remove';
}

export interface EventOption {
  label: string;
  hint: string;
  can?: (run: RunState) => boolean;
  act: (run: RunState, rng: RNG) => EventOutcome;
}

export interface GameEvent {
  id: string;
  title: string;
  text: string;
  art: string;
  options: EventOption[];
}

const hurt = (run: RunState, n: number) => { run.hp = Math.max(1, run.hp - n); };
const giveRelic = (run: RunState, rng: RNG): string => {
  const id = randomRelic(run, rng);
  if (!id) { addGold(run, 40); return 'You find 40 gold instead.'; }
  addRelic(run, id);
  return `You obtain ${RELICS[id].name}: ${RELICS[id].desc}`;
};

export const EVENTS: GameEvent[] = [
  {
    id: 'gambler',
    title: "The Gambler's Table",
    text: 'A hooded figure shuffles bone dice under a flickering lantern. "One roll, friend. Fortune favours the bold."',
    art: 'rogue',
    options: [
      {
        label: 'Bet 20 gold', hint: 'Roll: 1-2 lose it, 3-4 win 35, 5-6 win 70',
        can: run => run.gold >= 20,
        act: (run, rng) => {
          const roll = rng.int(1, 6);
          addGold(run, -20);
          if (roll <= 2) return { roll, text: 'The dice betray you. The figure pockets your coins with a grin.' };
          if (roll <= 4) { addGold(run, 35); return { roll, text: 'A modest win. You walk away 15 gold richer.' }; }
          addGold(run, 70);
          return { roll, text: 'Jackpot! The gambler curses as you sweep 70 gold off the table.' };
        },
      },
      { label: 'Walk away', hint: 'Nothing happens', act: () => ({ text: 'You keep your coins and your dignity.' }) },
    ],
  },
  {
    id: 'shrine',
    title: 'Forgotten Shrine',
    text: 'Moss covers an altar to a god nobody remembers. A golden offering bowl still glints in the dark.',
    art: 'i_star',
    options: [
      { label: 'Pray', hint: 'Heal 30% of max HP', act: run => ({ text: `Warmth washes over you. You heal ${healRun(run, Math.ceil(run.maxHp * 0.3))} HP.` }) },
      {
        label: 'Steal the offering', hint: 'Gain 60 gold, lose 5 max HP',
        act: run => {
          addGold(run, 60);
          run.maxHp = Math.max(10, run.maxHp - 5);
          run.hp = Math.min(run.hp, run.maxHp);
          return { text: 'The gold is yours. Something cold settles in your chest. (-5 max HP)' };
        },
      },
    ],
  },
  {
    id: 'altar',
    title: 'Blood Altar',
    text: 'A basin of black stone hums with hunger. Carvings promise power to those who pay the price.',
    art: 'i_drop',
    options: [
      {
        label: 'Offer blood', hint: 'Lose 8 HP, gain a random relic',
        can: run => run.hp > 8,
        act: (run, rng) => { hurt(run, 8); return { text: `The altar drinks deep. ${giveRelic(run, rng)}` }; },
      },
      { label: 'Leave', hint: 'Nothing happens', act: () => ({ text: 'Some bargains are better left unmade.' }) },
    ],
  },
  {
    id: 'smith',
    title: 'The Wandering Smith',
    text: 'A soot-stained dwarf has set up an anvil in the middle of nowhere. "Dice need sharpening too, y\'know."',
    art: 'r_axe',
    options: [
      { label: 'Pay 30 gold', hint: 'Forge a die of your choice (+1 to all faces)', can: run => run.gold >= 30, act: run => { addGold(run, -30); return { text: 'The smith cracks his knuckles. "Which one?"', pick: 'forge' }; } },
      {
        label: 'Ask for a favour', hint: 'A random die is forged for free',
        act: (run, rng) => {
          const die = rng.pick(run.dice);
          forgeDie(die);
          return { text: `He grumbles, but hammers your ${die.name} into better shape. (+1 to all faces)` };
        },
      },
    ],
  },
  {
    id: 'chest',
    title: 'Chained Chest',
    text: 'A heavy chest sits wrapped in rusted chains. Something inside rattles. Or breathes.',
    art: 'i_chest',
    options: [
      {
        label: 'Break it open', hint: 'Roll: 1-2 trap (-9 HP), 3-6 relic',
        act: (run, rng) => {
          const roll = rng.int(1, 6);
          if (roll <= 2) { hurt(run, 9); return { roll, text: 'Needles fly from the lock! You lose 9 HP.' }; }
          return { roll, text: `The chains fall away. ${giveRelic(run, rng)}` };
        },
      },
      { label: 'Leave it', hint: 'Nothing happens', act: () => ({ text: 'You let sleeping chests lie.' }) },
    ],
  },
  {
    id: 'fountain',
    title: 'Moonlit Fountain',
    text: 'Clear water spills from a cracked statue. It smells of rain and old magic.',
    art: 'r_potion',
    options: [
      { label: 'Drink deeply', hint: '+4 max HP and heal 4', act: run => { run.maxHp += 4; healRun(run, 4); return { text: 'You feel hardier than before. (+4 max HP)' }; } },
      { label: 'Toss a coin', hint: 'Pay 10 gold, heal 12 HP', can: run => run.gold >= 10, act: run => { addGold(run, -10); return { text: `The water glows. You heal ${healRun(run, 12)} HP.` }; } },
    ],
  },
  {
    id: 'collector',
    title: 'The Dice Collector',
    text: 'An old woman peers at your dice through a cracked monocle. "I\'ll take one off your hands. For a fair price."',
    art: 'r_die',
    options: [
      { label: 'Sell a die', hint: 'Remove a die of your choice, gain 45 gold', can: run => run.dice.length > 3, act: run => { addGold(run, 45); return { text: '"Which will it be, dearie?"', pick: 'remove' }; } },
      { label: 'Decline', hint: 'Nothing happens', act: () => ({ text: 'She shrugs and shuffles back into the fog.' }) },
    ],
  },
];

export function pickEvent(rng: RNG, seen: string[]): GameEvent {
  const fresh = EVENTS.filter(e => !seen.includes(e.id));
  return rng.pick(fresh.length ? fresh : EVENTS);
}
