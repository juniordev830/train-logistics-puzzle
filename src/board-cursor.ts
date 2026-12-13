import type { Direction, Position } from './rules.js';

const STEP: Readonly<Record<Direction, Position>> = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  W: { x: -1, y: 0 },
};

/** Move from a valid board cell, stopping at its edges. */
export function moveCursor(cell: Position, direction: Direction, cols: number, rows: number): Position {
  const { x, y } = STEP[direction];
  return {
    x: Math.max(0, Math.min(cols - 1, cell.x + x)),
    y: Math.max(0, Math.min(rows - 1, cell.y + y)),
  };
}
