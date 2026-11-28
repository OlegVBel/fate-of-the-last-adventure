<div align="center">

<img src="docs/banner.png" alt="Fate of the Last Adventure" width="100%">

<br>

[![License: MIT](https://img.shields.io/badge/license-MIT-ffd34d?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8a4fd6?style=flat-square)](https://phaser.io/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tests](https://img.shields.io/badge/tests-31%20passing-3fae5a?style=flat-square&logo=vitest&logoColor=white)](tests/core.test.ts)

**Roll the dice. Forge your fate. Slay the last dragon.**

[About](#-about) · [Features](#-features) · [Screenshots](#-screenshots) · [How to play](#-how-to-play) · [Run it](#-run-it-locally) · [Under the hood](#-under-the-hood)

<br>

<img src="docs/gameplay.gif" alt="A turn of combat: rolling, holding a pair, rerolling, striking and blocking" width="720">

</div>

---

## 🎲 About

It's a roguelike where your weapons are dice instead of cards.

You are a lone hero on the way through three lands to kill the last dragon. Die, and you start over.

Every turn you throw all your dice. Swords hit, shields protect, hearts heal. Keep the ones you like, reroll the rest once or twice more. Land two or three of the same face and they power each other up, so half the fun is chasing that third sword.

Enemies don't hide their hand. Above each one you can always see what it is about to do, so every turn is a small decision: finish it off now, or brace, because twelve damage is coming.

After every win you get a little stronger: a new die, or a better face swapped onto an old one. Along the way there are relics with permanent bonuses, a merchant, campfires to rest at, and strange encounters like a game of bones with a hooded stranger. You pick the road yourself.

By the time you reach the dragon, your dice had better be ready for it.

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

**🎯 Dice-building combat**
Hold and reroll like Yahtzee, then spend every die as an action. Faces deal damage, block, heal, poison, burn, weaken, generate mana and even loot gold.

**🔥 Combos**
Matching faces multiply: **Pair** +2 each, **Triple** ×2, **Quad** ×3, **Penta** ×4. Four different faces form a **Rainbow**.

**👁️ Readable enemies**
Every foe telegraphs its next move: attacks, blocks, buffs, summons, poison, or freezing your dice.

</td>
<td width="50%" valign="top">

**🗺️ Branching map**
Choose your route through battles, elites, events, shops, campfires and treasure rooms. Three acts, three bosses.

**🛠️ Forge your set**
Win new dice, enchant single faces, forge upgrades, scrap the weak ones. 24 dice and 24 relics to build around.

**🧭 Learn by playing**
A guided first battle and one-time tips explain everything as you meet it, no manual required.

</td>
</tr>
</table>

Everything you see and hear (pixel art, backgrounds, particles, sound effects) is generated in code. The repository contains no image or audio assets for the game itself.

## 📸 Screenshots

<table>
<tr>
<td><img src="docs/screenshots/03-map.png" alt="Branching map of Act 1"></td>
<td><img src="docs/screenshots/04-battle-hold.png" alt="Holding a pair of swords"></td>
</tr>
<tr>
<td align="center"><sub>Pick your path to the boss</sub></td>
<td align="center"><sub>Hold dice to build combos</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/06-act2-mire.png" alt="Battle in the Sunken Mire"></td>
<td><img src="docs/screenshots/07-boss-dragon.png" alt="Boss battle against the dragon"></td>
</tr>
<tr>
<td align="center"><sub>Act 2: the Sunken Mire</sub></td>
<td align="center"><sub>Act 3: face the last dragon</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/02-heroes.png" alt="Hero selection"></td>
<td><img src="docs/screenshots/09-shop.png" alt="The merchant"></td>
</tr>
<tr>
<td align="center"><sub>Three heroes, three playstyles</sub></td>
<td align="center"><sub>Spend your gold wisely</sub></td>
</tr>
</table>

<details>
<summary>More screenshots</summary>
<br>

| Main menu | Rewards | Events |
| :---: | :---: | :---: |
| ![Main menu](docs/screenshots/01-menu.png) | ![Reward choice](docs/screenshots/08-reward.png) | ![Random event](docs/screenshots/10-event.png) |

</details>

## 🕹️ How to play

**One turn:**

```
  ROLL  →  HOLD & REROLL  →  FIGHT!  →  USE DICE  →  END TURN  →  enemies act
```

| Face | Does | | Face | Does |
| :--- | :--- | :-: | :--- | :--- |
| ⚔️ Strike | damage to the target | | 🛡️ Guard | block for this round |
| 🗡️ Pierce | damage that ignores block | | ❤️ Mend | heal |
| 🌀 Sweep | damage to **all** enemies | | ⭐ Focus | mana for your hero's ability |
| 🧪 Venom | poison, ticks every turn | | 🌵 Spikes | thorns, hurt attackers |
| 🔥 Ignite | burn, big hit that fades | | 🪙 Loot | gold |
| 🔮 Hex | weaken the target | | ▫️ Blank | nothing, enchant it away |

### Heroes

| | Hero | HP | Plays like | Ability |
| :-: | :--- | :-: | :--- | :--- |
| 🛡️ | **Knight** | 46 | Sturdy. Swords and shields, extra block | **Cleave**: 8 damage to all enemies |
| 🗡️ | **Rogue** | 42 | Slippery. Extra reroll, poison, pierce | **Fan of Knives**: poison all enemies |
| 🔥 | **Mage** | 36 | Fragile. Burn, sweeps, lots of mana | **Meteor**: 18 damage and burn |

Win a run to unlock **Heat** levels, each one making the next run a little meaner.

### Controls

| Action | Mouse | Keyboard |
| :--- | :--- | :--- |
| Hold / use a die | click the die | <kbd>1</kbd> – <kbd>6</kbd> |
| Reroll | **REROLL** | <kbd>R</kbd> |
| Lock in / end turn | **FIGHT!** / **END TURN** | <kbd>Space</kbd> |
| Use all remaining dice | **USE ALL** | <kbd>A</kbd> |
| Hero ability | ability button | <kbd>Q</kbd> |
| Change target | click an enemy | <kbd>Tab</kbd> |

Hover over anything (dice faces, enemy intents, statuses, relics) to see exactly what it does.

## 🚀 Run it locally

You need [Node.js](https://nodejs.org/) 20.19+ or 22.12+.

```bash
git clone https://github.com/OlegVBel/fate-of-the-last-adventure.git
cd fate-of-the-last-adventure
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the game with hot reload |
| `npm run build` | Type-check and build a static site into `dist/` |
| `npm test` | Unit tests plus a bot that plays full runs with every hero |
| `npm run balance` | Simulate hundreds of runs and print win rates per hero |
| `npm run typecheck` | Type-check the game and the tests |

Progress is saved in the browser (`localStorage`), so you can close the tab and continue the run later.

## 🔧 Under the hood

The game rules live apart from the rendering. Everything in `src/core` is plain TypeScript with no Phaser import, which is what lets the tests and the balance bot play thousands of turns in milliseconds.

```
src/
├── core/        Game rules: dice, combos, combat, enemies, relics, map, rewards, events, saves
├── gfx/         Pixel-art sprite data, procedural backgrounds, UI kit, WebAudio sound effects
├── scenes/      Phaser scenes: Boot, Menu, Hero select, Map, Battle, Reward, Shop, Room, End
└── main.ts      Game config
tests/
├── core.test.ts Unit tests for the rules
├── bot.ts       A simple bot that plays entire runs
└── balance.ts   Win-rate simulation
```

A few details worth knowing:

- **Deterministic runs.** Every run owns a seeded RNG whose state is part of the save, so a resumed run continues exactly where it left off.
- **Event-driven combat.** The combat engine returns a list of events (hit, block, heal, status, death, summon) and the battle scene simply plays them back as animations.
- **Sprites as text.** Every character and icon is a small grid of letters in `src/gfx/sprites.ts`, turned into textures with an automatic outline at startup.

## 🤝 Contributing

This is a personal project. Bug reports and ideas are welcome in [Issues](https://github.com/OlegVBel/fate-of-the-last-adventure/issues), but pull requests are not accepted. You are free to fork it and make it your own under the license below.

## 📜 License

[MIT](LICENSE) © 2026 Oleg Bilous
