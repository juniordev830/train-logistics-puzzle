import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoard, LEVELS, COLS, ROWS } from '../dist/levels.js';
import { rotate, traceRoute, ports } from '../dist/rules.js';
const dir = ([x,y],[a,b]) => a>x?'E':a<x?'W':b>y?'S':'N';
test('three deterministic distinct levels are initially unsolved and have complete solutions',()=>{
  assert.equal(LEVELS.length,3);
  assert.equal(new Set(LEVELS.map(l=>JSON.stringify(l.path))).size,3);
  for (const [index,level] of LEVELS.entries()) {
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
});
