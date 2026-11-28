import { HeroId } from './dice';
import { RunState } from './run';

export interface Meta {
  runs: number;
  wins: number;
  bestAct: number;
  /** Highest heat unlocked per hero. */
  heat: Record<HeroId, number>;
  muted: boolean;
  /** Ids of tutorial hints the player has already seen. */
  hints: string[];
}

export const MAX_HEAT = 5;
const META_KEY = 'fotla.meta.v1';
const RUN_KEY = 'fotla.run.v1';

const defaultMeta = (): Meta => ({ runs: 0, wins: 0, bestAct: 0, heat: { knight: 0, rogue: 0, mage: 0 }, muted: false, hints: [] });

function store(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadMeta(): Meta {
  try {
    const raw = store()?.getItem(META_KEY);
    if (!raw) return defaultMeta();
    const d = defaultMeta();
    const parsed = JSON.parse(raw);
    return { ...d, ...parsed, heat: { ...d.heat, ...(parsed.heat ?? {}) } };
  } catch {
    return defaultMeta();
  }
}

export function saveMeta(meta: Meta): void {
  try { store()?.setItem(META_KEY, JSON.stringify(meta)); } catch { /* storage unavailable */ }
}

export function loadRun(): RunState | null {
  try {
    const raw = store()?.getItem(RUN_KEY);
    if (!raw) return null;
    const run = JSON.parse(raw) as RunState;
    return run.version === 1 && !run.over ? run : null;
  } catch {
    return null;
  }
}

export function saveRun(run: RunState): void {
  try { store()?.setItem(RUN_KEY, JSON.stringify(run)); } catch { /* storage unavailable */ }
}

export function clearRun(): void {
  try { store()?.removeItem(RUN_KEY); } catch { /* storage unavailable */ }
}

/** Record a finished run; returns true if a new heat level was unlocked. */
export function recordRunEnd(run: RunState): boolean {
  const meta = loadMeta();
  meta.runs++;
  meta.bestAct = Math.max(meta.bestAct, run.won ? 4 : run.act);
  let unlocked = false;
  if (run.won) {
    meta.wins++;
    if (run.heat >= meta.heat[run.hero] && meta.heat[run.hero] < MAX_HEAT) {
      meta.heat[run.hero] = run.heat + 1;
      unlocked = true;
    }
  }
  saveMeta(meta);
  clearRun();
  return unlocked;
}

export function hintSeen(id: string): boolean {
  return loadMeta().hints.includes(id);
}

export function markHint(id: string): void {
  const meta = loadMeta();
  if (!meta.hints.includes(id)) { meta.hints.push(id); saveMeta(meta); }
}

export function resetHints(): void {
  const meta = loadMeta();
  meta.hints = [];
  saveMeta(meta);
}
