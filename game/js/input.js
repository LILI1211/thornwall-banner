'use strict';
/* Thornwall Banner — input.js: Player input and flow (mouse/keyboard), main loop, boot, and the headless-playtest API. */
/* ---------------- player input & flow ---------------- */
function selectHero(u){
  G.sel=u;G.mode='selected';G.menu=null;G.forecast=null;
  G.moveTiles=moveRange(u);G.cursor={x:u.x,y:u.y};sfx('select');
}
function deselect(){G.sel=null;G.mode='idle';G.menu=null;G.moveTiles=null;G.forecast=null;}
function openMenu(u){
  const atks=attackTargets(u),abs=abilityTargets(u);
  G.mode='menu';
  G.menu={items:[
    {id:'attack',label:'⚔ Attack'+(atks.length?' ('+atks.length+')':''),enabled:atks.length>0},
    {id:'ability',label:'✦ '+CLASSES[u.cls].ability.name+(u.cd>0?' ('+u.cd+')':''),enabled:abs.length>0&&u.cd<=0},
    {id:'wait',label:'◷ Wait',enabled:true},
    {id:'undo',label:'↩ Undo move',enabled:!!G.preMove},
  ]};
}
function finishHero(u){
  u.done=true;G.preMove=null;deselect();
  if(checkEnd())return;
  if(heroes().every(h=>h.done)){
    queueStep(waitStep(0.35));
    queueStep(()=>{endPlayerPhase();return true;});
  }
}
function heroAct(action,target){
  const u=G.sel;if(!u)return;
  G.menu=null;G.mode='idle';G.forecast=null;G.busy=true;
  if(action==='attack')performAttack(u,target,{});
  else if(action==='ability')performAbility(u,target);
  queueStep(()=>{G.busy=false;finishHero(u);return true;});
}
function clickTile(x,y){
  if(G.screen!=='battle'||G.phase!=='player'||G.busy||G.result||G.help)return;
  G.cursor={x,y};
  const clicked=unitAt(x,y);
  if(G.mode==='idle'){
    if(clicked&&clicked.side==='hero'&&!clicked.done)selectHero(clicked);
    return;
  }
  if(G.mode==='selected'){
    const u=G.sel;
    if(clicked===u){G.preMove=null;openMenu(u);return;}
    if(clicked&&clicked.side==='hero'&&!clicked.done){selectHero(clicked);return;}
    const tile=G.moveTiles.tiles.get(key(x,y));
    if(tile){
      const path=pathTo(G.moveTiles,u,x,y);
      G.preMove={x:u.x,y:u.y};
      G.mode='idle';G.moveTiles=null;G.busy=true;
      if(path.length)queueStep(moveAnim(u,path));
      queueStep(()=>{G.busy=false;if(!checkEnd())openMenu(u);return true;});
    }else deselect();
    return;
  }
  if(G.mode==='targetAttack'||G.mode==='targetAbility'){
    const targets=G.mode==='targetAttack'?attackTargets(G.sel):abilityTargets(G.sel);
    const t=targets.find(t=>t.x===x&&t.y===y);
    if(t){heroAct(G.mode==='targetAttack'?'attack':'ability',t);return;}
    openMenu(G.sel);return;
  }
  if(G.mode==='menu'){
    // clicking elsewhere closes back to selection state only via Undo; ignore
    return;
  }
}
function menuPick(id){
  const u=G.sel;if(!u||!G.menu)return;
  const item=G.menu.items.find(i=>i.id===id);
  if(!item||!item.enabled)return;
  sfx('select');
  if(id==='attack'){G.mode='targetAttack';G.menu=null;}
  else if(id==='ability'){G.mode='targetAbility';G.menu=null;}
  else if(id==='wait'){G.menu=null;finishHero(u);}
  else if(id==='undo'&&G.preMove){
    u.x=G.preMove.x;u.y=G.preMove.y;
    u.px=tileX(u.x)+TILE/2;u.py=tileY(u.y)+TILE/2;
    G.preMove=null;selectHero(u);
  }
}
function updateForecast(){
  G.forecast=null;
  if(!G.sel||(G.mode!=='targetAttack'&&G.mode!=='targetAbility'))return;
  const cur=G.hover||G.cursor;if(!cur)return;
  const targets=G.mode==='targetAttack'?attackTargets(G.sel):abilityTargets(G.sel);
  const t=targets.find(t=>t.x===cur.x&&t.y===cur.y);
  if(!t||t.tile||t.side===G.sel.side)return;
  const opts=G.mode==='targetAbility'
    ?(G.sel.cls==='rogue'?{crit:true}:G.sel.cls==='archer'?{ignoreDef:true}:{}):{};
  const f=forecast(G.sel,t,opts);
  const counter=(t.alive&&!f.kills&&inWeaponRange(t,G.sel))?forecast(t,G.sel,{counter:true}):null;
  G.forecast={att:G.sel,def:t,dmg:f.dmg,hit:f.hit,crit:f.crit,kills:f.kills,counter};
}
function handleButton(id){
  audio();
  if(id==='mute'){G.muted=!G.muted;return;}
  if(id==='help'){G.help=true;return;}
  if(id==='closehelp'){G.help=false;return;}
  if(id.startsWith('chapter:')){titleSel.chapter=+id.split(':')[1];
    const m=G.muted;newGame(titleSel.chapter,titleSel.difficulty,424242);
    G.screen='title';G.banner=null;G.muted=m;sfx('select');return;}
  if(id.startsWith('diff:')){titleSel.difficulty=id.split(':')[1];sfx('select');return;}
  if(id==='start'){const m=G.muted;
    newGame(titleSel.chapter,titleSel.difficulty);G.muted=m;return;}
  if(id==='endturn'){deselect();endPlayerPhase();return;}
  if(id.startsWith('menu:')){menuPick(id.slice(5));return;}
  if(id==='nextchapter'){const m=G.muted;
    titleSel.chapter=G.chapter+1;
    newGame(G.chapter+1,G.difficulty);G.muted=m;return;}
  if(id==='retry'){const m=G.muted;newGame(G.chapter,G.difficulty);G.muted=m;return;}
  if(id==='tomenu'){const m=G.muted;titleSel.chapter=G.chapter;titleSel.difficulty=G.difficulty;
    newGame(titleSel.chapter,titleSel.difficulty,424242);
    G.screen='title';G.banner=null;G.muted=m;return;}
}
function canvasPos(ev){
  const r=cv.getBoundingClientRect();
  return{x:(ev.clientX-r.left)*W/r.width,y:(ev.clientY-r.top)*H/r.height};
}
cv.addEventListener('mousemove',ev=>{
  const p=canvasPos(ev);if(G)G.mouse=p;
  if(!G||G.screen!=='battle')return;
  const tx=Math.floor((p.x-BX)/TILE),ty=Math.floor((p.y-BY)/TILE);
  G.hover=inB(tx,ty)?{x:tx,y:ty}:null;
  if(G.hover)G.cursor=G.hover;
  updateForecast();
});
cv.addEventListener('click',ev=>{
  audio();
  const p=canvasPos(ev);
  for(let i=buttons.length-1;i>=0;i--){const b=buttons[i];
    if(b.enabled&&p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){handleButton(b.id);return;}}
  if(G.help)return;
  const tx=Math.floor((p.x-BX)/TILE),ty=Math.floor((p.y-BY)/TILE);
  if(inB(tx,ty))clickTile(tx,ty);
});
window.addEventListener('keydown',ev=>{
  if(!G)return;
  const k=ev.key;
  if(k==='m'||k==='M'){G.muted=!G.muted;return;}
  if(k==='h'||k==='H'||k==='?'){G.help=!G.help;return;}
  if(G.help){if(k==='Escape')G.help=false;return;}
  if(G.screen==='title'){if(k==='Enter'||k===' ')handleButton('start');return;}
  if(G.screen!=='battle')return;
  const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],
    a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],A:[-1,0],D:[1,0],W:[0,-1],S:[0,1]};
  if(dirs[k]){ev.preventDefault();
    G.cursor={x:clamp(G.cursor.x+dirs[k][0],0,COLS-1),y:clamp(G.cursor.y+dirs[k][1],0,ROWS-1)};
    G.hover=G.cursor;updateForecast();return;}
  if(k==='Enter'){audio();clickTile(G.cursor.x,G.cursor.y);updateForecast();return;}
  if(k==='Escape'){
    if(G.mode==='targetAttack'||G.mode==='targetAbility')openMenu(G.sel);
    else if(G.mode==='menu')menuPick('undo');
    else deselect();
    return;}
  if(k==='Tab'){ev.preventDefault();
    const ready=heroes().filter(h=>!h.done);
    if(ready.length&&G.phase==='player'&&!G.busy){
      const i=G.sel?ready.indexOf(G.sel):-1;
      selectHero(ready[(i+1)%ready.length]);}
    return;}
  if(k===' '){ev.preventDefault();
    if(G.phase==='player'&&!G.busy&&!G.result){deselect();endPlayerPhase();}return;}
  if(G.mode==='menu'&&['1','2','3','4'].includes(k)){
    const item=G.menu.items[+k-1];if(item)menuPick(item.id);}
});
/* ---------------- main loop ---------------- */
function update(dt){
  G.time+=dt;
  if(G.banner){G.banner.t+=dt;if(G.banner.t>G.banner.dur)G.banner=null;}
  if(G.shake>0)G.shake=Math.max(0,G.shake-dt*26);
  for(const u of G.units){
    if(u.flash>0)u.flash=Math.max(0,u.flash-dt*4);
    if(u.lunge>0)u.lunge=Math.max(0,u.lunge-dt*5);
    if(u.deathT>0&&u.deathT<1.2)u.deathT+=dt;
  }
  G.floaters=G.floaters.filter(f=>(f.t+=dt)<1.05);
  G.particles=G.particles.filter(p=>{
    p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.grav*dt;return p.t<p.life;});
  // run queued animation steps (one active at a time; steps may enqueue more)
  let guard=0;
  const adt=G.fast?dt*10:dt;
  while(G.anims.length&&guard++<200){
    const step=G.anims[0];
    insertPos=1;const done=step(adt);insertPos=null;
    if(done)G.anims.shift();else break;
  }
}
function render(){
  buttons=[];
  ctx.save();
  if(G.shake>0)ctx.translate((Math.random()-0.5)*G.shake,(Math.random()-0.5)*G.shake);
  drawBackground();
  if(G.screen==='title'){
    drawTitle();
  }else{
    drawBoard();
    drawTopBar();
    drawSidePanel();
    drawForecast();
    drawTurnOrder();
    drawActionMenu();
    if(G.screen==='victory'||G.screen==='defeat')drawEndScreen();
  }
  drawBanner();
  if(G.help)drawHelp();
  ctx.restore();
}
let lastT=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
  if(G){update(dt);render();}
  requestAnimationFrame(frame);
}
ensureTitleGame();
requestAnimationFrame(frame);

