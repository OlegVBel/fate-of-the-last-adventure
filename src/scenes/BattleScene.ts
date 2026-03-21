import Phaser from 'phaser';
import { PlayerState } from '../entities/player';
import { EnemyState, getNextAction } from '../entities/enemy';
import { createEnemy } from '../content/enemies';
import { CombatEngine } from '../engine/combat';
import { DiceEngine } from '../engine/dice';
import { ITEMS } from '../content/items';

interface RoomDef {
  type: string;
  completed: boolean;
  enemyType?: string;
}

export class BattleScene extends Phaser.Scene {
  private player!: PlayerState;
  private enemy!: EnemyState;
  private combatEngine!: CombatEngine;
  private diceEngine!: DiceEngine;
  private rooms!: RoomDef[];
  private currentRoom!: number;

  private playerHpText!: Phaser.GameObjects.Text;
  private playerGoldText!: Phaser.GameObjects.Text;
  private playerBlockText!: Phaser.GameObjects.Text;
  private enemyHpText!: Phaser.GameObjects.Text;
  private enemyActionText!: Phaser.GameObjects.Text;
  private combatLog!: Phaser.GameObjects.Text[];
  private logMessages: string[] = [];
  private turnText!: Phaser.GameObjects.Text;
  private playerTurn = true;
  private battleOver = false;
  private diceText!: Phaser.GameObjects.Text;
  private attackBtn!: Phaser.GameObjects.Rectangle;
  private blockBtn!: Phaser.GameObjects.Rectangle;
  private skillBtn!: Phaser.GameObjects.Rectangle;

  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data: { player: PlayerState; enemyType: string; rooms: RoomDef[]; currentRoom: number }): void {
    this.player = data.player;
    this.enemy = createEnemy(data.enemyType ?? 'goblin');
    this.combatEngine = new CombatEngine();
    this.diceEngine = new DiceEngine();
    this.rooms = data.rooms;
    this.currentRoom = data.currentRoom;
    this.playerTurn = true;
    this.battleOver = false;
    this.logMessages = [];
    this.player.diceUsed = false;
    this.combatEngine.resetBlock();
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#1a1a2e');

    // Header
    this.add.text(width / 2, 25, `Battle: ${this.enemy.name}`, {
      fontSize: '22px', color: '#e94560', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Player panel (left)
    this.add.rectangle(120, height / 2 - 20, 200, 240, 0x16213e);
    this.add.text(120, height / 2 - 120, this.player.className, { fontSize: '18px', color: '#88aaff', fontStyle: 'bold' }).setOrigin(0.5);
    this.add.rectangle(120, height / 2 - 60, 60, 80, 0x4466ff);
    this.playerHpText = this.add.text(120, height / 2, '', { fontSize: '14px', color: '#eeeeee' }).setOrigin(0.5);
    this.playerBlockText = this.add.text(120, height / 2 + 20, '', { fontSize: '13px', color: '#aaddaa' }).setOrigin(0.5);
    this.playerGoldText = this.add.text(120, height / 2 + 40, '', { fontSize: '13px', color: '#ffd700' }).setOrigin(0.5);

    // Enemy panel (right)
    this.add.rectangle(width - 120, height / 2 - 20, 200, 240, 0x1e0a0a);
    this.add.text(width - 120, height / 2 - 120, this.enemy.name, { fontSize: '18px', color: '#ff6666', fontStyle: 'bold' }).setOrigin(0.5);
    const enemySizes: Record<string, number[]> = {
      'Goblin': [50, 60], 'Skeleton': [55, 75], 'Orc': [70, 85], 'Dark Mage': [55, 70], 'Dragon (Boss)': [90, 100],
    };
    const [ew, eh] = enemySizes[this.enemy.name] ?? [60, 70];
    this.add.rectangle(width - 120, height / 2 - 55, ew, eh, 0xff3333);
    this.enemyHpText = this.add.text(width - 120, height / 2, '', { fontSize: '14px', color: '#eeeeee' }).setOrigin(0.5);
    this.enemyActionText = this.add.text(width - 120, height / 2 + 22, '', { fontSize: '13px', color: '#ffbb88' }).setOrigin(0.5);

    // Turn indicator
    this.turnText = this.add.text(width / 2, height / 2 - 20, '', { fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);

    // Dice area
    this.diceText = this.add.text(width / 2, height / 2 + 10, '', {
      fontSize: '32px', color: '#ffffff',
      backgroundColor: '#334',
      padding: { x: 10, y: 6 },
    }).setOrigin(0.5).setVisible(false);

    // Combat log
    this.combatLog = [];
    for (let i = 0; i < 3; i++) {
      this.combatLog.push(this.add.text(width / 2, height - 140 + i * 22, '', {
        fontSize: '13px', color: '#cccccc',
      }).setOrigin(0.5));
    }

    // Buttons
    const btnY = height - 55;
    const btnW = 140;
    const btnH = 44;

    this.attackBtn = this.add.rectangle(width / 2 - 160, btnY, btnW, btnH, 0x993322).setInteractive({ useHandCursor: true });
    this.add.text(width / 2 - 160, btnY, 'Attack', { fontSize: '16px', color: '#fff' }).setOrigin(0.5);

    this.blockBtn = this.add.rectangle(width / 2, btnY, btnW, btnH, 0x224499).setInteractive({ useHandCursor: true });
    this.add.text(width / 2, btnY, 'Block', { fontSize: '16px', color: '#fff' }).setOrigin(0.5);

    this.skillBtn = this.add.rectangle(width / 2 + 160, btnY, btnW, btnH, 0x669933).setInteractive({ useHandCursor: true });
    this.add.text(width / 2 + 160, btnY, 'Skill (Dice)', { fontSize: '15px', color: '#fff' }).setOrigin(0.5);

    this.attackBtn.on('pointerdown', () => this.handleAttack());
    this.blockBtn.on('pointerdown', () => this.handleBlock());
    this.skillBtn.on('pointerdown', () => this.handleSkill());

    this.attackBtn.on('pointerover', () => this.attackBtn.setFillStyle(0xbb4433));
    this.attackBtn.on('pointerout', () => this.attackBtn.setFillStyle(0x993322));
    this.blockBtn.on('pointerover', () => this.blockBtn.setFillStyle(0x3366bb));
    this.blockBtn.on('pointerout', () => this.blockBtn.setFillStyle(0x224499));
    this.skillBtn.on('pointerover', () => this.skillBtn.setFillStyle(0x88bb44));
    this.skillBtn.on('pointerout', () => this.skillBtn.setFillStyle(0x669933));

    this.updateDisplay();
  }

  private updateDisplay(): void {
    this.playerHpText.setText(`HP: ${this.player.hp}/${this.player.maxHp}`);
    this.playerBlockText.setText(this.combatEngine.isPlayerBlocking() ? '[BLOCKING]' : '');
    this.playerGoldText.setText(`Gold: ${this.player.gold}`);
    this.enemyHpText.setText(`HP: ${this.enemy.hp}/${this.enemy.maxHp}`);
    const nextAction = getNextAction(this.enemy);
    this.enemyActionText.setText(`Next: ${nextAction.toUpperCase()}`);
    this.turnText.setText(this.playerTurn ? 'Your Turn' : 'Enemy Turn');
    this.skillBtn.setFillStyle(this.player.diceUsed ? 0x444444 : 0x669933);
  }

  private addLog(msg: string): void {
    this.logMessages.unshift(msg);
    if (this.logMessages.length > 3) this.logMessages.pop();
    this.combatLog.forEach((t, i) => t.setText(this.logMessages[i] ?? ''));
  }

  private setButtonsEnabled(enabled: boolean): void {
    if (enabled) {
      this.attackBtn.setInteractive();
      this.blockBtn.setInteractive();
      this.skillBtn.setInteractive();
    } else {
      this.attackBtn.disableInteractive();
      this.blockBtn.disableInteractive();
      this.skillBtn.disableInteractive();
    }
  }

  private handleAttack(): void {
    if (!this.playerTurn || this.battleOver) return;
    const result = this.combatEngine.playerAttack(this.player, this.enemy);
    this.addLog(result.log);
    this.updateDisplay();
    if (result.battleOver) { this.endBattle(result.playerWon); return; }
    this.doEnemyTurn();
  }

  private handleBlock(): void {
    if (!this.playerTurn || this.battleOver) return;
    const result = this.combatEngine.playerBlock(this.player, this.enemy);
    this.addLog(result.log);
    this.updateDisplay();
    if (result.battleOver) { this.endBattle(result.playerWon); return; }
    this.doEnemyTurn();
  }

  private handleSkill(): void {
    if (!this.playerTurn || this.battleOver || this.player.diceUsed) return;
    this.player.diceUsed = true;
    this.setButtonsEnabled(false);
    this.diceText.setVisible(true);

    let rollCount = 0;
    const animate = this.time.addEvent({
      delay: 80,
      repeat: 12,
      callback: () => {
        const r = Math.floor(Math.random() * 6) + 1;
        this.diceText.setText(`🎲 ${r}`);
        rollCount++;
        if (rollCount >= 13) {
          animate.remove();
          const finalRoll = this.diceEngine.rollD6(this.player);
          this.diceText.setText(`🎲 ${finalRoll}`);
          this.time.delayedCall(600, () => {
            this.diceText.setVisible(false);
            const result = this.combatEngine.playerSkill(this.player, this.enemy, finalRoll);
            this.addLog(result.log);
            this.updateDisplay();
            this.setButtonsEnabled(true);
            if (result.battleOver) { this.endBattle(result.playerWon); return; }
            this.doEnemyTurn();
          });
        }
      },
    });
  }

  private doEnemyTurn(): void {
    this.playerTurn = false;
    this.updateDisplay();
    this.setButtonsEnabled(false);

    this.time.delayedCall(700, () => {
      const result = this.combatEngine.enemyTurn(this.player, this.enemy);
      this.addLog(result.log);
      this.updateDisplay();
      this.setButtonsEnabled(true);
      this.playerTurn = true;
      this.updateDisplay();
      if (result.battleOver) { this.endBattle(result.playerWon); }
    });
  }

  private endBattle(playerWon: boolean): void {
    this.battleOver = true;
    this.setButtonsEnabled(false);

    if (!playerWon) {
      this.time.delayedCall(800, () => {
        this.scene.start('GameOverScene', { won: false, player: this.player });
      });
      return;
    }

    // Loot phase
    const goldReward = 5 + Math.floor(Math.random() * 11);
    this.player.gold += goldReward;
    const lootRoll = this.diceEngine.rollD6(this.player);
    let itemReward = '';

    if (lootRoll >= 5) {
      const item = this._pickLootItem();
      if (item) {
        item.effect(this.player);
        this.player.items.push(item);
        itemReward = `\nItem: ${item.name}`;
      }
    }

    this.add.rectangle(400, 300, 360, 180, 0x1a1a2e).setStrokeStyle(2, 0xe94560);
    this.add.text(400, 220, 'Victory!', { fontSize: '24px', color: '#e94560', fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(400, 258, `+${goldReward} gold  (Loot roll: ${lootRoll})${itemReward}`, {
      fontSize: '15px', color: '#eeeeee', align: 'center',
    }).setOrigin(0.5);

    const isBoss = this.rooms[this.currentRoom]?.type === 'boss';

    const continueBtn = this.add.rectangle(400, 330, 160, 44, 0x339933).setInteractive({ useHandCursor: true });
    this.add.text(400, 330, isBoss ? 'Victory!' : 'Continue', { fontSize: '18px', color: '#fff' }).setOrigin(0.5);
    continueBtn.on('pointerdown', () => {
      this.rooms[this.currentRoom].completed = true;
      const nextRoom = this.currentRoom + 1;

      if (isBoss) {
        this.scene.start('GameOverScene', { won: true, player: this.player });
        return;
      }

      this.scene.start('MapScene', {
        player: this.player,
        rooms: this.rooms,
        currentRoom: nextRoom,
      });
    });
  }

  private _pickLootItem() {
    const ownedIds = this.player.items.map(i => i.id);
    const available = ITEMS.filter(i => !ownedIds.includes(i.id));
    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
  }
}
