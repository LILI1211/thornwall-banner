'use strict';
/* Thornwall Banner — render-units.js: every unit is a drawn humanoid
   figure — head, torso, arms, legs, class weapon and silhouette —
   never a dot. Also owns the board render: terrain, movement and
   target highlights, blast previews, cursor, projectiles, particles
   and floating combat text. Chapter IV is fought at night. */

/* ---------- small drawing helpers ---------- */
function ellipse(x,y,rx,ry,fill){
  ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle=fill; ctx.fill();
}
function limb(x1,y1,x2,y2,w,color){
  ctx.strokeStyle=color; ctx.lineWidth=w; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
}
function shade(hex,amt){           // amt -1..1: darken/lighten a #rrggbb
  const n=parseInt(hex.slice(1),16);
  let r=(n>>16)&255,g=(n>>8)&255,b=n&255;
  if(amt<0){r*=1+amt;g*=1+amt;b*=1+amt;}
  else{r+=(255-r)*amt;g+=(255-g)*amt;b+=(255-b)*amt;}
  return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')';
}

/* ---------- the figure painter ----------
   cx,cy is the ground point under the feet; s scales a ~62px figure.
   opts.still freezes walk/bob (portraits); opts.portrait drops the
   shadow. Facing comes from u.face (1 right, -1 left). */
