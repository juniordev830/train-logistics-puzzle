import Phaser from 'phaser';
import { advanceTrain, ports, rotate, traceRoute, type Position, type Tile, type Direction } from './rules.js';
import { createHistory, pushHistory, undoSteps, redoSteps, canUndo, canRedo, shortcutSteps, type History } from './history.js';

import { COLS, ROWS, LEVELS, createBoard } from './levels.js';
import { parseSave, restoreBoard, type Save } from './progress.js';
import { describeCell, moveCursor } from './board-cursor.js';

const DIRECTION_BY_KEY = new Map<string, Direction>([
  ['ArrowUp', 'N'], ['ArrowRight', 'E'], ['ArrowDown', 'S'], ['ArrowLeft', 'W'],
]);

const WIDTH = 1040, HEIGHT = 690;
const CELL = 88;
const ORIGIN = { x: 54, y: 142 };
const START: Position = { x: 0, y: 2 };
const GOAL: Position = { x: 6, y: 2 };
const arrows: Readonly<Record<Direction,Position>> = {
  N:{x:0,y:-1},E:{x:1,y:0},S:{x:0,y:1},W:{x:-1,y:0}
};
const TEST_BUTTON = new Phaser.Geom.Rectangle(735, 455, 263, 67);

class RailwayScene extends Phaser.Scene {
  private tiles: Tile[] = [];
  private history!: History<readonly Tile[]>;
  private trackGraphics!: Phaser.GameObjects.Graphics;
  private label!: Phaser.GameObjects.Text;
  private details!: Phaser.GameObjects.Text;
  private trainProgress = -1;
  private route: Position[] = [];
  private moves = 0;
  private solved = false;
  private cursor: Position = { x: 1, y: 2 };
  private cursorVisible = false;
  private level = 0;
  private finished = new Set<number>();
  private pendingRestore?: Save;

  constructor() { super('RailwayScene'); }

