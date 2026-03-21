import { describe, it, expect } from 'vitest';
import { DiceEngine } from '../src/engine/dice';
import { Player } from '../src/entities/player';

const dice = new DiceEngine();

describe('DiceEngine', () => {
  it('rolls between 1 and 6', () => {
    for (let i = 0; i < 100; i++) {
      const result = dice.rollD6();
      expect(result).toBeGreaterThanOrEqual(1);
      expect(result).toBeLessThanOrEqual(6);
    }
  });

  it('lucky ring shifts roll up by 1', () => {
    const player = new Player('Fighter', 30, 30, 6, 3);
    player.luckyRingBonus = 1;
    // Override random to always return 1 (base), expect 2
    const original = Math.random;
    Math.random = () => 0; // floor(0 * 6) + 1 = 1
    expect(dice.rollD6(player)).toBe(2);
    Math.random = original;
  });

  it('lucky ring is capped at 6', () => {
    const player = new Player('Fighter', 30, 30, 6, 3);
    player.luckyRingBonus = 3;
    const original = Math.random;
    Math.random = () => 0.999; // floor(0.999 * 6) + 1 = 6
    expect(dice.rollD6(player)).toBe(6);
    Math.random = original;
  });

  it('no player uses no bonus', () => {
    const original = Math.random;
    Math.random = () => 0; // always 1
    expect(dice.rollD6()).toBe(1);
    Math.random = original;
  });
});
