export interface EnemyState {
  name: string;
  hp: number;
  maxHp: number;
  damage: number;
  block: number;
  poison: number;
  aiIndex: number;
  currentAction: string;
}

// AI pattern: attack(0), attack(1), block(2), repeating
export function getNextAction(enemy: EnemyState): string {
  const pattern = ['attack', 'attack', 'block'];
  return pattern[enemy.aiIndex % 3];
}

export function advanceAI(enemy: EnemyState): void {
  enemy.aiIndex = (enemy.aiIndex + 1) % 3;
}
