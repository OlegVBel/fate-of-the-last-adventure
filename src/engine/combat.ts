import { PlayerState } from '../entities/player';
import { EnemyState, getNextAction, advanceAI } from '../entities/enemy';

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

  playerAttack(player: PlayerState, enemy: EnemyState): CombatResult {
    this.playerBlocking = false;
    const enemyIsBlocking = enemy.currentAction === 'block';
    const dmg = Math.max(0, player.baseDamage - (enemyIsBlocking ? enemy.block : 0));
    enemy.hp = Math.max(0, enemy.hp - dmg);
    const log = `You attack for ${dmg} damage!${enemyIsBlocking ? ' (Enemy blocked ' + enemy.block + ')' : ''}`;
    return this._makeResult(log, 0, dmg, false, player, enemy);
  }

  playerBlock(player: PlayerState, enemy: EnemyState): CombatResult {
    this.playerBlocking = true;
    void player;
    void enemy;
    return this._makeResult('You brace for impact (blocking)!', 0, 0, true, player, enemy);
  }

  playerSkill(player: PlayerState, enemy: EnemyState, diceRoll: number): CombatResult {
    this.playerBlocking = false;
    let log = '';
    let enemyDmg = 0;

    if (player.className === 'Fighter') {
      if (diceRoll === 1) {
        log = 'Power Strike FAILED!';
      } else if (diceRoll <= 4) {
        const dmg = Math.max(0, player.baseDamage + 3 - enemy.block);
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemyDmg = dmg;
        log = `Power Strike hits for ${dmg} bonus damage!`;
      } else if (diceRoll === 5) {
        player.hp = Math.min(player.maxHp, player.hp + 5);
        log = 'Power Strike heals you for 5 HP!';
      } else {
        const dmg = Math.max(0, player.baseDamage * 2 - enemy.block);
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemyDmg = dmg;
        log = `ULTIMATE! Devastating blow for ${dmg} damage!`;
      }
    } else if (player.className === 'Rogue') {
      if (diceRoll === 1) {
        log = 'Shadow Strike FAILED!';
      } else if (diceRoll <= 4) {
        const dmg = Math.max(0, player.baseDamage + 2);
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemyDmg = dmg;
        log = `Shadow Strike hits for ${dmg}! (ignores block)`;
      } else if (diceRoll === 5) {
        player.hp = Math.min(player.maxHp, player.hp + 4);
        log = 'Shadow Step — you heal 4 HP and dodge next attack!';
        this.playerBlocking = true;
      } else {
        const dmg = player.baseDamage * 2 + player.dodgeBonus;
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemyDmg = dmg;
        log = `ULTIMATE! Assassinate for ${dmg} damage!`;
      }
    } else {
      // Mage
      if (diceRoll === 1) {
        log = 'Spell FIZZLED!';
      } else if (diceRoll <= 4) {
        const dmg = Math.max(0, player.baseDamage + 4);
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemyDmg = dmg;
        log = `Fireball deals ${dmg} damage!`;
      } else if (diceRoll === 5) {
        player.hp = Math.min(player.maxHp, player.hp + 6);
        log = 'Arcane Surge heals you for 6 HP!';
      } else {
        const dmg = player.baseDamage * 3;
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemyDmg = dmg;
        log = `ULTIMATE! Meteor deals ${dmg} damage!`;
      }
    }
    return this._makeResult(log, 0, enemyDmg, false, player, enemy);
  }

  enemyTurn(player: PlayerState, enemy: EnemyState): CombatResult {
    const action = getNextAction(enemy);
    enemy.currentAction = action;
    advanceAI(enemy);

    let playerDamage = 0;
    let log = '';

    if (action === 'attack') {
      const reduced = this.playerBlocking ? player.baseBlock : 0;
      playerDamage = Math.max(0, enemy.damage - reduced);
      player.hp = Math.max(0, player.hp - playerDamage);
      if (enemy.poison > 0) {
        player.poisoned = true;
      }
      log = `${enemy.name} attacks for ${playerDamage} damage!${this.playerBlocking ? ' (You blocked ' + reduced + ')' : ''}`;
    } else {
      log = `${enemy.name} is preparing to block!`;
    }

    this.playerBlocking = false;

    if (player.poisoned) {
      player.hp = Math.max(0, player.hp - 1);
      log += ' You take 1 poison damage!';
    }

    return this._makeResult(log, playerDamage, 0, false, player, enemy);
  }

  checkBattleEnd(player: PlayerState, enemy: EnemyState): { over: boolean; playerWon: boolean } {
    if (enemy.hp <= 0) return { over: true, playerWon: true };
    if (player.hp <= 0) return { over: true, playerWon: false };
    return { over: false, playerWon: false };
  }

  private _makeResult(log: string, playerDamage: number, enemyDamage: number, playerBlocking: boolean, player: PlayerState, enemy: EnemyState): CombatResult {
    const end = this.checkBattleEnd(player, enemy);
    return { log, playerDamage, enemyDamage, playerBlocking, battleOver: end.over, playerWon: end.playerWon };
  }
}
