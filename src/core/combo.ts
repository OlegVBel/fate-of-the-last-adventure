import { Face, FaceKind, FACE_INFO } from './faces';

export interface Combo {
  label: string;
  kind: FaceKind | 'rainbow';
  count: number;
  /** Dice indices that are part of the combo. */
  dice: number[];
  add: number;
  mult: number;
}

export interface ComboOptions {
  pairBonus?: number;
  /** Hydra Scale: triple+ multipliers step up once. */
  stepUp?: boolean;
}

const NAMES: Record<number, string> = { 2: 'Pair', 3: 'Triple', 4: 'Quad', 5: 'Penta', 6: 'Hexa' };
const MULTS = [1, 1, 1, 2, 3, 4, 5];

/**
 * Balatro-style hand evaluation on the rolled faces.
 * Faces of the same kind (ignoring blanks/frozen dice) form a combo:
 *   Pair  → +2 to each face, Triple → ×2, Quad → ×3, Penta → ×4.
 * Rainbow: 4+ dice, all different kinds → +2 to each face.
 */
export function evaluateCombos(faces: (Face | null)[], opts: ComboOptions = {}): { combos: Combo[]; values: number[] } {
  const pairBonus = opts.pairBonus ?? 2;
  const values = faces.map(fc => (fc ? fc.v : 0));
  const groups = new Map<FaceKind, number[]>();
  faces.forEach((fc, i) => {
    if (!fc || fc.k === 'blank') return;
    const g = groups.get(fc.k) ?? [];
    g.push(i);
    groups.set(fc.k, g);
  });

  const combos: Combo[] = [];
  for (const [kind, idx] of groups) {
    if (idx.length < 2) continue;
    const count = idx.length;
    const add = count === 2 ? pairBonus : 0;
    let mult = MULTS[Math.min(count, 6)];
    if (opts.stepUp && count >= 3) mult += 1;
    combos.push({ label: `${NAMES[Math.min(count, 6)]} ${FACE_INFO[kind].name}`, kind, count, dice: idx, add, mult });
    for (const i of idx) values[i] = (values[i] + add) * mult;
  }

  const live = faces.map((fc, i) => ({ fc, i })).filter(x => x.fc && x.fc.k !== 'blank');
  if (combos.length === 0 && live.length >= 4) {
    combos.push({ label: 'Rainbow', kind: 'rainbow', count: live.length, dice: live.map(x => x.i), add: 2, mult: 1 });
    for (const x of live) values[x.i] += 2;
  }

  return { combos, values };
}
