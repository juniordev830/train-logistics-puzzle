import test from 'node:test';
import assert from 'node:assert/strict';
import { moveCursor } from '../dist/board-cursor.js';

test('arrow navigation changes just one coordinate without changing the starting selection', () => {
  const cell = Object.freeze({ x: 2, y: 1 });
  assert.deepEqual(moveCursor(cell, 'N', 7, 5), { x: 2, y: 0 });
  assert.deepEqual(moveCursor(cell, 'E', 7, 5), { x: 3, y: 1 });
  assert.deepEqual(moveCursor(cell, 'S', 7, 5), { x: 2, y: 2 });
  assert.deepEqual(moveCursor(cell, 'W', 7, 5), { x: 1, y: 1 });
});

test('arrow navigation stops at all four edges without wrapping', () => {
  const topLeft = { x: 0, y: 0 };
  const bottomRight = { x: 6, y: 4 };
  assert.deepEqual(moveCursor(topLeft, 'N', 7, 5), topLeft);
  assert.deepEqual(moveCursor(topLeft, 'W', 7, 5), topLeft);
  assert.deepEqual(moveCursor(bottomRight, 'S', 7, 5), bottomRight);
  assert.deepEqual(moveCursor(bottomRight, 'E', 7, 5), bottomRight);
});
