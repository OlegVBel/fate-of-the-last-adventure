import Phaser from 'phaser';
import { PlayerState } from '../entities/player';

interface RoomDef {
  type: 'battle' | 'event' | 'treasure' | 'boss';
  completed: boolean;
  enemyType?: string;
}

export class MapScene extends Phaser.Scene {
  private player!: PlayerState;
  private rooms!: RoomDef[];
  private currentRoom!: number;

  constructor() {
    super({ key: 'MapScene' });
  }

  init(data: { player: PlayerState; rooms?: RoomDef[]; currentRoom?: number }): void {
    this.player = data.player;
    if (data.rooms) {
      this.rooms = data.rooms;
      this.currentRoom = data.currentRoom ?? 0;
    } else {
      this.rooms = [
        { type: 'battle', completed: false, enemyType: 'goblin' },
        { type: 'battle', completed: false, enemyType: 'skeleton' },
        { type: 'event', completed: false },
        { type: 'battle', completed: false, enemyType: 'orc' },
        { type: 'treasure', completed: false },
        { type: 'battle', completed: false, enemyType: 'dark_mage' },
        { type: 'boss', completed: false, enemyType: 'dragon' },
      ];
      this.currentRoom = 0;
    }
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#1a1a2e');

    this.add.text(width / 2, 30, 'Adventure Map', {
      fontSize: '24px',
      color: '#e94560',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Player stats
    this.add.text(20, 70, `${this.player.className}`, { fontSize: '16px', color: '#e94560' });
    this.add.text(20, 92, `HP: ${this.player.hp}/${this.player.maxHp}`, { fontSize: '14px', color: '#eeeeee' });
    this.add.text(20, 110, `Gold: ${this.player.gold}`, { fontSize: '14px', color: '#ffd700' });
    this.add.text(20, 128, `DMG: ${this.player.baseDamage}  BLK: ${this.player.baseBlock}`, { fontSize: '14px', color: '#aaaaaa' });

    if (this.player.items.length > 0) {
      this.add.text(20, 148, `Items: ${this.player.items.map(i => i.name).join(', ')}`, {
        fontSize: '12px',
        color: '#88aaff',
        wordWrap: { width: 200 },
      });
    }

    const roomW = 80;
    const totalRooms = this.rooms.length;
    const spacing = (width - 80) / (totalRooms);
    const startX = 60;
    const roomY = height / 2;

    this.rooms.forEach((room, i) => {
      const x = startX + i * spacing;

      // Connecting line
      if (i < totalRooms - 1) {
        const line = this.add.rectangle(x + spacing / 2, roomY, spacing - roomW + 10, 4, 0x334466);
        void line;
      }

      const isCurrentRoom = i === this.currentRoom;
      const isCompleted = room.completed;
      const isAccessible = i === this.currentRoom;

      let color = 0x334466;
      if (isCompleted) color = 0x226622;
      if (isCurrentRoom) color = 0xe94560;

      const roomRect = this.add.rectangle(x, roomY, roomW, 60, color);

      if (isAccessible && !isCompleted) {
        roomRect.setInteractive({ useHandCursor: true });
        roomRect.on('pointerover', () => roomRect.setFillStyle(0xff8866));
        roomRect.on('pointerout', () => roomRect.setFillStyle(isCurrentRoom ? 0xe94560 : color));
        roomRect.on('pointerdown', () => this.enterRoom(i));
      }

      // Room type label
      const typeLabels: Record<string, string> = {
        battle: '⚔️\nBattle',
        event: '?\nEvent',
        treasure: '★\nTreasure',
        boss: '☠\nBoss',
      };
      this.add.text(x, roomY, typeLabels[room.type] ?? room.type, {
        fontSize: '13px',
        color: isCompleted ? '#88bb88' : '#eeeeee',
        align: 'center',
      }).setOrigin(0.5);

      // Room number
      this.add.text(x, roomY + 42, `${i + 1}`, {
        fontSize: '12px',
        color: '#888888',
      }).setOrigin(0.5);
    });

    this.add.text(width / 2, height - 40, 'Click the highlighted room to enter', {
      fontSize: '13px',
      color: '#555577',
    }).setOrigin(0.5);
  }

  private enterRoom(index: number): void {
    const room = this.rooms[index];
    const sceneData = {
      player: this.player,
      rooms: this.rooms,
      currentRoom: index,
    };

    if (room.type === 'battle' || room.type === 'boss') {
      this.scene.start('BattleScene', { ...sceneData, enemyType: room.enemyType });
    } else if (room.type === 'event') {
      this.scene.start('EventScene', sceneData);
    } else if (room.type === 'treasure') {
      this.scene.start('EventScene', { ...sceneData, forceTreasure: true });
    }
  }
}
