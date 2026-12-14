'use strict';
/* Thornwall Banner — ui.js: top bar, objective tracker, unit card,
   battle log, turn-order strip, action menu, damage forecast and
   phase banners. Buttons register themselves into `buttons` each
   frame; input.js hit-tests clicks against that list. */

let buttons=[];   // {x,y,w,h,id,label,enabled} rebuilt every frame

const PANEL_BG='rgba(38,28,18,0.94)';
const PANEL_EDGE='#8a6a3c';
const INK='#f0e2c4', INK_DIM='#c9b48a', GOLD='#f3d98b';

function panel(x,y,w,h){
  ctx.fillStyle='rgba(0,0,0,0.4)';
  rr(x+3,y+5,w,h,11); ctx.fill();
  const grad=ctx.createLinearGradient(x,y,x,y+h);
  grad.addColorStop(0,'rgba(52,39,24,0.96)');
  grad.addColorStop(1,'rgba(32,23,14,0.96)');
  ctx.fillStyle=grad;
  rr(x,y,w,h,11); ctx.fill();
  ctx.strokeStyle=PANEL_EDGE; ctx.lineWidth=2;
  rr(x,y,w,h,11); ctx.stroke();
  ctx.strokeStyle='rgba(243,217,139,0.25)'; ctx.lineWidth=1;
  rr(x+4,y+4,w-8,h-8,8); ctx.stroke();
}

function drawButton(x,y,w,h,id,label,opts){
  opts=opts||{};
  const enabled=opts.enabled!==false;
  buttons.push({x,y,w,h,id,label,enabled});
  const hov=G&&G.mouse&&G.mouse.x>=x&&G.mouse.x<=x+w&&G.mouse.y>=y&&G.mouse.y<=y+h;
  const grad=ctx.createLinearGradient(x,y,x,y+h);
  if(!enabled){grad.addColorStop(0,'#4a4034');grad.addColorStop(1,'#38302a');}
  else if(opts.primary){grad.addColorStop(0,hov?'#c94f38':'#a83c2a');grad.addColorStop(1,hov?'#93301f':'#7e2a1c');}
  else{grad.addColorStop(0,hov?'#6d5636':'#57432a');grad.addColorStop(1,hov?'#54401f':'#42331e');}
  ctx.fillStyle=grad;
  rr(x,y,w,h,9); ctx.fill();
  ctx.strokeStyle=enabled?(opts.primary?'#f3d98b':PANEL_EDGE):'#5a4f42';
  ctx.lineWidth=opts.primary?2.2:1.6;
  rr(x,y,w,h,9); ctx.stroke();
  ctx.font='bold '+(opts.font||16)+'px Georgia,serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle=enabled?'#fff6e0':'#9a8d78';
  ctx.fillText(label,x+w/2,y+h/2+1);
  ctx.textAlign='left'; ctx.textBaseline='alphabetic';
}

function wrapText(text,x,y,maxW,lineH,font,color){
  ctx.font=font; ctx.fillStyle=color;
  const words=String(text).split(' ');
  let line='', cy=y;
  for(const word of words){
    const test=line?line+' '+word:word;
    if(ctx.measureText(test).width>maxW&&line){
      ctx.fillText(line,x,cy); cy+=lineH; line=word;
    }else line=test;
  }
  if(line){ctx.fillText(line,x,cy); cy+=lineH;}
  return cy-y;
}

/* ---------------- top bar ---------------- */
function drawTopBar(){
  panel(18,8,1244,66);
  ctx.textBaseline='middle';
  ctx.font='bold 27px Georgia,serif'; ctx.fillStyle=GOLD;
  ctx.fillText('⚔ THORNWALL BANNER',40,42);
  const ch=CHAPTERS[G.chapter];
  ctx.font='italic 17px Georgia,serif'; ctx.fillStyle=INK;
  ctx.fillText(ch.title,392,34);
  ctx.font='15px Georgia,serif'; ctx.fillStyle=INK_DIM;
  const phaseTxt=G.result?(G.result==='victory'?'Victory!':'Defeat')
    :G.phase==='player'?'Your move':'Enemy phase';
  ctx.fillText('Round '+G.round+'  ·  '+phaseTxt+
    '  ·  Heroes '+heroes().length+'/5  ·  Foes '+foes().length,392,58);
  ctx.textBaseline='alphabetic';
  drawButton(1086,20,74,42,'help','? HELP',{font:15});
  drawButton(1170,20,74,42,'mute',G.muted?'🔇 OFF':'🔊 ON',{font:15});
}

