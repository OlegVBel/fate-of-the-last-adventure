import Phaser from 'phaser';
import { Player } from '../entities/player';

interface RoomDef {
  type: 'battle' | 'event' | 'treasure' | 'boss';
  completed: boolean;
  enemyType?: string;
}

/** Fisher-Yates shuffle (in-place). */
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Generate a randomised 7-room dungeon layout. */
function generateRooms(): RoomDef[] {
  const enemies = shuffle(['goblin', 'skeleton', 'orc', 'dark_mage']);

  // Middle section: 3 battles + 1 event + 1 treasure → shuffle them
  const middle: RoomDef[] = shuffle([
    { type: 'battle', completed: false, enemyType: enemies[0] },
    { type: 'battle', completed: false, enemyType: enemies[1] },
    { type: 'battle', completed: false, enemyType: enemies[2] },
    { type: 'event',   completed: false },
    { type: 'treasure', completed: false },
  ]);

  return [
    { type: 'battle', completed: false, enemyType: enemies[3] },
    ...middle,
    { type: 'boss', completed: false, enemyType: 'dragon' },
  ];
}

export class MapScene extends Phaser.Scene {
  private player!: Player;
  private rooms!: RoomDef[];
  private currentRoom!: number;

  constructor() {
    super({ key: 'MapScene' });
  }

  init(data: { player: Player; rooms?: RoomDef[]; currentRoom?: number }): void {
    this.player = data.player;
    if (data.rooms) {
      this.rooms = data.rooms;
      this.currentRoom = data.currentRoom ?? 0;
    } else {
      this.rooms = generateRooms();
      this.currentRoom = 0;
    }
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#1a1a2e');

    // Title + level
    this.add.text(width / 2, 24, `Adventure Map — Level ${this.player.level}`, {
      fontSize: '22px',
      color: '#e94560',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Player stats panel (left side)
    this.add.rectangle(110, 130, 210, 130, 0x16213e);
    this.add.text(20, 70, `${this.player.className}`, { fontSize: '16px', color: '#e94560' });
    this.add.text(20, 92, `HP: ${this.player.hp}/${this.player.maxHp}`, { fontSize: '14px', color: '#eeeeee' });
    this.add.text(20, 110, `Gold: ${this.player.gold}`, { fontSize: '14px', color: '#ffd700' });
    this.add.text(20, 128, `DMG: ${this.player.baseDamage}  BLK: ${this.player.baseBlock}`, { fontSize: '14px', color: '#aaaaaa' });

    if (this.player.items.length > 0) {
      this.add.text(20, 148, `Items: ${this.player.items.map(i => i.name).join(', ')}`, {
        fontSize: '11px',
        color: '#88aaff',
        wordWrap: { width: 210 },
      });
    }

    // Shop button (top-right)
    const shopBtn = this.add.rectangle(width - 70, 40, 120, 36, 0x884400)
      .setInteractive({ useHandCursor: true });
    this.add.text(width - 70, 40, '🛒 Shop', { fontSize: '15px', color: '#ffd700' }).setOrigin(0.5);
    shopBtn.on('pointerover', () => shopBtn.setFillStyle(0xaa5500));
    shopBtn.on('pointerout', () => shopBtn.setFillStyle(0x884400));
    shopBtn.on('pointerdown', () => {
      this.scene.start('ShopScene', {
        player: this.player,
        rooms: this.rooms,
        currentRoom: this.currentRoom,
        fromMap: true,
      });
    });

    const totalRooms = this.rooms.length;
    const roomW = 72;
    const spacing = (width - 80) / totalRooms;
    const startX = 60;
    const roomY = height / 2 + 20;

    this.rooms.forEach((room, i) => {
      const x = startX + i * spacing;

      // Connecting line
      if (i < totalRooms - 1) {
        this.add.rectangle(x + spacing / 2, roomY, spacing - roomW + 8, 4, 0x334466);
      }

      const isCurrentRoom = i === this.currentRoom;
      const isCompleted = room.completed;
      const isAccessible = i === this.currentRoom && !isCompleted;

      let color = 0x334466;
      if (isCompleted) color = 0x226622;
      if (isCurrentRoom && !isCompleted) color = 0xe94560;

      const roomRect = this.add.rectangle(x, roomY, roomW, 58, color);

      if (isAccessible) {
        roomRect.setInteractive({ useHandCursor: true });
        roomRect.on('pointerover', () => roomRect.setFillStyle(0xff8866));
        roomRect.on('pointerout', () => roomRect.setFillStyle(color));
        roomRect.on('pointerdown', () => this.enterRoom(i));
      }

      const typeLabels: Record<string, string> = {
        battle: '⚔️\nBattle',
        event: '?\nEvent',
        treasure: '★\nTreasure',
        boss: '☠\nBoss',
      };
      this.add.text(x, roomY, typeLabels[room.type] ?? room.type, {
        fontSize: '12px',
        color: isCompleted ? '#88bb88' : '#eeeeee',
        align: 'center',
      }).setOrigin(0.5);

      this.add.text(x, roomY + 38, `${i + 1}`, {
        fontSize: '11px',
        color: '#888888',
      }).setOrigin(0.5);
    });

    this.add.text(width / 2, height - 30, 'Click the highlighted room to enter • Shop button to spend gold', {
      fontSize: '12px',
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