/* ---------------- debug / playtest API ----------------
   Used by the headless playtest to drive full battles, check
   balance across seeds and stage screenshots. Harmless in play. */
window.__game={
  get G(){return G;},
  start(chapter,difficulty,seedVal){newGame(chapter||0,difficulty||'normal',seedVal||1);return G.screen;},
  title(){titleSel={chapter:0,difficulty:'normal'};
    newGame(0,'normal',424242);G.screen='title';G.banner=null;},
  setFast(v){G.fast=!!v;},
  state(){return{screen:G.screen,phase:G.phase,round:G.round,result:G.result,
    heroes:heroes().map(u=>({name:u.name,cls:u.cls,hp:u.hp,x:u.x,y:u.y,done:u.done})),
    foes:foes().map(u=>({cls:u.cls,hp:u.hp,x:u.x,y:u.y})),
    busy:G.busy,anims:G.anims.length,stats:G.stats,log:G.log.slice(-6)};},
  botTurn(careless){if(G.phase==='player'&&!G.result)botPlayerPhase(!!careless);},
  idle(){return G.anims.length===0&&!G.busy;},
  clickTile,selectHero,menuPick,handleButton,
  // stage a photogenic mid-battle moment (real game state, real render)
  stage(name){
    if(name==='title'){this.title();return;}
    newGame(name==='fireball'||name==='victory'?3:0,'normal',777);
    G.banner=null;
    const H=heroes(),F=foes();
    // advance both sides into contact
    const place=(u,x,y)=>{u.x=x;u.y=y;u.px=tileX(x)+TILE/2;u.py=tileY(y)+TILE/2;};
    if(name==='move'){
      G.round=3;
      place(H[0],5,4);place(H[1],3,2);place(H[2],3,6);place(H[3],3,5);place(H[4],6,6);
      place(F[0],8,3);place(F[1],8,5);place(F[2],9,4);
      F[0].hp=11;F[1].hp=13;H[0].hp=29;H[4].hp=20;
      G.log=['Ser Aldric hits Goblin for 9.','Wren hits Goblin Archer for 7.',
             '— Round 3: your move. —'];
      selectHero(H[0]);G.hover={x:7,y:4};G.cursor={x:7,y:4};
    }else if(name==='fireball'){
      // Chapter IV at night: Lyra at the stronghold gate, blast preview
      // over two goblins and a powder-bomb sapper.
      G.round=4;
      place(H[0],5,3);place(H[1],4,2);place(H[2],6,4);place(H[3],4,5);place(H[4],5,6);
      place(F[0],8,4);place(F[3],8,5);place(F[6],9,4);
      H[2].hp=18;H[0].hp=27;F[0].hp=11;F[3].hp=13;
      G.log=['A sapper lobs a powder bomb — spread out!',
             'Lyra readies a Fireball...','— Round 4: your move. —'];
      G.sel=H[2];G.mode='targetAbility';G.menu=null;G.moveTiles=null;
      G.hover={x:8,y:4};G.cursor={x:8,y:4};
    }else if(name==='menu'){
      G.round=2;
      place(H[0],7,4);place(H[1],5,2);place(H[2],4,6);place(H[3],4,5);place(H[4],7,6);
      place(F[0],8,4);place(F[1],8,5);
      F[0].hp=12;H[0].hp=31;
      G.log=['Kael hits Goblin for 8.','— Round 2: your move. —'];
      G.sel=H[0];G.preMove={x:5,y:4};openMenu(H[0]);
      G.hover={x:8,y:4};G.cursor={x:8,y:4};
    }else if(name==='forecast'){
      // attack targeting: red range tiles + damage forecast panel on show
      G.round=3;
      place(H[0],7,4);place(H[1],4,2);place(H[2],4,6);place(H[3],4,5);place(H[4],6,6);
      place(F[0],8,4);place(F[1],8,5);place(F[2],9,4);
      F[0].hp=11;F[1].hp=13;H[0].hp=29;H[4].hp=20;
      G.log=['Wren misses Goblin Archer (72% — forest cover).',
             'Kael hits Goblin for 16 (critical!).','— Round 3: your move. —'];
      G.sel=H[0];G.preMove={x:5,y:4};G.mode='targetAttack';G.menu=null;G.moveTiles=null;
      G.hover={x:8,y:4};G.cursor={x:8,y:4};updateForecast();
    }else if(name==='victory'){
      G.round=8;G.stats={dealt:196,taken:88,kills:12,healed:41,rounds:8};
      H[0].hp=24;H[1].hp=17;H[2].hp=23;H[3].hp=20;H[4].hp=14;
      for(const f of F){f.hp=0;f.alive=false;f.deathT=1.2;}
      G.result='victory';G.screen='victory';G.banner=null;
      for(let i=0;i<4;i++)burst(300+i*220,180,['#ffd23e','#7ee787','#9fc3ff','#ff9ecb'][i],30,170,1.4,3.6);
    }
  },
};