/* ---------------- turn order strip ---------------- */
function drawTurnOrder(){
  const x=18,y=706,w=832,h=86;
  panel(x,y,w,h);
  ctx.font='bold 13px Georgia,serif'; ctx.fillStyle=INK_DIM;
  ctx.fillText('TURN ORDER',x+16,y+22);
  ctx.font='12px Georgia,serif';
  ctx.fillText(G.phase==='player'?'heroes act in any order':'foes act fastest first',
               x+16,y+40);
  const order=G.units.filter(u=>u.alive)
    .sort((a,b)=>(b.spd-a.spd)||(a.side==='hero'?-1:1));
  const chipW=62, gap=6;
  let cx=x+118;
  for(const u of order){
    if(cx+chipW>x+w-10)break;
    const isSel=G.sel===u;
    const spent=u.side==='hero'&&u.done&&G.phase==='player';
    ctx.fillStyle=isSel?'rgba(243,217,139,0.30)'
      :u.side==='hero'?'rgba(63,111,181,0.30)':'rgba(168,60,42,0.30)';
    rr(cx,y+10,chipW,h-20,8); ctx.fill();
    ctx.strokeStyle=isSel?'#ffd23e':u.side==='hero'?'#6d9bd8':'#c96a55';
    ctx.lineWidth=isSel?2.4:1.4;
    rr(cx,y+10,chipW,h-20,8); ctx.stroke();
    ctx.save();
    if(spent)ctx.globalAlpha=0.45;
    drawFigure(u,cx+chipW/2,y+h-16,0.62,{still:true,portrait:true});
    ctx.restore();
    const frac=Math.max(0,u.hp/u.maxhp);
    ctx.fillStyle='rgba(0,0,0,0.6)';
    rr(cx+7,y+h-13,chipW-14,5,2); ctx.fill();
    ctx.fillStyle=frac>0.5?'#58c96b':frac>0.28?'#e8b93e':'#e2543e';
    if(frac>0){rr(cx+7,y+h-13,(chipW-14)*frac,5,2);ctx.fill();}
    cx+=chipW+gap;
  }
}

/* ---------------- side panel: objective, unit card, log ---------------- */
function focusUnit(){
  if(G.sel&&G.sel.alive)return G.sel;
  const at=G.hover?unitAt(G.hover.x,G.hover.y):null;
  if(at)return at;
  const cur=G.cursor?unitAt(G.cursor.x,G.cursor.y):null;
  if(cur)return cur;
  return heroes().find(h=>!h.done)||heroes()[0]||null;
}

function statCell(x,y,label,value,color){
  ctx.font='11px Georgia,serif'; ctx.fillStyle=INK_DIM;
  ctx.fillText(label,x,y);
  ctx.font='bold 19px Georgia,serif'; ctx.fillStyle=color||INK;
  ctx.fillText(value,x,y+21);
}

