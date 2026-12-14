'use strict';
/* Thornwall Banner — ai.js: the goblin horde's brain, plus phase flow.
   Every foe scores every tile it can reach against every action it can
   take from there — expected damage, kills, focus fire on the wounded,
   counterattack risk, exposure to the heroes' next phase, terrain,
   screening the shaman and sappers, and retreating when badly hurt —
   then acts out the best plan it found. */

/* How much pain could the heroes deal to a foe ending its turn on
   (x,y)? Approximation: each hero who could reach weapon range of the
   tile contributes its expected strike; ability-ready heroes count a
   little extra. This is the exposure term in every foe's scoring. */
function heroThreatAt(x,y){
  let threat=0;
  for(const h of heroes()){
    if(h.stun)continue;
    const reach=h.mov+h.rmax+1;
    const d=Math.abs(h.x-x)+Math.abs(h.y-y);
    if(d>reach)continue;
    const closeness=1-(d/reach)*0.55;
    threat+=Math.max(1,h.atk-2)*closeness;
    if(h.cd<=0)threat+=2.2*closeness;      // a ready ability is scarier
  }
  return threat;
}

/* Classes the horde protects: losing the healer or the bomb-thrower
   hurts more than losing a spear-goblin. */
const PROTECTED={shaman:1,sapper:1,gobarcher:0.6};
const isRanged=u=>u.rmin>1;

/* Value of striking hero h with forecast f, from foe u's viewpoint.
   Focus fire: wounded heroes and fragile damage-dealers are worth
   more than a fresh knight, and a kill is worth a fortune. */
function strikeValue(u,h,f){
  let v=f.exp*2.7;
  if(f.kills)v+=70;
  v+=(1-h.hp/h.maxhp)*18;                       // finish the wounded
  if(h.cls==='cleric')v+=9;                    // kill the healer first
  if(h.cls==='mage')v+=9;
  if(h.cls==='archer')v+=5;
  if(h.poison>0)v-=4;                           // already dying slowly
  return v;
}

/* Score standing on tile t (before any action): terrain cover,
   exposure, screening allies, keeping ranged foes out of melee,
   and — for the badly hurt — falling back toward safety. */
function tileValue(u,t){
  const terr=terrAt(t.x,t.y);
  let v=terr.def*3.4+terr.avoid*0.22;
  if(G.map[t.y][t.x]==='H'&&isRanged(u))v+=7;   // high ground for shooters
  const threat=heroThreatAt(t.x,t.y);
  const fragile=u.hp<=u.maxhp*0.38;
  v-=threat*(fragile?1.5:0.95);
  // Screen the protected: melee foes gain by ending beside them.
  if(!isRanged(u)&&u.cls!=='shaman'){
    for(const ally of foes()){
      if(ally===u||!PROTECTED[ally.cls])continue;
      if(Math.abs(ally.x-t.x)+Math.abs(ally.y-t.y)===1)v+=6*PROTECTED[ally.cls];
    }
  }
  // Shooters and the shaman hate heroes in their face.
  if(isRanged(u)||u.cls==='shaman'){
    for(const h of heroes()){
      const d=Math.abs(h.x-t.x)+Math.abs(h.y-t.y);
      if(d===1)v-=17; else if(d===2)v-=5;
    }
  }
  // Badly hurt support foes retreat toward their own lines.
  if(fragile&&(isRanged(u)||u.cls==='shaman'||u.cls==='sapper')){
    const nearest=Math.min(...heroes().map(h=>Math.abs(h.x-t.x)+Math.abs(h.y-t.y)));
    v+=nearest*3.2;
    const shaman=foes().find(f=>f.cls==='shaman'&&f!==u);
    if(shaman)v-=Math.abs(shaman.x-t.x)+Math.abs(shaman.y-t.y);
  }
  return v;
}

/* Choose foe u's plan: {tx,ty,action,target} — move to a tile, then
   attack / use ability / wait. Evaluated by temporarily standing u
   on each candidate tile so forecasts and ranges stay truthful. */
