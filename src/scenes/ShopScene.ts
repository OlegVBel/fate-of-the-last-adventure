import Phaser from 'phaser';
import { Player } from '../entities/player';
import { ITEMS, Item } from '../content/items';

interface ShopItem {
  item: Item;
  price: number;
}

// Base shop prices per item id
const ITEM_PRICES: Record<string, number> = {
  iron_sword:    10,
  wooden_shield: 10,
  lucky_ring:    18,
  health_potion:  8,
  cursed_amulet: 12,
  steel_armor:   22,
  magic_staff:   16,
  thiefs_dagger: 16,
  warriors_belt: 16,
  elixir_fortune:20,
};

/** How many items to show in the shop at once. */
const SHOP_SLOTS = 4;

interface RoomDef {
  type: string;
  completed: boolean;
  enemyType?: string;
}

export class ShopScene extends Phaser.Scene {
  private player!: Player;
  private nextLevel!: number;
  private shopItems: ShopItem[] = [];
  private purchased = new Set<string>();

  // saved rooms for "continue" path (when accessed mid-level via map)
  private rooms?: RoomDef[];
  private currentRoom?: number;
  private fromMap = false;

  constructor() {
    super({ key: 'ShopScene' });
  }

  init(data: {
    player: Player;
    nextLevel?: number;
    rooms?: RoomDef[];
    currentRoom?: number;
    fromMap?: boolean;
  }): void {
    this.player = data.player;
    this.nextLevel = data.nextLevel ?? this.player.level + 1;
    this.rooms = data.rooms;
    this.currentRoom = data.currentRoom;
    this.fromMap = data.fromMap ?? false;
    this.purchased.clear();
    this.shopItems = this.buildShopItems();
  }