function drawSidePanel(){
  const x=856,y=86,w=400,h=612;
  panel(x,y,w,h);
  const ch=CHAPTERS[G.chapter];

  /* objective tracker */
  ctx.font='bold 13px Georgia,serif'; ctx.fillStyle=INK_DIM;
  ctx.fillText('OBJECTIVE',x+22,y+28);
  ctx.font='bold 17.5px Georgia,serif'; ctx.fillStyle=GOLD;
  wrapText(ch.objective,x+22,y+52,w-44,21,'bold 17.5px Georgia,serif',GOLD);
  const foesLeft=foes().length;
  const pending=G.reinforcements.filter(r=>!r.done).length;
  ctx.font='14.5px Georgia,serif'; ctx.fillStyle=INK;
  ctx.fillText('Foes remaining: '+foesLeft+
    (pending?'   ·   reinforcements coming':'')+
    '   ·   Round '+G.round,x+22,y+96);
  ctx.strokeStyle='rgba(138,106,60,0.55)'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.moveTo(x+20,y+110); ctx.lineTo(x+w-20,y+110); ctx.stroke();

  /* unit card */
  const u=focusUnit();
  if(u){
    const c=CLASSES[u.cls];
    const cy=y+118;
    /* portrait medallion */
    const grad=ctx.createRadialGradient(x+66,cy+52,8,x+66,cy+52,58);
    grad.addColorStop(0,u.side==='hero'?'#4a648c':'#7e3a2a');
    grad.addColorStop(1,'rgba(20,14,8,0.9)');
    ctx.fillStyle=grad;
    ctx.beginPath(); ctx.arc(x+66,cy+52,54,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=u.side==='hero'?'#6d9bd8':'#c96a55'; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.arc(x+66,cy+52,54,0,Math.PI*2); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(x+66,cy+52,52,0,Math.PI*2); ctx.clip();
    drawFigure(u,x+66,cy+104,1.5,{still:true,portrait:true});
    ctx.restore();
    ctx.font='bold 24px Georgia,serif'; ctx.fillStyle='#fff6e0';
    ctx.fillText(u.name,x+136,cy+34);
    ctx.font='italic 16px Georgia,serif';
    ctx.fillStyle=u.side==='hero'?'#9fc3ff':'#ff9a7a';
    ctx.fillText(c.label+(u.side==='hero'?' · hero':' · foe'),x+136,cy+58);
    /* HP bar with numbers */
    const bw=224;
    ctx.fillStyle='rgba(0,0,0,0.65)';
    rr(x+136,cy+68,bw,17,5); ctx.fill();
    const frac=Math.max(0,u.hp/u.maxhp);
    ctx.fillStyle=frac>0.5?'#58c96b':frac>0.28?'#e8b93e':'#e2543e';
    if(frac>0){rr(x+137,cy+69,(bw-2)*frac,15,5);ctx.fill();}
    ctx.font='bold 13px Georgia,serif'; ctx.fillStyle='#fff';
    ctx.textAlign='center';
    ctx.fillText('HP '+u.hp+' / '+u.maxhp,x+136+bw/2,cy+81);
    ctx.textAlign='left';
    if(u.stun>0||u.poison>0){
      ctx.font='bold 14px Georgia,serif';
      ctx.fillStyle=u.stun>0?'#ffe27a':'#b7e07a';
      ctx.fillText(u.stun>0?'✦ STUNNED':'☠ POISONED',x+136,cy+104);
    }
    /* stat grid */
    const sy=cy+122;
    statCell(x+26,sy,'ATK',u.atk);
    statCell(x+92,sy,'DEF',u.def);
    statCell(x+158,sy,'MOVE',u.mov);
    statCell(x+232,sy,'RANGE',u.rmin===u.rmax?u.rmin:u.rmin+'-'+u.rmax);
    statCell(x+312,sy,'CRIT',u.crit+'%');
    /* ability box */
    const ay=sy+36;
    ctx.fillStyle=u.cd>0?'rgba(0,0,0,0.32)':'rgba(107,63,160,0.30)';
    rr(x+22,ay,w-44,80,9); ctx.fill();
    ctx.strokeStyle=u.cd>0?'rgba(140,125,100,0.6)':'#b48ae0'; ctx.lineWidth=1.8;
    rr(x+22,ay,w-44,80,9); ctx.stroke();
    ctx.font='bold 17px Georgia,serif';
    ctx.fillStyle=u.cd>0?'#b8a67f':'#e6ccff';
    ctx.fillText('✦ '+c.ability.name+
      (u.cd>0?'   (ready in '+u.cd+')':'   READY'),x+38,ay+27);
    wrapText(c.ability.desc,x+38,ay+50,w-76,19,'15px Georgia,serif',INK);
    /* terrain under the unit */
    const terr=terrAt(u.x,u.y);
    ctx.font='bold 14.5px Georgia,serif'; ctx.fillStyle=INK_DIM;
    ctx.fillText('Terrain: '+terr.name,x+24,ay+102);
    wrapText(terr.desc,x+24,ay+122,w-48,18,'14px Georgia,serif',INK_DIM);
  }

  /* battle log */
  const ly=y+h-176;
  ctx.strokeStyle='rgba(138,106,60,0.55)'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.moveTo(x+20,ly-14); ctx.lineTo(x+w-20,ly-14); ctx.stroke();
  ctx.font='bold 13px Georgia,serif'; ctx.fillStyle=INK_DIM;
  ctx.fillText('BATTLE LOG',x+22,ly+4);
  ctx.font='14px Georgia,serif';
  const lines=G.log.slice(-5);
  lines.forEach((line,i)=>{
    ctx.fillStyle=i===lines.length-1?'#fff6e0':'rgba(220,200,165,0.75)';
    ctx.fillText(line.length>52?line.slice(0,51)+'…':line,x+22,ly+28+i*21);
  });

  /* end turn */
  const canEnd=G.phase==='player'&&!G.busy&&!G.result&&G.screen==='battle';
  drawButton(x+22,y+h-56,w-44,44,'endturn','END TURN  ⏎',
             {primary:canEnd,enabled:canEnd,font:19});
}

/* ---------------- action menu ---------------- */
function drawActionMenu(){
  if(G.mode!=='menu'||!G.menu||!G.sel)return;
  const u=G.sel;
  const w=252,itemH=46;
  const h=G.menu.items.length*itemH+22;
  let x=u.px+44, y=u.py-h/2;
  if(x+w>BX+COLS*TILE-6)x=u.px-w-44;
  y=clamp(y,BY+8,BY+ROWS*TILE-h-8);
  panel(x,y,w,h);
  ctx.font='bold 14px Georgia,serif'; ctx.fillStyle=GOLD;
  ctx.fillText(u.name.toUpperCase(),x+16,y+21);
  G.menu.items.forEach((item,i)=>{
    drawButton(x+12,y+30+i*itemH,w-24,itemH-7,'menu:'+item.id,item.label,
               {enabled:item.enabled,font:16.5,
                primary:i===0&&item.enabled});
  });
}

/* ---------------- damage forecast ---------------- */
function drawForecast(){
  const f=G.forecast;
  if(!f)return;
  const w=330,h=f.counter?158:128;
  let x=tileX(f.def.x)+TILE+14, y=tileY(f.def.y)-30;
  if(x+w>BX+COLS*TILE-4)x=tileX(f.def.x)-w-14;
  y=clamp(y,BY+8,BY+ROWS*TILE-h-8);
  panel(x,y,w,h);
  ctx.font='bold 16px Georgia,serif'; ctx.fillStyle='#fff6e0';
  ctx.fillText(f.att.name+'  →  '+f.def.name,x+16,y+27);
  ctx.font='13px Georgia,serif'; ctx.fillStyle=INK_DIM;
  ctx.fillText(CLASSES[f.att.cls].label+' strikes '+CLASSES[f.def.cls].label+
    ' on '+terrAt(f.def.x,f.def.y).name.toLowerCase(),x+16,y+47);
  const rows=[
    ['DAMAGE',f.dmg+(f.kills?'  — LETHAL!':''),f.kills?'#ffd23e':'#fff6e0'],
    ['HIT',f.hit+'%',f.hit>=85?'#7ee787':f.hit>=65?'#e8b93e':'#ff9a7a'],
    ['CRIT',f.crit+'%','#ffd23e'],
  ];
  rows.forEach((row,i)=>{
    const ry=y+74+i*24;
    ctx.font='bold 13px Georgia,serif'; ctx.fillStyle=INK_DIM;
    ctx.fillText(row[0],x+16,ry);
    ctx.font='bold 18px Georgia,serif'; ctx.fillStyle=row[2];
    ctx.textAlign='right'; ctx.fillText(row[1],x+w-18,ry); ctx.textAlign='left';
  });
  if(f.counter){
    ctx.strokeStyle='rgba(226,84,62,0.6)'; ctx.lineWidth=1.3;
    ctx.beginPath(); ctx.moveTo(x+14,y+h-34); ctx.lineTo(x+w-14,y+h-34); ctx.stroke();
    ctx.font='bold 14.5px Georgia,serif'; ctx.fillStyle='#ff9a7a';
    ctx.fillText('Counter: '+f.counter.dmg+' dmg · '+f.counter.hit+'% hit'+
      (f.counter.kills?' — would kill you!':''),x+16,y+h-12);
  }
}

/* ---------------- phase banner ---------------- */
function drawBanner(){
  if(!G.banner)return;
  const b=G.banner;
  const inT=clamp(b.t/0.22,0,1), outT=clamp((b.dur-b.t)/0.35,0,1);
  const alpha=Math.min(inT,outT);
  const scale=0.86+0.14*(1-Math.pow(1-inT,3));
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.translate(640,360); ctx.scale(scale,scale);
  ctx.font='bold 64px Georgia,serif'; ctx.textAlign='center';
  ctx.lineWidth=9; ctx.strokeStyle='rgba(24,14,6,0.88)';
  ctx.strokeText(b.text,0,0);
  ctx.fillStyle=b.color;
  ctx.fillText(b.text,0,0);
  ctx.strokeStyle='rgba(243,217,139,0.85)'; ctx.lineWidth=2.4;
  const tw=ctx.measureText(b.text).width;
  ctx.beginPath();
  ctx.moveTo(-tw/2-70,26); ctx.lineTo(-tw/2-14,26);
  ctx.moveTo(tw/2+14,26); ctx.lineTo(tw/2+70,26);
  ctx.stroke();
  ctx.restore();
  ctx.textAlign='left';
}