function aiChoose(u){
  const range=moveRange(u);
  const home={x:u.x,y:u.y};
  let best=null;
  const consider=(t,action,target,score)=>{
    if(!best||score>best.score)best={tx:t.x,ty:t.y,action,target,score};
  };
  for(const t of range.tiles.values()){
    u.x=t.x; u.y=t.y;
    const base=tileValue(u,t);
    const distHome=Math.abs(t.x-home.x)+Math.abs(t.y-home.y);
    // Plain attacks from here.
    for(const h of heroes()){
      if(!inWeaponRange(u,h))continue;
      let s=base+strikeValue(u,h,forecast(u,h,{}));
      if(inWeaponRange(h,u)&&!h.stun)
        s-=forecast(h,u,{counter:true}).exp*2.3;   // counterattack risk
      consider(t,'attack',h,s);
    }
    // Ability from here (targets may be units or blast tiles).
    if(u.cd<=0){
      for(const target of abilityTargets(u)){
        let s=base+4;                              // abilities are precious
        if(u.cls==='shaman'){
          const missing=target.maxhp-target.hp;
          s+=Math.min(10,missing)*3.4+(target.hp<=10?22:0);
          if(target.cls==='warchief')s+=14;
          consider(t,'ability',target,s);
        }else if(target.tile){
          // Sapper bomb: value every hero caught in the plus-blast.
          let caught=0;
          for(const h of heroes()){
            if(Math.abs(h.x-target.x)+Math.abs(h.y-target.y)<=1){
              caught++;
              s+=strikeValue(u,h,forecast(u,h,{bonus:0,hitMod:-5}));
            }
          }
          if(caught>=2)s+=26;                      // clustered heroes: jackpot
          if(caught)consider(t,'ability',target,s);
        }else if(u.cls==='warchief'){
          const adj=heroes().filter(h=>dist(h,u)===1);
          for(const h of adj)s+=strikeValue(u,h,forecast(u,h,{}));
          if(adj.length>=2)s+=30;
          consider(t,'ability',target,s);
        }else{
          const opts=u.cls==='brute'?{bonus:5}
            :u.cls==='goblin'?{bonus:target.hp<target.maxhp/2?4:0}:{};
          s+=strikeValue(u,target,forecast(u,target,opts));
          if(u.cls==='gobarcher'&&!target.poison)s+=11;   // fresh poison
          if(inWeaponRange(target,u)&&u.cls!=='gobarcher')
            s-=forecast(target,u,{counter:true}).exp*1.6;
          consider(t,'ability',target,s);
        }
      }
    }
    // No attack: advance on the nearest hero, preferring cover, but
    // do not sprint alone into the whole party's threat range.
    const nearest=Math.min(...heroes().map(h=>Math.abs(h.x-t.x)+Math.abs(h.y-t.y)));
    let advance=base-nearest*4.6-distHome*0.35;
    if(u.cls==='shaman')advance-=6;                // healer hangs back
    consider(t,'wait',null,advance);
  }
  u.x=home.x; u.y=home.y;
  return best||{tx:home.x,ty:home.y,action:'wait',target:null,score:0};
}

/* Act out one foe's turn inside the animation queue. Stun and poison
   resolve first; then the chosen plan moves and strikes. */
