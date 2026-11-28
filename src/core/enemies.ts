import { RNG } from './rng';

export type StatusKey = 'poison' | 'burn' | 'weak' | 'vuln' | 'str' | 'thorns';

export interface Intent {
  atk?: number;
  times?: number;
  blk?: number;
  str?: number;
  heal?: number;
  /** Apply a status (or freeze dice) to the player. */
  apply?: { s: StatusKey | 'freeze'; v: number };
  summon?: string;
}

export interface EnemyDef {
  name: string;
  sprite: string;
  hp: [number, number];
  pattern: Intent[];
  /** Pick intents randomly (never the same twice in a row) instead of cycling. */
  random?: boolean;
  scale?: number;
  tier: 'normal' | 'elite' | 'boss' | 'minion';
}

export const ENEMIES: Record<string, EnemyDef> = {
  // ── Act 1: The Mossy Crypt ────────────────────────────
  slime: { name: 'Moss Slime', sprite: 'slime', hp: [14, 18], tier: 'normal', pattern: [{ atk: 6 }, { blk: 5, atk: 3 }, { apply: { s: 'weak', v: 1 }, atk: 4 }] },
  goblin: { name: 'Goblin Cutthroat', sprite: 'goblin', hp: [11, 14], tier: 'normal', pattern: [{ atk: 3, times: 2 }, { atk: 7 }, { str: 2, blk: 3 }] },
  bat: { name: 'Crypt Bat', sprite: 'bat', hp: [8, 10], tier: 'normal', random: true, pattern: [{ atk: 4 }, { atk: 2, apply: { s: 'poison', v: 2 } }, { atk: 2, times: 2 }] },
  skeleton: { name: 'Skeleton', sprite: 'skeleton', hp: [17, 21], tier: 'normal', pattern: [{ atk: 7 }, { blk: 7 }, { atk: 5, blk: 3 }] },
  orc: { name: 'Orc Brute', sprite: 'orc', hp: [54, 60], tier: 'elite', scale: 1.15, pattern: [{ str: 3, blk: 6 }, { atk: 12 }, { atk: 6, times: 2 }, { apply: { s: 'vuln', v: 2 }, atk: 5 }] },
  boneling: { name: 'Boneling', sprite: 'skeleton', hp: [10, 12], tier: 'minion', scale: 0.8, pattern: [{ atk: 5 }, { blk: 5 }] },
  boneking: { name: 'The Bone King', sprite: 'boneking', hp: [130, 130], tier: 'boss', scale: 1.5, pattern: [{ summon: 'boneling', blk: 8 }, { atk: 14 }, { atk: 4, times: 3 }, { blk: 12, str: 2 }, { apply: { s: 'freeze', v: 1 }, atk: 9 }] },

  // ── Act 2: The Sunken Mire ────────────────────────────
  shroom: { name: 'Sporeling', sprite: 'mushroom', hp: [24, 28], tier: 'normal', pattern: [{ apply: { s: 'poison', v: 3 } }, { atk: 9 }, { atk: 5, blk: 6 }] },
  cultist: { name: 'Mire Cultist', sprite: 'cultist', hp: [26, 30], tier: 'normal', pattern: [{ str: 3 }, { atk: 8 }, { atk: 8 }, { apply: { s: 'weak', v: 2 }, atk: 5 }] },
  spider: { name: 'Bog Spider', sprite: 'spider', hp: [20, 24], tier: 'normal', random: true, pattern: [{ atk: 4, times: 2 }, { atk: 6, apply: { s: 'weak', v: 1 } }, { atk: 3, apply: { s: 'poison', v: 3 } }] },
  wraith: { name: 'Drowned Wraith', sprite: 'wraith', hp: [28, 32], tier: 'normal', pattern: [{ apply: { s: 'vuln', v: 2 } }, { atk: 13 }, { atk: 7, blk: 7 }] },
  golem: { name: 'Mire Golem', sprite: 'golem', hp: [96, 104], tier: 'elite', scale: 1.25, pattern: [{ blk: 16 }, { atk: 19 }, { apply: { s: 'freeze', v: 2 }, atk: 8 }, { atk: 7, times: 2 }] },
  witch: { name: 'The Mire Witch', sprite: 'witch', hp: [190, 190], tier: 'boss', scale: 1.5, pattern: [{ apply: { s: 'poison', v: 5 }, atk: 6 }, { summon: 'shroom', blk: 12 }, { atk: 9, times: 2 }, { heal: 16, blk: 10 }, { apply: { s: 'weak', v: 2 }, atk: 12 }] },

  // ── Act 3: The Ember Peak ─────────────────────────────
  imp: { name: 'Cinder Imp', sprite: 'imp', hp: [26, 30], tier: 'normal', random: true, pattern: [{ atk: 4, times: 3 }, { atk: 6, apply: { s: 'burn', v: 4 } }, { blk: 10, str: 2 }] },
  magma: { name: 'Magma Slime', sprite: 'magma', hp: [38, 44], tier: 'normal', pattern: [{ atk: 12 }, { blk: 10, apply: { s: 'burn', v: 3 } }, { atk: 8, blk: 5 }] },
  knightd: { name: 'Ashen Knight', sprite: 'darkknight', hp: [44, 50], tier: 'normal', pattern: [{ blk: 12, atk: 8 }, { atk: 17 }, { str: 3, apply: { s: 'vuln', v: 2 } }] },
  shade: { name: 'Ember Shade', sprite: 'shade', hp: [30, 34], tier: 'normal', pattern: [{ apply: { s: 'freeze', v: 1 }, atk: 8 }, { atk: 6, times: 2 }, { apply: { s: 'weak', v: 2 }, atk: 9 }] },
  champion: { name: 'Doom Champion', sprite: 'darkknight', hp: [150, 160], tier: 'elite', scale: 1.35, pattern: [{ str: 4, blk: 15 }, { atk: 14, times: 2 }, { atk: 26 }, { apply: { s: 'vuln', v: 3 }, blk: 10 }] },
  dragon: { name: 'Ashmaw, the Last Dragon', sprite: 'dragon', hp: [280, 280], tier: 'boss', scale: 1.6, pattern: [{ atk: 24 }, { apply: { s: 'burn', v: 6 }, atk: 9 }, { atk: 7, times: 3 }, { blk: 24, str: 3 }, { summon: 'imp', apply: { s: 'freeze', v: 2 } }] },
};

