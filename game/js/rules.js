'use strict';
/* Thornwall Banner — rules.js: Tactics rules: Dijkstra movement ranges, damage forecast, strikes/counters, abilities, animation queue. */
/* ---------------- tactics rules ---------------- */
// Dijkstra movement range; cannot pass through foes, can pass allies, cannot end on anyone.
function moveRange(u){
  const best=new Map(),prev=new Map(),start=key(u.x,u.y);
  best.set(start,0);const q=[{x:u.x,y:u.y,c:0}];
  while(q.length){
    q.sort((a,b)=>a.c-b.c);const cur=q.shift();
    if(cur.c>best.get(key(cur.x,cur.y)))continue;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=cur.x+dx,ny=cur.y+dy;if(!inB(nx,ny))continue;
      const t=G.map[ny][nx];if(!passable(t))continue;
      const occ=unitAt(nx,ny);
      if(occ&&occ.side!==u.side)continue;             // foes block
      const nc=cur.c+TERRAIN[t].cost;
      if(nc>u.mov)continue;
      if(nc<(best.get(key(nx,ny))??99)){best.set(key(nx,ny),nc);prev.set(key(nx,ny),key(cur.x,cur.y));q.push({x:nx,y:ny,c:nc});}
    }
  }
  const tiles=new Map();
  for(const[k,c]of best){const[x,y]=k.split(',').map(Number);
    if(unitAt(x,y)&&!(x===u.x&&y===u.y))continue;     // cannot stop on a unit
    tiles.set(k,{x,y,cost:c});}
  return{tiles,prev};
}
function pathTo(range,u,tx,ty){
  const path=[];let k=key(tx,ty);
  while(k&&k!==key(u.x,u.y)){const[x,y]=k.split(',').map(Number);path.unshift({x,y});k=range.prev.get(k);}
  return path;
}
function rangeBonus(u){return (u.rmax>1&&G.map[u.y][u.x]==='H')?1:0;}
function atkBonus(u){return G.map[u.y][u.x]==='H'?1:0;}
function inWeaponRange(u,target){
  const d=dist(u,target);return d>=u.rmin&&d<=u.rmax+rangeBonus(u);
}
// Damage forecast (also used by the AI and the bot)
function forecast(att,def,opts){
  opts=opts||{};
  const ignoreDef=!!opts.ignoreDef;
  const defTotal=ignoreDef?0:def.def+terrAt(def.x,def.y).def;
  let dmg=Math.max(1,att.atk+atkBonus(att)+(opts.bonus||0)-defTotal);
  if(opts.counter)dmg=Math.max(1,Math.round(dmg*0.5));
  if(opts.crit)dmg*=2;
  const hit=clamp(88-terrAt(def.x,def.y).avoid-(opts.hitMod||0),45,100);
  const crit=opts.crit?100:att.crit;
  const exp=dmg*(hit/100)*(1+crit/100*(opts.crit?0:1));
  return{dmg,hit,crit,exp,kills:dmg>=def.hp};
}
function floater(x,y,text,color,big){
  G.floaters.push({x,y,text,color:color||'#fff',t:0,big:!!big});
}
function burst(x,y,color,n,spd,life,size){
  for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,s=(0.3+rnd()*0.7)*(spd||90);
    G.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,t:0,life:(life||0.6)*(0.6+rnd()*0.7),
      color,size:(size||3)*(0.6+rnd()*0.9),grav:220});}
}
// Apply one strike; returns damage dealt. Handles crit roll, flash, death.
function strike(att,def,opts){
  opts=opts||{};
  if(!def.alive||!att.alive)return 0;
  const f=forecast(att,def,opts);
  att.face=def.x>=att.x?1:-1;att.lunge=1;att.lungeDir=att.face;
  if(rnd()*100>f.hit){
    floater(def.px,def.py-46,'MISS','#cfd8e3');sfx('bow');
    log(att.name+' misses '+def.name+' ('+f.hit+'%'+
        (TERRAIN[G.map[def.y][def.x]].avoid?' — '+TERRAIN[G.map[def.y][def.x]].name.toLowerCase()+' cover':'')+').');
    return 0;
  }
  const crit=opts.crit||rnd()*100<att.crit;
  let dmg=f.dmg;if(crit&&!opts.crit)dmg*=2;
  def.hp-=dmg;def.flash=1;
  if(att.side==='hero')G.stats.dealt+=dmg;else G.stats.taken+=dmg;
  floater(def.px,def.py-48,(crit?'CRIT ':'')+dmg,crit?'#ffd23e':(def.side==='hero'?'#ff7a6b':'#ffffff'),crit);
  burst(def.px,def.py-24,crit?'#ffd23e':'#e2543e',crit?22:12,crit?170:110,0.55,3.4);
  if(crit||dmg>=14)G.shake=Math.max(G.shake,crit?7:4);
  sfx(att.rmax>1?'bow':'sword');
  log(att.name+' hits '+def.name+' for '+dmg+(crit?' (critical!)':'')+'.');
  if(def.hp<=0)killUnit(def,att);
  else sfx('hurt');
  return dmg;
}
function killUnit(u,by){
  if(!u.alive)return;
  u.hp=0;u.alive=false;u.deathT=0.0001;
  burst(u.px,u.py-22,u.side==='hero'?'#9fc3ff':'#a8d46a',26,150,0.8,3.6);
  floater(u.px,u.py-56,u.side==='hero'?'FALLEN!':'SLAIN!',u.side==='hero'?'#ff7a6b':'#b7e07a',true);
  log(u.name+' has fallen!');
  if(u.side==='foe')G.stats.kills++;
  sfx('die');
}
function healUnit(src,target,amount){
  const real=Math.min(amount,target.maxhp-target.hp);
  target.hp+=real;G.stats.healed+=src.side==='hero'?real:0;
  floater(target.px,target.py-48,'+'+real,'#7ee787',true);
  for(let i=0;i<16;i++)G.particles.push({x:target.px+(rnd()-0.5)*36,y:target.py-6,vx:0,
    vy:-46-rnd()*40,t:0,life:0.9,color:'#7ee787',size:3,grav:-30});
  log(src.name+' heals '+target.name+' for '+real+' HP.');
  sfx('heal');return real;
}
function checkEnd(){
  if(G.result)return true;
  if(foes().length===0){endBattle(true);return true;}
  if(heroes().length===0){endBattle(false);return true;}
  return false;
}
function endBattle(won){
  G.result=won?'victory':'defeat';G.screen=won?'victory':'defeat';
  G.stats.rounds=G.round;G.busy=false;G.sel=null;G.menu=null;
  banner(won?'VICTORY!':'DEFEAT',won?'#ffd23e':'#ff7a6b',3);
  sfx(won?'victory':'defeat');
  if(won)for(let i=0;i<5;i++)burst(BX+rnd()*COLS*TILE,BY+80+rnd()*240,
    ['#ffd23e','#7ee787','#9fc3ff','#ff9ecb'][i%4],34,190,1.3,3.6);
  log(won?'Thornwall stands! The horde is broken.':'The banner has fallen...');
}
/* ---- animation queue: steps are functions returning true when done ---- */
let insertPos=null;
function queueStep(fn){if(insertPos!==null){G.anims.splice(insertPos,0,fn);insertPos++;}else G.anims.push(fn);}
function waitStep(sec){let t=0;return dt=>{t+=dt;return t>=(G.fast?sec*0.12:sec);};}
function moveAnim(u,path){
  let i=0,t=0;const speed=G.fast?26:7.5;   // tiles per second
  return dt=>{
    if(i>=path.length){u.px=tileX(u.x)+TILE/2;u.py=tileY(u.y)+TILE/2;u.walk=0;return true;}
    const target=path[i],tx=tileX(target.x)+TILE/2,ty=tileY(target.y)+TILE/2;
    const dx=tx-u.px,dy=ty-u.py,d=Math.hypot(dx,dy),step=speed*TILE*dt;
    if(Math.abs(dx)>2)u.face=dx>0?1:-1;
    u.walk+=dt*11;
    if(d<=step){u.px=tx;u.py=ty;u.x=target.x;u.y=target.y;i++;sfx('move');}
    else{u.px+=dx/d*step;u.py+=dy/d*step;}
    return false;
  };
}
function projectileAnim(from,to,kind,onHit){
  let t=0;const dur=G.fast?0.08:(kind==='bomb'?0.55:kind==='fire'?0.42:0.3);
  const sx=from.px,sy=from.py-34,tx=to.px!==undefined?to.px:tileX(to.x)+TILE/2,
        ty=(to.py!==undefined?to.py-26:tileY(to.y)+TILE/2-10);
  const p={x:sx,y:sy,kind,spin:0};G.projectiles.push(p);
  return dt=>{t+=dt;const k=clamp(t/dur,0,1);
    p.x=lerp(sx,tx,k);
    p.y=lerp(sy,ty,k)-Math.sin(k*Math.PI)*(kind==='bomb'?96:kind==='fire'?70:44);
    p.spin+=dt*14;
    if(kind==='fire'&&rnd()<0.9)G.particles.push({x:p.x,y:p.y,vx:(rnd()-0.5)*30,vy:20,t:0,life:0.35,color:'#ff9a3c',size:4,grav:0});
    if(kind==='bomb'){ // sputtering fuse + smoke trail
      G.particles.push({x:p.x,y:p.y-6,vx:(rnd()-0.5)*36,vy:-26-rnd()*22,t:0,life:0.3,color:'#ffd23e',size:2.6,grav:0});
      if(rnd()<0.7)G.particles.push({x:p.x,y:p.y,vx:(rnd()-0.5)*16,vy:-12,t:0,life:0.55,color:'rgba(120,105,90,0.8)',size:4.4,grav:-16});}
    if(k>=1){G.projectiles=G.projectiles.filter(q=>q!==p);if(onHit)onHit();return true;}
    return false;};
}
/* ---- performing actions (shared by player, AI and bot) ---- */
function performAttack(att,def,opts){
  opts=opts||{};
  const ranged=dist(att,def)>1||att.rmax>1;
  if(ranged&&!opts.noProjectile){
    queueStep(projectileAnim(att,def,att.cls==='mage'||att.cls==='shaman'?'fire':'arrow',
      ()=>{strike(att,def,opts);}));
    queueStep(waitStep(0.45));
  }else{
    queueStep(()=>{strike(att,def,opts);return true;});
    queueStep(waitStep(0.5));
  }
  // counterattack if the defender survives and can reach the attacker
  queueStep(()=>{
    if(!opts.noCounter&&def.alive&&att.alive&&inWeaponRange(def,att)&&!def.stun){
      log(def.name+' counterattacks!');
      const r2=dist(def,att)>1||def.rmax>1;
      if(r2)queueStep(projectileAnim(def,att,def.cls==='mage'||def.cls==='shaman'?'fire':'arrow',()=>strike(def,att,{counter:true})));
      else queueStep(()=>{strike(def,att,{counter:true});return true;});
      queueStep(waitStep(0.45));
    }
    return true;});
  queueStep(()=>{checkEnd();return true;});
}
function performAbility(u,target){   // target: unit or {x,y} tile for fireball
  const ab=CLASSES[u.cls].ability;u.cd=ab.cd; // decremented at each phase start
  log(u.name+' uses '+ab.name+'!');
  switch(u.cls){
    case 'knight':
      queueStep(()=>{const d=strike(u,target,{});if(d>0&&target.alive){target.stun=1;
        floater(target.px,target.py-70,'STUNNED','#ffe27a',true);sfx('stun');}return true;});
      queueStep(waitStep(0.55));break;
    case 'rogue':
      queueStep(()=>{strike(u,target,{crit:true,noCounter:true});return true;});
      queueStep(waitStep(0.55));break;
    case 'archer':
      queueStep(projectileAnim(u,target,'arrow',()=>strike(u,target,{ignoreDef:true,noCounter:true})));
      queueStep(waitStep(0.5));break;
    case 'gobarcher':
      queueStep(projectileAnim(u,target,'arrow',()=>{const d=strike(u,target,{});
        if(d>0&&target.alive){target.poison=2;floater(target.px,target.py-70,'POISONED','#b7e07a',true);}}));
      queueStep(waitStep(0.5));break;
    case 'mage':{
      const cx=target.x,cy=target.y;
      queueStep(projectileAnim(u,{x:cx,y:cy},'fire',()=>{
        sfx('fire');G.shake=Math.max(G.shake,8);
        const px=tileX(cx)+TILE/2,py=tileY(cy)+TILE/2;
        burst(px,py-16,'#ff9a3c',46,230,0.8,4.6);burst(px,py-16,'#ffd23e',26,160,0.6,3.6);
        for(const e of foes().filter(e=>Math.abs(e.x-cx)+Math.abs(e.y-cy)<=1))
          strike(u,e,{bonus:2,noCounter:true,hitMod:-10});
      }));
      queueStep(waitStep(0.7));break;}
    case 'cleric':case 'shaman':
      queueStep(()=>{healUnit(u,target,u.cls==='cleric'?16:10);return true;});
      queueStep(waitStep(0.55));break;
    case 'goblin':
      queueStep(()=>{strike(u,target,{bonus:target.hp<target.maxhp/2?4:0});return true;});
      queueStep(waitStep(0.5));break;
    case 'brute':
      queueStep(()=>{strike(u,target,{bonus:5});return true;});
      queueStep(waitStep(0.55));break;
    case 'warchief':
      queueStep(()=>{let hitAny=false;
        for(const h of heroes().filter(h=>dist(h,u)===1)){strike(u,h,{});hitAny=true;}
        if(!hitAny&&target)strike(u,target,{});
        return true;});
      queueStep(waitStep(0.6));break;
    case 'sapper':{
      // Lobbed powder bomb: plus-shaped blast that punishes clustered heroes.
      const cx=target.x,cy=target.y;
      queueStep(projectileAnim(u,{x:cx,y:cy},'bomb',()=>{
        sfx('bomb');G.shake=Math.max(G.shake,9);
        const px=tileX(cx)+TILE/2,py=tileY(cy)+TILE/2;
        burst(px,py-14,'#ffb03c',40,240,0.75,4.8);
        burst(px,py-14,'#5a4a3a',30,150,1.0,5.2);
        burst(px,py-20,'#e2543e',18,190,0.6,3.8);
        log('The powder bomb bursts over the heroes!');
        for(const h of heroes().filter(h=>Math.abs(h.x-cx)+Math.abs(h.y-cy)<=1))
          strike(u,h,{bonus:0,noCounter:true,hitMod:-5});
      }));
      queueStep(waitStep(0.75));break;}
  }
  queueStep(()=>{checkEnd();return true;});
}
// Which targets can this unit's ability hit right now?
function abilityTargets(u){
  if(u.cd>0)return[];
  switch(u.cls){
    case 'knight':case 'rogue':case 'goblin':case 'brute':
      return G.units.filter(e=>e.alive&&e.side!==u.side&&dist(u,e)===1);
    case 'warchief':
      return G.units.filter(e=>e.alive&&e.side!==u.side&&dist(u,e)===1);
    case 'archer':{
      const d=e=>dist(u,e);return foes().filter(e=>d(e)>=2&&d(e)<=4);}
    case 'gobarcher':
      return heroes().filter(e=>dist(u,e)>=2&&dist(u,e)<=3);
    case 'mage':{ // tiles within 1..3 that would catch at least one foe
      const tiles=[];
      for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
        const d=Math.abs(x-u.x)+Math.abs(y-u.y);if(d<1||d>3)continue;
        if(foes().some(e=>Math.abs(e.x-x)+Math.abs(e.y-y)<=1))tiles.push({x,y,tile:true});}
      return tiles;}
    case 'sapper':{ // tiles within 2..4 whose blast would catch at least one hero
      const tiles=[];
      for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
        const d=Math.abs(x-u.x)+Math.abs(y-u.y);if(d<2||d>4)continue;
        if(heroes().some(h=>Math.abs(h.x-x)+Math.abs(h.y-y)<=1))tiles.push({x,y,tile:true});}
      return tiles;}
    case 'cleric':
      return heroes().filter(e=>e.hp<e.maxhp&&dist(u,e)<=3);
    case 'shaman':
      return foes().filter(e=>e.hp<e.maxhp&&dist(u,e)<=3);
  }
  return[];
}
function attackTargets(u){
  return G.units.filter(e=>e.alive&&e.side!==u.side&&inWeaponRange(u,e));
}
