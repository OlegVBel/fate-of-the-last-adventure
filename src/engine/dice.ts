import { PlayerState } from '../entities/player';

export class DiceEngine {
  rollD6(player?: PlayerState): number {
    const base = Math.floor(Math.random() * 6) + 1;
    const bonus = player?.luckyRingBonus ?? 0;
    return Math.min(6, base + bonus);
  }
}
