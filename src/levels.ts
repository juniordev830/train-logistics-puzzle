import type { Tile } from './rules.js';
export const COLS = 7, ROWS = 5;
export const LEVELS = [
  { name: 'Desvio norte', path: [[0,2],[1,2],[2,2],[2,1],[3,1],[4,1],[4,2],[5,2],[6,2]] },
  { name: 'Desvio sul', path: [[0,2],[1,2],[1,3],[2,3],[3,3],[3,2],[4,2],[5,2],[6,2]] },
  { name: 'Duplo desvio', path: [[0,2],[1,2],[1,1],[2,1],[2,2],[3,2],[3,3],[4,3],[5,3],[5,2],[6,2]] },
  { name: 'Serpentina', path: [[0,2],[1,2],[1,1],[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[3,4],[4,4],[5,4],[5,3],[5,2],[6,2]] },
] as const;
export function createBoard(level: number): Tile[] {
  const path = LEVELS[level]?.path;
  if (!path) throw new RangeError('Nível inválido');
  const board: Tile[] = Array.from({length: COLS * ROWS}, () => ({kind:'empty',rotation:0}));
  path.forEach(([x,y], index) => {
    const before = path[index - 1], after = path[index + 1];
    const straight = before && after && (before[0] === after[0] || before[1] === after[1]);
    board[y * COLS + x] = {
      kind: index === 0 ? 'start' : index === path.length - 1 ? 'end' : straight ? 'straight' : 'corner',
      rotation: level === 0 && x === 2 && y === 2 ? 2 : level === 0 && x === 4 && y === 2 ? 1 : 0
    };
  });
  return board;
}
