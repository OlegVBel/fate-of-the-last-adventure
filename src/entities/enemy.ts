const AI_PATTERN = ['attack', 'attack', 'block'] as const;

export class Enemy {
  name: string;
  hp: number;
  readonly maxHp: number;
  readonly damage: number;
  readonly block: number;
  readonly poison: number;
  private aiIndex: number;
  currentAction: string;

  constructor(
    name: string,
    hp: number,
    damage: number,
    block: number,
    poison: number,
  ) {
    this.name = name;
    this.hp = hp;
    this.maxHp = hp;
    this.damage = damage;
    this.block = block;
    this.poison = poison;
    this.aiIndex = 0;
    this.currentAction = 'attack';
  }

  getNextAction(): string {
    return AI_PATTERN[this.aiIndex % 3];
  }

  advanceAI(): void {
    this.aiIndex = (this.aiIndex + 1) % 3;
  }

  takeDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
  }

  isAlive(): boolean {
    return this.hp > 0;
  }
}

/** Backward-compatible alias used by scenes and content factories. */
export type EnemyState = Enemy;
