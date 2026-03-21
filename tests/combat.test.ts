import { describe, it, expect, beforeEach } from 'vitest';
import { CombatEngine } from '../src/engine/combat';
import { createPlayer } from '../src/entities/player';
import { createEnemy } from '../src/content/enemies';

describe('CombatEngine — attack', () => {
  it('playerAttack deals baseDamage to enemy', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter'); // damage 6
    const enemy = createEnemy('goblin');    // hp 8, block 0
    engine.playerAttack(player, enemy);
    expect(enemy.hp).toBe(2); // 8 - 6
  });

  it('playerAttack reduced when enemy is blocking', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter'); // damage 6
    const enemy = createEnemy('skeleton'); // block 2
    enemy.currentAction = 'block';
    engine.playerAttack(player, enemy);
    expect(enemy.hp).toBe(8); // 12 - (6-2) = 12 - 4 = 8
  });

  it('attack deals minimum 0 when fully blocked', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Rogue'); // damage 5
    const enemy = createEnemy('skeleton'); // block 2
    player.baseDamage = 1;
    enemy.currentAction = 'block';
    engine.playerAttack(player, enemy);
    expect(enemy.hp).toBe(12); // 1 - 2 = 0, no damage
  });
});

describe('CombatEngine — block', () => {
  it('playerBlock sets blocking state', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    const enemy = createEnemy('goblin');
    engine.playerBlock(player, enemy);
    expect(engine.isPlayerBlocking()).toBe(true);
  });

  it('blocking is cleared after enemy attack', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    const enemy = createEnemy('goblin');
    engine.playerBlock(player, enemy);
    engine.enemyTurn(player, enemy);
    expect(engine.isPlayerBlocking()).toBe(false);
  });

  it('player block reduces enemy attack damage', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter'); // block 3
    const enemy = createEnemy('goblin');    // damage 3
    engine.playerBlock(player, enemy);
    const result = engine.enemyTurn(player, enemy);
    expect(result.playerDamage).toBe(0); // 3 - 3 = 0
    expect(player.hp).toBe(30);
  });

  it('resetBlock clears blocking flag', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    const enemy = createEnemy('goblin');
    engine.playerBlock(player, enemy);
    engine.resetBlock();
    expect(engine.isPlayerBlocking()).toBe(false);
  });
});

describe('CombatEngine — enemy turn', () => {
  it('enemy attack damages player', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Mage'); // hp 15
    const enemy = createEnemy('goblin'); // damage 3
    engine.enemyTurn(player, enemy);
    expect(player.hp).toBe(12);
  });

  it('enemy block action skips damage', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    const enemy = createEnemy('goblin');
    // Advance to block position (index 2)
    enemy.advanceAI(); enemy.advanceAI();
    const result = engine.enemyTurn(player, enemy);
    expect(result.playerDamage).toBe(0);
    expect(player.hp).toBe(30);
  });

  it('dark mage attack poisons player', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    const enemy = createEnemy('dark_mage'); // poison 1
    engine.enemyTurn(player, enemy);
    expect(player.poisoned).toBe(true);
  });

  it('poisoned player takes 1 extra damage per turn', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter'); // hp 30
    const enemy = createEnemy('goblin');    // damage 3
    player.poisoned = true;
    engine.enemyTurn(player, enemy);
    expect(player.hp).toBe(26); // 30 - 3 - 1
  });
});

describe('CombatEngine — Fighter skill', () => {
  it('roll 1 fails', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    const enemy = createEnemy('goblin');
    const result = engine.playerSkill(player, enemy, 1);
    expect(result.enemyDamage).toBe(0);
    expect(result.log).toContain('FAILED');
  });

  it('roll 3 deals bonus damage', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter'); // damage 6
    const enemy = createEnemy('goblin');    // block 0
    engine.playerSkill(player, enemy, 3);
    expect(enemy.hp).toBe(0); // 8 - (6+3) = -1 → clamped to 0
  });

  it('roll 5 heals 5 HP', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    player.takeDamage(10);
    engine.playerSkill(player, enemy_stub(), 5);
    expect(player.hp).toBe(25); // 20 + 5
  });

  it('roll 6 ultimate deals 2x baseDamage', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter'); // damage 6
    const enemy = createEnemy('goblin');    // hp 8, block 0
    engine.playerSkill(player, enemy, 6);
    expect(enemy.hp).toBe(0); // 8 - 12 → capped at 0
  });
});

