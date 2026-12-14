'use strict';
/* Thornwall Banner — screens.js: title screen with chapter and
   difficulty pickers, the help overlay, and victory/defeat screens.
   The title shows the five heroes over the chapter-I battlefield so
   the first frame already reads as a tactics game. */

let titleSel={chapter:0,difficulty:'normal'};

/* The title screen borrows a live battle as its backdrop. */
function ensureTitleGame(){
  if(!G||G.screen==='title'&&G.chapter!==titleSel.chapter){
    const m=G?G.muted:false;
    newGame(titleSel.chapter,titleSel.difficulty,424242);
    G.screen='title'; G.banner=null; G.muted=m;
  }
}

const CHAPTER_SHORT=['I · Village Gate','II · River Ambush',
                     "III · Warchief's Camp",'IV · Stronghold at Night'];

function drawTitle(){
  ensureTitleGame();
  drawBoard();
  /* dusk wash so the title text sits on the battlefield, not in it */
  const wash=ctx.createLinearGradient(0,0,0,H);
  wash.addColorStop(0,'rgba(16,10,6,0.82)');
  wash.addColorStop(0.42,'rgba(16,10,6,0.55)');
  wash.addColorStop(1,'rgba(16,10,6,0.88)');
  ctx.fillStyle=wash; ctx.fillRect(0,0,W,H);

  ctx.textAlign='center';
  ctx.font='bold 86px Georgia,serif';
  ctx.lineWidth=12; ctx.strokeStyle='rgba(24,14,6,0.92)';
  ctx.strokeText('THORNWALL BANNER',640,128);
  const grad=ctx.createLinearGradient(0,60,0,132);
  grad.addColorStop(0,'#ffeec0'); grad.addColorStop(0.55,'#f3d98b');
  grad.addColorStop(1,'#c9973f');
  ctx.fillStyle=grad;
  ctx.fillText('THORNWALL BANNER',640,128);
  ctx.font='italic 25px Georgia,serif'; ctx.fillStyle='#f0e2c4';
  ctx.fillText('Hold the gate — or lose the village.',640,168);
  ctx.font='16.5px Georgia,serif'; ctx.fillStyle='#c9b48a';
  ctx.fillText('4 chapters · 5 hero classes · 6 foe types · 11 abilities · '+
               '8 terrains · counterattacks · powder bombs · 3 difficulties',640,198);

  /* the five heroes, named, on a banner strip */
  panel(240,222,800,196);
  HERO_DEFS.forEach((def,i)=>{
    const cx=240+86+i*158;
    const fake={cls:def.cls,name:def.name,side:'hero',face:1,walk:0,
                flash:0,lunge:0,id:'hero'+i};
    drawFigure(fake,cx,352,1.42,{still:true,portrait:true});
    ctx.font='bold 17px Georgia,serif'; ctx.fillStyle='#fff6e0';
    ctx.fillText(def.name,cx,382);
    ctx.font='italic 14px Georgia,serif'; ctx.fillStyle='#9fc3ff';
    ctx.fillText(CLASSES[def.cls].label,cx,402);
  });

  /* chapter picker: four chapters across */
  ctx.font='bold 14px Georgia,serif'; ctx.fillStyle='#c9b48a';
  ctx.fillText('CHOOSE YOUR CHAPTER',640,452);
  CHAPTERS.forEach((ch,i)=>{
    drawButton(140+i*258,466,242,50,'chapter:'+i,CHAPTER_SHORT[i],
               {primary:titleSel.chapter===i,font:16.5});
  });
  ctx.font='italic 16.5px Georgia,serif'; ctx.fillStyle='#f0e2c4';
  ctx.fillText(CHAPTERS[titleSel.chapter].story,640,548);

  /* difficulty picker */
  Object.keys(DIFFS).forEach((d,i)=>{
    drawButton(356+i*196,572,180,46,'diff:'+d,
               DIFFS[d].label,{primary:titleSel.difficulty===d,font:17});
  });
  ctx.font='14.5px Georgia,serif'; ctx.fillStyle='#c9b48a';
  ctx.fillText(DIFFS[titleSel.difficulty].desc,640,642);

  drawButton(490,662,300,64,'start','⚔  TO BATTLE',{primary:true,font:25});
  ctx.font='14px Georgia,serif'; ctx.fillStyle='rgba(220,200,165,0.8)';
  ctx.fillText('Mouse or keyboard · H for help · M to mute',640,756);
  ctx.textAlign='left';
}

