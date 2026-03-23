import Phaser from 'phaser';
import { Player } from '../entities/player';
import { Enemy } from '../entities/enemy';
import { createScaledEnemy } from '../content/enemies';
import { CombatEngine } from '../engine/combat';
import { DiceEngine } from '../engine/dice';
import { ITEMS } from '../content/items';

interface RoomDef {
  type: string;
  completed: boolean;
  enemyType?: string;
}

export class BattleScene extends Phaser.Scene {
  private player!: Player;
  private enemy!: Enemy;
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

  // Character sprite containers
  private playerContainer!: Phaser.GameObjects.Container;
  private enemyContainer!: Phaser.GameObjects.Container;
  private idleTweenPlayer?: Phaser.Tweens.Tween;
  private idleTweenEnemy?: Phaser.Tweens.Tween;

  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data: { player: Player; enemyType: string; rooms: RoomDef[]; currentRoom: number }): void {
    this.player = data.player;
    this.enemy = createScaledEnemy(data.enemyType ?? 'goblin', this.player.level);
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
    this.add.text(width / 2, 25, `Battle: ${this.enemy.name}  [Level ${this.player.level}]`, {
      fontSize: '20px', color: '#e94560', fontStyle: 'bold',
    }).setOrigin(0.5);

    // ── Left panel (player) ──────────────────────────────────────────────
    this.add.rectangle(120, height / 2 - 20, 200, 240, 0x16213e);
    this.add.text(120, height / 2 - 120, this.player.className, {
      fontSize: '18px', color: '#88aaff', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Player sprite
    this.playerContainer = this.createCharSprite(120, height / 2 - 55, this.player.className, false);
    this.startIdleBounce(this.playerContainer, height / 2 - 55);

    this.playerHpText = this.add.text(120, height / 2 + 8, '', { fontSize: '14px', color: '#eeeeee' }).setOrigin(0.5);
    this.playerBlockText = this.add.text(120, height / 2 + 28, '', { fontSize: '13px', color: '#aaddaa' }).setOrigin(0.5);
    this.playerGoldText = this.add.text(120, height / 2 + 48, '', { fontSize: '13px', color: '#ffd700' }).setOrigin(0.5);

    // ── Right panel (enemy) ──────────────────────────────────────────────
    this.add.rectangle(width - 120, height / 2 - 20, 200, 240, 0x1e0a0a);
    this.add.text(width - 120, height / 2 - 120, this.enemy.name, {
      fontSize: '18px', color: '#ff6666', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Enemy sprite
    this.enemyContainer = this.createCharSprite(width - 120, height / 2 - 55, this.enemy.name, true);
    this.startIdleBounce(this.enemyContainer, height / 2 - 55);

    this.enemyHpText = this.add.text(width - 120, height / 2 + 8, '', { fontSize: '14px', color: '#eeeeee' }).setOrigin(0.5);
    this.enemyActionText = this.add.text(width - 120, height / 2 + 30, '', { fontSize: '13px', color: '#ffbb88' }).setOrigin(0.5);

    // ── Centre ───────────────────────────────────────────────────────────
    this.turnText = this.add.text(width / 2, height / 2 - 24, '', { fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);
    this.diceText = this.add.text(width / 2, height / 2 + 10, '', {
      fontSize: '32px', color: '#ffffff',
      backgroundColor: '#334',
      padding: { x: 10, y: 6 },
    }).setOrigin(0.5).setVisible(false);

    // ── Combat log ───────────────────────────────────────────────────────
    this.combatLog = [];
    for (let i = 0; i < 3; i++) {
      this.combatLog.push(this.add.text(width / 2, height - 138 + i * 22, '', {
        fontSize: '13px', color: '#cccccc',
      }).setOrigin(0.5));
    }

    // ── Action buttons ───────────────────────────────────────────────────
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

  // ══════════════════════════════════════════════════════════════════════
  // Character sprite generation
  // ══════════════════════════════════════════════════════════════════════

  /** Create a container with a drawn character sprite centred at (x, y). */
  private createCharSprite(x: number, y: number, name: string, isEnemy: boolean): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    if (isEnemy) {
      this.drawEnemyCharacter(g, name);
    } else {
      this.drawPlayerCharacter(g, name);
    }
    const container = this.add.container(x, y, [g]);
    return container;
  }

  private drawPlayerCharacter(g: Phaser.GameObjects.Graphics, className: string): void {
    switch (className) {
      case 'Fighter': {
        // Head
        g.fillStyle(0xffddbb); g.fillCircle(0, -58, 13);
        // Helmet
        g.fillStyle(0x8888bb); g.fillRect(-13, -72, 26, 14); g.fillRect(-9, -76, 18, 6);
        // Body/armour
        g.fillStyle(0x4466ff); g.fillRect(-14, -45, 28, 28);
        // Shield (left)
        g.fillStyle(0x8888ff); g.fillRect(-28, -44, 12, 24); g.fillStyle(0xaaaaff); g.fillRect(-26, -40, 8, 10);
        // Sword (right)
        g.fillStyle(0xcccccc); g.fillRect(15, -54, 5, 32); g.fillRect(11, -52, 13, 5);
        // Legs
        g.fillStyle(0x334488); g.fillRect(-12, -17, 10, 22); g.fillRect(2, -17, 10, 22);
        // Feet
        g.fillStyle(0x223366); g.fillRect(-14, 5, 12, 6); g.fillRect(2, 5, 12, 6);
        break;
      }
      case 'Rogue': {
        // Hood
        g.fillStyle(0x222233);
        g.beginPath(); g.moveTo(0, -83); g.lineTo(-18, -62); g.lineTo(18, -62); g.closePath(); g.fillPath();
        // Head
        g.fillStyle(0xeecc99); g.fillCircle(0, -57, 11);
        // Body
        g.fillStyle(0x333344); g.fillRect(-10, -46, 20, 28);
        // Left dagger
        g.fillStyle(0xcccccc); g.fillRect(-22, -54, 4, 22); g.fillRect(-24, -54, 8, 5);
        // Right dagger
        g.fillRect(18, -54, 4, 22); g.fillRect(16, -54, 8, 5);
        // Legs
        g.fillStyle(0x222233); g.fillRect(-9, -18, 7, 20); g.fillRect(2, -18, 7, 20);
        // Cape hint
        g.fillStyle(0x1a1a2e); g.fillRect(-14, -46, 4, 28); g.fillRect(10, -46, 4, 28);
        break;
      }
      case 'Mage':
      default: {
        // Pointy hat
        g.fillStyle(0x6633aa);
        g.beginPath(); g.moveTo(0, -92); g.lineTo(-17, -63); g.lineTo(17, -63); g.closePath(); g.fillPath();
        g.fillStyle(0x8844cc); g.fillRect(-20, -63, 40, 6);
        // Head
        g.fillStyle(0xffeecc); g.fillCircle(0, -57, 11);
        // Robe body
        g.fillStyle(0x7744cc); g.fillRect(-12, -46, 24, 30);
        // Robe flare
        g.fillStyle(0x9955dd); g.fillRect(-18, -18, 36, 8);
        // Staff
        g.fillStyle(0x996633); g.fillRect(16, -82, 4, 68);
        // Staff orb
        g.fillStyle(0x44ffff); g.fillCircle(18, -84, 8);
        g.fillStyle(0xaaffff); g.fillCircle(16, -87, 4);
        break;
      }
    }
  }

  private drawEnemyCharacter(g: Phaser.GameObjects.Graphics, enemyName: string): void {
    switch (enemyName) {
      case 'Goblin': {
        // Big round head (green)
        g.fillStyle(0x44aa44); g.fillCircle(0, -48, 19);
        // Big ears
        g.fillCircle(-20, -50, 8); g.fillCircle(20, -50, 8);
        // Eyes (whites + pupils)
        g.fillStyle(0xffffff); g.fillCircle(-7, -52, 6); g.fillCircle(7, -52, 6);
        g.fillStyle(0xff2222); g.fillCircle(-7, -51, 3); g.fillCircle(7, -51, 3);
        // Teeth (jagged)
        g.fillStyle(0xffff88); g.fillRect(-8, -38, 6, 5); g.fillRect(-1, -38, 4, 7); g.fillRect(4, -38, 6, 5);
        // Small body
        g.fillStyle(0x336633); g.fillRect(-12, -29, 24, 22);
        // Club
        g.fillStyle(0x885533); g.fillRect(13, -38, 6, 24); g.fillRect(10, -38, 12, 7);
        // Legs
        g.fillStyle(0x224422); g.fillRect(-10, -7, 8, 16); g.fillRect(2, -7, 8, 16);
        break;
      }
      case 'Skeleton': {
        // Skull
        g.fillStyle(0xddddcc); g.fillCircle(0, -58, 15);
        // Eye sockets
        g.fillStyle(0x000000); g.fillCircle(-5, -60, 4); g.fillCircle(5, -60, 4);
        // Nose hole
        g.fillCircle(0, -54, 2);
        // Jaw/teeth line
        g.fillStyle(0xddddcc); g.fillRect(-10, -46, 20, 6);
        g.fillStyle(0x1a1a2e); g.fillRect(-8, -46, 4, 4); g.fillRect(-3, -46, 4, 5); g.fillRect(4, -46, 4, 4);
        // Spine
        g.fillStyle(0xddddcc); g.fillRect(-4, -40, 8, 28);
        // Ribs
        g.fillRect(-14, -38, 10, 4); g.fillRect(4, -38, 10, 4);
        g.fillRect(-13, -32, 9, 4); g.fillRect(4, -32, 9, 4);
        g.fillRect(-12, -26, 8, 4); g.fillRect(4, -26, 8, 4);
        // Leg bones
        g.fillRect(-10, -12, 5, 20); g.fillRect(5, -12, 5, 20);
        // Joint knobs
        g.fillCircle(-7, -12, 4); g.fillCircle(7, -12, 4);
        // Sword arm
        g.fillRect(10, -40, 5, 30);
        g.fillStyle(0xaaaaaa); g.fillRect(12, -42, 5, 34);
        break;
      }
      case 'Orc': {
        // Big green head
        g.fillStyle(0x336633); g.fillCircle(0, -54, 22);
        // Brow ridge
        g.fillStyle(0x224422); g.fillRect(-22, -64, 44, 8);
        // Eyes
        g.fillStyle(0xffaa00); g.fillCircle(-8, -58, 5); g.fillCircle(8, -58, 5);
        g.fillStyle(0x000000); g.fillCircle(-8, -57, 2); g.fillCircle(8, -57, 2);
        // Tusks
        g.fillStyle(0xffff88); g.fillRect(-14, -42, 6, 14); g.fillRect(8, -42, 6, 14);
        // Wide body
        g.fillStyle(0x2a4a2a); g.fillRect(-22, -32, 44, 32);
        // Left arm + fist
        g.fillRect(-38, -32, 16, 26); g.fillCircle(-30, 0, 8);
        // Right arm + axe
        g.fillRect(22, -32, 16, 26);
        g.fillStyle(0x886633); g.fillRect(32, -44, 6, 18); g.fillRect(28, -48, 14, 10);
        // Legs
        g.fillStyle(0x1a2a1a); g.fillRect(-18, 0, 14, 22); g.fillRect(4, 0, 14, 22);
        break;
      }
      case 'Dark Mage': {
        // Black pointed hat
        g.fillStyle(0x220022);
        g.beginPath(); g.moveTo(0, -98); g.lineTo(-19, -65); g.lineTo(19, -65); g.closePath(); g.fillPath();
        g.fillStyle(0x330033); g.fillRect(-22, -65, 44, 8);
        // Pale face
        g.fillStyle(0xddcccc); g.fillCircle(0, -60, 13);
        // Glowing eyes
        g.fillStyle(0xff00ff); g.fillCircle(-5, -62, 4); g.fillCircle(5, -62, 4);
        g.fillStyle(0xffffff); g.fillCircle(-5, -63, 2); g.fillCircle(5, -63, 2);
        // Dark robe
        g.fillStyle(0x330033); g.fillRect(-14, -47, 28, 36);
        // Robe flare
        g.fillRect(-22, -13, 44, 10);
        // Staff
        g.fillStyle(0x442244); g.fillRect(17, -86, 4, 72);
        // Magic orb
        g.fillStyle(0xdd33dd); g.fillCircle(19, -88, 10);
        g.fillStyle(0xff88ff); g.fillCircle(16, -92, 5);
        break;
      }
      case 'Dragon (Boss)': {
        // Wings (behind body)
        g.fillStyle(0x991100);
        g.beginPath(); g.moveTo(-30, -45); g.lineTo(-80, -90); g.lineTo(-60, -15); g.closePath(); g.fillPath();
        g.beginPath(); g.moveTo(30, -45); g.lineTo(80, -90); g.lineTo(60, -15); g.closePath(); g.fillPath();
        g.fillStyle(0x660000);
        g.beginPath(); g.moveTo(-30, -42); g.lineTo(-65, -78); g.lineTo(-50, -18); g.closePath(); g.fillPath();
        g.beginPath(); g.moveTo(30, -42); g.lineTo(65, -78); g.lineTo(50, -18); g.closePath(); g.fillPath();
        // Main body
        g.fillStyle(0xcc3300); g.fillRect(-32, -52, 64, 50);
        // Belly (lighter)
        g.fillStyle(0xee6633); g.fillRect(-20, -46, 40, 38);
        // Head
        g.fillStyle(0xdd4400); g.fillRect(-22, -70, 44, 22);
        // Snout
        g.fillRect(-16, -62, 32, 12);
        // Horns
        g.fillStyle(0xff8800);
        g.beginPath(); g.moveTo(-10, -70); g.lineTo(-20, -96); g.lineTo(-4, -72); g.closePath(); g.fillPath();
        g.beginPath(); g.moveTo(10, -70); g.lineTo(20, -96); g.lineTo(4, -72); g.closePath(); g.fillPath();
        // Eyes
        g.fillStyle(0xffff00); g.fillCircle(-9, -64, 5); g.fillCircle(9, -64, 5);
        g.fillStyle(0x000000); g.fillCircle(-9, -64, 2); g.fillCircle(9, -64, 2);
        // Nostrils
        g.fillStyle(0xaa2200); g.fillCircle(-5, -55, 2); g.fillCircle(5, -55, 2);
        // Teeth
        g.fillStyle(0xffeecc);
        g.fillRect(-14, -51, 5, 6); g.fillRect(-8, -51, 4, 8); g.fillRect(-2, -51, 4, 6);
        g.fillRect(4, -51, 4, 8); g.fillRect(10, -51, 5, 6);
        // Legs
        g.fillStyle(0xcc3300); g.fillRect(-28, -2, 16, 24); g.fillRect(12, -2, 16, 24);
        // Claws
        g.fillStyle(0x994400); g.fillRect(-30, 22, 6, 10); g.fillRect(-24, 22, 6, 10); g.fillRect(-18, 22, 6, 10);
        g.fillRect(14, 22, 6, 10); g.fillRect(20, 22, 6, 10); g.fillRect(26, 22, 6, 10);
        // Tail
        g.fillStyle(0xcc3300); g.fillRect(32, 10, 40, 14);
        g.beginPath(); g.moveTo(72, 10); g.lineTo(90, 4); g.lineTo(72, 24); g.closePath(); g.fillPath();
        break;
      }
    }
  }

  /** Start a gentle idle bounce on a container at its original Y. */
  private startIdleBounce(container: Phaser.GameObjects.Container, baseY: number): void {
    this.tweens.add({
      targets: container,
      y: baseY - 7,
      yoyo: true,
      repeat: -1,
      duration: 850,
      ease: 'Sine.easeInOut',
    });
  }

  /** Animate an attack lunge toward targetX, then return. */
  private animateAttack(
    container: Phaser.GameObjects.Container,
    targetX: number,
    callback: () => void,
  ): void {
    const startX = container.x;
    const dir = targetX > startX ? 1 : -1;
    this.tweens.add({
      targets: container,
      x: startX + dir * 55,
      duration: 180,
      ease: 'Power2.easeOut',
      yoyo: true,
      onComplete: () => {
        container.x = startX;
        callback();
      },
    });
  }

  /** Flash a red overlay on the container for a brief hit effect. */
  private flashHit(container: Phaser.GameObjects.Container): void {
    const overlay = this.add.rectangle(0, -34, 66, 92, 0xff2222, 0.55);
    container.add(overlay);
    this.tweens.add({
      targets: overlay,
      alpha: 0,
      duration: 250,
      onComplete: () => { if (overlay.active) overlay.destroy(); },
    });
  }

  // ══════════════════════════════════════════════════════════════════════
  // UI helpers
  // ══════════════════════════════════════════════════════════════════════

  private updateDisplay(): void {
    this.playerHpText.setText(`HP: ${this.player.hp}/${this.player.maxHp}`);
    this.playerBlockText.setText(this.combatEngine.isPlayerBlocking() ? '[BLOCKING]' : '');
    this.playerGoldText.setText(`Gold: ${this.player.gold}`);
    this.enemyHpText.setText(`HP: ${this.enemy.hp}/${this.enemy.maxHp}`);
    const nextAction = this.enemy.getNextAction();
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

  // ══════════════════════════════════════════════════════════════════════
  // Player actions (with attack animation)
  // ══════════════════════════════════════════════════════════════════════

  private handleAttack(): void {
    if (!this.playerTurn || this.battleOver) return;
    this.setButtonsEnabled(false);
    this.animateAttack(this.playerContainer, this.enemyContainer.x, () => {
      const result = this.combatEngine.playerAttack(this.player, this.enemy);
      if (result.enemyDamage > 0) this.flashHit(this.enemyContainer);
      this.addLog(result.log);
      this.updateDisplay();
      if (result.battleOver) { this.endBattle(result.playerWon); return; }
      this.doEnemyTurn();
    });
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
            this.animateAttack(this.playerContainer, this.enemyContainer.x, () => {
              const result = this.combatEngine.playerSkill(this.player, this.enemy, finalRoll);
              if (result.enemyDamage > 0) this.flashHit(this.enemyContainer);
              this.addLog(result.log);
              this.updateDisplay();
              this.setButtonsEnabled(true);
              if (result.battleOver) { this.endBattle(result.playerWon); return; }
              this.doEnemyTurn();
            });
          });
        }
      },
    });
  }

  private doEnemyTurn(): void {
    this.playerTurn = false;
    this.updateDisplay();
    this.setButtonsEnabled(false);

    this.time.delayedCall(500, () => {
      const action = this.enemy.getNextAction();
      if (action === 'attack') {
        this.animateAttack(this.enemyContainer, this.playerContainer.x, () => {
          const result = this.combatEngine.enemyTurn(this.player, this.enemy);
          if (result.playerDamage > 0) this.flashHit(this.playerContainer);
          this.addLog(result.log);
          this.updateDisplay();
          this.setButtonsEnabled(true);
          this.playerTurn = true;
          this.updateDisplay();
          if (result.battleOver) { this.endBattle(result.playerWon); }
        });
      } else {
        const result = this.combatEngine.enemyTurn(this.player, this.enemy);
        this.addLog(result.log);
        this.updateDisplay();
        this.setButtonsEnabled(true);
        this.playerTurn = true;
        this.updateDisplay();
        if (result.battleOver) { this.endBattle(result.playerWon); }
      }
    });
  }

  // ══════════════════════════════════════════════════════════════════════
  // Battle resolution
  // ══════════════════════════════════════════════════════════════════════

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
    const goldReward = 5 + Math.floor(Math.random() * 11) + (this.player.level - 1) * 3;
    this.player.addGold(goldReward);
    const lootRoll = this.diceEngine.rollD6(this.player);
    let itemReward = '';

    if (lootRoll >= 5) {
      const item = this.pickLootItem();
      if (item) {
        this.player.addItem(item);
        itemReward = `\nItem: ${item.name}`;
      }
    }

    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, 380, 200, 0x1a1a2e).setStrokeStyle(2, 0xe94560);
    this.add.text(width / 2, height / 2 - 80, 'Victory!', {
      fontSize: '24px', color: '#e94560', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 - 40, `+${goldReward} gold  (Loot roll: ${lootRoll})${itemReward}`, {
      fontSize: '15px', color: '#eeeeee', align: 'center',
    }).setOrigin(0.5);

    const isBoss = this.rooms[this.currentRoom]?.type === 'boss';

    const continueBtn = this.add.rectangle(width / 2, height / 2 + 60, 180, 44, 0x339933)
      .setInteractive({ useHandCursor: true });
    this.add.text(width / 2, height / 2 + 60, isBoss ? 'Level Clear!' : 'Continue', {
      fontSize: '18px', color: '#fff',
    }).setOrigin(0.5);

    continueBtn.on('pointerdown', () => {
      this.rooms[this.currentRoom].completed = true;

      if (isBoss) {
        // Level complete → shop before next level
        this.scene.start('ShopScene', {
          player: this.player,
          nextLevel: this.player.level + 1,
        });
        return;
      }

      const nextRoom = this.currentRoom + 1;
      this.scene.start('MapScene', {
        player: this.player,
        rooms: this.rooms,
        currentRoom: nextRoom,
      });
    });
  }

  private pickLootItem() {
    const ownedIds = this.player.items.map(i => i.id);
    const available = ITEMS.filter(i => !ownedIds.includes(i.id));
    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
  }
}
