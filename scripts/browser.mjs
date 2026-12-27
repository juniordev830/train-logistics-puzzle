import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import net from 'node:net';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {LEVELS,createBoard} from '../dist/levels.js';
import {rotate,ports} from '../dist/rules.js';
const netserver=net.createServer();
await new Promise(r=>netserver.listen(0,'127.0.0.1',r));
const port=netserver.address().port;
await new Promise(r=>netserver.close(r));
const origin='http://127.0.0.1:'+port;
const web=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'inherit'});
let browser;
try {
  for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{} if(i===99)throw Error('preview failed'); await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);
  const start=performance.now();
  await page.locator('#level-status').filter({hasText:'Nível 1/4'}).waitFor({timeout:10000});
  // The board must expose selected tile and connections without reading Canvas.
  const selected=page.locator('#selected-tile');
  assert.equal(await selected.count(),1,'selected tile must be exposed outside Canvas');
  assert.match(await selected.textContent(), /Linha 3, coluna 2.*reta.*norte.*sul/i);
  await page.locator('#game').focus();
  await page.keyboard.press('ArrowLeft');
  assert.match(await selected.textContent(), /Linha 3, coluna 1.*origem.*leste/i);
  assert(await page.getByRole('button',{name:'Girar trilho selecionado'}).isDisabled());
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  assert.match(await selected.textContent(), /Linha 3, coluna 2.*reta.*leste.*oeste/i);
  await page.getByRole('button',{name:'Desfazer'}).click();
  assert.match(await selected.textContent(), /norte.*sul/i);
  await page.getByRole('button',{name:'Refazer'}).click();
  assert.match(await selected.textContent(), /leste.*oeste/i);
  const restart=page.getByRole('button',{name:'Reiniciar partida'});
  let asked=false;
  page.once('dialog',async dialog=>{asked=true;await dialog.dismiss();});
  await restart.click();
  assert(asked,'restarting an edited board must request confirmation');
  assert.match(await selected.textContent(), /leste.*oeste/i);
  assert.match(await page.locator('#level-status').textContent(), /Movimentos: 1/);
  await page.locator('#game').focus();
  const beforeRestart=await selected.textContent();
  page.once('dialog',dialog=>dialog.dismiss());
  await page.keyboard.press('r');
  assert.equal(await selected.textContent(),beforeRestart);
  page.once('dialog',dialog=>dialog.accept());
  await restart.click();
  await page.locator('#level-status').filter({hasText:'Movimentos: 0'}).waitFor();
  const test=page.getByRole('button',{name:'Testar rota'});
  await test.click();
  await page.getByRole('status').filter({hasText:'Rota interrompida'}).waitFor();
  const canvas=page.locator('canvas');
  const dir=([x,y],[a,b])=>a>x?'E':a<x?'W':b>y?'S':'N';
  for(const [index,level] of LEVELS.entries()){
    await page.locator('#level-status').filter({hasText:'Nível '+(index+1)+'/4'}).waitFor();
    // Native buttons expose actions that formerly required canvas or keyboard.
    const box=await canvas.boundingBox();
    const click=async ([x,y])=>canvas.click({position:{x:(54+x*88+44)*box.width/1040,y:(142+y*88+44)*box.height/690}});
    await click(level.path[1]);
    await page.getByRole('button',{name:'Desfazer'}).click();
    await page.getByRole('button',{name:'Refazer'}).click();
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Reiniciar partida'}).click();
    await page.locator('#level-status').filter({hasText:'Movimentos: 0'}).waitFor();
    const board=createBoard(index);
    for(let i=1;i<level.path.length-1;i++){
      const p=level.path[i], n=p[1]*7+p[0];
      const required=[dir(p,level.path[i-1]),dir(p,level.path[i+1])];
      for(let turn=0;turn<4&&!required.every(d=>ports(board[n]).includes(d));turn++){await click(p);board[n]=rotate(board[n]);}
    }
    if(index===0){
      const before=await page.locator('#level-status').textContent();
      const cancel=page.getByRole('button',{name:'Cancelar teste'});
      assert(await cancel.isDisabled());
      await test.click();
      await cancel.click({timeout:3000});
      await page.getByRole('status').filter({hasText:'Teste cancelado'}).waitFor();
      assert.equal(await page.locator('#level-status').textContent(),before);
      assert(await cancel.isDisabled());
      assert(await test.isEnabled());
      assert(await page.getByRole('button',{name:'Desfazer'}).isEnabled());
      await test.click();
      await page.locator('#game').focus();
      await page.keyboard.press('Escape');
      await page.getByRole('status').filter({hasText:'Teste cancelado'}).waitFor();
      assert.equal(await page.locator('#level-status').textContent(),before);
    }
    await test.click();
    if(index===1)await page.getByRole('button',{name:'Exportar partida'}).focus();
    await page.getByRole('status').filter({hasText:'ENTREGA CONCLUÍDA'}).waitFor({timeout:20000});
    await page.locator('#level-status').filter({hasText:'Concluídos nesta sessão: '+(index+1)+'/4'}).waitFor();
    assert(await test.isDisabled());
    const next=page.getByRole('button',{name:'Próximo nível'});
    if(index===1){
      assert(await page.getByRole('button',{name:'Exportar partida'}).evaluate(el=>document.activeElement===el),'completion must preserve unrelated focus');
    }else{
      assert(await next.evaluate(el=>document.activeElement===el),'completion must focus next level after testing');
    }
    assert.match(await page.locator('#game-status').textContent(),/Próximo nível/);
    assert(await page.getByRole('button',{name:'Cancelar teste'}).isDisabled());
    if(index<LEVELS.length-1)await page.getByRole('button',{name:'Próximo nível'}).click();
  }
  // Completing the fourth board cycles back without losing the completion set.
  await page.getByRole('button',{name:'Próximo nível'}).click();
  await page.locator('#level-status').filter({hasText:'Nível 1/4'}).filter({hasText:'Concluídos nesta sessão: 4/4'}).waitFor();
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
  }
  await page.reload();
  await page.locator('#level-status').filter({hasText:'Concluídos nesta sessão: 0/4'}).waitFor();
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Exportar partida'}).click()]);
  const saved=JSON.parse(await readFile(await download.path(),'utf8'));assert.equal(saved.level,0);
  const input=page.getByLabel('Restaurar partida');
  await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"level":999}')});
  await page.getByRole('status').filter({hasText:'Cópia inválida'}).waitFor();
  const restore={...saved,level:1,rotations:createBoard(1).map(t=>t.rotation),finished:[0],moves:7};
  page.on('dialog',d=>d.accept());
  await input.setInputFiles({name:'save.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(restore))});
  await page.locator('#level-status').filter({hasText:'Nível 2/4'}).filter({hasText:'Movimentos: 7'}).waitFor();
  const restoreFourth={...saved,level:3,rotations:createBoard(3).map(t=>t.rotation),finished:[0,1,2],moves:0};
  await input.setInputFiles({name:'fourth.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(restoreFourth))});
  await page.locator('#level-status').filter({hasText:'Nível 4/4: Serpentina'}).filter({hasText:'Concluídos nesta sessão: 3/4'}).waitFor();
  // Touch emulation at small width: solve a complete level without tapping
  // any Canvas tile, using the same controls exposed to assistive technology.
  const mobile=await browser.newContext({viewport:{width:320,height:720}, isMobile:true, hasTouch:true});
  await mobile.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const touch=await mobile.newPage();
  touch.on('pageerror',e=>errors.push(e.message));
  await touch.goto(origin);
  await touch.locator('#level-status').filter({hasText:'Nível 1/4'}).waitFor();
  const touchControls=touch.locator('#tile-controls button');
  for(const bounds of await touchControls.evaluateAll(buttons=>buttons.map(b=>({width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height}))))
    assert(bounds.width>=44 && bounds.height>=44, 'small mobile control target');
  const touchSelected=touch.locator('#selected-tile');
  const rotateSelected=touch.getByRole('button',{name:'Girar trilho selecionado'});
  await touch.getByRole('button',{name:/Oeste/}).tap();
  assert.match(await touchSelected.textContent(), /Linha 3, coluna 1.*origem.*leste/i);
  assert(await rotateSelected.isDisabled());
  await touch.getByRole('button',{name:/Leste/}).tap();
  const path=LEVELS[0].path;
  const tiles=createBoard(0);
  const buttons={N:/Norte/,E:/Leste/,S:/Sul/,W:/Oeste/};
  for(let i=1;i<path.length-1;i++){
    const p=path[i], n=p[1]*7+p[0];
    if(i>1) await touch.getByRole('button',{name:buttons[dir(path[i-1],p)]}).tap();
    assert.match(await touchSelected.textContent(),new RegExp('Linha '+(p[1]+1)+', coluna '+(p[0]+1)));
    const required=[dir(p,path[i-1]),dir(p,path[i+1])];
    for(let turns=0;turns<4&&!required.every(d=>ports(tiles[n]).includes(d));turns++){
      await rotateSelected.tap();tiles[n]=rotate(tiles[n]);
    }
  }
  await touch.getByRole('button',{name:'Testar rota'}).tap();
  assert(await rotateSelected.isDisabled());
  await touch.getByRole('status').filter({hasText:'ENTREGA CONCLUÍDA'}).waitFor({timeout:20000});
  assert(await touch.getByRole('button',{name:'Próximo nível'}).evaluate(el=>document.activeElement===el),'touch completion focuses next level');
  assert(await touch.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await mobile.close();
  await page.reload();
  const times=[];
  for(let i=0;i<5;i++){const t=performance.now();await page.reload();await page.locator('#level-status').filter({hasText:'Nível 1/4'}).waitFor();times.push(performance.now()-t);}
  assert.deepEqual(errors,[]);
  console.log('Chromium E2E four solved levels, native controls, accessible tile text, keyboard, 320px touch-only solution, reload, four viewports; median 5 reloads',times.sort((a,b)=>a-b)[2].toFixed(2),'ms');
}finally{await browser?.close();web.kill();}
