import Phaser from 'phaser';
import { PlayerState } from '../entities/player';
import { EVENTS, getRandomEvent } from '../content/events';
import { EventEngine } from '../engine/event';
import { DiceEngine } from '../engine/dice';
import { ITEMS } from '../content/items';

interface RoomDef {
  type: string;
  completed: boolean;
}

export class EventScene extends Phaser.Scene {
  private player!: PlayerState;
  private rooms!: RoomDef[];
  private currentRoom!: number;
  private eventEngine!: EventEngine;
  private diceEngine!: DiceEngine;
  private isTreasure = false;

  constructor() {
    super({ key: 'EventScene' });
  }

  init(data: { player: PlayerState; rooms: RoomDef[]; currentRoom: number; forceTreasure?: boolean }): void {
    this.player = data.player;
    this.rooms = data.rooms;
    this.currentRoom = data.currentRoom;
    this.eventEngine = new EventEngine();
    this.diceEngine = new DiceEngine();
    this.isTreasure = data.forceTreasure ?? false;
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#1a1a2e');

    if (this.isTreasure) {
      this.showTreasure(width, height);
      return;
    }

    const event = getRandomEvent();
    this.showEvent(event, width, height);
  }

  private showTreasure(width: number, height: number): void {
    void height;

    this.add.text(width / 2, 80, '★ Treasure Room ★', { fontSize: '28px', color: '#ffd700', fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(width / 2, 130, 'You found a treasure chest!', { fontSize: '18px', color: '#eeeeee' }).setOrigin(0.5);

    const ownedIds = this.player.items.map(i => i.id);
    const available = ITEMS.filter(i => !ownedIds.includes(i.id));
    const item = available[Math.floor(Math.random() * available.length)];

    if (item) {
      this.add.text(width / 2, 220, `You received: ${item.name}`, { fontSize: '20px', color: '#e94560', fontStyle: 'bold' }).setOrigin(0.5);
      this.add.text(width / 2, 260, item.description, { fontSize: '16px', color: '#aaaaaa' }).setOrigin(0.5);

      const takeBtn = this.add.rectangle(width / 2, 340, 180, 50, 0x339933).setInteractive({ useHandCursor: true });
      this.add.text(width / 2, 340, 'Take Item', { fontSize: '18px', color: '#fff' }).setOrigin(0.5);
      takeBtn.on('pointerdown', () => {
        item.effect(this.player);
        this.player.items.push(item);
        this.leaveRoom();
      });
    } else {
      this.add.text(width / 2, 240, '+20 Gold (no new items!)', { fontSize: '18px', color: '#ffd700' }).setOrigin(0.5);
      this.player.gold += 20;
      const leaveBtn = this.add.rectangle(width / 2, 340, 180, 50, 0x339933).setInteractive({ useHandCursor: true });
      this.add.text(width / 2, 340, 'Continue', { fontSize: '18px', color: '#fff' }).setOrigin(0.5);
      leaveBtn.on('pointerdown', () => this.leaveRoom());
    }
  }

  private showEvent(event: typeof EVENTS[0], width: number, height: number): void {
    void height;

    this.add.text(width / 2, 80, event.name, { fontSize: '26px', color: '#e94560', fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(width / 2, 140, event.description, {
      fontSize: '16px', color: '#eeeeee', align: 'center',
      wordWrap: { width: 600 },
    }).setOrigin(0.5);

    this.add.text(30, 20, `HP: ${this.player.hp}/${this.player.maxHp}  Gold: ${this.player.gold}`, {
      fontSize: '14px', color: '#aaaaaa',
    });

    if (event.requiresDice) {
      const rollBtn = this.add.rectangle(width / 2, 260, 180, 50, 0xe94560).setInteractive({ useHandCursor: true });
      this.add.text(width / 2, 260, 'Roll Dice 🎲', { fontSize: '18px', color: '#fff' }).setOrigin(0.5);

      rollBtn.on('pointerover', () => rollBtn.setFillStyle(0xff6680));
      rollBtn.on('pointerout', () => rollBtn.setFillStyle(0xe94560));
      rollBtn.on('pointerdown', () => {
        rollBtn.disableInteractive();
        this.animateDiceRoll((finalRoll) => {
          const result = this.eventEngine.resolveEvent(event.id, finalRoll, this.player);
          this.applyEventResult(result);
        });
      });
    } else {
      const result = this.eventEngine.resolveEvent(event.id, 0, this.player);
      this.applyEventResult(result, true);
    }
  }

  private animateDiceRoll(callback: (roll: number) => void): void {
    const { width } = this.scale;
    const diceDisplay = this.add.text(width / 2, 320, '', {
      fontSize: '40px', color: '#ffffff',
      backgroundColor: '#334',
      padding: { x: 14, y: 8 },
    }).setOrigin(0.5);

    let count = 0;
    const anim = this.time.addEvent({
      delay: 80,
      repeat: 14,
      callback: () => {
        const r = Math.floor(Math.random() * 6) + 1;
        diceDisplay.setText(`🎲 ${r}`);
        count++;
        if (count >= 15) {
          anim.remove();
          const finalRoll = this.diceEngine.rollD6(this.player);
          diceDisplay.setText(`🎲 ${finalRoll}`);
          this.time.delayedCall(500, () => callback(finalRoll));
        }
      },
    });
  }

  private applyEventResult(result: import('../engine/event').EventResult, showImmediately = false): void {
    const { width } = this.scale;

    this.player.gold += result.goldChange;
    this.player.hp = Math.max(0, Math.min(this.player.maxHp, this.player.hp + result.hpChange));

    if (result.hpChange > 0 && result.itemGranted === 'ritual_hp') {
      this.player.maxHp += 5;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 5);
    }
    if (result.itemGranted === 'ritual_damage') {
      this.player.baseDamage += 2;
    }
    if (result.poisonNextBattle) {
      this.player.poisoned = true;
    }

    if (result.itemGranted && result.itemGranted !== 'ritual_hp' && result.itemGranted !== 'ritual_damage') {
      const item = ITEMS.find(i => i.id === result.itemGranted);
      if (item && !this.player.items.find(i => i.id === item.id)) {
        item.effect(this.player);
        this.player.items.push(item);
      }
    }

    const yPos = showImmediately ? 260 : 400;
    this.add.text(width / 2, yPos, result.message, {
      fontSize: '18px', color: '#aaffaa',
      align: 'center', wordWrap: { width: 600 },
    }).setOrigin(0.5);

    const continueBtn = this.add.rectangle(width / 2, yPos + 80, 180, 50, 0x446688).setInteractive({ useHandCursor: true });
    this.add.text(width / 2, yPos + 80, 'Continue', { fontSize: '18px', color: '#fff' }).setOrigin(0.5);
    continueBtn.on('pointerdown', () => this.leaveRoom());
  }

  private leaveRoom(): void {
    this.rooms[this.currentRoom].completed = true;
    const nextRoom = this.currentRoom + 1;
    this.scene.start('MapScene', {
      player: this.player,
      rooms: this.rooms,
      currentRoom: nextRoom,
    });
  }
}