function aiTakeTurn(u){
  if(!u.alive||checkEnd())return;
  if(u.stun>0){
    u.stun=0;
    floater(u.px,u.py-52,'STUNNED','#ffe27a',true);
    log(u.name+' is stunned and cannot act!');
    queueStep(waitStep(0.5));
    return;
  }
  if(u.poison>0){
    u.poison--; u.hp-=3;
    floater(u.px,u.py-48,'-3 poison','#b7e07a');
    log(u.name+' suffers 3 poison damage.');
    sfx('poison');
    if(u.hp<=0){killUnit(u,null);checkEnd();return;}
  }
  const choice=aiChoose(u);
  const range=moveRange(u);
  const path=pathTo(range,u,choice.tx,choice.ty);
  if(path.length)queueStep(moveAnim(u,path));
  queueStep(waitStep(0.16));
  queueStep(()=>{
    if(!u.alive||checkEnd())return true;
    const t=choice.target;
    if(choice.action==='attack'&&t&&t.alive&&inWeaponRange(u,t))
      performAttack(u,t,{});
    else if(choice.action==='ability'&&t&&(t.alive||t.tile))
      performAbility(u,t);
    return true;
  });
  queueStep(waitStep(0.22));
}

/* ---------------- phase flow ---------------- */
function startPlayerPhase(){
  G.phase='player'; G.mode='idle'; G.sel=null; G.menu=null; G.forecast=null;
  for(const h of heroes()){
    h.done=false;
    if(h.cd>0)h.cd--;
    if(G.map[h.y][h.x]==='V'&&h.hp<h.maxhp)healUnit(h,h,4);
    if(h.poison>0){
      h.poison--; h.hp-=3;
      floater(h.px,h.py-48,'-3 poison','#b7e07a');
      log(h.name+' suffers 3 poison damage.');
      sfx('poison');
      if(h.hp<=0){killUnit(h,null);continue;}
    }
    if(h.stun>0){
      h.stun=0; h.done=true;
      floater(h.px,h.py-52,'STUNNED','#ffe27a',true);
      log(h.name+' is stunned and cannot act this round!');
    }
  }
  if(checkEnd())return;
  banner('PLAYER PHASE','#9fc3ff',1.15);
  sfx('horn');
  log('— Round '+G.round+': your move. —');
}

/* Reinforcements arrive on the nearest free passable tile to their
   muster point, so a blocked gate never stacks two foes in one cell. */
function spawnReinforcement(cls,mx,my){
  const diff=DIFFS[G.difficulty];
  let spot=null;
  for(let r=0;r<4&&!spot;r++)
    for(let y=0;y<ROWS&&!spot;y++)
      for(let x=0;x<COLS;x++){
        if(Math.abs(x-mx)+Math.abs(y-my)!==r)continue;
        if(passable(G.map[y][x])&&!unitAt(x,y)){spot={x,y};break;}
      }
  if(!spot)return;
  const u=makeUnit(cls,CLASSES[cls].label,'foe',spot.x,spot.y,diff);
  G.units.push(u);
  burst(u.px,u.py-20,'#ff9a7a',18,120,0.6,3.4);
  floater(u.px,u.py-54,'REINFORCEMENT','#ff9a7a',true);
}

function endPlayerPhase(){
  if(G.phase!=='player'||G.busy||G.result)return;
  deselect();
  G.phase='enemy'; G.busy=true;
  banner('ENEMY PHASE','#ff9a7a',1.15);
  sfx('horn');
  for(const f of foes()){f.done=false; if(f.cd>0)f.cd--;}
  /* Acting order: fastest first, but melee screeners step up before
     the shaman and sappers they protect, so the line forms first. */
  const order=foes().slice().sort((a,b)=>{
    const rank=u=>(PROTECTED[u.cls]?0:2)+(u.spd/10);
    return rank(b)-rank(a);
  });
  queueStep(waitStep(0.55));
  for(const f of order)queueStep(()=>{aiTakeTurn(f);return true;});
  queueStep(()=>{
    if(checkEnd()){G.busy=false;return true;}
    G.round++; G.stats.rounds=G.round;
    for(const r of G.reinforcements){
      if(!r.done&&G.round>=r.round){
        r.done=true;
        for(const[cls,x,y]of r.list)spawnReinforcement(cls,x,y);
        banner('REINFORCEMENTS!','#ff9a7a',1.5);
        log('More goblins arrive from the east!');
        sfx('horn');
      }
    }
    G.busy=false;
    startPlayerPhase();
    return true;
  });
}
