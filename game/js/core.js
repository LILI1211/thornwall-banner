'use strict';
/* Thornwall Banner — core.js: Canvas, board geometry, seeded RNG and small helpers. */
/* ============================================================
   THORNWALL BANNER — an original turn-based tactics game.
   Five heroes defend the village of Thornwall against the
   goblin horde of Warchief Ghorza. Three chapters, terrain,
   abilities, counterattacks and a thinking enemy AI.
   Single file, no assets, no network. Canvas + WebAudio synth.
   ============================================================ */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d');
const W=1280,H=800, COLS=12, ROWS=9, TILE=68;
const BX=26, BY=86;                       // board origin
const tileX=x=>BX+x*TILE, tileY=y=>BY+y*TILE;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const key=(x,y)=>x+','+y;
const inB=(x,y)=>x>=0&&y>=0&&x<COLS&&y<ROWS;
// seeded RNG so battles (and playtests) are reproducible
let seed=1234567;
function srand(s){seed=(s>>>0)||1;}
function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function hash2(x,y){let h=(x*374761393+y*668265263)^0x5bf03635;h=(h^(h>>13))*1274126177;return ((h^(h>>16))>>>0)/4294967296;}
