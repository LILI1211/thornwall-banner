'use strict';
/* Thornwall Banner — bot.js: Sensible-player bot used by the headless playtest to verify balance across seeds. */
/* ---------------- player bot (playtest + balance) ----------------
   A sensible player: heal when needed, take kills, focus fire,
   use abilities, advance in formation, prefer safe terrain.   */
function botChoose(u){
  const range=moveRange(u);let best=null;
  const consider=(score,tx,ty,action,target)=>{if(!best||score>best.score)best={score,tx,ty,action,target};};
  const saved={x:u.x,y:u.y};
  for(const tile of range.tiles.values()){
    u.x=tile.x;u.y=tile.y;
    const terr=terrAt(tile.x,tile.y);
    const safety=terr.def*2+terr.avoid*0.07-heroThreatAt(tile.x,tile.y)*(u.hp<u.maxhp*0.45?0.95:0.6);
    for(const e of foes()){
      if(inWeaponRange(u,e)){
        const f=forecast(u,e,{});
        let s=f.exp*3+(f.kills?70:0)+(1-e.hp/e.maxhp)*16+safety;
        if(inWeaponRange(e,u))s-=forecast(e,u,{counter:true}).exp*1.4;
        consider(s,tile.x,tile.y,'attack',e);
      }
    }
    if(u.cd<=0){
      for(const t of abilityTargets(u)){
        if(u.cls==='cleric'){
          consider(46+(t.maxhp-t.hp)*1.8+safety,tile.x,tile.y,'ability',t);
        }else if(t.tile){
          const caught=foes().filter(e=>Math.abs(e.x-t.x)+Math.abs(e.y-t.y)<=1);
          const s=caught.reduce((sum,e)=>sum+forecast(u,e,{bonus:2,hitMod:-10}).exp*3+(forecast(u,e,{bonus:2}).kills?60:0),0)+safety;
          consider(s,tile.x,tile.y,'ability',t);
        }else{
          const opts=u.cls==='rogue'?{crit:true}:u.cls==='archer'?{ignoreDef:true}:{};
          const f=forecast(u,t,opts);
          let s=f.exp*3.2+(f.kills?70:0)+(1-t.hp/t.maxhp)*16+safety+5;
          if(u.cls==='knight')s+=12; // stun value
          consider(s,tile.x,tile.y,'ability',t);
        }
      }
    }
    if(foes().length){
      const nearest=Math.min(...foes().map(e=>dist(u,e)));
      let s=-nearest*2.2+safety;
      const party=heroes().filter(h=>h!==u);
      if(party.length){const cx=party.reduce((a,h)=>a+h.x,0)/party.length,
        cy=party.reduce((a,h)=>a+h.y,0)/party.length;
        s-=Math.max(0,Math.abs(tile.x-cx)+Math.abs(tile.y-cy)-4.5)*3;}
      if(u.rmax>1)s-=Math.max(0,3-nearest)*6;
      if(u.cls==='cleric'||u.cls==='mage')s-=Math.max(0,4-nearest)*7;
      if(u.cls==='cleric'){const hurt=heroes().filter(h=>h.hp<h.maxhp*0.6);
        if(hurt.length)s-=Math.min(...hurt.map(h=>dist(u,h)))*2;}
      consider(s,tile.x,tile.y,'wait',null);
    }
  }
  u.x=saved.x;u.y=saved.y;return best;
}
function botPlayerPhase(careless){
  const order={knight:0,rogue:1,archer:2,mage:3,cleric:4};
  for(const h of heroes().slice().sort((a,b)=>order[a.cls]-order[b.cls])){
    queueStep(()=>{
      if(!h.alive||h.done||checkEnd())return true;
      if(careless){
        const range=moveRange(h),tiles=[...range.tiles.values()];
        const t=tiles[Math.floor(rnd()*tiles.length)];
        const path=pathTo(range,h,t.x,t.y);
        if(path.length)queueStep(moveAnim(h,path));
        queueStep(()=>{const ts=attackTargets(h);
          if(ts.length)performAttack(h,ts[0],{});
          h.done=true;return true;});
        return true;
      }
      const choice=botChoose(h);
      if(!choice){h.done=true;return true;}
      const range=moveRange(h),path=pathTo(range,h,choice.tx,choice.ty);
      if(path.length)queueStep(moveAnim(h,path));
      queueStep(()=>{
        if(!h.alive||checkEnd())return true;
        const t=choice.target;
        if(choice.action==='attack'&&t&&t.alive&&inWeaponRange(h,t))performAttack(h,t,{});
        else if(choice.action==='ability'&&t&&(t.alive||t.tile))performAbility(h,t);
        h.done=true;return true;});
      return true;});
  }
  queueStep(()=>{if(!checkEnd())endPlayerPhase();return true;});
}