interface Pools { weak: string[][]; normal: string[][]; elite: string[][]; boss: string }

export const ACT_POOLS: Record<number, Pools> = {
  1: {
    weak: [['slime'], ['goblin'], ['bat', 'bat']],
    normal: [['slime', 'goblin'], ['skeleton', 'bat'], ['bat', 'bat', 'bat'], ['goblin', 'goblin'], ['skeleton', 'slime']],
    elite: [['orc'], ['skeleton', 'orc']],
    boss: 'boneking',
  },
  2: {
    weak: [['shroom', 'spider'], ['cultist']],
    normal: [['shroom', 'cultist'], ['spider', 'spider', 'shroom'], ['wraith', 'spider'], ['cultist', 'wraith']],
    elite: [['golem'], ['wraith', 'golem']],
    boss: 'witch',
  },
  3: {
    weak: [['imp', 'imp'], ['magma']],
    normal: [['imp', 'magma'], ['knightd', 'imp'], ['shade', 'shade'], ['magma', 'shade', 'imp']],
    elite: [['champion']],
    boss: 'dragon',
  },
};

export const ACT_NAMES: Record<number, string> = { 1: 'The Mossy Crypt', 2: 'The Sunken Mire', 3: 'The Ember Peak' };

export function pickEncounter(rng: RNG, act: number, kind: 'weak' | 'normal' | 'elite' | 'boss'): string[] {
  const p = ACT_POOLS[act];
  if (kind === 'boss') return [p.boss];
  return [...rng.pick(p[kind])];
}
