import { RunState } from './core/run';

/** The run currently being played (shared between scenes). */
export const session: { run: RunState | null; seenEvents: string[] } = { run: null, seenEvents: [] };

export function currentRun(): RunState {
  if (!session.run) throw new Error('No active run');
  return session.run;
}