/* ---------------- help overlay ---------------- */
function drawHelp(){
  ctx.fillStyle='rgba(10,7,4,0.72)';
  ctx.fillRect(0,0,W,H);
  panel(190,64,900,672);
  ctx.textAlign='center';
  ctx.font='bold 38px Georgia,serif'; ctx.fillStyle=GOLD;
  ctx.fillText('HOW TO PLAY',640,122);
  ctx.textAlign='left';

  const colL=238, colR=672;
  let y=164;
  ctx.font='bold 18px Georgia,serif'; ctx.fillStyle='#9fc3ff';
  ctx.fillText('THE BATTLE',colL,y); y+=30;
  const battle=[
    'Click a hero: blue tiles are where they can move,',
    'red rings mark foes they can strike after moving.',
    'Move, then Attack, use their Ability, or Wait.',
    'Hover a target to see the damage forecast —',
    'damage, hit chance, crit, and the counterattack.',
    'When every hero has acted, the horde takes its',
    'phase. Defeat every foe to win the chapter;',
    'lose all five heroes and Thornwall falls.',
    '',
    'Abilities cool down over rounds. Watch for the',
    'shaman healing, poison arrows — and sappers:',
    'their powder bombs blast a plus-shaped area,',
    'so never cluster your heroes together.',
  ];
  ctx.font='16px Georgia,serif'; ctx.fillStyle=INK;
  for(const line of battle){ctx.fillText(line,colL,y);y+=24;}

  y=164;
  ctx.font='bold 18px Georgia,serif'; ctx.fillStyle='#9fc3ff';
  ctx.fillText('TERRAIN & CONTROLS',colR,y); y+=30;
  const terrain=[
    'Forest  +2 DEF, +15 avoid, costs 2 to enter',
    'Hill    +1 DEF/ATK, +1 range for shooters',
    'Village +2 DEF, heroes heal 4 HP each round',
    'River, walls and houses cannot be entered.',
    'Foes block movement; allies can be passed.',
    '',
    'Arrows / WASD   move the cursor',
    'Enter           select / confirm',
    'Esc             cancel / undo move',
    'Tab             next ready hero',
    '1–4             action menu shortcuts',
    'Space           end turn',
    'H help · M mute',
  ];
  ctx.font='16px Georgia,serif'; ctx.fillStyle=INK;
  for(const line of terrain){ctx.fillText(line,colR,y);y+=24;}

  drawButton(540,656,200,52,'closehelp','CLOSE',{primary:true,font:18});
}

/* ---------------- victory / defeat ---------------- */
function drawEndScreen(){
  const won=G.screen==='victory';
  const finale=won&&G.chapter===CHAPTERS.length-1;
  ctx.fillStyle=won?'rgba(24,18,6,0.55)':'rgba(10,6,6,0.66)';
  ctx.fillRect(0,0,W,H);
  panel(340,150,600,470);
  ctx.textAlign='center';
  ctx.font='bold 62px Georgia,serif';
  ctx.lineWidth=9; ctx.strokeStyle='rgba(24,14,6,0.9)';
  const headline=finale?'THE BANNER STANDS':won?'VICTORY!':'DEFEAT';
  ctx.strokeText(headline,640,238);
  ctx.fillStyle=won?'#ffd23e':'#ff7a6b';
  ctx.fillText(headline,640,238);
  ctx.font='italic 19px Georgia,serif'; ctx.fillStyle=INK;
  const sub=finale
    ?'Ghorza is broken, the stronghold burns, and Thornwall wakes to a free dawn.'
    :won?CHAPTERS[G.chapter].title+' — the horde is driven back.'
    :'The banner has fallen over '+CHAPTERS[G.chapter].title+'.';
  wrapText(sub,640,276,440,25,'italic 19px Georgia,serif',INK);

  /* surviving heroes stand (or lie) in a row */
  heroes().concat(G.units.filter(u=>u.side==='hero'&&!u.alive))
    .slice(0,5)
    .forEach((u,i)=>{
      const cx=452+i*94;
      ctx.save();
      if(!u.alive)ctx.globalAlpha=0.35;
      drawFigure(u,cx,428,1.12,{still:true,portrait:true});
      ctx.restore();
      ctx.font='bold 12.5px Georgia,serif';
      ctx.fillStyle=u.alive?'#dceaff':'#8a7d68';
      ctx.fillText(u.name.split(' ').pop(),cx,448);
    });

  const s=G.stats;
  ctx.font='17px Georgia,serif'; ctx.fillStyle=INK;
  ctx.fillText('Rounds '+s.rounds+'   ·   Damage dealt '+s.dealt+
    '   ·   Taken '+s.taken,640,492);
  ctx.fillText('Foes slain '+s.kills+'   ·   Healing done '+s.healed+
    '   ·   '+DIFFS[G.difficulty].label,640,520);
  ctx.textAlign='left';

  if(won&&G.chapter<CHAPTERS.length-1)
    drawButton(400,552,220,52,'nextchapter','NEXT CHAPTER →',{primary:true,font:17});
  else
    drawButton(400,552,220,52,'retry',won?'PLAY AGAIN':'TRY AGAIN',{primary:true,font:17});
  drawButton(660,552,220,52,'tomenu','TITLE SCREEN',{font:17});
}
