import { describe, it, expect } from 'vitest';
import { Player, createPlayer } from '../src/entities/player';
import { ITEMS } from '../src/content/items';

describe('Player', () => {
  it('Fighter has 30 HP', () => {
    const p = createPlayer('Fighter');
    expect(p.hp).toBe(30);
    expect(p.maxHp).toBe(30);
    expect(p.baseDamage).toBe(6);
    expect(p.baseBlock).toBe(3);
  });

  it('Rogue has 22 HP', () => {
    const p = createPlayer('Rogue');
    expect(p.hp).toBe(22);
    expect(p.baseDamage).toBe(5);
    expect(p.baseBlock).toBe(2);
  });

  it('Mage has 15 HP', () => {
    const p = createPlayer('Mage');
    expect(p.hp).toBe(15);
    expect(p.baseDamage).toBe(8);
    expect(p.baseBlock).toBe(1);
  });

  it('unknown class defaults to Mage', () => {
    const p = createPlayer('Unknown');
    expect(p.hp).toBe(15);
    expect(p.className).toBe('Unknown');
  });

  it('starts with 0 gold', () => {
    expect(createPlayer('Fighter').gold).toBe(0);
  });

  it('takeDamage reduces hp', () => {
    const p = createPlayer('Fighter');
    p.takeDamage(10);
    expect(p.hp).toBe(20);
  });

  it('takeDamage cannot go below 0', () => {
    const p = createPlayer('Rogue');
    p.takeDamage(999);
    expect(p.hp).toBe(0);
  });

  it('isAlive is false at 0 HP', () => {
    const p = createPlayer('Fighter');
    p.takeDamage(999);
    expect(p.isAlive()).toBe(false);
  });

  it('isAlive is true with positive HP', () => {
    expect(createPlayer('Mage').isAlive()).toBe(true);
  });

  it('heal restores HP', () => {
    const p = createPlayer('Fighter');
    p.takeDamage(15);
    p.heal(10);
    expect(p.hp).toBe(25);
  });

  it('heal cannot exceed maxHp', () => {
    const p = createPlayer('Mage');
    p.heal(100);
    expect(p.hp).toBe(p.maxHp);
  });

  it('addGold increases gold', () => {
    const p = createPlayer('Fighter');
    p.addGold(20);
    expect(p.gold).toBe(20);
  });

  it('addGold with negative cannot go below 0', () => {
    const p = createPlayer('Fighter');
    p.addGold(-5);
    expect(p.gold).toBe(0);
  });

  it('addItem applies effect and pushes to list', () => {
    const p = createPlayer('Fighter');
    const sword = ITEMS.find(i => i.id === 'iron_sword')!;
    p.addItem(sword);
    expect(p.baseDamage).toBe(8); // 6 + 2
    expect(p.items).toHaveLength(1);
  });

  it('iron sword gives +2 damage', () => {
    const p = createPlayer('Rogue');
    const sword = ITEMS.find(i => i.id === 'iron_sword')!;
    p.addItem(sword);
    expect(p.baseDamage).toBe(7); // 5 + 2
  });

  it('lucky ring grants +1 dice bonus', () => {
    const p = createPlayer('Fighter');
    const ring = ITEMS.find(i => i.id === 'lucky_ring')!;
    p.addItem(ring);
    expect(p.luckyRingBonus).toBe(1);
  });

  it('warrior belt gives Fighter +5 maxHP', () => {
    const p = createPlayer('Fighter');
    const belt = ITEMS.find(i => i.id === 'warriors_belt')!;
    p.addItem(belt);
    expect(p.maxHp).toBe(35);
  });

  it('warrior belt gives non-Fighter only +2 maxHP', () => {
    const p = createPlayer('Mage');
    const belt = ITEMS.find(i => i.id === 'warriors_belt')!;
    p.addItem(belt);
    expect(p.maxHp).toBe(17); // 15 + 2
  });

  it('applyPoison deals 1 damage', () => {
    const p = createPlayer('Fighter');
    p.applyPoison();
    expect(p.hp).toBe(29);
  });

  it('health potion heals 8 HP', () => {
    const p = createPlayer('Fighter');
    p.takeDamage(10);
    const potion = ITEMS.find(i => i.id === 'health_potion')!;
    p.addItem(potion);
    expect(p.hp).toBe(28); // 20 + 8
  });

  it('magic staff gives Mage +3 damage', () => {
    const p = createPlayer('Mage');
    const staff = ITEMS.find(i => i.id === 'magic_staff')!;
    p.addItem(staff);
    expect(p.baseDamage).toBe(11); // 8 + 3
  });

  it('magic staff gives non-Mage only +1 damage', () => {
    const p = createPlayer('Fighter');
    const staff = ITEMS.find(i => i.id === 'magic_staff')!;
    p.addItem(staff);
    expect(p.baseDamage).toBe(7); // 6 + 1
  });

  it("thief's dagger gives Rogue +1 dodgeBonus", () => {
    const p = createPlayer('Rogue');
    const dagger = ITEMS.find(i => i.id === 'thiefs_dagger')!;
    p.addItem(dagger);
    expect(p.dodgeBonus).toBe(1);
    expect(p.baseDamage).toBe(7); // 5 + 2
  });

  it("thief's dagger gives non-Rogue no dodgeBonus", () => {
    const p = createPlayer('Fighter');
    const dagger = ITEMS.find(i => i.id === 'thiefs_dagger')!;
    p.addItem(dagger);
    expect(p.dodgeBonus).toBe(0);
  });

  it('elixir of fortune sets hasElixir', () => {
    const p = createPlayer('Fighter');
    const elixir = ITEMS.find(i => i.id === 'elixir_fortune')!;
    p.addItem(elixir);
    expect(p.hasElixir).toBe(true);
  });
});
