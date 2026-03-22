import { describe, it, expect } from 'vitest';
import { Enemy } from '../src/entities/enemy';
import { createEnemy } from '../src/content/enemies';

describe('Enemy', () => {
  it('Goblin has 8 HP and 3 damage', () => {
    const e = createEnemy('goblin');
    expect(e.hp).toBe(8);
    expect(e.maxHp).toBe(8);
    expect(e.damage).toBe(3);
    expect(e.block).toBe(0);
  });

  it('Skeleton has 2 block', () => {
    const e = createEnemy('skeleton');
    expect(e.block).toBe(2);
  });

  it('Orc has 18 HP and 7 damage', () => {
    const e = createEnemy('orc');
    expect(e.hp).toBe(18);
    expect(e.damage).toBe(7);
  });

  it('Dark Mage has poison 1', () => {
    const e = createEnemy('dark_mage');
    expect(e.poison).toBe(1);
  });

  it('Dragon has 40 HP', () => {
    const e = createEnemy('dragon');
    expect(e.hp).toBe(40);
    expect(e.damage).toBe(10);
    expect(e.block).toBe(3);
  });

  it('unknown type defaults to Goblin', () => {
    const e = createEnemy('unknown');
    expect(e.name).toBe('Goblin');
  });

  it('AI pattern is attack, attack, block', () => {
    const e = createEnemy('goblin');
    expect(e.getNextAction()).toBe('attack');
    e.advanceAI();
    expect(e.getNextAction()).toBe('attack');
    e.advanceAI();
    expect(e.getNextAction()).toBe('block');
  });

  it('AI pattern resets after block', () => {
    const e = createEnemy('goblin');
    e.advanceAI(); // attack 1
    e.advanceAI(); // attack 2
    e.advanceAI(); // block → wraps
    expect(e.getNextAction()).toBe('attack');
  });

  it('takeDamage reduces HP', () => {
    const e = createEnemy('orc');
    e.takeDamage(5);
    expect(e.hp).toBe(13);
  });

  it('takeDamage cannot go below 0', () => {
    const e = createEnemy('goblin');
    e.takeDamage(999);
    expect(e.hp).toBe(0);
  });

  it('isAlive is false at 0 HP', () => {
    const e = createEnemy('goblin');
    e.takeDamage(999);
    expect(e.isAlive()).toBe(false);
  });

  it('isAlive is true with positive HP', () => {
    expect(createEnemy('orc').isAlive()).toBe(true);
  });
});