function drawFigure(u,cx,cy,s,opts){
  opts=opts||{};
  const c=CLASSES[u.cls], foe=u.side==='foe';
  const big=(u.cls==='brute'||u.cls==='warchief')?1.22:1;
  const h=62*s*big;                          // total figure height
  const bob=opts.still?0:Math.sin(G.time*2.4+(u.id?u.id.charCodeAt(0):0))*1.1*s;
  const lunge=(u.lunge||0)*9*s*(u.lungeDir||1);
  const x=cx+lunge, feet=cy+bob*0.3;
  const hipY=feet-h*0.42, shY=feet-h*0.72, headY=feet-h*0.88;
  const headR=h*0.145, torsoW=h*0.30*(u.cls==='brute'?1.35:1);
  const face=u.face||1;
  const swing=opts.still?0:Math.sin(u.walk||0)*h*0.13;
  const cloth=c.color, clothD=shade(c.color,-0.32), trim=c.trim;

  if(!opts.portrait)ellipse(cx,cy+2,h*0.30,h*0.085,'rgba(0,0,0,0.34)');

  /* cape behind the body for the warchief and knight */
  if(u.cls==='warchief'||u.cls==='knight'){
    ctx.fillStyle=u.cls==='warchief'?'#5e1a1a':'#274a75';
    ctx.beginPath();
    ctx.moveTo(x-torsoW*0.42,shY+2);
    ctx.quadraticCurveTo(x-face*h*0.30,feet-h*0.34,x-face*h*0.24,feet-2);
    ctx.lineTo(x+torsoW*0.30,feet-4);
    ctx.quadraticCurveTo(x+torsoW*0.40,feet-h*0.4,x+torsoW*0.42,shY+2);
    ctx.closePath(); ctx.fill();
  }

  /* legs: two strides, boots darker than cloth */
  limb(x-h*0.07,hipY,x-h*0.09+swing,feet,h*0.105,shade(c.color,-0.42));
  limb(x+h*0.07,hipY,x+h*0.09-swing,feet,h*0.105,shade(c.color,-0.30));
  ellipse(x-h*0.09+swing+face*2,feet,h*0.075,h*0.035,'#2e2118');
  ellipse(x+h*0.09-swing+face*2,feet,h*0.075,h*0.035,'#2e2118');

  /* torso: tapered tunic/armour with belt and chest trim */
  ctx.fillStyle=cloth;
  ctx.beginPath();
  ctx.moveTo(x-torsoW*0.5,shY);
  ctx.lineTo(x+torsoW*0.5,shY);
  ctx.lineTo(x+torsoW*0.38,hipY+h*0.05);
  ctx.lineTo(x-torsoW*0.38,hipY+h*0.05);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle=clothD;
  ctx.fillRect(x-torsoW*0.40,hipY-h*0.045,torsoW*0.80,h*0.07);   // belt
  ctx.fillStyle=trim;
  ctx.fillRect(x-h*0.035,hipY-h*0.045,h*0.07,h*0.07);            // buckle
  ctx.strokeStyle=trim; ctx.lineWidth=Math.max(1.4,h*0.028);
  ctx.beginPath();                                               // chest V
  ctx.moveTo(x-torsoW*0.34,shY+h*0.02);
  ctx.lineTo(x,shY+h*0.17);
  ctx.lineTo(x+torsoW*0.34,shY+h*0.02);
  ctx.stroke();
  if(u.cls==='knight'||u.cls==='warchief'){                      // breastplate sheen
    ctx.fillStyle='rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(x-torsoW*0.16,shY+h*0.14,torsoW*0.17,h*0.10,-0.4,0,Math.PI*2);
    ctx.fill();
  }
  if(u.cls==='sapper'){                                          // bomb backpack
    ctx.fillStyle='#6b4a26';
    rr(x-face*torsoW*0.62-torsoW*0.20,shY+h*0.03,torsoW*0.42,h*0.30,h*0.05); ctx.fill();
    for(const[dx,dy]of[[-0.08,0.10],[0.10,0.06],[0.0,0.22]]){
      ellipse(x-face*torsoW*0.62+dx*h,shY+dy*h,h*0.075,h*0.075,'#2b2b30');
      ctx.strokeStyle='#c9a35c'; ctx.lineWidth=Math.max(1,h*0.02);
      ctx.beginPath();
      ctx.moveTo(x-face*torsoW*0.62+dx*h,shY+dy*h-h*0.07);
      ctx.quadraticCurveTo(x-face*torsoW*0.62+dx*h+3,shY+dy*h-h*0.13,
                           x-face*torsoW*0.62+dx*h+6,shY+dy*h-h*0.11);
      ctx.stroke();
    }
  }

  /* rear arm (behind torso line, opposite the weapon side) */
  const armSwing=opts.still?0:Math.sin(u.walk||0)*h*0.07;
  limb(x-face*torsoW*0.46,shY+h*0.04,
       x-face*torsoW*0.62,hipY-h*0.02+armSwing,h*0.095,clothD);
  ellipse(x-face*torsoW*0.62,hipY+armSwing,h*0.05,h*0.05,c.skin);

  /* head: skin, ears for goblins, hair/helm/hood per class, face */
  if(foe){                                                       // long goblin ears
    ctx.fillStyle=c.skin;
    for(const dir of[-1,1]){
      ctx.beginPath();
      ctx.moveTo(x+dir*headR*0.8,headY-headR*0.2);
      ctx.lineTo(x+dir*headR*1.9,headY-headR*0.75);
      ctx.lineTo(x+dir*headR*0.85,headY+headR*0.35);
      ctx.closePath(); ctx.fill();
    }
  }
  ellipse(x,headY,headR,headR*1.08,c.skin);
  // eyes look toward facing; brows give the goblins their menace
  ctx.fillStyle='#1c1410';
  ellipse(x+face*headR*0.34,headY-headR*0.05,headR*0.11,headR*0.15,'#1c1410');
  ellipse(x+face*headR*0.72,headY-headR*0.05,headR*0.09,headR*0.13,'#1c1410');
  if(foe){                                                       // fangs
    ctx.fillStyle='#f4ecd8';
    for(const dx of[0.18,0.52]){
      ctx.beginPath();
      ctx.moveTo(x+face*headR*dx,headY+headR*0.52);
      ctx.lineTo(x+face*headR*(dx+0.14),headY+headR*0.52);
      ctx.lineTo(x+face*headR*(dx+0.07),headY+headR*0.82);
      ctx.closePath(); ctx.fill();
    }
  }
  drawHeadgear(u,x,headY,headR,h,c,face);

  /* weapon arm + weapon, raised when lunging */
  const raise=(u.lunge||0)*h*0.16;
  const handX=x+face*torsoW*0.66, handY=hipY-h*0.10-raise;
  limb(x+face*torsoW*0.46,shY+h*0.04,handX,handY,h*0.095,cloth);
  ellipse(handX,handY,h*0.052,h*0.052,c.skin);
  drawWeapon(u,handX,handY,h,face,raise);

  /* shield on the rear arm for knight and warchief */
  if(u.cls==='knight'||u.cls==='warchief'){
    const sx=x-face*torsoW*0.66, sy=hipY-h*0.16;
    ctx.fillStyle=u.cls==='knight'?'#7d8ea3':'#5e3a2a';
    ctx.beginPath();
    ctx.moveTo(sx-h*0.13,sy-h*0.16);
    ctx.lineTo(sx+h*0.13,sy-h*0.16);
    ctx.lineTo(sx+h*0.11,sy+h*0.08);
    ctx.quadraticCurveTo(sx,sy+h*0.24,sx-h*0.11,sy+h*0.08);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=trim; ctx.lineWidth=Math.max(1.4,h*0.03); ctx.stroke();
    ellipse(sx,sy-h*0.02,h*0.045,h*0.045,trim);
  }

  /* hit flash: white silhouette wash */
  if(u.flash>0){
    ctx.globalAlpha=Math.min(0.75,u.flash*0.75);
    ctx.fillStyle='#ffffff';
    ctx.beginPath();
    ctx.ellipse(x,feet-h*0.48,torsoW*0.72,h*0.52,0,0,Math.PI*2);
    ctx.fill();
    ctx.globalAlpha=1;
  }
}

