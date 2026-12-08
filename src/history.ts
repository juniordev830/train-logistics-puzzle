/**
 * Framework-independent timeline for reversible puzzle moves.
 * The returned history is immutable; snapshots should be immutable board arrays.
 */
export type History<T> = Readonly<{
  present: T;
  past: readonly T[];
  future: readonly T[];
  limit: number;
}>;

function requireLimit(limit: number): void {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) {
    throw new RangeError('History limit must be an integer between 1 and 1000');
  }
}

export function createHistory<T>(initial: T, limit = 100): History<T> {
  requireLimit(limit);
  return { present: initial, past: [], future: [], limit };
}

export function pushHistory<T>(history: History<T>, next: T): History<T> {
  if (Object.is(next, history.present)) return history;
  const past = [...history.past, history.present].slice(-history.limit);
  return { ...history, present: next, past, future: [] };
}

export function undoHistory<T>(history: History<T>): History<T> {
  if (history.past.length === 0) return history;
  const present = history.past[history.past.length - 1];
  return {
    ...history,
    present,
    past: history.past.slice(0, -1),
    future: [history.present, ...history.future]
  };
}

export function redoHistory<T>(history: History<T>): History<T> {
  if (history.future.length === 0) return history;
  return {
    ...history,
    present: history.future[0],
    past: [...history.past, history.present].slice(-history.limit),
    future: history.future.slice(1)
  };
}

export function canUndo<T>(history: History<T>): boolean {
  return history.past.length > 0;
}

export function canRedo<T>(history: History<T>): boolean {
  return history.future.length > 0;
}

/** Rewind several moves without modifying earlier timeline snapshots. */
export function undoSteps<T>(history: History<T>, count: number): History<T> {
  if (!Number.isSafeInteger(count) || count < 0 || count > 1000) {
    throw new RangeError('Step count must be from 0 to 1000');
  }
  const steps = Math.min(count, history.past.length);
  if (steps === 0) return history;
  const index = history.past.length - steps;
  return {
    ...history,
    present: history.past[index],
    past: history.past.slice(0, index),
    future: [...history.past.slice(index + 1), history.present, ...history.future]
  };
}

/** Replay several moves, stopping at the end of the redo history. */
export function redoSteps<T>(history: History<T>, count: number): History<T> {
  if (!Number.isSafeInteger(count) || count < 0 || count > 1000) {
    throw new RangeError('Step count must be from 0 to 1000');
  }
  const steps = Math.min(count, history.future.length);
  if (steps === 0) return history;
  return {
    ...history,
    present: history.future[steps - 1],
    past: [...history.past, history.present, ...history.future.slice(0, steps - 1)].slice(-history.limit),
    future: history.future.slice(steps)
  };
}

/** Convert one keyboard press into a history command; a held key is not a new press. */
export function shortcutSteps({ repeat, shiftKey }: { repeat: boolean; shiftKey: boolean }): 0 | 1 | 5 {
  return repeat ? 0 : shiftKey ? 5 : 1;
}
