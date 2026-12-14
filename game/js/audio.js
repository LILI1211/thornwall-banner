'use strict';
/* Thornwall Banner — audio.js: every sound is synthesized with WebAudio.
   No audio files, no network. A tiny voice synth (oscillator glides +
   filtered noise) covers UI ticks, steel, bows, fire, powder bombs,
   healing chimes, war horns and the victory/defeat stingers. */

/* The context is created only after the first user gesture (click or
   keypress), as browser autoplay policies require. Until then every
   sound is a silent no-op — which also keeps headless playtests,
   where no gesture ever arrives, from piling up suspended voices. */
let AC=null, masterGain=null;
function audio(){
  if(AC)return AC;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    masterGain=AC.createGain();
    masterGain.gain.value=0.55;
    masterGain.connect(AC.destination);
  }catch(e){ AC=null; }
  return AC;
}
function unlockAudio(){
  const ctx=audio();
  if(ctx&&ctx.state==='suspended')ctx.resume();
}
window.addEventListener('pointerdown',unlockAudio);
window.addEventListener('keydown',unlockAudio);
function audioReady(){
  return AC&&AC.state==='running'&&!(typeof G!=='undefined'&&G&&G.muted);
}

/* One pitched voice: glide f0->f1 over dur seconds, shaped by an
   exponential decay so overlapping hits stay musical, not muddy. */
function tone(f0,f1,dur,type,vol,when){
  if(!audioReady())return;
  const t0=AC.currentTime+(when||0);
  const osc=AC.createOscillator(), g=AC.createGain();
  osc.type=type||'sine';
  osc.frequency.setValueAtTime(Math.max(20,f0),t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);
  g.gain.setValueAtTime(vol||0.16,t0);
  g.gain.exponentialRampToValueAtTime(0.0008,t0+dur);
  osc.connect(g); g.connect(masterGain);
  osc.start(t0); osc.stop(t0+dur+0.03);
}

/* Filtered noise burst: the workhorse for impacts, fire and powder.
   freq sets the band centre, sweep drops it for a boomy tail. */
function noiseBurst(dur,vol,freq,sweep){
  if(!audioReady())return;
  const t0=AC.currentTime;
  const len=Math.max(1,(dur*AC.sampleRate)|0);
  const buf=AC.createBuffer(1,len,AC.sampleRate);
  const data=buf.getChannelData(0);
  for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*(1-i/len);
  const src=AC.createBufferSource(); src.buffer=buf;
  const filter=AC.createBiquadFilter();
  filter.type='bandpass'; filter.Q.value=0.9;
  filter.frequency.setValueAtTime(freq||900,t0);
  if(sweep)filter.frequency.exponentialRampToValueAtTime(Math.max(40,sweep),t0+dur);
  const g=AC.createGain();
  g.gain.setValueAtTime(vol||0.2,t0);
  g.gain.exponentialRampToValueAtTime(0.0008,t0+dur);
  src.connect(filter); filter.connect(g); g.connect(masterGain);
  src.start(t0);
}

/* A short arpeggio helper for chimes and stingers. */
function arp(notes,step,type,vol){
  notes.forEach((f,i)=>tone(f,f*0.995,step*2.6,type||'triangle',vol||0.13,i*step));
}

function sfx(name){
  if(typeof G!=='undefined'&&G&&G.muted)return;
  switch(name){
    case 'select':                       // soft wooden tick
      tone(660,520,0.07,'triangle',0.08); break;
    case 'move':                         // boot scuff on grass
      noiseBurst(0.07,0.05,420,240); break;
    case 'sword':                        // steel ring + whoosh
      noiseBurst(0.13,0.16,2600,900);
      tone(1900,1150,0.16,'square',0.035); break;
    case 'bow':                          // string snap, arrow hiss
      tone(320,140,0.09,'sawtooth',0.05);
      noiseBurst(0.16,0.07,3400,1800); break;
    case 'hurt':                         // dull thud
      tone(150,70,0.14,'sine',0.17);
      noiseBurst(0.1,0.1,500,220); break;
    case 'die':                          // falling body, fading cry
      tone(420,90,0.42,'sawtooth',0.07);
      noiseBurst(0.3,0.12,700,180); break;
    case 'heal':                         // warm rising chime
      arp([523,659,784,1047],0.085,'sine',0.1); break;
    case 'stun':                         // bell bonk
      tone(880,860,0.3,'sine',0.14);
      tone(1320,1290,0.22,'sine',0.07); break;
    case 'fire':                         // whoomph of a fireball
      noiseBurst(0.5,0.26,1500,240);
      tone(220,55,0.45,'sine',0.2); break;
    case 'bomb':                         // powder bomb: crack, boom, debris
      noiseBurst(0.12,0.3,3200,700);
      noiseBurst(0.65,0.34,900,90);
      tone(160,38,0.6,'sine',0.3);
      setTimeout(()=>noiseBurst(0.25,0.08,2400,900),90); break;
    case 'poison':                       // sickly bubble
      tone(300,180,0.18,'sine',0.08);
      tone(240,150,0.2,'sine',0.06,0.1); break;
    case 'horn':                         // war horn, two notes
      tone(196,196,0.34,'sawtooth',0.09);
      tone(294,294,0.42,'sawtooth',0.09,0.16);
      tone(392,392,0.3,'triangle',0.06,0.16); break;
    case 'victory':                      // banner-raising fanfare
      arp([392,523,659,784,1047],0.13,'triangle',0.14);
      tone(1319,1319,0.7,'triangle',0.1,0.68); break;
    case 'defeat':                       // low tolling descent
      arp([392,330,262,196],0.24,'triangle',0.13);
      tone(98,92,1.1,'sine',0.16,0.9); break;
  }
}