  private buildShopItems(): ShopItem[] {
    // Filter out items already owned; pick random SHOP_SLOTS items
    const ownedIds = this.player.items.map(i => i.id);
    const available = ITEMS.filter(i => !ownedIds.includes(i.id));
    // Fisher-Yates shuffle
    for (let i = available.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [available[i], available[j]] = [available[j], available[i]];
    }
    return available.slice(0, SHOP_SLOTS).map(item => ({
      item,
      price: Math.ceil((ITEM_PRICES[item.id] ?? 12) * (1 + (this.player.level - 1) * 0.1)),
    }));
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0d0d1a');

    // Title
    const title = this.fromMap
      ? '🛒 Shop'
      : `🏆 Level ${this.player.level} Complete! — Shop`;
    this.add.text(width / 2, 36, title, {
      fontSize: '26px', color: '#ffd700', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Player stats bar
    this.add.rectangle(width / 2, 82, width - 40, 44, 0x1a1a3a);
    this.add.text(30, 72, `${this.player.className}`, { fontSize: '15px', color: '#88aaff' });
    this.add.text(30, 90, `HP ${this.player.hp}/${this.player.maxHp}  DMG ${this.player.baseDamage}  BLK ${this.player.baseBlock}`, {
      fontSize: '13px', color: '#cccccc',
    });
    const goldText = this.add.text(width - 30, 82, `💰 ${this.player.gold} gold`, {
      fontSize: '16px', color: '#ffd700',
    }).setOrigin(1, 0.5);

    // "Heal to full" option
    const healCost = Math.ceil(10 * (1 + (this.player.level - 1) * 0.1));
    this.drawHealOption(width, healCost, goldText);

    // Shop items grid
    const gridY = 200;
    const cardW = 170;
    const cardH = 180;
    const cols = 2;
    const colGap = 20;
    const gridX = width / 2 - cols / 2 * cardW - (cols - 1) / 2 * colGap + cardW / 2;

    if (this.shopItems.length === 0) {
      this.add.text(width / 2, gridY + 80, 'You already own all items!', {
        fontSize: '18px', color: '#888888',
      }).setOrigin(0.5);
    }

    this.shopItems.forEach((si, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = gridX + col * (cardW + colGap);
      const cy = gridY + row * (cardH + 14);
      this.drawItemCard(cx, cy, cardW, cardH, si, goldText);
    });

    // Continue / Return button
    const btnLabel = this.fromMap ? 'Return to Map' : `Enter Level ${this.nextLevel}`;
    const btnY = height - 55;
    const continueBtn = this.add.rectangle(width / 2, btnY, 220, 48, 0x226622)
      .setInteractive({ useHandCursor: true });
    this.add.text(width / 2, btnY, btnLabel, {
      fontSize: '18px', color: '#ffffff',
    }).setOrigin(0.5);

    continueBtn.on('pointerover', () => continueBtn.setFillStyle(0x338833));
    continueBtn.on('pointerout', () => continueBtn.setFillStyle(0x226622));
    continueBtn.on('pointerdown', () => {
      if (this.fromMap && this.rooms !== undefined && this.currentRoom !== undefined) {
        this.scene.start('MapScene', {
          player: this.player,
          rooms: this.rooms,
          currentRoom: this.currentRoom,
        });
      } else {
        // Advance to next level
        this.player.level = this.nextLevel;
        this.scene.start('MapScene', { player: this.player });
      }
    });
  }

  private drawHealOption(width: number, cost: number, goldText: Phaser.GameObjects.Text): void {
    const y = 135;
    const alreadyFull = this.player.hp >= this.player.maxHp;
    const canAfford = this.player.gold >= cost;
    const color = alreadyFull ? 0x334433 : (canAfford ? 0x226622 : 0x443333);

    const healBtn = this.add.rectangle(width / 2, y, 340, 42, color);
    const hpMissing = this.player.maxHp - this.player.hp;
    const healLabel = alreadyFull
      ? `✅ HP Full (${this.player.hp}/${this.player.maxHp})`
      : `💊 Heal to Full  (+${hpMissing} HP)  — ${cost} 💰`;
    const healTxt = this.add.text(width / 2, y, healLabel, {
      fontSize: '15px', color: alreadyFull ? '#668866' : (canAfford ? '#aaffaa' : '#aa6666'),
    }).setOrigin(0.5);

    if (!alreadyFull && canAfford) {
      healBtn.setInteractive({ useHandCursor: true });
      healBtn.on('pointerover', () => healBtn.setFillStyle(0x338833));
      healBtn.on('pointerout', () => healBtn.setFillStyle(0x226622));
      healBtn.on('pointerdown', () => {
        this.player.addGold(-cost);
        this.player.heal(this.player.maxHp);
        goldText.setText(`💰 ${this.player.gold} gold`);
        healBtn.setFillStyle(0x334433);
        healBtn.disableInteractive();
        healTxt.setText(`✅ HP Full (${this.player.hp}/${this.player.maxHp})`);
        healTxt.setColor('#668866');
      });
    }
  }

  private drawItemCard(
    cx: number, cy: number,
    cardW: number, cardH: number,
    si: ShopItem,
    goldText: Phaser.GameObjects.Text,
  ): void {
    const alreadyBought = this.purchased.has(si.item.id);
    const canAfford = this.player.gold >= si.price;
    const cardColor = alreadyBought ? 0x223322 : (canAfford ? 0x1a2a3a : 0x2a1a1a);

    const card = this.add.rectangle(cx, cy, cardW, cardH, cardColor)
      .setStrokeStyle(1, alreadyBought ? 0x44aa44 : (canAfford ? 0x4466aa : 0x663333));

    this.add.text(cx, cy - cardH / 2 + 16, si.item.name, {
      fontSize: '15px', color: '#e8cc88', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(cx, cy - 14, si.item.description, {
      fontSize: '12px', color: '#aaaaaa', align: 'center',
      wordWrap: { width: cardW - 14 },
    }).setOrigin(0.5);

    const priceColor = alreadyBought ? '#44aa44' : (canAfford ? '#ffd700' : '#ff6666');
    const priceLabel = alreadyBought ? '✅ Purchased' : `${si.price} 💰`;
    const priceText = this.add.text(cx, cy + cardH / 2 - 34, priceLabel, {
      fontSize: '14px', color: priceColor, fontStyle: 'bold',
    }).setOrigin(0.5);

    if (!alreadyBought && canAfford) {
      const buyBtn = this.add.rectangle(cx, cy + cardH / 2 - 16, cardW - 20, 28, 0x3366aa)
        .setInteractive({ useHandCursor: true });
      const buyTxt = this.add.text(cx, cy + cardH / 2 - 16, 'Buy', {
        fontSize: '14px', color: '#ffffff',
      }).setOrigin(0.5);

      buyBtn.on('pointerover', () => buyBtn.setFillStyle(0x4488cc));
      buyBtn.on('pointerout', () => buyBtn.setFillStyle(0x3366aa));
      buyBtn.on('pointerdown', () => {
        this.player.addGold(-si.price);
        this.player.addItem(si.item);
        this.purchased.add(si.item.id);
        goldText.setText(`💰 ${this.player.gold} gold`);
        priceText.setText('✅ Purchased').setColor('#44aa44');
        buyBtn.destroy();
        buyTxt.destroy();
        card.setFillStyle(0x223322).setStrokeStyle(1, 0x44aa44);
      });
    }
  }
}
