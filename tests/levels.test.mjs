import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoard, LEVELS, COLS, ROWS } from '../dist/levels.js';
import { rotate, traceRoute, ports } from '../dist/rules.js';
const dir = ([x,y],[a,b]) => a>x?'E':a<x?'W':b>y?'S':'N';
test('four deterministic distinct levels are initially unsolved and have complete solutions',()=>{
  assert.equal(LEVELS.length,4);
  assert.equal(new Set(LEVELS.map(l=>JSON.stringify(l.path))).size,4);
  for (const [index,level] of LEVELS.entries()) {
    assert.deepEqual(level.path[0],[0,2]);
    assert.deepEqual(level.path.at(-1),[6,2]);
    assert.equal(new Set(level.path.map(p=>p.join(','))).size,level.path.length);
    assert(level.path.every(([x,y],i)=>x>=0&&x<COLS&&y>=0&&y<ROWS&&
      (i===0||Math.abs(x-level.path[i-1][0])+Math.abs(y-level.path[i-1][1])===1)));
    const board=createBoard(index);
    assert.equal(board.length,COLS*ROWS);
    assert.deepEqual(traceRoute(board,COLS,ROWS,{x:0,y:2},{x:6,y:2}),[]);
    for(let i=1;i<level.path.length-1;i++){
      const p=level.path[i], n=p[1]*COLS+p[0];
      const required=[dir(p,level.path[i-1]),dir(p,level.path[i+1])];
      for(let turn=0;turn<4&&!required.every(d=>ports(board[n]).includes(d));turn++) board[n]=rotate(board[n]);
      assert(required.every(d=>ports(board[n]).includes(d)));
    }
    assert.deepEqual(traceRoute(board,COLS,ROWS,{x:0,y:2},{x:6,y:2}),level.path.map(([x,y])=>({x,y})));
  }
  assert.throws(()=>createBoard(-1),RangeError);
  assert.throws(()=>createBoard(LEVELS.length),RangeError);
  assert(LEVELS[3].path.length>Math.max(...LEVELS.slice(0,3).map(l=>l.path.length)));
});
