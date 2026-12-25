import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseSave,restoreBoard} from '../dist/progress.js';
import {createBoard} from '../dist/levels.js';
const save={version:1,level:1,rotations:createBoard(1).map(t=>t.rotation),moves:4,finished:[0]};
test('manual save restores the exact board without trusting tile kinds',()=>{
 const data=parseSave(JSON.stringify(save)); assert.deepEqual(restoreBoard(data),createBoard(1));
});
test('invalid saves reject shape, level, station rotations, duplicates, and excessive bytes',()=>{
 for(const invalid of [{...save,level:3},{...save,moves:-1},{...save,finished:[0,0]},{...save,private:'x'},{...save,rotations:save.rotations.map((r,i)=>i===0?1:r)}])assert.throws(()=>parseSave(JSON.stringify(invalid)));
 assert.throws(()=>parseSave(' '.repeat(16385)));
});
