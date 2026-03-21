import { PlayerState } from '../entities/player';
import { getRandomItem } from '../content/items';

export interface EventResult {
  message: string;
  goldChange: number;
  hpChange: number;
  itemGranted?: string;
  poisonNextBattle?: boolean;
}

export class EventEngine {
  resolveEvent(eventId: string, diceRoll: number, player: PlayerState): EventResult {
    switch (eventId) {
      case 'mysterious_chest':
        return this._mysteriousChest(diceRoll, player);
      case 'dark_ritual':
        return this._darkRitual(diceRoll, player);
      case 'traveling_merchant':
        return this._travelingMerchant(player);
      case 'ancient_shrine':
        return this._ancientShrine(player);
      case 'cursed_fog':
        return this._cursedFog(diceRoll);
      default:
        return { message: 'Nothing happened.', goldChange: 0, hpChange: 0 };
    }
  }

  private _mysteriousChest(roll: number, player: PlayerState): EventResult {
    void player;
    if (roll === 1) return { message: 'TRAP! The chest explodes! -5 HP', goldChange: 0, hpChange: -5 };
    if (roll <= 3) return { message: 'The chest is empty.', goldChange: 0, hpChange: 0 };
    if (roll <= 5) return { message: 'You find gold! +10 gold', goldChange: 10, hpChange: 0 };
    const item = getRandomItem();
    return { message: `Rare find! You got: ${item.name}`, goldChange: 0, hpChange: 0, itemGranted: item.id };
  }

  private _darkRitual(roll: number, _player: PlayerState): EventResult {
    if (roll <= 2) return { message: 'The ritual backfires! -6 HP', goldChange: 0, hpChange: -6 };
    if (roll <= 4) return { message: 'You gain power! +2 damage (permanent)', goldChange: 0, hpChange: 0, itemGranted: 'ritual_damage' };
    return { message: 'The ritual succeeds! +5 max HP', goldChange: 0, hpChange: 5, itemGranted: 'ritual_hp' };
  }

  private _travelingMerchant(player: PlayerState): EventResult {
    if (player.gold >= 15) {
      const item = getRandomItem(player.items.map(i => i.id));
      return { message: `You spend 15 gold and receive: ${item.name}`, goldChange: -15, hpChange: 0, itemGranted: item.id };
    }
    return { message: "You don't have enough gold (need 15).", goldChange: 0, hpChange: 0 };
  }

  private _ancientShrine(_player: PlayerState): EventResult {
    return { message: 'The shrine heals you for 5 HP.', goldChange: 0, hpChange: 5 };
  }

  private _cursedFog(roll: number): EventResult {
    if (roll <= 3) return { message: 'The fog poisons you for the next battle!', goldChange: 0, hpChange: 0, poisonNextBattle: true };
    return { message: 'The fog parts harmlessly.', goldChange: 0, hpChange: 0 };
  }
}