  create(): void {
    this.trainProgress = -1;
    this.route = [];
    this.moves = 0;
    this.solved = false;
    this.cursor = { x: 1, y: 2 };
    const board = document.getElementById('game')!;
    const cellControls = document.querySelector<HTMLElement>('#tile-controls')!;
    this.cursorVisible = document.activeElement === board || cellControls.contains(document.activeElement);
    const restored = this.pendingRestore;
    this.pendingRestore = undefined;
    if (restored) { this.level=restored.level; this.finished=new Set(restored.finished); this.moves=restored.moves; }
    this.tiles = restored ? restoreBoard(restored) : createBoard(this.level);
    this.history = createHistory([...this.tiles]);
    this.trackGraphics = this.add.graphics();
    this.add.text(754,468,'TESTAR ROTA',{fontFamily:'sans-serif',fontSize:'23px',fontStyle:'bold',color:'#1d2632'});
    this.add.text(57,42,'TRAIN LOGISTICS',{fontFamily:'sans-serif',fontSize:'29px',fontStyle:'bold',color:'#f8edda'});
    this.add.text(58,77,'Conecte os trilhos e envie o trem até o destino.',{fontFamily:'sans-serif',fontSize:'15px',color:'#b9d5c6'});
    this.details = this.add.text(752, 230, '', {fontFamily:'monospace',fontSize:'19px',color:'#eaf5d7',lineSpacing:11});
    this.label = this.add.text(746, 555, 'Clique nos trilhos para girar.', {
      fontFamily:'sans-serif',fontSize:'15px',color:'#f8e7bf',wordWrap:{width:246},lineSpacing:7
    });
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
      if (this.solved || this.trainProgress >= 0) return;
      const p = {x:pointer.worldX,y:pointer.worldY};
      if (TEST_BUTTON.contains(p.x,p.y)) { this.testRailway(); return; }
      const c = Math.floor((p.x-ORIGIN.x)/CELL);
      const r = Math.floor((p.y-ORIGIN.y)/CELL);
      if (c<0 || c>=COLS || r<0 || r>=ROWS) return;
      this.cursor = { x: c, y: r };
      this.rotateTrack(this.cursor);
      this.renderScene();
    });
    const showCursor = () => {
      this.cursorVisible = true;
      this.renderScene();
    };
    const hideCursor = () => {
      this.cursorVisible = false;
      this.renderScene();
    };
    const editWithKeyboard = (event: KeyboardEvent) => {
      const direction = DIRECTION_BY_KEY.get(event.key);
      const rotateSelected = event.key === ' ';
      if (event.key === 'Enter' && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); this.testRailway(); return; }
      if ((!direction && !rotateSelected) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (direction) {
        this.cursor = moveCursor(this.cursor, direction, COLS, ROWS);
      } else if (!event.repeat && !this.solved && this.trainProgress < 0) {
        if (!this.rotateTrack(this.cursor)) {
          this.setStatus('Esta casa não pode girar. Use as setas para escolher um trilho.');
        }
      }
      this.renderScene();
    };
    const rotateButton = document.querySelector<HTMLButtonElement>('#rotate-selected')!;
    const directionControls = Array.from(cellControls.querySelectorAll<HTMLButtonElement>('[data-direction]'));
    const moveControls: Array<[HTMLButtonElement, () => void]> = directionControls.map(button => [
      button, () => {
        this.cursor = moveCursor(this.cursor, button.dataset.direction as Direction, COLS, ROWS);
        this.cursorVisible = true;
        this.renderScene();
      },
    ]);
    const rotateSelected = () => {
      if (this.solved || this.trainProgress >= 0) return;
      this.cursorVisible = true;
      this.rotateTrack(this.cursor);
      this.renderScene();
    };
    cellControls.addEventListener('focusin', showCursor);
    const leaveControls = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Node) || !cellControls.contains(event.relatedTarget)) hideCursor();
    };
    cellControls.addEventListener('focusout', leaveControls);
    board.addEventListener('focus', showCursor);
    board.addEventListener('blur', hideCursor);
    board.addEventListener('keydown', editWithKeyboard);
    const restartButton = document.querySelector<HTMLButtonElement>('#restart-game')!;
    const testButton = document.querySelector<HTMLButtonElement>('#test-route')!;
    const cancelButton = document.querySelector<HTMLButtonElement>('#cancel-route')!;
    const undoButton = document.querySelector<HTMLButtonElement>('#undo-game')!;
    const redoButton = document.querySelector<HTMLButtonElement>('#redo-game')!;
    const nextButton = document.querySelector<HTMLButtonElement>('#next-level')!;
    const saveButton = document.querySelector<HTMLButtonElement>('#save-game')!;
    const loadInput = document.querySelector<HTMLInputElement>('#load-game')!;
    let active=true, attempt=0;
    const save=()=>{
      const record:Save={version:1,level:this.level,rotations:this.tiles.map(t=>t.rotation),moves:this.moves,finished:[...this.finished]};
      const url=URL.createObjectURL(new Blob([JSON.stringify(record)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='train-progress.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    const load=async()=>{
      const id=++attempt,file=loadInput.files?.[0];loadInput.value='';
      if(!file)return;
      try{
        if(file.size>16_384)throw Error();
        const record=parseSave(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
        if(!active||id!==attempt)return;
        if(!window.confirm('Substituir a partida e o progresso desta sessão? Exporte primeiro a partida atual.'))return;
        this.pendingRestore=record;
        restart();
      }catch{if(active&&id===attempt)this.setStatus('Cópia inválida. Partida preservada.');}
    };
    const restart = () => {
      // Discard any asynchronous import still reading the previous scene.
      ++attempt;
      this.scene.restart();
    };
    const requestRestart = () => {
      const initial = createBoard(this.level);
      const edited = this.moves > 0 || this.tiles.some((tile, i) => tile.rotation !== initial[i].rotation);
      if (edited && !window.confirm('Reiniciar este nível e perder as rotações atuais? Exporte primeiro a partida se quiser guardá-la.')) return;
      restart();
    };
    const test = () => this.testRailway();
    const undo = () => this.undoTurn();
    const redo = () => this.redoTurn();
    const next = () => {
      if (!this.solved) return;
      this.level = (this.level + 1) % LEVELS.length;
      restart();
    };
    const shortcuts = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      switch (event.key.toLowerCase()) {
        case 'escape': this.cancelRailway(); break;
        case 'r': requestRestart(); break;
        case 'z': this.undoTurn(shortcutSteps(event)); break;
        case 'y': this.redoTurn(shortcutSteps(event)); break;
        default: return;
      }
      event.preventDefault();
    };
    const controls: Array<[HTMLButtonElement, () => void]> = [[restartButton,requestRestart],[testButton,test],[cancelButton,()=>this.cancelRailway()],[undoButton,undo],[redoButton,redo],[nextButton,next],[saveButton,save],[rotateButton,rotateSelected],...moveControls];
    for (const [button, listener] of controls) button.addEventListener('click',listener);
    board.addEventListener('keydown',shortcuts);
    loadInput.addEventListener('change',load);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      active=false;
      cellControls.removeEventListener('focusin', showCursor);
      cellControls.removeEventListener('focusout', leaveControls);
      loadInput.removeEventListener('change',load);
      board.removeEventListener('focus', showCursor);
      board.removeEventListener('blur', hideCursor);
      board.removeEventListener('keydown', editWithKeyboard);
      board.removeEventListener('keydown', shortcuts);
      for (const [button, listener] of controls) button.removeEventListener('click',listener);
    });
    this.setStatus(restored ? 'Partida restaurada. Teste novamente a rota.' : 'Clique nos trilhos para girar.');
    this.renderScene();
  }

  private setStatus(message: string): void {
    this.label.setText(message);
    document.querySelector('#game-status')!.textContent = message;
  }

  private rotateTrack(position: Position): boolean {
    const i = position.y * COLS + position.x;
    const next = rotate(this.tiles[i]);
    if (next === this.tiles[i]) return false;
    const updated = [...this.tiles];
    updated[i] = next;
    this.history = pushHistory(this.history, updated);
    this.tiles = [...this.history.present];
    this.moves=Math.min(this.moves+1,1_000_000_000);
    this.setStatus('Trilho girado. Teste quando a rota estiver pronta.');
    return true;
  }

  private undoTurn(count = 1): void {
    if (this.solved || this.trainProgress >= 0 || !canUndo(this.history)) return;
    const applied = Math.min(count, this.history.past.length);
    this.history = undoSteps(this.history, count);
    this.tiles = [...this.history.present];
    this.setStatus(`${applied} jogada(s) desfeita(s). Pressione Y para refazer.`);
    this.renderScene();
  }

  private redoTurn(count = 1): void {
    if (this.solved || this.trainProgress >= 0 || !canRedo(this.history)) return;
    const applied = Math.min(count, this.history.future.length);
    this.history = redoSteps(this.history, count);
    this.tiles = [...this.history.present];
    this.setStatus(`${applied} jogada(s) refeita(s). Continue ajustando os trilhos.`);
    this.renderScene();
  }

  private testRailway(): void {
    if (this.solved || this.trainProgress >= 0) return;
    const result = traceRoute(this.tiles,COLS,ROWS,START,GOAL);
    if (result.length === 0) {
      this.setStatus('Rota interrompida! Confira as conexões de cada trilho.');
      return;
    }
    this.route = result;
    this.trainProgress = 0;
    this.setStatus('Trem em movimento. Entrega iniciada!');
    this.updateDetails();
  }

  private cancelRailway(): void {
    if (this.solved || this.trainProgress < 0) return;
    this.trainProgress = -1;
    this.route = [];
    this.setStatus('Teste cancelado. Trilhos e histórico preservados.');
    this.renderScene();
    document.getElementById('test-route')!.focus({preventScroll:true});
  }

  private center(p: Position): Position {
    return {x:ORIGIN.x + p.x*CELL + CELL/2,y:ORIGIN.y + p.y*CELL + CELL/2};
  }

  update(_time:number,delta:number):void {
    if (this.trainProgress < 0 || this.solved) return;
    this.trainProgress = advanceTrain(this.trainProgress, delta, this.route.length);
    const complete = this.trainProgress >= this.route.length-1;
    const focus = document.activeElement;
    if (complete) {
      this.solved = true;
      this.finished.add(this.level);
      this.setStatus('ENTREGA CONCLUÍDA! Use Próximo nível ou Reiniciar partida.');
    }
    this.renderScene();
    // Only restore focus from the game/temporary action, not an unrelated control.
    if (complete && (focus === document.body || focus?.id === 'game' || focus?.id === 'test-route' || focus?.id === 'cancel-route')) {
      document.getElementById('next-level')!.focus();
    }
  }

  private renderScene():void {
    const g=this.trackGraphics;
    g.clear();
    g.fillStyle(0x101d2a);
    g.fillRect(0,0,WIDTH,HEIGHT);
    g.fillStyle(0x1c3036);
    g.fillRoundedRect(35,103,675,493,18);
    g.fillStyle(0x233941);
    g.fillRoundedRect(731,103,282,493,18);
    for(let row=0;row<ROWS;row++) for(let col=0;col<COLS;col++){
      const tile=this.tiles[row*COLS+col];
      const x=ORIGIN.x+col*CELL,y=ORIGIN.y+row*CELL;
      g.fillStyle((row+col)%2===0?0x36504b:0x30483f);
      g.fillRoundedRect(x+3,y+3,CELL-6,CELL-6,10);
      if(tile.kind==='empty'){
        g.fillStyle(0x253e38);
        for(let a=0;a<4;a++)g.fillCircle(x+23+a*13,y+33+(a%2)*6,3);
        continue;
      }
      const cx=x+CELL/2,cy=y+CELL/2;
      g.lineStyle(12,0x503c31);
      for(const dir of ports(tile)){
        const d=arrows[dir];
        g.lineBetween(cx,cy,cx+d.x*CELL/2,cy+d.y*CELL/2);
      }
      g.lineStyle(6,0xe4c992);
      for(const dir of ports(tile)){
        const d=arrows[dir];
        g.lineBetween(cx,cy,cx+d.x*CELL/2,cy+d.y*CELL/2);
      }
      g.fillStyle(tile.kind==='start'?0x7ee6a9:tile.kind==='end'?0xffc56c:0xefdda5);
      g.fillCircle(cx,cy,tile.kind==='start'||tile.kind==='end'?16:11);
      if(tile.kind==='start'||tile.kind==='end'){
        g.lineStyle(2,0x0c2837);
        g.strokeCircle(cx,cy,23);
      }
    }
    if (this.cursorVisible) {
      const { x, y } = this.center(this.cursor);
      g.lineStyle(4, 0xffffff);
      g.strokeRoundedRect(x - CELL / 2 + 5, y - CELL / 2 + 5, CELL - 10, CELL - 10, 8);
    }
    if(this.trainProgress>=0 && this.route.length>=2){
      const segment=Math.min(this.route.length-2,Math.floor(this.trainProgress));
      const fraction=this.trainProgress-segment;
      const from=this.center(this.route[segment]),to=this.center(this.route[segment+1]);
      const pos={x:from.x+(to.x-from.x)*fraction,y:from.y+(to.y-from.y)*fraction};
      g.fillStyle(0xffbf52);
      g.fillRoundedRect(pos.x-17,pos.y-13,34,26,7);
      g.fillStyle(0x1b3c51);
      g.fillRect(pos.x-8,pos.y-7,15,10);
      g.fillStyle(0xfcf8dd);
      g.fillCircle(pos.x+11,pos.y+7,3);
    }
    g.fillStyle(0xffd080);
    g.fillRoundedRect(TEST_BUTTON.x,TEST_BUTTON.y,TEST_BUTTON.width,TEST_BUTTON.height,12);
    this.updateDetails();
  }

  private updateDetails():void {
    const locked = this.solved || this.trainProgress >= 0;
    for (const [id, disabled] of [['test-route',locked],['cancel-route',this.solved || this.trainProgress < 0],['undo-game',locked || !canUndo(this.history)],['redo-game',locked || !canRedo(this.history)],['next-level',!this.solved]] as const)
      document.querySelector<HTMLButtonElement>('#'+id)!.disabled = disabled;
    const tile = this.tiles[this.cursor.y * COLS + this.cursor.x];
    const selectedText = document.querySelector('#selected-tile')!;
    const description = describeCell(this.cursor, tile);
    // Do not repeat ARIA announcements on animation frames.
    if (selectedText.textContent !== description) selectedText.textContent = description;
    document.querySelector<HTMLButtonElement>('#rotate-selected')!.disabled =
      locked || (tile.kind !== 'straight' && tile.kind !== 'corner');
    document.querySelector('#level-status')!.textContent = `Nível ${this.level+1}/${LEVELS.length}: ${LEVELS[this.level].name} · Concluídos nesta sessão: ${this.finished.size}/${LEVELS.length} · Movimentos: ${this.moves}`;
    this.details.setText([
      'CENTRAL FERROVIÁRIA',
      '',
      `Nível: ${this.level + 1}/${LEVELS.length}`,
      `Movimentos: ${String(this.moves).padStart(2,'0')}`,
      'Origem: VERDE',
      'Destino: DOURADO',
      '',
      'Z / Shift+Z: desfazer 1 / 5',
      'Y / Shift+Y: refazer 1 / 5'
    ]);
  }
}

new Phaser.Game({
  type:Phaser.AUTO,
  parent:'game',
  backgroundColor:'#101d2a',
  width:WIDTH,
  height:HEIGHT,
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
  scene:RailwayScene
});
