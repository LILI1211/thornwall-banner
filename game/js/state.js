'use strict';
/* Thornwall Banner — state.js: Battle state: unit creation, newGame setup, battle log and phase banners. */
/* ---------------- game state ---------------- */
let G=null;
function makeUnit(cls,name,side,x,y,diff){
  const c=CLASSES[cls];
  const hpMul=side==='foe'?diff.hpMul:1;
  const maxhp=Math.round(c.hp*hpMul);
  return {cls,name,side,x,y,px:tileX(x)+TILE/2,py:tileY(y)+TILE/2,
    maxhp,hp:maxhp,atk:c.atk+(side==='foe'?diff.atkAdd:0),def:c.def,mov:c.mov,
    rmin:c.rmin,rmax:c.rmax,spd:c.spd,crit:c.crit,
    cd:0,done:false,stun:0,poison:0,alive:true,face:side==='hero'?1:-1,
    flash:0,lunge:0,lungeDir:1,walk:0,deathT:0,id:Math.random().toString(36).slice(2,8)};
}
function newGame(chapter,difficulty,seedVal){
  srand(seedVal||((Date.now()%1000000000)|0));
  const ch=CHAPTERS[chapter], diff=DIFFS[difficulty];
  G={screen:'battle',chapter,difficulty,round:1,phase:'player',
     map:ch.map.map(r=>r.split('')),units:[],sel:null,hover:null,cursor:{x:2,y:4},
     mode:'idle',moveTiles:null,pathTo:null,menu:null,forecast:null,
     anims:[],floaters:[],particles:[],projectiles:[],shake:0,banner:null,
     log:[],stats:{dealt:0,taken:0,kills:0,healed:0,rounds:1},
     busy:false,help:false,muted:false,fast:false,time:0,preMove:null,
     reinforcements:ch.reinforcements.map(r=>({round:r.round,list:r.list.slice(),done:false})),
     result:null,turnQueue:[]};
  ch.heroes.forEach((p,i)=>G.units.push(makeUnit(HERO_DEFS[i].cls,HERO_DEFS[i].name,'hero',p[0],p[1],diff)));
  ch.foes.forEach(f=>G.units.push(makeUnit(f[0],CLASSES[f[0]].label,'foe',f[1],f[2],diff)));
  log(ch.story);
  banner(ch.title,'#f3d98b',2.2);
  sfx('horn');
}
const heroes=()=>G.units.filter(u=>u.side==='hero'&&u.alive);
const foes=()=>G.units.filter(u=>u.side==='foe'&&u.alive);
const unitAt=(x,y)=>G.units.find(u=>u.alive&&u.x===x&&u.y===y);
const terrAt=(x,y)=>TERRAIN[G.map[y][x]];
function log(s){G.log.push(s);if(G.log.length>30)G.log.shift();}
function banner(text,color,dur){G.banner={text,color:color||'#fff',t:0,dur:dur||1.4};}
