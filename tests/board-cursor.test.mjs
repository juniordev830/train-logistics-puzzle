import test from 'node:test';
import assert from 'node:assert/strict';
import { describeCell, moveCursor } from '../dist/board-cursor.js';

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

test('selected-cell description uses one-based coordinates and actual connection ports', () => {
  assert.equal(describeCell({ x: 1, y: 2 }, { kind: 'straight', rotation: 0 }),
    'Linha 3, coluna 2 · reta · conexões: norte e sul');
  assert.equal(describeCell({ x: 1, y: 2 }, { kind: 'straight', rotation: 1 }),
    'Linha 3, coluna 2 · reta · conexões: leste e oeste');
  const corners = ['norte e leste', 'leste e sul', 'sul e oeste', 'oeste e norte'];
  for (const [rotation, expected] of corners.entries()) {
    assert.equal(describeCell({ x: 2, y: 1 }, { kind: 'corner', rotation }),
      'Linha 2, coluna 3 · curva · conexões: ' + expected);
  }
  assert.match(describeCell({ x: 0, y: 2 }, { kind: 'start', rotation: 0 }), /origem.*leste/);
  assert.match(describeCell({ x: 6, y: 2 }, { kind: 'end', rotation: 0 }), /destino.*oeste/);
  assert.match(describeCell({ x: 0, y: 0 }, { kind: 'empty', rotation: 0 }), /casa vazia.*sem conexões/);
});
