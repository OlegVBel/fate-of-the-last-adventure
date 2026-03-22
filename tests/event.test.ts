import { describe, it, expect } from 'vitest';
import { EventEngine } from '../src/engine/event';
import { createPlayer } from '../src/entities/player';
import { ITEMS } from '../src/content/items';

const engine = new EventEngine();

describe('EventEngine — mysterious_chest', () => {
  it('roll 1 is a trap (-5 HP)', () => {
    const result = engine.resolveEvent('mysterious_chest', 1, createPlayer('Fighter'));
    expect(result.hpChange).toBe(-5);
  });

  it('roll 2 is empty', () => {
    const result = engine.resolveEvent('mysterious_chest', 2, createPlayer('Fighter'));
    expect(result.goldChange).toBe(0);
    expect(result.hpChange).toBe(0);
    expect(result.itemGranted).toBeUndefined();
  });

  it('roll 3 is empty', () => {
    const result = engine.resolveEvent('mysterious_chest', 3, createPlayer('Fighter'));
    expect(result.hpChange).toBe(0);
    expect(result.goldChange).toBe(0);
  });

  it('roll 4 gives gold', () => {
    const result = engine.resolveEvent('mysterious_chest', 4, createPlayer('Fighter'));
    expect(result.goldChange).toBe(10);
  });

  it('roll 5 gives gold', () => {
    const result = engine.resolveEvent('mysterious_chest', 5, createPlayer('Fighter'));
    expect(result.goldChange).toBe(10);
  });

  it('roll 6 grants a rare item', () => {
    const result = engine.resolveEvent('mysterious_chest', 6, createPlayer('Fighter'));
    expect(result.itemGranted).toBeDefined();
    expect(typeof result.itemGranted).toBe('string');
  });
});

describe('EventEngine — dark_ritual', () => {
  it('roll 1 deals damage', () => {
    const result = engine.resolveEvent('dark_ritual', 1, createPlayer('Fighter'));
    expect(result.hpChange).toBe(-6);
  });

  it('roll 2 deals damage', () => {
    const result = engine.resolveEvent('dark_ritual', 2, createPlayer('Fighter'));
    expect(result.hpChange).toBe(-6);
  });

  it('roll 3 grants damage buff', () => {
    const result = engine.resolveEvent('dark_ritual', 3, createPlayer('Fighter'));
    expect(result.itemGranted).toBe('ritual_damage');
    expect(result.hpChange).toBe(0);
  });

  it('roll 4 grants damage buff', () => {
    const result = engine.resolveEvent('dark_ritual', 4, createPlayer('Fighter'));
    expect(result.itemGranted).toBe('ritual_damage');
  });

  it('roll 5 grants permanent HP bonus', () => {
    const result = engine.resolveEvent('dark_ritual', 5, createPlayer('Fighter'));
    expect(result.itemGranted).toBe('ritual_hp');
    expect(result.hpChange).toBe(5);
  });

  it('roll 6 grants permanent HP bonus', () => {
    const result = engine.resolveEvent('dark_ritual', 6, createPlayer('Fighter'));
    expect(result.itemGranted).toBe('ritual_hp');
  });
});

describe('EventEngine — traveling_merchant', () => {
  it('refuses if player has less than 15 gold', () => {
    const player = createPlayer('Fighter');
    player.gold = 10;
    const result = engine.resolveEvent('traveling_merchant', 0, player);
    expect(result.goldChange).toBe(0);
    expect(result.message).toContain('enough gold');
  });

  it('deducts 15 gold and grants item', () => {
    const player = createPlayer('Fighter');
    player.gold = 20;
    const result = engine.resolveEvent('traveling_merchant', 0, player);
    expect(result.goldChange).toBe(-15);
    expect(result.itemGranted).toBeDefined();
  });

  it('does not grant already-owned items', () => {
    const player = createPlayer('Fighter');
    player.gold = 50;
    // Fill up all items except the last one
    const allButLast = ITEMS.slice(0, ITEMS.length - 1);
    player.items = allButLast;
    const result = engine.resolveEvent('traveling_merchant', 0, player);
    if (result.itemGranted) {
      expect(allButLast.find((i: { id: string }) => i.id === result.itemGranted)).toBeUndefined();
    }
  });
});

describe('EventEngine — ancient_shrine', () => {
  it('heals 5 HP regardless of dice', () => {
    const result = engine.resolveEvent('ancient_shrine', 0, createPlayer('Fighter'));
    expect(result.hpChange).toBe(5);
    expect(result.goldChange).toBe(0);
  });
});

describe('EventEngine — cursed_fog', () => {
  it('roll 1 poisons for next battle', () => {
    const result = engine.resolveEvent('cursed_fog', 1, createPlayer('Fighter'));
    expect(result.poisonNextBattle).toBe(true);
  });

  it('roll 3 poisons for next battle', () => {
    const result = engine.resolveEvent('cursed_fog', 3, createPlayer('Fighter'));
    expect(result.poisonNextBattle).toBe(true);
  });

  it('roll 4 has no effect', () => {
    const result = engine.resolveEvent('cursed_fog', 4, createPlayer('Fighter'));
    expect(result.poisonNextBattle).toBeFalsy();
  });

  it('roll 6 has no effect', () => {
    const result = engine.resolveEvent('cursed_fog', 6, createPlayer('Fighter'));
    expect(result.poisonNextBattle).toBeFalsy();
  });
});

describe('EventEngine — unknown event', () => {
  it('returns nothing happened', () => {
    const result = engine.resolveEvent('unknown_event', 3, createPlayer('Fighter'));
    expect(result.hpChange).toBe(0);
    expect(result.goldChange).toBe(0);
  });
});