describe('CombatEngine — Rogue skill', () => {
  it('roll 1 fails', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Rogue');
    const result = engine.playerSkill(player, enemy_stub(), 1);
    expect(result.log).toContain('FAILED');
  });

  it('roll 2 ignores enemy block', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Rogue'); // damage 5
    const enemy = createEnemy('skeleton'); // block 2
    engine.playerSkill(player, enemy, 2);
    // Rogue ignores block: 5 + 2 = 7
    expect(enemy.hp).toBe(12 - 7); // 5
  });

  it('roll 5 heals and sets blocking', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Rogue');
    player.takeDamage(8);
    engine.playerSkill(player, enemy_stub(), 5);
    expect(player.hp).toBe(18); // 14 + 4
    expect(engine.isPlayerBlocking()).toBe(true);
  });

  it('roll 6 ultimate uses dodgeBonus', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Rogue'); // damage 5
    player.dodgeBonus = 2;
    const enemy = createEnemy('goblin');
    engine.playerSkill(player, enemy, 6);
    // 5 * 2 + 2 = 12
    expect(enemy.hp).toBe(0); // 8 - 12 → 0
  });
});

describe('CombatEngine — Mage skill', () => {
  it('roll 1 fizzles', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Mage');
    const result = engine.playerSkill(player, enemy_stub(), 1);
    expect(result.log).toContain('FIZZLED');
  });

  it('roll 4 fireball deals damage+4', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Mage'); // damage 8
    const enemy = createEnemy('orc');   // hp 18
    engine.playerSkill(player, enemy, 4);
    expect(enemy.hp).toBe(18 - (8 + 4)); // 6
  });

  it('roll 5 heals 6 HP', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Mage');
    player.takeDamage(10);
    engine.playerSkill(player, enemy_stub(), 5);
    expect(player.hp).toBe(11); // 5 + 6
  });

  it('roll 6 meteor deals 3x baseDamage', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Mage'); // damage 8
    const enemy = createEnemy('orc');   // hp 18
    engine.playerSkill(player, enemy, 6);
    expect(enemy.hp).toBe(0); // 8 * 3 = 24 > 18
  });
});

describe('CombatEngine — battle end', () => {
  it('battle ends when enemy reaches 0 HP', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    const enemy = createEnemy('goblin');
    enemy.takeDamage(8);
    const { over, playerWon } = engine.checkBattleEnd(player, enemy);
    expect(over).toBe(true);
    expect(playerWon).toBe(true);
  });

  it('battle ends when player reaches 0 HP', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Mage');
    const enemy = createEnemy('goblin');
    player.takeDamage(15);
    const { over, playerWon } = engine.checkBattleEnd(player, enemy);
    expect(over).toBe(true);
    expect(playerWon).toBe(false);
  });

  it('battle continues while both are alive', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Fighter');
    const enemy = createEnemy('goblin');
    expect(engine.checkBattleEnd(player, enemy).over).toBe(false);
  });

  it('playerAttack result includes battleOver flag', () => {
    const engine = new CombatEngine();
    const player = createPlayer('Mage'); // damage 8
    const enemy = createEnemy('goblin'); // hp 8
    const result = engine.playerAttack(player, enemy);
    expect(result.battleOver).toBe(true);
    expect(result.playerWon).toBe(true);
  });
});

/** Helper: creates a dummy enemy that cannot fight back for skill tests */
function enemy_stub() {
  return createEnemy('goblin');
}