function drawHeadgear(u,x,headY,headR,h,c,face){
  switch(u.cls){
    case 'knight':{                                  // steel helm + plume
      ctx.fillStyle='#93a5ba';
      ctx.beginPath(); ctx.arc(x,headY-headR*0.12,headR*1.06,Math.PI,0); ctx.fill();
      ctx.fillRect(x-headR*1.06,headY-headR*0.16,headR*2.12,headR*0.22);
      ctx.fillStyle='#b03a2e';
      ctx.beginPath();
      ctx.moveTo(x-headR*0.2,headY-headR*1.15);
      ctx.quadraticCurveTo(x-face*headR*1.3,headY-headR*1.5,x-face*headR*1.5,headY-headR*0.4);
      ctx.quadraticCurveTo(x-face*headR*0.7,headY-headR*0.85,x+headR*0.25,headY-headR*1.05);
      ctx.closePath(); ctx.fill();
      break;}
    case 'warchief':{                                // horned war helm
      ctx.fillStyle='#4a4a52';
      ctx.beginPath(); ctx.arc(x,headY-headR*0.1,headR*1.1,Math.PI,0); ctx.fill();
      ctx.strokeStyle='#e8dcc0'; ctx.lineWidth=headR*0.34; ctx.lineCap='round';
      for(const dir of[-1,1]){
        ctx.beginPath();
        ctx.moveTo(x+dir*headR*0.95,headY-headR*0.55);
        ctx.quadraticCurveTo(x+dir*headR*1.8,headY-headR*1.15,x+dir*headR*1.65,headY-headR*1.9);
        ctx.stroke();
      }
      ctx.fillStyle='#d9b64a';
      ctx.fillRect(x-headR*1.1,headY-headR*0.18,headR*2.2,headR*0.24);
      break;}
    case 'archer': case 'rogue': case 'gobarcher':{  // hood
      ctx.fillStyle=shade(c.color,-0.12);
      ctx.beginPath();
      ctx.arc(x-face*headR*0.12,headY-headR*0.08,headR*1.22,Math.PI*0.95,Math.PI*2.05);
      ctx.quadraticCurveTo(x+face*headR*1.05,headY+headR*0.5,x+face*headR*0.55,headY+headR*0.62);
      ctx.lineTo(x-headR*0.7,headY+headR*0.62);
      ctx.quadraticCurveTo(x-headR*1.15,headY+headR*0.3,x-headR*1.18,headY-headR*0.1);
      ctx.closePath(); ctx.fill();
      break;}
    case 'mage':{                                    // pointed hat, bent tip
      ctx.fillStyle='#55307e';
      ellipse(x,headY-headR*0.55,headR*1.55,headR*0.34,'#55307e');
      ctx.beginPath();
      ctx.moveTo(x-headR*0.95,headY-headR*0.6);
      ctx.quadraticCurveTo(x-headR*0.3,headY-headR*2.3,x+face*headR*0.85,headY-headR*2.55);
      ctx.quadraticCurveTo(x+headR*0.55,headY-headR*1.5,x+headR*0.95,headY-headR*0.6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle=c.trim;
      ctx.fillRect(x-headR*0.92,headY-headR*0.82,headR*1.84,headR*0.26);
      break;}
    case 'cleric':{                                  // circlet + hair bun
      ctx.fillStyle=c.hair;
      ctx.beginPath(); ctx.arc(x,headY-headR*0.28,headR*1.02,Math.PI,0); ctx.fill();
      ellipse(x-face*headR*0.75,headY-headR*0.95,headR*0.42,headR*0.42,c.hair);
      ctx.strokeStyle='#d9b64a'; ctx.lineWidth=headR*0.2;
      ctx.beginPath(); ctx.arc(x,headY-headR*0.3,headR*1.0,Math.PI*1.08,Math.PI*1.92); ctx.stroke();
      ellipse(x+face*headR*0.55,headY-headR*0.78,headR*0.16,headR*0.16,'#7ee7d8');
      break;}
    case 'shaman':{                                  // feather headdress
      for(let i=-2;i<=2;i++){
        ctx.strokeStyle=['#b03a2e','#e08a3c','#d9b64a','#3e7d46','#6b3fa0'][i+2];
        ctx.lineWidth=headR*0.3; ctx.lineCap='round';
        ctx.beginPath();
        ctx.moveTo(x+i*headR*0.34,headY-headR*0.75);
        ctx.quadraticCurveTo(x+i*headR*0.62,headY-headR*1.7,x+i*headR*0.78,headY-headR*2.15);
        ctx.stroke();
      }
      ctx.fillStyle='#7a2e4d';
      ctx.fillRect(x-headR*1.02,headY-headR*0.72,headR*2.04,headR*0.34);
      break;}
    case 'sapper':{                                  // goggles pushed up
      ctx.fillStyle=c.hair;
      ctx.beginPath(); ctx.arc(x,headY-headR*0.3,headR*1.0,Math.PI,0); ctx.fill();
      ctx.strokeStyle='#3a2a12'; ctx.lineWidth=headR*0.22;
      ctx.beginPath(); ctx.moveTo(x-headR*1.05,headY-headR*0.62);
      ctx.lineTo(x+headR*1.05,headY-headR*0.62); ctx.stroke();
      for(const dx of[-0.42,0.42]){
        ellipse(x+dx*headR,headY-headR*0.62,headR*0.34,headR*0.34,'#8a5a1e');
        ellipse(x+dx*headR,headY-headR*0.62,headR*0.22,headR*0.22,'#bfe3ea');
      }
      break;}
    default:{                                        // hair cap / mohawk
      ctx.fillStyle=c.hair;
      ctx.beginPath(); ctx.arc(x,headY-headR*0.24,headR*1.03,Math.PI,0); ctx.fill();
      if(u.cls==='goblin'||u.cls==='brute'){
        ctx.beginPath();
        ctx.moveTo(x-headR*0.22,headY-headR*1.05);
        ctx.lineTo(x,headY-headR*1.75);
        ctx.lineTo(x+headR*0.22,headY-headR*1.05);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

function drawWeapon(u,hx,hy,h,face,raise){
  const steel='#cfd8e3', wood='#7a5230';
  switch(u.cls){
    case 'knight': case 'rogue': case 'goblin':{     // blade, angled by lunge
      const len=h*(u.cls==='rogue'?0.34:0.46);
      const ang=face>0?-0.7-raise*0.02:Math.PI+0.7+raise*0.02;
      const tx=hx+Math.cos(ang)*len, ty=hy+Math.sin(ang)*len;
      limb(hx,hy,tx,ty,h*0.055,steel);
      limb(hx-Math.cos(ang)*h*0.09,hy-Math.sin(ang)*h*0.09,hx,hy,h*0.07,wood);
      ctx.strokeStyle='#d9b64a'; ctx.lineWidth=h*0.035;
      ctx.beginPath();
      ctx.moveTo(hx-Math.sin(ang)*h*0.07,hy+Math.cos(ang)*h*0.07);
      ctx.lineTo(hx+Math.sin(ang)*h*0.07,hy-Math.cos(ang)*h*0.07);
      ctx.stroke();
      break;}
    case 'warchief':{                                // great axe
      const tx=hx+face*h*0.16, ty=hy-h*0.52;
      limb(hx,hy+h*0.16,tx,ty,h*0.06,wood);
      ctx.fillStyle=steel;
      ctx.beginPath();
      ctx.moveTo(tx,ty-h*0.05);
      ctx.quadraticCurveTo(tx+face*h*0.30,ty+h*0.10,tx+face*h*0.24,ty+h*0.34);
      ctx.quadraticCurveTo(tx+face*h*0.05,ty+h*0.20,tx,ty+h*0.30);
      ctx.closePath(); ctx.fill();
      break;}
    case 'brute':{                                   // spiked club
      const tx=hx+face*h*0.20, ty=hy-h*0.40;
      limb(hx,hy,tx,ty,h*0.11,wood);
      ellipse(tx,ty,h*0.13,h*0.16,'#5c4033');
      ctx.fillStyle=steel;
      for(const[dx,dy]of[[-0.08,-0.1],[0.09,-0.06],[0,0.08]]){
        ctx.beginPath();
        ctx.moveTo(tx+dx*h-3,ty+dy*h);
        ctx.lineTo(tx+dx*h+3,ty+dy*h);
        ctx.lineTo(tx+dx*h,ty+dy*h-h*0.11);
        ctx.closePath(); ctx.fill();
      }
      break;}
    case 'archer': case 'gobarcher':{                // bow + nocked arrow
      const bx=hx+face*h*0.10;
      ctx.strokeStyle=wood; ctx.lineWidth=h*0.045; ctx.lineCap='round';
      ctx.beginPath();
      ctx.arc(bx-face*h*0.16,hy,h*0.34,face>0?-1.15:Math.PI-1.15,face>0?1.15:Math.PI+1.15,face<0);
      ctx.stroke();
      const topY=hy-h*0.30, botY=hy+h*0.30;
      ctx.strokeStyle='rgba(240,235,220,0.85)'; ctx.lineWidth=1.4;
      ctx.beginPath();
      ctx.moveTo(bx+face*h*0.055,topY); ctx.lineTo(hx-face*h*0.06,hy);
      ctx.lineTo(bx+face*h*0.055,botY); ctx.stroke();
      limb(hx-face*h*0.06,hy,hx+face*h*0.34,hy,h*0.03,'#c9a35c');
      ctx.fillStyle=steel;
      ctx.beginPath();
      ctx.moveTo(hx+face*h*0.34,hy-h*0.045);
      ctx.lineTo(hx+face*h*0.44,hy);
      ctx.lineTo(hx+face*h*0.34,hy+h*0.045);
      ctx.closePath(); ctx.fill();
      break;}
    case 'mage': case 'shaman':{                     // staff with glowing head
      const tx=hx+face*h*0.06, ty=hy-h*0.58;
      limb(hx,hy+h*0.30,tx,ty,h*0.05,wood);
      const glow=u.cls==='mage'?'#ff9a3c':'#b48ae0';
      const pulse=0.75+Math.sin(G.time*5)*0.25;
      ellipse(tx,ty,h*0.11*pulse+3,h*0.11*pulse+3,'rgba(255,180,80,0.30)');
      ellipse(tx,ty,h*0.075,h*0.075,glow);
      ellipse(tx-h*0.02,ty-h*0.02,h*0.03,h*0.03,'#fff3d6');
      if(u.cls==='shaman'){                          // dangling charms
        ctx.strokeStyle='#d9b64a'; ctx.lineWidth=1.6;
        for(const dx of[-0.09,0.09]){
          ctx.beginPath(); ctx.moveTo(tx+dx*h,ty+h*0.05);
          ctx.lineTo(tx+dx*h,ty+h*0.20); ctx.stroke();
          ellipse(tx+dx*h,ty+h*0.23,h*0.035,h*0.045,'#e8dcc0');
        }
      }
      break;}
    case 'cleric':{                                  // mace + sun emblem
      const tx=hx+face*h*0.14, ty=hy-h*0.34;
      limb(hx,hy+h*0.08,tx,ty,h*0.05,wood);
      ellipse(tx,ty,h*0.10,h*0.10,'#c9a227');
      ctx.strokeStyle='#e8c95a'; ctx.lineWidth=h*0.035;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+G.time*0.4;
        ctx.beginPath();
        ctx.moveTo(tx+Math.cos(a)*h*0.11,ty+Math.sin(a)*h*0.11);
        ctx.lineTo(tx+Math.cos(a)*h*0.17,ty+Math.sin(a)*h*0.17);
        ctx.stroke();
      }
      break;}
    case 'sapper':{                                  // lit bomb in hand
      const bx=hx+face*h*0.05, by=hy-h*0.10;
      ellipse(bx,by,h*0.13,h*0.13,'#2b2b30');
      ellipse(bx-h*0.04,by-h*0.045,h*0.045,h*0.045,'rgba(255,255,255,0.35)');
      ctx.strokeStyle='#c9a35c'; ctx.lineWidth=h*0.03;
      ctx.beginPath();
      ctx.moveTo(bx,by-h*0.12);
      ctx.quadraticCurveTo(bx+face*h*0.10,by-h*0.24,bx+face*h*0.16,by-h*0.18);
      ctx.stroke();
      const spark=2.4+Math.sin(G.time*22)*1.3;
      ellipse(bx+face*h*0.16,by-h*0.18,spark,spark,'#ffd23e');
      break;}
  }
}

/* ---------- one unit on the board ---------- */
function drawUnit(u,scale){
  const s=scale||1;
  if(!u.alive){
    if(u.deathT>1.7)return;
    ctx.save();
    ctx.globalAlpha=Math.max(0,1-u.deathT/1.7);
    ctx.translate(u.px,u.py+16);
    ctx.rotate((u.face||1)*Math.min(1,u.deathT*2.4)*1.35);
    drawFigure(u,0,0,s,{still:true,portrait:true});
    ctx.restore();
    return;
  }
  const feetY=u.py+21;
  /* ground ring: gold pulse for the selected hero, soft white for a
     hero who can still act, red under foes in the player's phase */
  if(G.sel===u){
    const pulse=0.65+Math.sin(G.time*6)*0.35;
    ctx.strokeStyle='rgba(255,210,62,'+(0.55+0.4*pulse)+')';
    ctx.lineWidth=3.4;
    ctx.beginPath(); ctx.ellipse(u.px,feetY+3,27,10,0,0,Math.PI*2); ctx.stroke();
  }else if(u.side==='hero'&&G.phase==='player'&&!u.done&&!G.result){
    ctx.strokeStyle='rgba(159,195,255,0.75)'; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.ellipse(u.px,feetY+3,24,9,0,0,Math.PI*2); ctx.stroke();
  }else if(u.side==='foe'){
    ctx.strokeStyle='rgba(226,84,62,0.45)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(u.px,feetY+3,24,9,0,0,Math.PI*2); ctx.stroke();
  }
  ctx.save();
  if(u.side==='hero'&&u.done&&G.phase==='player')ctx.globalAlpha=0.55;
  drawFigure(u,u.px,feetY,s,{});
  ctx.restore();

  /* name + HP bar above the head */
  const barW=46, barX=u.px-barW/2, barY=u.py-52;
  ctx.font='bold 11px Georgia,serif'; ctx.textAlign='center';
  ctx.fillStyle='rgba(0,0,0,0.55)';
  const label=u.side==='hero'?u.name:CLASSES[u.cls].label;
  const tw=ctx.measureText(label).width;
  rr(u.px-tw/2-5,barY-13,tw+10,14,4); ctx.fill();
  ctx.fillStyle=u.side==='hero'?'#dceaff':'#ffd9c9';
  ctx.fillText(label,u.px,barY-2);
  ctx.fillStyle='rgba(10,8,6,0.78)';
  rr(barX-1,barY+1,barW+2,8,3); ctx.fill();
  const frac=Math.max(0,u.hp/u.maxhp);
  ctx.fillStyle=frac>0.5?'#58c96b':frac>0.28?'#e8b93e':'#e2543e';
  if(frac>0){rr(barX,barY+2,barW*frac,6,3);ctx.fill();}
  ctx.font='bold 9.5px Georgia,serif'; ctx.fillStyle='#fff';
  ctx.fillText(u.hp+'/'+u.maxhp,u.px,barY+8.5);

  /* status pips: stun stars, poison drop, ability cooldown */
  let ix=u.px+barW/2+9;
  ctx.font='bold 12px Georgia,serif'; ctx.textAlign='left';
  if(u.stun>0){ctx.fillStyle='#ffe27a';ctx.fillText('✦',ix,barY+8);ix+=13;}
  if(u.poison>0){ctx.fillStyle='#b7e07a';ctx.fillText('☠',ix,barY+8);ix+=13;}
  if(u.cd>0&&u.side==='hero'){ctx.fillStyle='#9fc3ff';ctx.fillText('◷'+u.cd,ix,barY+8);}
  ctx.textAlign='left';
}

/* ---------- board ---------- */
function tileFill(x,y,color){
  ctx.fillStyle=color;
  ctx.fillRect(tileX(x)+1.5,tileY(y)+1.5,TILE-3,TILE-3);
}
function blastTiles(cx,cy){
  return[[cx,cy],[cx+1,cy],[cx-1,cy],[cx,cy+1],[cx,cy-1]]
    .filter(([x,y])=>inB(x,y));
}

function drawBoard(){
  /* board frame + drop shadow */
  ctx.fillStyle='rgba(0,0,0,0.45)';
  rr(BX-8,BY-4,COLS*TILE+16,ROWS*TILE+18,10); ctx.fill();
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)drawTile(x,y,G.map[y][x]);
  /* subtle grid */
  ctx.strokeStyle='rgba(20,14,8,0.20)'; ctx.lineWidth=1;
  ctx.beginPath();
  for(let x=0;x<=COLS;x++){ctx.moveTo(BX+x*TILE,BY);ctx.lineTo(BX+x*TILE,BY+ROWS*TILE);}
  for(let y=0;y<=ROWS;y++){ctx.moveTo(BX,BY+y*TILE);ctx.lineTo(BX+COLS*TILE,BY+y*TILE);}
  ctx.stroke();

  const sel=G.sel;
  /* movement range + path preview + foes reachable after moving */
  if(G.mode==='selected'&&sel&&G.moveTiles){
    for(const t of G.moveTiles.tiles.values())
      tileFill(t.x,t.y,'rgba(84,150,255,0.34)');
    for(const f of foes()){
      let reachable=false;
      for(const t of G.moveTiles.tiles.values()){
        const d=Math.abs(f.x-t.x)+Math.abs(f.y-t.y);
        const rb=(sel.rmax>1&&G.map[t.y][t.x]==='H')?1:0;
        if(d>=sel.rmin&&d<=sel.rmax+rb){reachable=true;break;}
      }
      if(reachable){
        ctx.strokeStyle='rgba(255,90,70,0.95)'; ctx.lineWidth=3;
        ctx.beginPath();
        ctx.ellipse(tileX(f.x)+TILE/2,tileY(f.y)+TILE-9,26,10,0,0,Math.PI*2);
        ctx.stroke();
      }
    }
    const hov=G.hover||G.cursor;
    if(hov&&G.moveTiles.tiles.has(key(hov.x,hov.y))){
      const path=pathTo(G.moveTiles,sel,hov.x,hov.y);
      ctx.fillStyle='rgba(255,240,190,0.95)';
      for(const p of path){
        ctx.beginPath();
        ctx.arc(tileX(p.x)+TILE/2,tileY(p.y)+TILE/2,5.5,0,Math.PI*2);
        ctx.fill();
      }
      tileFill(hov.x,hov.y,'rgba(255,230,150,0.30)');
    }
  }

  /* attack / ability targeting */
  if((G.mode==='targetAttack'||G.mode==='targetAbility')&&sel){
    const targets=G.mode==='targetAttack'?attackTargets(sel):abilityTargets(sel);
    const hov=G.hover||G.cursor;
    for(const t of targets){
      if(t.tile){
        tileFill(t.x,t.y,'rgba(255,140,50,0.30)');
        ctx.strokeStyle='rgba(255,170,70,0.8)'; ctx.lineWidth=2;
        ctx.strokeRect(tileX(t.x)+3,tileY(t.y)+3,TILE-6,TILE-6);
      }else{
        const ally=t.side===sel.side;
        tileFill(t.x,t.y,ally?'rgba(110,230,140,0.34)':'rgba(255,70,50,0.36)');
        ctx.strokeStyle=ally?'rgba(140,255,170,0.95)':'rgba(255,110,85,0.95)';
        ctx.lineWidth=2.6;
        ctx.strokeRect(tileX(t.x)+3,tileY(t.y)+3,TILE-6,TILE-6);
      }
    }
    /* blast preview follows the hovered tile (fireball / bomb) */
    if(hov&&targets.some(t=>t.tile&&t.x===hov.x&&t.y===hov.y)){
      for(const[bx,by]of blastTiles(hov.x,hov.y)){
        tileFill(bx,by,'rgba(255,90,30,0.42)');
        ctx.strokeStyle='rgba(255,190,80,0.95)'; ctx.lineWidth=2.4;
        ctx.strokeRect(tileX(bx)+2,tileY(by)+2,TILE-4,TILE-4);
      }
      const px=tileX(hov.x)+TILE/2, py=tileY(hov.y)+TILE/2;
      ctx.strokeStyle='rgba(255,220,140,0.9)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(px,py,13+Math.sin(G.time*7)*2.5,0,Math.PI*2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px-19,py); ctx.lineTo(px+19,py);
      ctx.moveTo(px,py-19); ctx.lineTo(px,py+19);
      ctx.stroke();
    }
  }

  /* keyboard cursor brackets */
  if(G.screen==='battle'&&G.phase==='player'&&!G.result&&G.cursor){
    const cx=tileX(G.cursor.x), cy=tileY(G.cursor.y), L=15;
    ctx.strokeStyle='rgba(255,246,220,0.92)'; ctx.lineWidth=3; ctx.lineCap='round';
    ctx.beginPath();
    for(const[ox,oy,sx,sy]of[[2,2,1,1],[TILE-2,2,-1,1],[2,TILE-2,1,-1],[TILE-2,TILE-2,-1,-1]]){
      ctx.moveTo(cx+ox+sx*L,cy+oy);
      ctx.lineTo(cx+ox,cy+oy);
      ctx.lineTo(cx+ox,cy+oy+sy*L);
    }
    ctx.stroke();
  }

  /* units back-to-front so southern figures overlap northern ones */
  const sorted=G.units.slice().sort((a,b)=>a.py-b.py);
  for(const u of sorted)drawUnit(u,1);

  /* Chapter IV: night falls on the stronghold — deep blue wash,
     torch glow on houses and village, a pale moon in the corner */
  if(G.chapter===3){
    ctx.fillStyle='rgba(16,24,64,0.34)';
    ctx.fillRect(BX,BY,COLS*TILE,ROWS*TILE);
    for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
      const t=G.map[y][x];
      if(t==='B'||t==='V'){
        const px=tileX(x)+TILE/2, py=tileY(y)+TILE/2;
        const flick=0.85+Math.sin(G.time*9+x*3+y*7)*0.15;
        const grad=ctx.createRadialGradient(px,py,4,px,py,86*flick);
        grad.addColorStop(0,'rgba(255,180,80,0.42)');
        grad.addColorStop(1,'rgba(255,180,80,0)');
        ctx.fillStyle=grad;
        ctx.fillRect(px-92,py-92,184,184);
      }
    }
    ellipse(BX+COLS*TILE-46,BY+40,21,21,'rgba(240,242,220,0.92)');
    ellipse(BX+COLS*TILE-56,BY+34,18,18,'rgba(16,24,64,0.55)');
  }

  /* projectiles: arrows streak, fireballs glow, bombs tumble */
  for(const p of G.projectiles){
    if(p.kind==='arrow'){
      ctx.strokeStyle='#e8dcc0'; ctx.lineWidth=2.6; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(p.x-11,p.y+3); ctx.lineTo(p.x+11,p.y-3); ctx.stroke();
      ctx.fillStyle='#cfd8e3';
      ctx.beginPath();
      ctx.moveTo(p.x+11,p.y-6); ctx.lineTo(p.x+17,p.y-4); ctx.lineTo(p.x+11,p.y); 
      ctx.closePath(); ctx.fill();
    }else if(p.kind==='bomb'){
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.spin||0);
      ellipse(0,0,10,10,'#2b2b30');
      ellipse(-3,-3.5,3.6,3.6,'rgba(255,255,255,0.4)');
      ctx.strokeStyle='#c9a35c'; ctx.lineWidth=2.2;
      ctx.beginPath(); ctx.moveTo(0,-9);
      ctx.quadraticCurveTo(7,-16,12,-13); ctx.stroke();
      ctx.restore();
      ellipse(p.x+13,p.y-15,3.4,3.4,'#ffd23e');
    }else{                                            // fire
      ellipse(p.x,p.y,15,15,'rgba(255,140,50,0.35)');
      ellipse(p.x,p.y,9.5,9.5,'#ff9a3c');
      ellipse(p.x-2,p.y-2,4.5,4.5,'#ffe9b0');
    }
  }

  /* particles */
  for(const p of G.particles){
    ctx.globalAlpha=Math.max(0,1-p.t/p.life);
    ctx.fillStyle=p.color;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha=1;

  /* floating combat text */
  ctx.textAlign='center';
  for(const f of G.floaters){
    const rise=f.t*44, alpha=f.t<0.75?1:1-(f.t-0.75)/0.3;
    ctx.globalAlpha=Math.max(0,alpha);
    ctx.font='bold '+(f.big?25:19)+'px Georgia,serif';
    ctx.lineWidth=4; ctx.strokeStyle='rgba(20,12,6,0.85)';
    ctx.strokeText(f.text,f.x,f.y-rise);
    ctx.fillStyle=f.color;
    ctx.fillText(f.text,f.x,f.y-rise);
  }
  ctx.globalAlpha=1;
  ctx.textAlign='left';

  /* warm vignette over the board edges */
  const vg=ctx.createRadialGradient(
    BX+COLS*TILE/2,BY+ROWS*TILE/2,ROWS*TILE*0.42,
    BX+COLS*TILE/2,BY+ROWS*TILE/2,COLS*TILE*0.72);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(24,14,6,0.30)');
  ctx.fillStyle=vg;
  ctx.fillRect(BX,BY,COLS*TILE,ROWS*TILE);
}
