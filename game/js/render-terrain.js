'use strict';
/* Thornwall Banner — render-terrain.js: Board rendering: background hills, 8 terrain tile painters, houses, walls, river, banner. */
/* ---------------- drawing: terrain ---------------- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawBackground(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#2b2118');g.addColorStop(0.5,'#241a12');g.addColorStop(1,'#171008');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(70,90,60,0.35)';
  ctx.beginPath();ctx.moveTo(0,86);
  for(let x=0;x<=W;x+=80)ctx.lineTo(x,86-26-Math.sin(x*0.011)*20-hash2(x,7)*16);
  ctx.lineTo(W,86);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(40,60,38,0.5)';
  for(let i=0;i<46;i++){const x=i*29+hash2(i,3)*14,h=22+hash2(i,5)*26;
    ctx.beginPath();ctx.moveTo(x,88);ctx.lineTo(x+9,88-h);ctx.lineTo(x+18,88);ctx.closePath();ctx.fill();}
}
function drawTile(x,y,t){
  const px=tileX(x),py=tileY(y),h1=hash2(x,y),h2=hash2(y,x+40);
  const base=((x+y)%2===0)?['#5d8a3c','#649544']:['#568236','#5d8a3c'];
  ctx.fillStyle=base[h1>0.5?1:0];ctx.fillRect(px,py,TILE,TILE);
  ctx.fillStyle='rgba(255,255,220,0.05)';ctx.fillRect(px,py,TILE,3);
  ctx.strokeStyle='rgba(40,80,30,0.55)';ctx.lineWidth=1.6;
  for(let i=0;i<4;i++){const gx=px+8+hash2(x*7+i,y*3)*52,gy=py+12+hash2(x+i,y*9)*48;
    ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx-2,gy-6);ctx.moveTo(gx+3,gy);ctx.lineTo(gx+4,gy-7);ctx.stroke();}
  if(h2>0.82){ctx.fillStyle=['#f2d16b','#e88bb0','#ffffff'][Math.floor(h1*3)%3];
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(px+12+hash2(x+i,y)*44,py+14+hash2(x,y+i)*42,2.4,0,7);ctx.fill();}}
  if(t==='R'||t==='V'){
    ctx.fillStyle=t==='R'?'#b99a68':'#c2a878';
    ctx.fillRect(px+3,py+3,TILE-6,TILE-6);
    ctx.fillStyle='rgba(120,90,50,0.32)';
    for(let i=0;i<7;i++){ctx.beginPath();
      ctx.ellipse(px+10+hash2(x*3+i,y)*48,py+10+hash2(x,y*3+i)*48,3.6,2.2,hash2(i,x)*3,0,7);ctx.fill();}
    ctx.strokeStyle='rgba(90,65,35,0.6)';ctx.lineWidth=2;ctx.strokeRect(px+3,py+3,TILE-6,TILE-6);
  }
  if(t==='~'){
    const wg=ctx.createLinearGradient(px,py,px,py+TILE);
    wg.addColorStop(0,'#2e6ea8');wg.addColorStop(1,'#1f4f7d');
    ctx.fillStyle=wg;ctx.fillRect(px,py,TILE,TILE);
    ctx.strokeStyle='rgba(190,225,255,0.75)';ctx.lineWidth=2;
    for(let i=0;i<3;i++){const wy=py+14+i*20+Math.sin(G.time*2+x+i)*2;
      ctx.beginPath();ctx.moveTo(px+6,wy);
      ctx.quadraticCurveTo(px+20,wy-5,px+34,wy);ctx.quadraticCurveTo(px+48,wy+5,px+62,wy);ctx.stroke();}
    ctx.fillStyle='rgba(255,255,255,0.20)';ctx.fillRect(px,py,TILE,4);
  }
  if(t==='H'){
    ctx.fillStyle='#8a7a4a';ctx.beginPath();
    ctx.ellipse(px+TILE/2,py+TILE-8,TILE*0.52,TILE*0.42,0,Math.PI,0);ctx.fill();
    ctx.fillStyle='#a08c58';ctx.beginPath();
    ctx.ellipse(px+TILE/2,py+TILE-14,TILE*0.4,TILE*0.32,0,Math.PI,0);ctx.fill();
    ctx.fillStyle='#c9b57e';ctx.beginPath();
    ctx.ellipse(px+TILE/2-6,py+22,20,9,-0.3,0,7);ctx.fill();
    ctx.fillStyle='#7d7466';
    [[14,50,7],[50,54,9],[34,58,6]].forEach(r=>{ctx.beginPath();
      ctx.moveTo(px+r[0]-r[2],py+r[1]);ctx.lineTo(px+r[0],py+r[1]-r[2]);
      ctx.lineTo(px+r[0]+r[2],py+r[1]);ctx.closePath();ctx.fill();});
  }
  if(t==='F'){
    const trees=[[20,44,30],[46,40,36],[33,54,26]];
    for(const[tx,ty,th]of trees){
      ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();
      ctx.ellipse(px+tx,py+ty+4,th*0.42,6,0,0,7);ctx.fill();
      ctx.fillStyle='#5a3d22';ctx.fillRect(px+tx-3,py+ty-6,6,10);
      const greens=['#2c5a2e','#35703a','#40824a'];
      for(let i=0;i<3;i++){const w=th*(0.62-i*0.15),top=py+ty-th+i*th*0.26;
        ctx.fillStyle=greens[i];ctx.beginPath();
        ctx.moveTo(px+tx-w/2,top+th*0.34);ctx.lineTo(px+tx,top);ctx.lineTo(px+tx+w/2,top+th*0.34);
        ctx.closePath();ctx.fill();}
      ctx.fillStyle='rgba(255,255,200,0.18)';ctx.beginPath();
      ctx.moveTo(px+tx-3,py+ty-th+4);ctx.lineTo(px+tx,py+ty-th);ctx.lineTo(px+tx+2,py+ty-th+12);
      ctx.closePath();ctx.fill();
    }
  }
  if(t==='#'){
    ctx.fillStyle='#8d8578';ctx.fillRect(px+2,py+8,TILE-4,TILE-10);
    ctx.fillStyle='#a39a89';ctx.fillRect(px+2,py+8,TILE-4,10);
    ctx.strokeStyle='rgba(60,54,44,0.7)';ctx.lineWidth=2;
    for(let r=0;r<3;r++){ctx.beginPath();ctx.moveTo(px+2,py+24+r*14);ctx.lineTo(px+TILE-2,py+24+r*14);ctx.stroke();
      for(let cix=0;cix<3;cix++){const bx=px+14+cix*20+(r%2)*10;
        ctx.beginPath();ctx.moveTo(bx,py+10+r*14);ctx.lineTo(bx,py+24+r*14);ctx.stroke();}}
    for(let i=0;i<4;i++){ctx.fillStyle='#7a7264';ctx.fillRect(px+4+i*16,py+2,11,9);}
    ctx.fillStyle='rgba(90,130,60,0.8)';
    ctx.beginPath();ctx.ellipse(px+12,py+12,8,4,0.4,0,7);ctx.fill();
  }
  if(t==='B'){
    ctx.fillStyle='rgba(0,0,0,0.28)';ctx.beginPath();
    ctx.ellipse(px+TILE/2,py+TILE-6,30,7,0,0,7);ctx.fill();
    ctx.fillStyle='#e8dcc0';ctx.fillRect(px+10,py+30,48,32);
    ctx.strokeStyle='#8a6f4d';ctx.lineWidth=2.4;ctx.strokeRect(px+10,py+30,48,32);
    ctx.beginPath();ctx.moveTo(px+10,py+30);ctx.lineTo(px+58,py+62);
    ctx.moveTo(px+58,py+30);ctx.lineTo(px+10,py+62);ctx.stroke();
    ctx.fillStyle='#a03d2a';ctx.beginPath();
    ctx.moveTo(px+4,py+32);ctx.lineTo(px+TILE/2,py+8);ctx.lineTo(px+TILE-4,py+32);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#6e281a';ctx.lineWidth=2;
    for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(px+12+i*4,py+28-i*6);ctx.lineTo(px+TILE-12-i*4,py+28-i*6);ctx.stroke();}
    ctx.fillStyle='#5a3d22';ctx.fillRect(px+29,py+44,11,18);
    ctx.fillStyle='#ffd98a';ctx.fillRect(px+15,py+38,9,9);ctx.fillRect(px+45,py+38,9,9);
    ctx.strokeStyle='#8a6f4d';ctx.lineWidth=1.6;
    ctx.strokeRect(px+15,py+38,9,9);ctx.strokeRect(px+45,py+38,9,9);
  }
  if(t==='V'&&x===1&&y===4){
    ctx.fillStyle='#5a3d22';ctx.fillRect(px+30,py+6,4,40);
    ctx.fillStyle='#3f6fb5';ctx.beginPath();
    ctx.moveTo(px+34,py+7);ctx.lineTo(px+58,py+13);ctx.lineTo(px+34,py+21);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f3d98b';ctx.beginPath();ctx.arc(px+41,py+13,3.4,0,7);ctx.fill();
  }
  ctx.strokeStyle='rgba(30,45,20,0.28)';ctx.lineWidth=1;
  ctx.strokeRect(px+0.5,py+0.5,TILE-1,TILE-1);
}
