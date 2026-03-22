import { Player } from '../entities/player';
import { Enemy } from '../entities/enemy';

export interface CombatResult {
  log: string;
  playerDamage: number;
  enemyDamage: number;
  playerBlocking: boolean;
  battleOver: boolean;
  playerWon: boolean;
}

export class CombatEngine {
  private playerBlocking = false;

  resetBlock(): void {
    this.playerBlocking = false;
  }

  isPlayerBlocking(): boolean {
    return this.playerBlocking;
  }

  playerAttack(player: Player, enemy: Enemy): CombatResult {
    this.playerBlocking = false;
    const enemyIsBlocking = enemy.currentAction === 'block';
    const dmg = Math.max(0, player.baseDamage - (enemyIsBlocking ? enemy.block : 0));
    enemy.takeDamage(dmg);
    const log = `You attack for ${dmg} damage!${enemyIsBlocking ? ' (Enemy blocked ' + enemy.block + ')' : ''}`;
    return this.buildResult(log, 0, dmg, false, player, enemy);
  }

  playerBlock(player: Player, enemy: Enemy): CombatResult {
    this.playerBlocking = true;
    return this.buildResult('You brace for impact (blocking)!', 0, 0, true, player, enemy);
  }

  playerSkill(player: Player, enemy: Enemy, diceRoll: number): CombatResult {
    this.playerBlocking = false;
    let log = '';
    let enemyDmg = 0;

    if (player.className === 'Fighter') {
      ({ log, enemyDmg } = this.fighterSkill(player, enemy, diceRoll));
    } else if (player.className === 'Rogue') {
      ({ log, enemyDmg } = this.rogueSkill(player, enemy, diceRoll));
    } else {
      ({ log, enemyDmg } = this.mageSkill(player, enemy, diceRoll));
    }

    return this.buildResult(log, 0, enemyDmg, false, player, enemy);
  }

  enemyTurn(player: Player, enemy: Enemy): CombatResult {
    const action = enemy.getNextAction();
    enemy.currentAction = action;
    enemy.advanceAI();

    let playerDamage = 0;
    let log = '';

    if (action === 'attack') {
      const reduced = this.playerBlocking ? player.baseBlock : 0;
      playerDamage = Math.max(0, enemy.damage - reduced);
      player.takeDamage(playerDamage);
      if (enemy.poison > 0) {
        player.poisoned = true;
      }
      log = `${enemy.name} attacks for ${playerDamage} damage!${this.playerBlocking ? ' (You blocked ' + reduced + ')' : ''}`;
    } else {
      log = `${enemy.name} is preparing to block!`;
    }

    this.playerBlocking = false;

    if (player.poisoned) {
      player.applyPoison();
      log += ' You take 1 poison damage!';
    }

    return this.buildResult(log, playerDamage, 0, false, player, enemy);
  }

  checkBattleEnd(player: Player, enemy: Enemy): { over: boolean; playerWon: boolean } {
    if (!enemy.isAlive()) return { over: true, playerWon: true };
    if (!player.isAlive()) return { over: true, playerWon: false };
    return { over: false, playerWon: false };
  }

  private fighterSkill(
    player: Player,
    enemy: Enemy,
    diceRoll: number,
  ): { log: string; enemyDmg: number } {
    if (diceRoll === 1) return { log: 'Power Strike FAILED!', enemyDmg: 0 };
    if (diceRoll <= 4) {
      const dmg = Math.max(0, player.baseDamage + 3 - enemy.block);
      enemy.takeDamage(dmg);
      return { log: `Power Strike hits for ${dmg} bonus damage!`, enemyDmg: dmg };
    }
    if (diceRoll === 5) {
      player.heal(5);
      return { log: 'Power Strike heals you for 5 HP!', enemyDmg: 0 };
    }
    const dmg = Math.max(0, player.baseDamage * 2 - enemy.block);
    enemy.takeDamage(dmg);
    return { log: `ULTIMATE! Devastating blow for ${dmg} damage!`, enemyDmg: dmg };
  }

  private rogueSkill(
    player: Player,
    enemy: Enemy,
    diceRoll: number,
  ): { log: string; enemyDmg: number } {
    if (diceRoll === 1) return { log: 'Shadow Strike FAILED!', enemyDmg: 0 };
    if (diceRoll <= 4) {
      const dmg = Math.max(0, player.baseDamage + 2);
      enemy.takeDamage(dmg);
      return { log: `Shadow Strike hits for ${dmg}! (ignores block)`, enemyDmg: dmg };
    }
    if (diceRoll === 5) {
      player.heal(4);
      this.playerBlocking = true;
      return { log: 'Shadow Step — you heal 4 HP and dodge next attack!', enemyDmg: 0 };
    }
    const dmg = player.baseDamage * 2 + player.dodgeBonus;
    enemy.takeDamage(dmg);
    return { log: `ULTIMATE! Assassinate for ${dmg} damage!`, enemyDmg: dmg };
  }

  private mageSkill(
    player: Player,
    enemy: Enemy,
    diceRoll: number,
  ): { log: string; enemyDmg: number } {
    if (diceRoll === 1) return { log: 'Spell FIZZLED!', enemyDmg: 0 };
    if (diceRoll <= 4) {
      const dmg = Math.max(0, player.baseDamage + 4);
      enemy.takeDamage(dmg);
      return { log: `Fireball deals ${dmg} damage!`, enemyDmg: dmg };
    }
    if (diceRoll === 5) {
      player.heal(6);
      return { log: 'Arcane Surge heals you for 6 HP!', enemyDmg: 0 };
    }
    const dmg = player.baseDamage * 3;
    enemy.takeDamage(dmg);
    return { log: `ULTIMATE! Meteor deals ${dmg} damage!`, enemyDmg: dmg };
  }

  private buildResult(
    log: string,
    playerDamage: number,
    enemyDamage: number,
    playerBlocking: boolean,
    player: Player,
    enemy: Enemy,
  ): CombatResult {
    const end = this.checkBattleEnd(player, enemy);
    return { log, playerDamage, enemyDamage, playerBlocking, battleOver: end.over, playerWon: end.playerWon };
  }
}
