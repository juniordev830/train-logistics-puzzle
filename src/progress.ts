import {createBoard,LEVELS,COLS,ROWS} from './levels.js';
import type {Tile} from './rules.js';
export type Save = {version:1;level:number;rotations:number[];moves:number;finished:number[]};
export function parseSave(raw:string):Save {
  if(new TextEncoder().encode(raw).length>16_384)throw Error('Cópia inválida');
  const value:unknown=JSON.parse(raw);
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Cópia inválida');
  const s=value as Save;
  const fields=['version','level','rotations','moves','finished'];
  if(Object.keys(s).length!==fields.length||fields.some(k=>!Object.hasOwn(s,k))||s.version!==1||!Number.isInteger(s.level)||s.level<0||s.level>=LEVELS.length||
    !Number.isSafeInteger(s.moves)||s.moves<0||s.moves>1_000_000_000||
    !Array.isArray(s.rotations)||s.rotations.length!==COLS*ROWS||
    !Array.isArray(s.finished)||s.finished.length>LEVELS.length||new Set(s.finished).size!==s.finished.length||
    s.finished.some(i=>!Number.isInteger(i)||i<0||i>=LEVELS.length))throw Error('Cópia inválida');
  const board=createBoard(s.level);
  if(s.rotations.some((r,i)=>!Number.isInteger(r)||r<0||r>3||(['start','end','empty'].includes(board[i].kind)&&r!==board[i].rotation)))throw Error('Cópia inválida');
  return s;
}
export function restoreBoard(s:Save):Tile[]{return createBoard(s.level).map((tile,i)=>({...tile,rotation:s.rotations[i]}));}
