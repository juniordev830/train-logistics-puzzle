import { ports, type Direction, type Position, type Tile } from './rules.js';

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

const DIRECTIONS: Readonly<Record<Direction, string>> = { N: 'norte', E: 'leste', S: 'sul', W: 'oeste' };
const KINDS: Readonly<Record<Tile['kind'], string>> = {
  empty: 'casa vazia', start: 'estação de origem', end: 'estação de destino',
  straight: 'reta', corner: 'curva',
};

/** Text equivalent of the selected cell; coordinates are one-based and connections
 * use the same pure port rules as rendering and route validation. */
export function describeCell(position: Position, tile: Tile): string {
  const connections = ports(tile).map(direction => DIRECTIONS[direction]);
  const description = connections.length ? 'conexões: ' + connections.join(' e ') : 'sem conexões';
  return `Linha ${position.y + 1}, coluna ${position.x + 1} · ${KINDS[tile.kind]} · ${description}`;
}
