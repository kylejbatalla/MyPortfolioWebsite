(() => {
'use strict';
const cvs = document.getElementById('game');
let ctx = cvs.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ================= world config ================= */
const Z = 800;                       // world px per zone
const ZONES = [
  {sign:'MONTEREY BAY', name:'MONTEREY BAY', year:'2026', ground:'sand',    words:['HELLO','WORLD']},
  {sign:'SKILL TREE', name:'SKILL TREE',   year:'LV99', ground:'grass',   words:['JAVA','KOTLIN','PYTHON','C++','REACT','NEXT.JS','SQL','GCP']},
  {sign:'BIG SUR', name:'BIG SUR',      year:'2025', ground:'cliff',   words:['UI/UX','SEO','DEPLOY','CLOUDFLARE']},
  {sign:'VALKYRIE', name:'VALKYRIE',     year:'2024', ground:'metal',   words:['J2EE','SCP +50%','CACHE','FLATLAF']},
  {sign:'SNAP', name:'SNAP CITY',    year:'2022', ground:'street',  words:['ANDROID','MVVM','CI/CD','A/B 2X']},
  {sign:'HARTNELL', name:'ML LAB',       year:'2019', ground:'circuit', words:['TENSORFLOW','PYTORCH']},
  {sign:'ACADEMY', name:'ACADEMY',      year:'2016', ground:'snow',    words:['A.S.','B.S.','M.S.']},
  {sign:'BASE CAMP', name:'BASE CAMP',    year:'????',    ground:'forest',  words:['GAME DEV','FLIGHT SIM','PHOTO']},
  {sign:'CASTLE', name:'CASTLE',       year:'NEXT',    ground:'stone',   words:[]},
];
const NZ = ZONES.length, L = NZ * Z;
const START = 60;
const FLAG_X = 8*Z + 380, DOOR_X = 8*Z + 580;
const END = DOOR_X;

/* ================= helpers ================= */
let W = 320, H = 200, GY = 168, S = 4, cam = 0, t = 0, BA = 1;
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const hash = n => { const s = Math.sin(n*127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mod = (a,b) => ((a % b) + b) % b;
function R(x,y,w,h,c){ ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
function alpha(a){ ctx.globalAlpha = BA*a; }
function bands(cols, top, bottom){ const h=(bottom-top)/cols.length; cols.forEach((c,i)=>R(0, top+i*h, W, Math.ceil(h)+1, c)); }
function repeat(f, P, fn, extra=0){ const off = cam*f + extra; const k0 = Math.floor(off/P)-1, k1 = Math.ceil((off+W)/P)+1; for(let k=k0;k<=k1;k++) fn(k*P-off, k); }
function disc(cx,cy,r,c){ ctx.fillStyle=c; cx=Math.round(cx); cy=Math.round(cy); for(let dy=-r;dy<=r;dy++){ const w=Math.floor(Math.sqrt(r*r-dy*dy)); ctx.fillRect(cx-w, cy+dy, 2*w+1, 1);} }
function tri(cx,y,w,h,c){ ctx.fillStyle=c; for(let i=0;i<h;i++){ const ww=Math.max(1,Math.round(w*(i+1)/h)); ctx.fillRect(Math.round(cx-ww/2), Math.round(y+i), ww, 1);} }
function text(s,x,y,c='#fff',size=8,align='center'){ ctx.font=`${size}px "Press Start 2P", monospace`; ctx.textAlign=align; ctx.textBaseline='top'; ctx.fillStyle='#000'; ctx.fillText(s,Math.round(x)+1,Math.round(y)+1); ctx.fillStyle=c; ctx.fillText(s,Math.round(x),Math.round(y)); }
function stars(n, maxY, seed=0, par=0.03){ for(let i=0;i<n;i++){ const x=mod(hash(i+seed)*W*3 - cam*par, W); const y=hash(i+seed+500)*maxY; const tw=Math.sin(t*2.5+i*1.7); R(x,y,1,1, tw>0.75?'#ffffff':(tw>-0.3?'#aab0e0':'#5a5f90')); } }

/* ================= sprites ================= */
function sprite(rows, pal){
  const h=rows.length, w=rows[0].length, out=[];
  for(const flip of [false,true]){
    const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
    rows.forEach((r,y)=>{ for(let x=0;x<w;x++){ const ch=r[x]; if(ch==='.'||!pal[ch]) continue; g.fillStyle=pal[ch]; g.fillRect(flip?w-1-x:x,y,1,1);} });
    out.push(c);
  }
  return {w,h,img:out};
}
// detailed chibi sprites (16 px wide, 25 tall): outlines, 3-tone hair, shaded clothes
const PAL = {o:'#1e1418',H:'#2e2840',h:'#1c1828',i:'#4c4466',S:'#e4ad82',s:'#bf8058',t:'#f4c9a3',e:'#24161a',w:'#ffffff',m:'#9a4e3c',
  T:'#2ec4b6',d:'#178c82',l:'#8af0e6',B:'#8a5a2b',b:'#5e3c1c',c:'#b07a40',J:'#34477a',j:'#233157',n:'#4d66a6',W:'#f2f2f2',g:'#b4b4c8',
  k:'#5e5b6c',X:'#1d1a22',A:'#211c28',a:'#0f0d15',v:'#47425c',V:'#66627e',x:'#0f0d12',y:'#5a566c',G:'#2f6b42',q:'#4f9a64',u:'#1f4a2d',P:'#24242e',p:'#121218',r:'#3e3e4c'};
const HHEAD = ["....o.oo.o.o....","...oXoXXoXoXo...","..oXyXXyXXyXXoo.",".oXXyXyyXXyXXXXo","ooXyXXyXXXyXXyXo","oXXyXyXXXXyXXXXo",
  "oxXXyXXXXyXXXyXo","oxXXXXXXyXXXyXXo","oxxXXXXSXSXXSXSo","oxxXXtSSXweXSewo",".oxxXsSSSweSSewo",".oxtssSSSSSSSSso","..oxxssSSSSmmSo.","...oossSSSSSSo..","....ooosssooo..."];
const HTORSO = ["...obbTTdTTTo...","..obcbTlTWTWTo..","..obcbTlTdTdTSo.","..obcbTTTTdTSso.","..obbbTTTTTTSo..","...obTTTdTTTo..."];
const HERO = {
  stand: sprite([...HHEAD,...HTORSO,"...ojJJnJJJo....","...ojJJooJJo....","...ojJo.ojJo....","...oWWgooWWgo..."],PAL),
  walk1: sprite([...HHEAD,...HTORSO,"...ojJJnJJJo....","..ojJJo.oJJJo...",".ojJJo...ojJJo..","oWWgo.....oWWgo."],PAL),
  walk2: sprite([...HHEAD,...HTORSO,"...ojJJnJJJo....","....ojJJJJo.....","....ojJJJo......","....oWWWWgo....."],PAL),
  jump:  sprite([...HHEAD,"...obbTTdTTTo.So","..obcbTlTWTWTTso","..obcbTlTdTdTo..","..obcbTTTTdTo...","..obbbTTTTTTo...","...obTTTdTTTo...",
                 "..ojJJnJJJJo....",".oWjJo..ojJJo...",".oWgo....ojJo...","........oWWgo..."],PAL),
};
const HERO_H = 25;
const BP = {R:'#e84a5f',K:'#1a1a2a',w:'#ffffff'};
const BUG = [
  sprite(["..K....K..","...K..K...","..RRRRRR..",".RwKRRwKR.",".RRRRRRRR.",".RKRRRRKR.","..RRRRRR..",".K.K..K.K."],BP),
  sprite(["..K....K..","...K..K...","..RRRRRR..",".RwKRRwKR.",".RRRRRRRR.",".RKRRRRKR.","..RRRRRR..","K.K....K.K"],BP),
];
const GF = sprite([
  "......oooooo......","....ooAAAvAAoo....","...oAAAAvAAAAAo...","..oAAAAvAAAAAAAo..",".oAAAAvAAAAAAAAAo.",".oAAAvAAAAAAAAAAAo",
  "oAAAvAAAAAAAAAAAAo","oAAvAAAtSSSAAAAAAo","oAAvAAAtSSSSSAAAAo","oAAvAaASkkSSSkkSAo","oAAvAaAkwekSkewkAo","oAAvAaAkwekSkewkAo",
  "oAAvAasSkkSSSkkSAo","oAVvAassSSSSmmSoAo",".oAvVAAAosssssoAAo","oAvAVAoGGGuGGGoAvo","oAvAVAoGqGuGGGGoVo","oAVvAoGqGGGGGSSovo",
  ".oAvVoGGGGuGGSsoVo","oVAvoGGGGGGGGGo.vo",".oVaoPPPPPPPrPPo..","...oooPPPPPPPPpo..","...........oPPo...","...........oPPo...",
  "...........oPpo...","...........oWWWo.."],PAL);
const BUG_SQ = sprite([".KRRRRRRK.","RRwKRRwKRR","KKKKKKKKKK"],BP);
function spr(s, x, y, flip=false){ ctx.drawImage(s.img[flip?1:0], Math.round(x), Math.round(y)); }

const GLY = (()=>{ const lt=["..#",".#.","#..",".#.","..#"], sl=["..#","..#",".#.","#..","#.."], gt=["#..",".#.","..#",".#.","#.."]; return lt.map((r,i)=>r+'.'+sl[i]+'.'+gt[i]); })();

/* ================= world objects ================= */
const blocks=[], bugs=[], coins=[], props=[];
ZONES.forEach((zn,z)=>{
  const base=z*Z, n=zn.words.length;
  const sp = n ? Math.min(78, (Z-320)/Math.max(1,n-1)) : 0;
  zn.words.forEach((w,i)=>blocks.push({x: base+190+i*sp, word:w, used:false, bump:0}));
  if(z>0 && z<8) bugs.push({home: base+150, x: base+150, seed:z*3, dead:false, fx:false});
  if(z<8) bugs.push({home: base+Z-78, x: base+Z-78, seed:z*7+1, dead:false, fx:false});
  const arcs = z===8 ? [120,250] : [70, Z-190];
  arcs.forEach(a=>{ for(let i=0;i<5;i++) coins.push({x: base+a+i*11, yo: 8+Math.round(9*Math.sin(Math.PI*i/4)), got:false, pop:0}); });
  props.push({type:'sign', x:base+(z===0?96:30), z});
});
[[0,'umbrella',520],[1,'bush',120],[1,'bush',700],[2,'desk',640],[3,'kiosk',110],[3,'kiosk',660],
 [4,'lamp',100],[4,'lamp',380],[4,'lamp',660],[5,'rack',100],[5,'rack',650],[6,'snowman',650],[6,'pine',110],
 [7,'truck',112],[7,'fire',250],[7,'hoop',440],[7,'golf',560],[7,'tripod',680],[8,'flag',380],[8,'castle',520]]
 .forEach(([z,type,o])=>props.push({type, x:z*Z+o, z}));

/* ================= backgrounds ================= */
/* ================= Stardew-style nature kit =================
   Trees, bushes, rocks and ground tiles are drawn once into small offscreen canvases and reused. */
const CACHE = new Map();
function cached(key, w, h, draw){
  let c = CACHE.get(key); if(c) return c;
  c = document.createElement('canvas'); c.width=w; c.height=h;
  const keep=ctx, keepBA=BA; ctx=c.getContext('2d'); ctx.imageSmoothingEnabled=false; BA=1;
  try{ draw(w,h); } finally { ctx=keep; BA=keepBA; }
  CACHE.set(key,c); return c;
}
function blit(c, x, y){ ctx.drawImage(c, Math.round(x), Math.round(y)); }
const qs = v => Math.round(v*5)/5;   // snap sizes to 0.2 steps so each tree/rock image is drawn once and reused
const LEAF = {  // outline, dark, mid, light, sparkle
  day:  ['#173d1c','#2d6a2a','#479a38','#78c44a','#b2e46e'],
  dusk: ['#0c1a18','#183428','#25503a','#3a6e4c','#5e9068'],
  sea:  ['#1a2a1e','#2a4a30','#3e6a40','#5a8a50','#86b06a'],
};
const PINE = { day:['#0e2a1e','#245a40','#367e56','#62b07a'], dusk:['#071210','#122a22','#1c4032','#30604a'], snow:['#0e2a1e','#26584a','#3a7a64','#d8ecff'] };
function oak(seed, s, pal='day'){
  const r=Math.round(20*s), th=Math.round(r*1.1), w=2*r+18, h=2*r+th+8;
  return cached(`oak${seed}|${s}|${pal}`, w, h, ()=>{
    const P=LEAF[pal], cx=Math.round(w/2), cy=r+5, base=h-1, tw=Math.max(6,Math.round(r*0.36)), tx=cx-Math.round(tw/2);
    R(tx-1,cy,tw+2,base-cy+1,'#24160c'); R(tx,cy,tw,base-cy,'#6e4a2a'); R(tx,cy,2,base-cy,'#8e6a42'); R(tx+tw-2,cy,2,base-cy,'#4c3018');
    for(let i=0;i<6;i++) R(tx+2+Math.floor(hash(seed*3+i)*(tw-4)), cy+6+hash(seed+i)*(base-cy-12), 1, 3+Math.floor(hash(seed+i*5)*3), '#4c3018');
    R(tx-4,base-3,tw+8,3,'#24160c'); R(tx-3,base-3,tw+6,2,'#6e4a2a'); R(tx-3,base-3,3,1,'#8e6a42');
    const n=9+Math.floor(hash(seed)*4), cl=[];
    for(let i=0;i<n;i++){ const a=i/n*6.283+hash(seed+i*7), d=r*(0.42+hash(seed+i)*0.25); cl.push([cx+Math.cos(a)*d, cy+Math.sin(a)*d*0.8, Math.round(r*(0.42+hash(seed+i*3)*0.18))]); }
    cl.push([cx,cy,Math.round(r*0.62)]);
    cl.forEach(([x,y,q])=>disc(x,y,q+1,P[0])); cl.forEach(([x,y,q])=>disc(x,y,q,P[1]));
    cl.forEach(([x,y,q])=>disc(x-1,y-2,q-2,P[2])); cl.forEach(([x,y,q])=>{ if(y<cy+r*0.25) disc(x-2,y-3,Math.max(1,q-5),P[3]); });
    for(let i=0;i<n*12;i++){ const c=cl[i%cl.length], a=hash(seed+i*1.7)*6.283, d=hash(seed+i*2.3)*c[2]*0.8, x=c[0]+Math.cos(a)*d, y=c[1]+Math.sin(a)*d;
      if(y>c[1]) R(x,y,2,1,P[1]); else if(hash(seed+i)>0.5) R(x,y,1,1,P[4]); else R(x,y,2,1,P[2]); }
  });
}
function pine(seed, s, pal='day'){
  const h=Math.round(58*s), w=Math.round(34*s)+6;
  return cached(`pine${seed}|${s}|${pal}`, w, h, ()=>{
    const P=PINE[pal], cx=Math.round(w/2), tiers=4+(s>1.3?1:0), trunkTop=h-Math.round(10*s);
    R(cx-3,trunkTop,6,h-trunkTop,'#24160c'); R(cx-2,trunkTop,4,h-trunkTop,'#6e4a2a'); R(cx-2,trunkTop,1,h-trunkTop,'#8e6a42');
    const body=trunkTop-2;
    for(let k=0;k<tiers;k++){
      const ty=Math.round(k*body/tiers*0.82), th=Math.round(body/tiers*1.45), tw=Math.round((w-4)*(0.38+0.62*(k+1)/tiers));
      for(let i=0;i<th;i++){ const ww=Math.max(1,Math.round(tw*(i+1)/th)); R(cx-ww/2-1,ty+i,ww+2,1,P[0]); }
      for(let i=1;i<th;i++){ const ww=Math.round(tw*(i+1)/th)-2; if(ww<1) continue; R(cx-ww/2,ty+i,ww,1,P[1]); R(cx-ww/2,ty+i,Math.ceil(ww*0.42),1,P[2]); }
      for(let x=-tw/2;x<tw/2-2;x+=4){ R(cx+x,ty+th,3,2,P[0]); R(cx+x+1,ty+th,1,1,x<0?P[2]:P[1]); }
      for(let i=0;i<7;i++){ const yy=ty+3+hash(seed+k*9+i)*(th-4), half=tw*(yy-ty)/th/2; R(cx-half+1+hash(seed+i+k)*half*0.9, yy, 1,1,P[3]); }
      if(pal==='snow'){ for(let x=-tw/2+1;x<tw/2-1;x++) if(hash(seed+x+k*31)>0.3) R(cx+x, ty+th-1-(hash(x+k)>0.6?1:0), 1, 1, '#ffffff'); R(cx-1,ty,2,2,'#ffffff'); }
    }
  });
}
function bush(seed, pal='day', dots){
  return cached(`bush${seed}|${pal}|${dots}`, 28, 18, ()=>{
    const P=LEAF[pal], cl=[[7,11,6],[14,8,7],[21,11,6]];
    cl.forEach(([x,y,q])=>disc(x,y,q+1,P[0])); cl.forEach(([x,y,q])=>disc(x,y,q,P[1]));
    cl.forEach(([x,y,q])=>disc(x-1,y-1,q-2,P[2])); cl.forEach(([x,y,q])=>disc(x-2,y-2,Math.max(1,q-4),P[3]));
    R(1,17,26,1,P[0]);
    for(let i=0;i<14;i++) R(3+hash(seed+i)*22, 4+hash(seed+i*3)*10, 1,1, hash(seed+i*7)>0.5?P[4]:P[1]);
    if(dots) for(let i=0;i<5;i++){ const x=4+hash(seed+i*11)*19, y=5+hash(seed+i*13)*8; R(x,y,2,2,dots); R(x,y,1,1,'#ffffff'); }
  });
}
function rock(seed, s=1, snow=false){
  const w=Math.round(14*s)+2, h=Math.round(9*s)+2;
  return cached(`rock${seed}|${s}|${snow}`, w, h, ()=>{
    for(let y=0;y<h;y++){ const ww=Math.round((w-2)*Math.sqrt(Math.max(0,1-((h-1-y)/h)**2))); const x0=Math.round((w-ww)/2);
      R(x0-1,y,ww+2,1,'#2a2a32'); if(y>0&&y<h-1){ R(x0,y,ww,1,'#8a8a96'); R(x0+Math.round(ww*0.62),y,Math.round(ww*0.38),1,'#66666f'); if(y<3) R(x0+1,y,Math.round(ww*0.45),1,'#b8b8c4'); } }
    R(Math.round(w*0.3),Math.round(h*0.55),3,1,'#66666f');
    if(snow){ for(let x=2;x<w-2;x++) R(x,1+(Math.abs(x-w/2)>w/3?1:0),1,2,'#ffffff'); }
  });
}
function stump(seed){
  return cached(`stump${seed}`, 20, 14, ()=>{
    R(2,4,16,10,'#24160c'); R(3,5,14,9,'#6e4a2a'); R(3,5,3,9,'#8e6a42'); R(13,5,4,9,'#4c3018');
    R(1,12,18,2,'#24160c'); R(2,12,16,1,'#6e4a2a');
    R(3,1,14,1,'#24160c'); R(2,2,16,3,'#24160c'); R(3,2,14,3,'#c8a070'); R(5,3,10,1,'#a67c4e'); R(8,3,4,1,'#8e6a42');
  });
}
// tiny things drawn straight onto the screen (cheap)
function tuft(x, y, pal, k){ for(let i=0;i<5;i++){ const hh=2+Math.floor(hash(k+i*3.1)*4); R(x+i,y-hh,1,hh, i%2?pal[1]:pal[2]); if(hh>3) R(x+i,y-hh,1,1,pal[3]); } }
function flower(x, y, col, k){ const hh=4+Math.floor(hash(k)*3); R(x+1,y-hh,1,hh,'#2e7a30'); R(x,y-hh-1,3,1,col); R(x+1,y-hh-2,1,3,col); R(x+1,y-hh-1,1,1,'#fff3a0'); R(x+2,y-3,1,1,'#3f9a3a'); }
function shroom(x, y){ R(x+2,y-3,2,3,'#f2e6d0'); R(x,y-6,6,3,'#c8342a'); R(x+1,y-7,4,1,'#c8342a'); R(x+1,y-6,1,1,'#ffffff'); R(x+4,y-5,1,1,'#ffffff'); }

// path-side scatter: grass tufts, flowers, rocks, bushes, stumps — deterministic per 6 px cell
const DECOR = {
  0:{tuft:['#6e6a2e','#a8a250','#c8c070','#e8e0a0'], rate:[.16,0,.03,0,0], flowers:[], rockSnow:false},
  1:{tuft:['#2f7a2c','#4a9e38','#6cc04a','#a8e070'], rate:[.34,.09,.025,.02,.01], flowers:['#ff6b8a','#ffd23f','#ffffff','#9b7bff','#ff9a3a']},
  2:{tuft:['#3a6e30','#5a9440','#7bb661','#b0d880'], rate:[.30,.05,.04,.015,.01], flowers:['#ffd23f','#f08ac0','#ffffff']},
  6:{tuft:['#7a8aa0','#c8d8ec','#e8f0fa','#ffffff'], rate:[.12,0,.03,.0,0], flowers:[], rockSnow:true},
  7:{tuft:['#1e4e2a','#2e6e38','#46904a','#6aae5a'], rate:[.32,.05,.03,.02,.02], flowers:['#ffd23f','#d8a0ff','#ff8a6a'], shroom:true, pal:'dusk'},
};
function drawDecor(){
  const x0=Math.floor((cam-30)/6), x1=Math.ceil((cam+W+30)/6);
  for(let k=x0;k<=x1;k++){
    const wx=k*6, z=clamp(Math.floor(wx/Z),0,NZ-1), D=DECOR[z]; if(!D) continue;
    const lz=wx-z*Z; if(lz<8 || lz>Z-8) continue;            // keep zone seams clean
    const r=hash(k*1.37+z*11), x=wx-cam+Math.floor(hash(k+3)*4), y=GY+1;
    const [pt,pf,pr,pb,ps]=D.rate;
    if(r<pt) tuft(x,y,D.tuft,k);
    else if(r<pt+pf) flower(x,y,D.flowers[Math.floor(hash(k*7)*D.flowers.length)],k);
    else if(r<pt+pf+pr){ const c=rock(k%5, qs(0.6+hash(k)*0.5), !!D.rockSnow); blit(c, x, y-c.height+1); }
    else if(r<pt+pf+pr+pb && k%3===0) blit(bush(k%6, D.pal||'day', z===1&&hash(k*5)>0.5?'#e8344a':null), x-8, y-18);
    else if(r<pt+pf+pr+pb+ps) { if(D.shroom && hash(k*9)>0.5) shroom(x,y); else blit(stump(k%3), x-6, y-13); }
  }
}
/* Stardew-style water: bright blue with a shimmering net of lighter ripples and white glints.
   A 64×32 tile is drawn once per animation frame (4 frames) and tiled across the water. */
const WATER_PAL = {  // glint, ripple line, soft line, deep, base
  day:    ['#c4e6ff','#74b4f2','#5a9ee6','#3474c8','#4189d8'],
  sunset: ['#ffcf94','#c2648c','#8a4a8a','#45306e','#6a3c82'],
};
function waterTile(f, pal='day'){
  const C=WATER_PAL[pal].map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
  return cached(`water${f}${pal}`, 128, 32, ()=>{
    const img=ctx.createImageData(128,32), d=img.data, ph=f*Math.PI/2, X=Math.PI*2/128, Y=Math.PI*2/32;
    for(let y=0;y<32;y++) for(let x=0;x<128;x++){
      const v = Math.sin(x*X*6 + Math.sin(y*Y*2+ph)*1.8 + ph)
              + Math.sin(y*Y*3 + Math.sin(x*X*10)*1.4 - ph)*0.8
              + Math.sin((x*X*4 + y*Y*1) + ph*0.5)*0.5;
      // thin wavy contour lines make the ripple "net"; peaks become bright glints
      const c = v>1.95?C[0] : (v>0.95&&v<1.22)?C[1] : (v>-0.35&&v<-0.15)?C[2] : v<-1.7?C[3] : C[4], i=(y*128+x)*4;
      d[i]=c[0]; d[i+1]=c[1]; d[i+2]=c[2]; d[i+3]=255;
    }
    ctx.putImageData(img,0,0);
  });
}
function hill(r, ry, col, tip){
  r=Math.max(8,Math.round(r/4)*4); const h=Math.ceil(r*ry)+1;
  return cached(`hill${r}|${ry}|${col}|${tip}`, 2*r+1, h, ()=>{ for(let dx=-r;dx<=r;dx++){ const hh=r*ry*Math.sqrt(1-(dx/r)**2); R(dx+r,h-hh,1,hh,col); if(tip) R(dx+r,h-hh,1,1,tip); } });
}
function farBuilding(k){
  const h=Math.round(50+hash(k)*70);
  return cached(`bf${k}`, 30, h, ()=>{ R(0,0,30,h,'#3a2a6e'); for(let r=5;r<h-8;r+=6) for(let c=4;c<26;c+=6) if(hash(k*31+r*7+c)>0.62) R(c,r,2,3,'#ffcf5a'); });
}
function nearBuilding(k){
  const h=Math.round(38+hash(k+50)*64), top=26;
  return cached(`bn${k}`, 46, h+top, ()=>{ const y=top;
    R(0,y,46,h,'#1d1538'); R(0,y,46,2,'#2e2356');
    for(let r=6;r<h-6;r+=8) for(let c=5;c<41;c+=8){ const sv=hash(k*17+r*3+c); R(c,y+r,4,4, sv>0.55?'#ffd23f':'#2a2050'); }
    if(hash(k+3)>0.6) R(30,y-10,1,10,'#1d1538');
    if(mod(k,4)===0){ const by=y-24; R(5,by+18,2,6,'#1d1538'); R(38,by+18,2,6,'#1d1538'); R(2,by,42,18,'#111'); R(3,by+1,40,16,'#ffd23f');
      R(9,by+6,11,6,'#111'); R(25,by+6,11,6,'#111'); R(20,by+7,5,2,'#111'); R(10,by+7,3,2,'#6ad8ff'); R(26,by+7,3,2,'#6ad8ff'); R(6,by+7,3,1,'#111'); R(36,by+7,3,1,'#111'); }
  });
}
let fontsReady=false;
function signBoard(lbl){
  ctx.font='6px "Press Start 2P", monospace'; const w=Math.ceil(ctx.measureText(lbl).width)+10;
  return cached(`sign${lbl}|${fontsReady}`, w+2, 40, ()=>{
    R(w/2-1,12,3,28,'#6b4220'); R(0,0,w,14,'#2a1606'); R(1,1,w-2,12,'#a0652a'); R(1,1,w-2,1,'#c98a4a'); text(lbl,w/2,4,'#fff4d6',6); });
}
/* Detailed mountains: sunlit and shadowed faces split along a ridge spine, jagged rock edges,
   gullies, textured rock, two-tone snow caps, warm sunset rim light, haze toward the base. */
const MTN_PAL = {   // lit, shadow, crease, snow-lit, snow-shadow, rim, haze, haze-amount
  far:  ['#6a5a8c','#463c6c','#3a3260','#f2e6f2','#b4a8d4','#ffb48a','#8a5a7e',0.45],
  mid:  ['#4c4c78','#2c2c50','#22223e','#eef0fa','#a4acd8','#ffa070','#5a4a72',0.30],
  big:  ['#4c4c78','#2c2c50','#22223e','#eef0fa','#a4acd8','#ffa070','#5a4a72',0.30],
  near: ['#2e3452','#1a1e36','#13162a','#d8deee','#8c96c0','#e0805e','#2a2a48',0.18],
};
function mountain(seed, pal){
  const sc = pal==='big'?1.35 : pal==='far'?1.25 : pal==='near'?0.6 : 1;
  const w=Math.round((170+hash(seed)*90)*sc), h=Math.round((80+hash(seed+1)*60)*sc);
  return cached(`mtn${seed}|${pal}`, w, h, ()=>{
    const C=MTN_PAL[pal].slice(0,7).map(c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]), haze=MTN_PAL[pal][7];
    const img=ctx.createImageData(w,h), d=img.data, px=w*(0.38+hash(seed+2)*0.24), half=w/2;
    const tops=new Array(w);
    for(let x=0;x<w;x++){
      const dd=Math.min(1,Math.abs(x-px)/(x<px?px:w-px));
      let top=h*Math.pow(1-dd,1.15);
      top += (hash(Math.floor(x/3)+seed*7)-0.5)*5*(1-dd*0.5) + Math.sin(x*0.13+seed)*3*(1-dd);   // jagged ridge
      if(hash(Math.floor(x/9)+seed*3)>0.8) top-=4*(1-dd);                                        // notches
      tops[x]=Math.max(0,Math.round(h-top));
    }
    const peakY=Math.min(...tops), lean=(hash(seed+3)-0.35)*0.5;
    for(let x=0;x<w;x++) for(let y=tops[x]; y<h; y++){
      const spine = px + (y-peakY)*lean + Math.sin(y*0.18+seed)*3;      // ridge line between lit and shaded faces
      const lit = x < spine;
      const snowLine = peakY + h*0.26 + (hash(Math.floor(x/4)+seed*5)-0.5)*8 + Math.sin(x*0.2)*3;
      let c;
      if(y < snowLine) c = lit ? C[3] : C[4];
      else {
        c = lit ? C[0] : C[1];
        const g = Math.sin(((x-spine)*(lit?0.9:-0.9) + y*0.7)*0.32 + seed);                        // diagonal gullies
        if(g>0.93 && hash(Math.floor((x*0.6+y)/9)*3.1+Math.floor(x/14)+seed)>0.45) c = lit ? C[2] : C[0];   // broken, irregular creases
        else if(hash(x*31.7+y*17.3+seed)>0.94) c = lit ? C[1] : C[2];                               // rock speckle
      }
      if(y===tops[x] || y===tops[x]+1 && lit) c = y < snowLine ? (lit?[255,255,255]:C[3]) : (lit? C[5] : C[0]); // sunset rim
      if(Math.abs(x-spine)<0.8 && y>snowLine) c = C[2];
      const k=Math.pow((y-peakY)/(h-peakY),2)*haze, i=(y*w+x)*4;                                   // haze toward the base
      d[i]=c[0]+(C[6][0]-c[0])*k; d[i+1]=c[1]+(C[6][1]-c[1])*k; d[i+2]=c[2]+(C[6][2]-c[2])*k; d[i+3]=255;
    }
    ctx.putImageData(img,0,0);
  });
}
/* Big Sur headlands the bridge spans between: scrubby hills that drop into the canyon as rock walls,
   with the highway cut along the hillside at deck height. side -1 = left of the bridge, +1 = right. */
function headland(side, deckY, waterY, bottom){
  const w=212, y0=deckY-62, h=bottom-y0, dY=deckY-y0, wY=waterY-y0;
  return cached(`head${side}|${deckY}|${waterY}|${bottom}`, w, h, ()=>{
    const img=ctx.createImageData(w,h), d=img.data, top=new Array(w);
    const P=(c)=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
    const Sd=P('#3f5630'), G=P('#7f9a56'), Gs=P('#56703e'), Gh=P('#a9c474'), Rk=P('#8c7c64'), Rs=P('#665844'), Rd=P('#4e4334'), Rd2=P('#a39276'), Rw=P('#b9b5ab'), Rl=P('#e2ded4'), Hz=P('#b4dce4');
    for(let x=0;x<w;x++){
      const u = side<0 ? x/(w-1) : 1-x/(w-1);                       // u=1 at the bridge end
      let tp = dY - 50*Math.exp(-(((u-0.45)/0.26)**2)) - 2 + (hash(Math.floor(x/3)+side*91)-0.5)*3;
      if(u<0.16) tp += (0.16-u)/0.16*(wY-dY+6);                      // far end slopes down to the sea
      if(u>0.97) tp = dY-1;
      top[x]=Math.round(tp);
    }
    for(let x=0;x<w;x++){
      const u = side<0 ? x/(w-1) : 1-x/(w-1), slope=(top[Math.min(w-1,x+1)]-top[Math.max(0,x-1)]);
      const litFace = slope>0;                                       // light from the upper left
      for(let y=Math.max(0,top[x]); y<h; y++){
        let c;
        const depth=y-top[x], wall = u>0.9 && y>dY+2, seaCliff = y>h-9;
        if(depth<2) c = litFace?Gh:G;
        else if(wall || seaCliff){                                     // canyon wall under the bridge end, sea cliffs at the waterline
          c = litFace?Rk:Rs; const n=hash(x*13.1+y*7.7+side*3);
          if(n>0.9) c=Rd; else if(n>0.83) c=Rd2;
          if((y+Math.floor(x/5))%9===0 && n>0.4) c=Rd;                // strata
          if(u>0.985) c=Rd;                                          // shadowed lip of the wall
        } else {                                                     // coastal scrub, darker further down the slope
          c = (litFace && depth<22)?G:Gs; const n=hash(x*5.3+y*11.9+side);
          if(n>0.9 || (depth>22 && n>0.7)) c=Sd; else if(n>0.82 && depth<22) c=Gh;
        }
        if(u>0.55 && y>=dY && y<dY+3) c = y===dY? Rl : Rw;          // highway cut into the hillside
        if(y>=h-2 && hash(x*3.3+y+side)>0.45) c = Rl;                // surf foam where the rock meets the sea
        const k=0.22, i=(y*w+x)*4;                                   // a touch of sea haze
        d[i]=c[0]+(Hz[0]-c[0])*k; d[i+1]=c[1]+(Hz[1]-c[1])*k; d[i+2]=c[2]+(Hz[2]-c[2])*k; d[i+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
  });
}
/* A larger, hazier coastal mountain that sits behind the gap between two headlands. */
function bigHill(deckY, bottom){
  const w=300, peak=104, y0=deckY-peak-4, h=bottom-y0, dY=deckY-y0;
  return cached(`bighill|${deckY}|${bottom}`, w, h, ()=>{
    const img=ctx.createImageData(w,h), d=img.data, top=new Array(w);
    const P=(c)=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
    const G=P('#7a965a'), Gs=P('#4f6a40'), Gh=P('#a4c07a'), Sd=P('#3e5434'), Rk=P('#8e8070'), Rs=P('#6a5e50'), Rl=P('#e2ded4'), Hz=P('#a8d2de');
    for(let x=0;x<w;x++){ const u=(x-w*0.47)/(w*0.5);
      let tp = h - (peak+dY-dY) - 4;                                   // start at the summit line
      tp = (y0+4+(1-Math.exp(-(u*u)*2.6))*(h-14)) - y0;                 // broad bell shape, base near the sea
      tp += (hash(Math.floor(x/3)+517)-0.5)*3 + Math.sin(x*0.09)*2;
      top[x]=Math.round(Math.max(0,tp)); }
    for(let x=0;x<w;x++){
      const slope=top[Math.min(w-1,x+1)]-top[Math.max(0,x-1)], lit=slope>0;
      for(let y=top[x]; y<h; y++){
        const depth=y-top[x], n=hash(x*5.7+y*9.1+3); let c;
        if(depth<2) c = lit?Gh:G;
        else if(y>h-9 || (depth>4 && depth<16 && Math.abs(x-w*0.47)<36 && n>0.35)){ c = lit?Rk:Rs; if(n>0.9) c=Rs; }   // rocky summit + sea cliffs
        else { c = (lit && depth<26)?G:Gs; if(n>0.9 || (depth>26 && n>0.72)) c=Sd; else if(n>0.83 && depth<26) c=Gh; }
        if(y>=h-2 && hash(x*3.3+y)>0.45) c=Rl;                                   // surf foam
        const k=0.34, i=(y*w+x)*4;                                               // further away: more haze
        d[i]=c[0]+(Hz[0]-c[0])*k; d[i+1]=c[1]+(Hz[1]-c[1])*k; d[i+2]=c[2]+(Hz[2]-c[2])*k; d[i+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
  });
}
/* Northern lights: rippling curtains drawn as 2-px columns, each a stretched copy of one
   pre-drawn vertical strip (purple fringe on top, green body, bright lower edge). */
function auroraStrip(){
  return cached('aurora', 1, 64, ()=>{
    for(let y=0;y<64;y++){
      let c, a;
      if(y<20){ c='#a060d8'; a=y/20*0.32; }
      else if(y<50){ c=y<30?'#6ad0c0':'#3fe39a'; a=0.32+(y-20)/30*0.45; }
      else if(y<55){ c='#b8ffd8'; a=0.9; }
      else { c='#3fe39a'; a=0.55*(1-(y-55)/9); }
      alpha(a); R(0,y,1,1,c);
    }
    alpha(1);
  });
}
function drawAurora(){
  const strip=auroraStrip(), keep=ctx.globalAlpha;
  [[0.52,0.05,0,1],[0.40,0.03,2.1,0.7]].forEach(([cy,par,seed,str])=>{
    for(let x=0;x<W;x+=2){
      const wx=x+cam*par;
      const base = GY*cy + Math.sin(wx*0.018+t*0.18+seed)*14 + Math.sin(wx*0.047-t*0.11+seed)*6;
      const hgt  = 46 + Math.sin(wx*0.031+t*0.27+seed)*16 + Math.sin(wx*0.09+seed)*6;
      let it = 0.25 + 0.6*Math.sin(wx*0.021-t*0.33+seed) + 0.4*Math.sin(wx*0.064+t*0.5+seed);
      if(hash(Math.floor(wx/2)+seed*7)>0.86) it+=0.35;                     // bright folds in the curtain
      it=clamp(it,0,1)*str; if(it<0.05) continue;
      ctx.globalAlpha=keep*it; ctx.drawImage(strip, x, Math.round(base-hgt), 2, Math.round(hgt));
    }
  });
  ctx.globalAlpha=keep;
}
function drawWater(top, bottom, par, pal='day'){
  const tile=waterTile(Math.floor(t*0.5)%4, pal), ox=mod(cam*par+t*0.6, 128);   // slow, gentle shimmer
  ctx.save(); ctx.beginPath(); ctx.rect(0,top,W,bottom-top); ctx.clip();
  for(let y=top; y<bottom; y+=32) for(let x=-ox; x<W; x+=128) ctx.drawImage(tile, Math.round(x), Math.round(y));
  ctx.restore();
  if(pal==='sunset'){
    // deepen to dark blue toward the shore (front), in soft pixel steps
    const d=bottom-top; blit(cached(`shore${W}x${d}`, W, d, ()=>{ for(let y=Math.round(d*0.25); y<d; y++){ const k=(y-d*0.25)/(d*0.75); alpha(Math.round((0.1+0.75*k)*12)/12); R(0,y,W,1,'#0e2a72'); } alpha(1); }), 0, top);
    // warm sky glow reflected near the horizon
    const g=['#ffbe6b','#f6955a','#e0706c','#b8507a']; for(let i=0;i<g.length;i++){ alpha(0.42-i*0.09); R(0,top+i*3,W,3,g[i]); } alpha(1);
    R(0,top,W,1,'#ffd89a');
  } else { R(0,top,W,1,'#cfe8ff'); R(0,top+1,W,1,'#8ec4f4'); }
  for(let i=0;i<Math.ceil(W/22);i++){ const tw=Math.sin(t*0.6+i*1.9); if(tw<0.55) continue;
    const x=mod(hash(i)*W*2-cam*par,W), y=top+4+hash(i+70)*(bottom-top-8);
    const gc=pal==='sunset'?'#ffe6b0':'#ffffff'; R(x,y,tw>0.85?3:2,1,gc); if(tw>0.85) R(x+1,y-1,1,3,gc); }
}
function cypress(x,b,s){ const c='#1d1530'; R(x+12,b-24,3,24,c); R(x+10,b-14,3,6,c); R(x-6,b-30,40,5,c); R(x,b-35,30,5,c); R(x+6,b-39,16,4,c); if(s>.5){R(x+26,b-24,14,4,c);} }
const BG = [
 // 0 Monterey Bay sunset
 () => {
  const hz=Math.round(GY*0.6);
  bands(['#2b1d4e','#3f2462','#5e2c75','#8a3a7e','#b8507a','#e0706c','#f6955a','#ffbe6b'],0,hz);
  stars(25, hz*0.3, 3);
  const sx=W*0.7-cam*0.02, sy=hz-4; disc(sx,sy,22,'#ffe08a');
  for(let i=0;i<4;i++) R(sx-24, sy-8+i*5, 48, 1+(i>>1), '#f6955a');
  drawWater(hz, GY, 0.2, 'sunset');
  for(let i=0;i<8;i++) R(sx-14+Math.sin(t*0.6+i)*2+i, hz+3+i*4, 28-i*3, 1, i%2?'#ffd06a':'#ffe9a8');
  repeat(0.12,640,(x,k)=>{ for(let i=0;i<70;i++){ const h=Math.round(20*Math.pow(1-i/70,0.6)); R(x+i,hz-h,1,h,'#3b2350'); }
    R(x+16,hz-36,6,16,'#f2efe6'); R(x+16,hz-30,6,2,'#c0392b'); R(x+15,hz-39,8,3,'#2b1d4e'); R(x+18,hz-42,2,3,'#2b1d4e');
    if(Math.sin(t*2)>0){ R(x+17,hz-38,4,2,'#fff6a0'); alpha(0.18); ctx.fillStyle='#fff6a0'; ctx.beginPath(); ctx.moveTo(x+19,hz-37); ctx.lineTo(x+90,hz-50); ctx.lineTo(x+90,hz-26); ctx.fill(); alpha(1);} });
  R(0,GY-12,W,12,'#2a2340');
  repeat(0.45,170,(x,k)=>{ if(hash(k)<0.3) return; cypress(x+hash(k+9)*60, GY-12, hash(k+3)); });
  for(let i=0;i<4;i++){ const gx=mod(t*14+i*130-cam*0.1, W+60)-30, gy=26+i*12+Math.sin(t*2+i)*3, f=Math.sin(t*9+i)>0?-1:1; R(gx,gy,2,1,'#1d1530'); R(gx+2,gy+f,2,1,'#1d1530'); R(gx-2,gy+f,2,1,'#1d1530'); }
 },
 // 1 Skill tree hills
 () => {
  bands(['#4f9cf5','#5aa8ff','#6ab4ff','#7cc0ff','#92ccff'],0,GY);
  repeat(0.15,150,(x,k)=>{ if(hash(k)<0.35) return; const y=18+hash(k+4)*60; disc(x+12,y,8,'#dbe9ff'); disc(x+23,y-4,10,'#dbe9ff'); disc(x+35,y,8,'#dbe9ff'); R(x+4,y,40,9,'#dbe9ff');
    disc(x+11,y-1,7,'#fff'); disc(x+22,y-5,9,'#fff'); disc(x+34,y-1,7,'#fff'); R(x+5,y-1,36,6,'#fff'); }, t*4);
  repeat(0.25,170,(x,k)=>{ const c=hill(60+hash(k)*40, 0.7, '#4f9a6a'); blit(c, x+85-(c.width>>1), GY-c.height+1); });
  repeat(0.4,230,(x,k)=>{ const c=hill(44+hash(k+2)*26, 0.75, '#5fb06a', '#7cc87a'); blit(c, x+110-(c.width>>1), GY-c.height+1); });
  repeat(0.6,120,(x,k)=>{ if(hash(k+7)<0.35) return; const c=oak(k%7, qs(0.9+hash(k)*0.6)); blit(c, x+hash(k+1)*50, GY-c.height+2); });
  repeat(0.8,90,(x,k)=>{ if(hash(k+5)<0.5) return; blit(bush(k%6,'day',hash(k)>0.6?'#e8344a':null), x+hash(k+2)*40, GY-17); });
 },
 // 2 Big Sur
 () => {
  bands(['#79c4da','#91d0e0','#acdde7','#c6e8ea','#e0f1ea'],0,GY);
  const hz=Math.round(GY*0.56); drawWater(hz, GY, 0.2);
  repeat(0.22,700,(x)=>{ const bx=x+140, by=hz-26;
    { const m=bigHill(by, hz+16); blit(m, bx+451-m.width*0.47, hz+16-m.height); }   // bigger mountain filling the gap between headlands
    blit(headland(-1, by, hz, hz+16), bx-8-200, by-62);     // hills the bridge connects to
    blit(headland(1, by, hz, hz+16), bx+198, by-62);
    R(bx-8,by,10,60,'#bdb8ae'); R(bx+200,by,10,60,'#bdb8ae');
    for(let i=0;i<=200;i++){ const ay=by+7+32*((i-100)/100)**2; R(bx+i,ay,1,3,'#e2ddd2'); if(i%10===0) R(bx+i,by+3,1,ay-by-3,'#d4cfc4'); }
    R(bx-8,by,218,3,'#efebe2'); R(bx-8,by-2,218,1,'#cfcac0');
    alpha(0.9); for(let i=0;i<7;i++){ const cx=mod(t*30+i*53,380)-95; R(bx+cx,by-3,3,2,['#e63946','#2ec4b6','#ffd23f','#ffffff'][i%4]); } alpha(1);   // cars drive on past the bridge along the coast road
  });
  const off=cam*0.35; for(let sx=-mod(off,6)-6; sx<W+6; sx+=6){ const k=Math.floor((sx+off)/6); const h=26+20*Math.sin(k*0.19)+10*hash(k); R(sx,GY-h,6,h,'#5d6b4c'); R(sx,GY-h,6,2,'#7f9160'); }
  alpha(0.35); repeat(0.3,260,(x)=>{ R(x,hz-6,180,5,'#fff'); R(x+30,hz-10,110,4,'#fff'); }, t*8); alpha(1);
  repeat(0.5,44,(x,k)=>{ if(hash(k)<0.3) return; const c=pine(k%6, qs(1.6+hash(k+1)*0.6), 'day'); blit(c, x, GY-c.height+2); });
  repeat(0.75,70,(x,k)=>{ if(hash(k)<0.4) return; const c=pine(k%6+10, qs(1.1+hash(k+3)*0.3), 'day'); blit(c, x+hash(k)*20, GY-c.height+2); });
  repeat(0.85,60,(x,k)=>{ if(hash(k+9)<0.55) return; blit(bush(k%6+20,'sea'), x+hash(k)*30, GY-17); });
 },
 // 3 Valkyrie fortress (night)
 () => {
  bands(['#04040c','#070a1c','#0b1030','#111a44','#18245a'],0,GY);
  stars(90, GY*0.65, 11);
  const mx=W*0.82-cam*0.02; disc(mx,28,11,'#f4f1d0'); disc(mx+5,25,10,'#070a1c');
  for(let i=0;i<3;i++){ const bx=mod(i*230-cam*0.3, W+240)-120, a=-Math.PI/2+Math.sin(t*0.7+i*2)*0.55;
    alpha(0.11); ctx.fillStyle='#fff8c8'; ctx.beginPath(); ctx.moveTo(bx,GY-40); ctx.lineTo(bx+Math.cos(a-0.08)*260,GY-40+Math.sin(a-0.08)*260); ctx.lineTo(bx+Math.cos(a+0.08)*260,GY-40+Math.sin(a+0.08)*260); ctx.fill(); alpha(1); }
  const jx=mod(t*55,W+500)-200; R(jx,46,14,2,'#2a3366'); R(jx+4,43,4,8,'#2a3366'); R(jx+12,44,3,3,'#2a3366'); alpha(0.3); R(jx-60,47,60,1,'#aab4e8'); alpha(1);
  const wt=GY-44; R(0,wt,W,GY-wt,'#1f2442'); repeat(0.4,10,(x)=>R(x,wt-5,5,5,'#1f2442'),0);
  repeat(0.4,180,(x,k)=>{ const tx=x+40; R(tx,GY-100,34,100,'#272d55'); for(let i=0;i<5;i++) R(tx+i*7,GY-105,4,5,'#272d55');
    for(let r=0;r<3;r++) for(let c=0;c<2;c++) R(tx+7+c*14,GY-86+r*22,5,7, hash(k*9+r*2+c+Math.floor(t*0.3))>0.45?'#ffd23f':'#0b1030');
    if(k%2===0){ const w=Math.max(2,Math.round(12*Math.abs(Math.cos(t*1.2+k)))); R(tx+16,GY-116,2,11,'#4a5290'); R(tx+17-w/2,GY-119,w,3,'#8a94d0'); }
    if(Math.sin(t*4+k)>0) R(tx+16,GY-108,2,2,'#ff4040'); });
  alpha(0.08); for(let y=0;y<GY;y+=3) R(0,y,W,1,'#7dff9a'); alpha(1);
 },
 // 4 Snap city (dusk)
 () => {
  bands(['#1e1442','#34195e','#5a2380','#8a3488','#c25a7e','#ee8a68','#ffc25a'],0,GY);
  stars(30, GY*0.25, 21);
  repeat(0.25,34,(x,k)=>{ const c=farBuilding(k); blit(c, x, GY-c.height); });
  repeat(0.5,54,(x,k)=>{ const c=nearBuilding(k), h=c.height-26; blit(c, x, GY-c.height);
    const fk=Math.floor(t*3); if(hash(k*7+fk)>0.82){ const rows=Math.max(1,Math.floor((h-12)/8)); R(x+5+8*Math.floor(hash(k+fk)*5), GY-h+6+8*Math.floor(hash(k*3+fk)*rows), 4,4,'#ffffff'); } });
 },
 // 5 ML lab
 () => {
  R(0,0,W,GY,'#07111f');
  const off=cam*0.3; for(let x=-mod(off,24);x<W;x+=24) R(x,0,1,GY,'#0d2238'); for(let y=8;y<GY;y+=24) R(0,y,W,1,'#0d2238');
  for(let i=0;i<34;i++){ const x=mod(i*29-cam*0.15,W), y=mod(t*16*(0.5+hash(i))+hash(i+7)*GY,GY); const one=hash(i+3)>0.5; alpha(0.55);
    if(one) R(x,y,1,4,'#1f8a72'); else { R(x,y,3,1,'#1f8a72'); R(x,y+3,3,1,'#1f8a72'); R(x,y,1,4,'#1f8a72'); R(x+2,y,1,4,'#1f8a72'); } alpha(1); }
  repeat(0.35,300,(x,k)=>{ const layers=[3,5,5,2], top=GY*0.12, bot=GY-48, pts=[];
    layers.forEach((n,li)=>{ pts.push([]); for(let j=0;j<n;j++) pts[li].push([x+30+li*62, top+(bot-top)*(j+1)/(n+1)]); });
    ctx.lineWidth=1; alpha(0.28); ctx.strokeStyle='#2ec4b6'; ctx.beginPath();
    for(let li=0;li<3;li++) for(const a of pts[li]) for(const b of pts[li+1]){ ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); } ctx.stroke(); alpha(1);
    for(let li=0;li<3;li++){ const ph=mod(t*0.9+li*0.33+hash(k)*3,1); const a=pts[li][Math.floor(hash(k+li+Math.floor(t*0.9+li*0.33))*pts[li].length)], b=pts[li+1][Math.floor(hash(k*3+li+Math.floor(t*0.9+li*.33))*pts[li+1].length)];
      R(a[0]+(b[0]-a[0])*ph-1, a[1]+(b[1]-a[1])*ph-1, 3,3,'#b8fff6'); }
    pts.flat().forEach((p,i)=>{ disc(p[0],p[1],4,'#0f3b44'); disc(p[0],p[1],3,'#2ec4b6'); R(p[0]-1,p[1]-1,2,2, Math.sin(t*3+i)>0?'#e6fffb':'#7fe8dd'); }); });
 },
 // 6 Academy (Lund winter)
 () => {
  bands(['#04061a','#080d2a','#0c143a','#111c4a','#16245a','#1c2c66'],0,GY);   // winter night
  stars(90, GY*0.75, 61);
  drawAurora();
  repeat(0.2,560,(x)=>{ const b=GY-22, c='#26304f', d='#1e2742';
    R(x+60,b-92,22,92,c); R(x+90,b-92,22,92,c); tri(x+71,b-122,24,30,d); tri(x+101,b-122,24,30,d); R(x+70,b-124,2,3,'#ffd88a'); R(x+100,b-124,2,3,'#ffd88a');
    R(x+112,b-58,96,58,c); for(let i=0;i<10;i++) R(x+110+i,b-58-i,100-2*i,1,d); disc(x+214,b-34,14,c); R(x+200,b-34,28,34,c);
    [68,98].forEach(o=>{ R(o+x,b-74,6,12,'#ffd88a'); R(o+x+1,b-75,4,1,'#ffd88a'); R(o+x,b-40,6,12,'#ffc870'); });
    for(let i=0;i<5;i++) R(x+122+i*18,b-44,5,12,'#ffd88a'); disc(x+86,b-60,4,'#ffe7a8');
    R(x+60,b-92,22,2,'#d8e4ff'); R(x+90,b-92,22,2,'#d8e4ff'); R(x+108,b-58,100,2,'#d8e4ff'); });
  R(0,GY-22,W,22,'#b4c4e2'); R(0,GY-22,W,2,'#dce8ff');
  alpha(0.14); R(0,GY-22,W,10,'#6affb8'); alpha(1);   // aurora glow on the snow
  repeat(0.5,40,(x,k)=>{ if(hash(k)<0.3) return; const c=pine(k%6+30, qs(0.9+hash(k+5)*0.5), 'snow'); blit(c, x, GY-c.height-4); });
  repeat(0.75,64,(x,k)=>{ if(hash(k+2)<0.45) return; const c=pine(k%6+40, qs(1.2+hash(k+1)*0.4), 'snow'); blit(c, x+hash(k)*24, GY-c.height+2); });
  for(let i=0;i<110;i++){ const sp=10+hash(i)*22; const x=mod(hash(i+1)*W*1.5-cam*0.7+Math.sin(t+i)*6, W), y=mod(hash(i+2)*GY+t*sp, GY); R(x,y,hash(i+3)>0.7?2:1,hash(i+3)>0.7?2:1,'#ffffff'); }
 },
 // 7 Base camp
 () => {
  bands(['#0f1630','#1c2550','#2e3570','#4f3d78','#8a4a6e','#d9725e','#f2a15a'],0,GY);
  stars(40, GY*0.3, 31);
  // just three big snowy mountains spread across the background (tallest in the middle, drawn last)
  // they keep a minimum spacing so they never squeeze together on narrow screens; when the screen is too narrow
  // to show all three, the view pans across them as you walk through Base Camp (left one first, right one last)
  { const sp=Math.max(W*0.33, 190), extra=sp-W*0.33, u=clamp((cam+W*0.3-7*Z)/Z,0,1), shift=(u-0.5)*(120+2*extra);
    [[17,-1],[12,1],[35,0]].forEach(([sd,i])=>{ const c=mountain(sd,'big'); blit(c, W/2 + i*sp - c.width/2 - shift, GY-c.height+6); }); }
  repeat(0.45,26,(x,k)=>{ const h=26+hash(k)*30; tri(x+10,GY-h,16,h,'#141d33'); R(x+9,GY-4,2,4,'#141d33'); });
  repeat(0.65,70,(x,k)=>{ const v=hash(k+4); if(v<0.25) return; const c = v<0.6 ? pine(k%6+50, qs(1.2+hash(k)*0.5), 'dusk') : oak(k%7+20, qs(0.9+hash(k)*0.4), 'dusk'); blit(c, x+hash(k+1)*30, GY-c.height+2); });
  for(let i=0;i<14;i++){ const x=mod(hash(i)*W*2-cam*0.6+Math.sin(t*0.7+i)*10,W), y=GY-12-hash(i+9)*50+Math.sin(t*1.3+i)*4; if(Math.sin(t*2+i*1.9)>0.2) R(x,y,1,1,'#d4ff7a'); }
 },
 // 8 Castle night + fireworks
 () => {
  bands(['#05030f','#0c0826','#160f3c','#231a52','#33256a'],0,GY);
  stars(100, GY*0.7, 41);
  const mx=W*0.18-cam*0.02; disc(mx,30,12,'#f7f3d8'); R(mx-4,26,3,3,'#d8d3b0'); R(mx+3,32,4,3,'#d8d3b0');
  repeat(0.2,200,(x,k)=>{ const c=hill(60+hash(k)*30, 0.5, '#140f30'); blit(c, x+100-(c.width>>1), GY-c.height+1); });
  for(const p of sparks){ alpha(clamp(p.life,0,1)); R(p.x,p.y,1+(p.life>0.6),1+(p.life>0.6),p.c); } alpha(1);
 },
];

/* ================= ground tiles ================= */
const TILE = {
  sand:   {top:'#f2d08a', th:3, body:'#d9b26a', dot:'#c49a52', pat:'speck'},
  grass:  {top:'#4fc24f', th:4, body:'#b0602c', dot:'#7a3e1a', pat:'brick', edge:'#2e8b3a'},
  cliff:  {top:'#7bb661', th:4, body:'#7a6a58', dot:'#5a4c3e', pat:'rock', edge:'#4f7a3e'},
  metal:  {top:'#9aa6bc', th:3, body:'#566078', dot:'#3a4256', pat:'plate'},
  street: {top:'#b8b8c8', th:5, body:'#34344a', dot:'#ffd23f', pat:'lane', edge:'#7a7a90'},
  circuit:{top:'#2ec4b6', th:2, body:'#0d3b2e', dot:'#1f8a72', pat:'trace'},
  snow:   {top:'#ffffff', th:5, body:'#9fb4d0', dot:'#7f94b4', pat:'brick', edge:'#d8e4f4'},
  forest: {top:'#3f8f4f', th:4, body:'#5a3a22', dot:'#3f2816', pat:'speck', edge:'#2a6a38'},
  stone:  {top:'#a8a8b8', th:3, body:'#7a7a8c', dot:'#5a5a6a', pat:'brick'},
};
const GRASSY = {
  grass:  {g:['#2a6e28','#3f9434','#5cb444','#94d860'], d:['#8e5c34','#6e4426','#b07a4a','#4e2e18'], dirt:true},
  forest: {g:['#163e22','#245a30','#357440','#56945a'], d:['#5a3a22','#42291a','#74502e','#2e1c10'], dirt:true},
  cliff:  {g:['#3a6e30','#5a9440','#7bb661','#b0d880'], d:['#8a7a66','#6e604e','#a89a82','#4e4234'], dirt:false},
};
function groundTile(type, v){
  const gh=H-GY, th=gh+5, y0=5;
  return cached(`g_${type}_${v}_${gh}`, 16, th, ()=>{
    const rnd=n=>hash(v*97.3+n*13.7+type.length*3.1), d=TILE[type];
    if(GRASSY[type]){
      const {g,d:dd,dirt}=GRASSY[type];
      R(0,y0,16,th-y0,dd[0]);
      for(let i=0;i<70;i++){ const x=Math.floor(rnd(i)*16), y=y0+6+Math.floor(rnd(i+200)*(th-y0-6)); R(x,y,dirt?2:3,1, rnd(i+400)>0.5?dd[1]:dd[2]); }
      if(dirt) for(let i=0;i<3;i++){ const x=Math.floor(rnd(i+600)*12)+1, y=y0+9+Math.floor(rnd(i+700)*(th-y0-12)); R(x,y,3,2,dd[3]); R(x,y,2,1,dd[2]); R(x+1,y,1,1,'#d8b088'); }
      else for(let y=y0+10;y<th;y+=7+Math.floor(rnd(y)*4)) { R(0,y,16,1,dd[3]); R(Math.floor(rnd(y+1)*10),y-1,5,1,dd[2]); }
      R(0,y0,16,5,g[1]); R(0,y0,16,1,g[2]);
      for(let i=0;i<10;i++) R(Math.floor(rnd(i+800)*15), y0+1+Math.floor(rnd(i+900)*4), 2, 1, rnd(i+950)>0.5?g[2]:g[0]);
      for(let x=0;x<16;x++){ const dl=Math.floor(rnd(x+1000)*3); R(x,y0+5,1,dl+1,g[0]); if(dl>1) R(x,y0+5,1,1,g[1]); }
      for(let x=0;x<16;x++){ const hb=Math.floor(rnd(x+1100)*5); if(hb>0){ R(x,y0-hb,1,hb,x%2?g[1]:g[2]); if(hb>2) R(x,y0-hb,1,1,g[3]); } }
      R(0,y0+6+Math.floor(rnd(5)*2),16,1,'rgba(0,0,0,0.12)');
      return;
    }
    if(type==='sand'){
      R(0,y0,16,th-y0,'#e6c48a'); R(0,y0,16,2,'#f6e0a8'); R(0,y0+2,16,1,'#d8b478');
      for(let i=0;i<40;i++) R(Math.floor(rnd(i)*16), y0+3+Math.floor(rnd(i+50)*(th-y0-3)), 1,1, rnd(i+90)>0.5?'#d2a868':'#f4dcaa');
      if(rnd(300)>0.6){ const x=2+Math.floor(rnd(301)*10), y=y0+8+Math.floor(rnd(302)*(th-y0-12)); R(x,y,3,2,'#f2b8a8'); R(x+1,y,1,1,'#ffe0d8'); }
      for(let x=0;x<16;x++) if(rnd(x+400)>0.75) R(x,y0-1,1,1,'#f6e0a8');
      return;
    }
    if(type==='snow'){
      R(0,y0,16,th-y0,'#c8d8ec'); R(0,y0,16,7,'#f2f7fd'); R(0,y0+7,16,1,'#dfe9f6');
      for(let x=0;x<16;x++){ const hb=Math.floor(rnd(x+10)*3); if(hb) R(x,y0-hb,1,hb,'#ffffff'); }
      for(let i=0;i<30;i++) R(Math.floor(rnd(i)*15), y0+9+Math.floor(rnd(i+40)*(th-y0-9)), 2,1, rnd(i+80)>0.5?'#a8bcd8':'#e0ebf8');
      for(let i=0;i<6;i++) R(Math.floor(rnd(i+120)*15), y0+2+Math.floor(rnd(i+130)*4), 1,1,'#ffffff');
      return;
    }
    if(type==='stone'){
      R(0,y0,16,th-y0,'#3e3e4c');
      for(let row=0, y=y0; y<th; row++, y+=8){ const off=(row+v)%2?0:8;
        for(let x=-off; x<16; x+=16){ const ww=15, hh=7; R(x+1,y+1,ww-1,hh-1,'#8e8ea2'); R(x+1,y+1,ww-1,1,'#b4b4c6'); R(x+1,y+1,1,hh-1,'#a4a4b6'); R(x+ww-1,y+2,1,hh-2,'#6e6e82'); R(x+2,y+hh-1,ww-2,1,'#6e6e82');
          if(rnd(row*5+x)>0.6) R(x+4+Math.floor(rnd(row+x)*6),y+3,2,1,'#7a7a8e'); } }
      R(0,y0,16,1,'#c4c4d4');
      return;
    }
    // metal / street / circuit keep their look, drawn into the tile
    R(0,y0,16,th-y0,d.body); R(0,y0,16,d.th,d.top); if(d.edge) R(0,y0+d.th,16,1,d.edge);
    for(let y=y0+d.th+1, r=0; y<th; y+=8, r++){
      if(d.pat==='plate'){ if(r%2===0){ R(0,y,16,1,d.dot); R(2,y+3,1,1,'#c0c8d8'); R(13,y+3,1,1,'#c0c8d8'); } R(15,y,1,8,d.dot); }
      else if(d.pat==='lane'){ if(r===1 && v%2===0) R(2,y+2,12,2,d.dot); for(let k=0;k<3;k++) R(Math.floor(rnd(r*7+k)*15), y+Math.floor(rnd(r*3+k)*7),1,1,'#42425a'); }
      else if(d.pat==='trace'){ const hh=rnd(r); if(hh>.5) R(0,y+3,16,1,d.dot); if(hh>.75){ R(7,y,1,8,d.dot); R(6,y+2,3,3,'#ffd23f'); } }
    }
  });
}
function drawGround(){
  for(let wx=Math.floor(cam/16)*16; wx<cam+W+16; wx+=16){
    const z=clamp(Math.floor(wx/Z),0,NZ-1), i=Math.floor(wx/16);
    blit(groundTile(ZONES[z].ground, Math.floor(hash(i*3.7)*4)), wx-cam, GY-5);
  }
}

/* ================= props ================= */
function drawProp(p){
  const x=p.x-cam; if(x<-140||x>W+40) return; const b=GY;
  switch(p.type){
    case 'sign': { blit(signBoard(ZONES[p.z].sign), x, b-38); break; }
    case 'umbrella': { R(x+15,b-34,2,34,'#eee'); for(let i=0;i<8;i++) R(x+16-(i*2+2), b-38+i, (i*2+2)*2, 1, i%2?'#e63946':'#fff'); R(x-6,b-3,22,3,'#2ec4b6'); R(x+30,b-26,6,26,'#ffd23f'); R(x+31,b-25,4,24,'#e67e22'); break; }
    case 'bush': { disc(x+8,b-5,6,'#2e9b3e'); disc(x+18,b-7,8,'#3fb44f'); disc(x+28,b-5,6,'#2e9b3e'); R(x+2,b-4,32,4,'#3fb44f'); break; }
    case 'desk': { R(x,b-16,40,3,'#8a5a2b'); R(x+3,b-13,3,13,'#6b4220'); R(x+34,b-13,3,13,'#6b4220'); R(x+12,b-26,18,10,'#2b2b3a'); R(x+13,b-25,16,8,'#0d1b2a'); R(x+10,b-17,22,1,'#9a9ab0');
      for(let i=0;i<3;i++) R(x+14, b-24+i*2, 4+Math.floor(hash(i+Math.floor(t*2))*10), 1, ['#2ec4b6','#ffd23f','#e84a5f'][i]); text('OPEN',x+20,b-40,'#ffd23f',6); break; }
    case 'kiosk': { R(x,b-24,18,24,'#3a4170'); R(x+2,b-22,14,10,'#06200f'); for(let i=0;i<3;i++) R(x+3,b-20+i*3,Math.floor(4+hash(i+Math.floor(t*3)+x)*9),1,'#3cff7a'); R(x+3,b-8,12,2,'#2a3060'); break; }
    case 'lamp': { R(x,b-44,2,44,'#2a2a3a'); R(x-4,b-46,10,3,'#2a2a3a'); R(x-3,b-43,8,2,'#ffe9a0'); alpha(0.16); tri(x+1,b-41,30,41,'#ffe9a0'); alpha(1); break; }
    case 'rack': { R(x,b-40,20,40,'#1b2a3a'); R(x+1,b-39,18,38,'#0e1824'); for(let r=0;r<6;r++){ R(x+3,b-36+r*6,14,3,'#22364a'); R(x+14,b-35+r*6,2,1, Math.sin(t*6+r*2+x)>0?'#3cff7a':'#ff5a5a'); R(x+11,b-35+r*6,1,1,'#2ec4b6'); } break; }
    case 'snowman': { disc(x+10,b-7,7,'#fff'); disc(x+10,b-18,5,'#fff'); disc(x+10,b-26,4,'#fff'); R(x+9,b-27,1,1,'#000'); R(x+11,b-27,1,1,'#000'); R(x+12,b-25,3,1,'#f08a24');
      R(x+6,b-32,9,2,'#1c1a2e'); R(x+8,b-37,5,5,'#1c1a2e'); R(x+3,b-21,3,1,'#6b4220'); R(x+15,b-21,4,1,'#6b4220'); R(x+6,b-22,9,2,'#e63946'); break; }
    case 'pine': { R(x+9,b-6,3,6,'#3b2a20'); for(let j=0;j<3;j++){ tri(x+10,b-34+j*9,10+j*7,14,'#2d6a4e'); R(x+10-(4+j*3),b-21+j*9,8+j*6,1,'#fff'); } break; }
    case 'truck': { // blue FJ Cruiser: white roof, near-vertical windshield, round lights, rear spare
      const bl='#1f6fd1', hi='#5a9af0', sh='#14509c', gl='#9fd8ff', blk='#1c1a2e', wh='#f2f2f2';
      R(x+10,b-40,30,4,'#e07a5f'); R(x+10,b-40,30,1,'#ffa98a'); R(x+7,b-36,36,1,blk); R(x+9,b-35,1,2,blk); R(x+40,b-35,1,2,blk);
      R(x+6,b-33,40,3,wh); R(x+6,b-30,40,11,bl);
      R(x+8,b-29,8,6,gl); R(x+17,b-29,11,6,gl); R(x+30,b-29,12,6,gl); R(x+16,b-29,1,7,wh); R(x+28,b-29,2,7,bl);
      R(x+42,b-31,3,12,gl); R(x+44,b-31,1,12,sh); R(x+8,b-29,8,1,'#d8f0ff'); R(x+30,b-29,12,1,'#d8f0ff');
      R(x+2,b-19,52,9,bl); R(x+44,b-22,9,3,bl); R(x+2,b-19,52,1,hi); R(x+2,b-12,52,2,sh); R(x+28,b-18,1,6,sh); R(x+24,b-17,3,1,blk);
      R(x+53,b-21,2,9,blk); R(x+54,b-20,1,2,'#9a9ab0'); disc(x+52,b-17,2,'#fff6c0'); R(x+51,b-12,1,1,'#ff9a2a');
      R(x+50,b-11,6,3,blk); R(x,b-11,4,3,blk); R(x-1,b-25,4,11,blk); R(x-1,b-21,1,3,'#5a5a6a'); R(x+1,b-19,1,2,'#ff4040');
      [13,42].forEach(wx=>{ disc(x+wx,b-8,8,blk); R(x+wx-8,b-9,1,2,'#2e2e3c'); R(x+wx+7,b-9,1,2,'#2e2e3c'); R(x+wx-2,b-1,5,1,'#2e2e3c');
        disc(x+wx,b-8,3,'#3a3a4a'); disc(x+wx,b-8,1,'#9a9ab0'); });
      R(x+4,b-17,19,3,blk); R(x+33,b-17,19,3,blk); break; }
    case 'fire': { R(x,b-3,18,3,'#6b4220'); R(x+3,b-5,12,2,'#8a5a2b'); for(let i=0;i<6;i++){ const h=6+Math.floor(hash(i+Math.floor(t*10))*8); R(x+3+i*2,b-5-h,2,h,i%2?'#ffd23f':'#ff7a2a'); }
      alpha(0.14); disc(x+9,b-8,20,'#ffb050'); alpha(1); R(x-14,b-5,10,5,'#2a1a10'); R(x-14,b-5,10,1,'#4a3020'); R(x+24,b-6,10,6,'#2a1a10');
      spr(GF, x-18, b-26+(Math.sin(t*1.6)>0.92?1:0));
      if(Math.abs(hx-(x+cam-10))<46){ const ph=mod(t*0.8,1), hy=b-34-ph*14, hxp=x-10+Math.sin(ph*9)*2; alpha(1-ph);
        R(hxp,hy,2,1,'#ff5a7a'); R(hxp+3,hy,2,1,'#ff5a7a'); R(hxp-1,hy+1,7,1,'#ff5a7a'); R(hxp,hy+2,5,1,'#ff5a7a'); R(hxp+1,hy+3,3,1,'#ff5a7a'); R(hxp+2,hy+4,1,1,'#ff5a7a'); alpha(1); }
      break; }
    case 'hoop': { R(x+2,b-56,3,56,'#5a5a6a'); R(x+5,b-54,8,2,'#5a5a6a'); R(x+12,b-64,4,20,'#fff'); R(x+12,b-64,4,1,'#ccc'); R(x+14,b-50,12,2,'#ff6a1a');
      for(let i=0;i<4;i++) R(x+15+i*3,b-48,1,6,'#fff'); const ph=mod(t*1.4,1), by=b-8-Math.abs(Math.sin(ph*Math.PI))*26; disc(x+30,by,3,'#e8742a'); R(x+29,by-3,1,7,'#7a3a10'); break; }
    case 'golf': { for(let dx=-18;dx<=18;dx++){ const h=6*Math.sqrt(1-(dx/18)**2); R(x+18+dx,b-h,1,h,'#4fd06a'); } R(x+20,b-34,1,30,'#fff'); const wv=Math.sin(t*5)>0?1:0; R(x+21,b-34,9,3,'#e63946'); R(x+21,b-31,6+wv,2,'#e63946'); R(x+8,b-7,2,2,'#fff'); break; }
    case 'tripod': { R(x+6,b-20,1,20,'#2a2a3a'); R(x+2,b-14,1,14,'#2a2a3a'); R(x+10,b-14,1,14,'#2a2a3a'); R(x,b-28,14,9,'#1c1a2e'); disc(x+7,b-24,3,'#3a3f6a'); disc(x+7,b-24,1,'#9fd8ff');
      if(mod(t,3)<0.08){ alpha(0.8); disc(x+7,b-24,10,'#fff'); alpha(1);} R(x+10,b-30,3,2,'#1c1a2e'); break; }
    case 'flag': { R(x,b-112,2,104,'#d8d8e0'); disc(x+1,b-114,3,'#ffd23f'); R(x-5,b-8,12,8,'#5a3a22'); R(x-5,b-8,12,1,'#8a5a2b');
      const fy=b-108+flagProg*86; R(x-14,fy,14,10,'#2ec4b6'); R(x-12,fy+2,2,6,'#fff'); R(x-10,fy+4,1,2,'#fff'); R(x-9,fy+2,1,2,'#fff'); R(x-9,fy+6,1,2,'#fff'); R(x-14,fy,14,1,'#7fe8dd'); break; }
    case 'castle': { const c='#8a8a9c', d='#6a6a7c';
      R(x,b-56,120,56,c); for(let i=0;i<10;i++) R(x+i*12+2,b-62,8,6,c);
      R(x+36,b-94,48,38,c); for(let i=0;i<5;i++) R(x+37+i*10,b-100,6,6,c);
      for(let r=0;r<7;r++) for(let k=0;k<10;k++) R(x+k*12+(r%2?6:0),b-54+r*8,1,7,d);
      for(let r=0;r<7;r++) R(x,b-48+r*8,120,1,d);
      R(x+52,b-26,16,26,'#0a0712'); disc(x+60,b-26,8,'#0a0712'); R(x+44,b-84,6,10,'#0a0712'); R(x+70,b-84,6,10,'#0a0712');
      if(clear){ R(x+44,b-84,6,10,'#ffd23f'); R(x+70,b-84,6,10,'#ffd23f'); }
      R(x+59,b-124,2,30,'#d8d8e0'); const ry=b-122+ (1-flagProg)*20; R(x+61,ry,12,8,'#e63946'); text('★',x+67,ry,'#ffd23f',6); break; }
  }
}

/* ================= state ================= */
let tpPending=false, warpFx=0, hx=START, target=START, vx=0, facing=false, walkAcc=0, jt=1, score=0, nBits=0, nBugs=0;
let flagProg=0, clear=false, lastZone=-1, lastCard=-1, last=performance.now(), fwTimer=0;
const floats=[], sparks=[];
function pop(txt,x,y,c){ floats.push({txt,x,y,c,life:1.4}); }
function hop(){ if(jt>=0.6) jt=0; }

let pageMax=1;
function measure(){ pageMax=Math.max(1,document.documentElement.scrollHeight-innerHeight); }
function resize(){
  S = Math.max(2, Math.floor(Math.min(innerHeight/290, innerWidth/190)));   // more, smaller pixels: higher-resolution world
  W = Math.ceil(innerWidth/S); H = Math.ceil(innerHeight/S);
  cvs.width=W; cvs.height=H; ctx.imageSmoothingEnabled=false;
  GY = H - 40;
  const root=document.documentElement.style;
  root.setProperty('--reserve', ((H-GY)+62)*S + 'px');
  root.setProperty('--hud', Math.max(54, document.querySelector('.hud').offsetHeight+6) + 'px');
  document.getElementById('track').style.height = (NZ*1.5*innerHeight + innerHeight) + 'px';
}
addEventListener('resize', resize);

/* progress bar */
const progEl=document.getElementById('progress'), fillEl=document.getElementById('fill'), pctEl=document.getElementById('pct');
let lastPct=-1;
function teleport(y){ tpPending=true; scrollTo({top:y, behavior:'instant'}); }
document.getElementById('again').addEventListener('click',()=>teleport(0));
addEventListener('keydown',e=>{
  if(e.target.closest && e.target.closest('a,button,input')) return;
  if(e.key==='ArrowRight'||e.key==='d'){ scrollBy({top:90}); e.preventDefault(); }
  if(e.key==='ArrowLeft'||e.key==='a'){ scrollBy({top:-90}); e.preventDefault(); }
});

const cards=[...document.querySelectorAll('.card')];
// "scroll to view more" hint inside each dialog box; hidden for good once that box is scrolled
cards.forEach(c=>{ const m=document.createElement('div'); m.className='more'; m.setAttribute('aria-hidden','true'); m.innerHTML='<span>▼ SCROLL TO VIEW MORE ▼</span>'; c.appendChild(m);
  c.addEventListener('scroll',()=>{ if(c.scrollTop>8) c.classList.add('scrolled'); },{passive:true}); });
function checkOverflow(c){ c.classList.toggle('scrollable', c.scrollHeight - c.clientHeight > 12 || (c.classList.contains('scrollable') && c.scrollHeight - c.clientHeight > 0)); }
// "scroll to start" disappears as soon as the visitor starts scrolling
const startHint=document.getElementById('startHint');
addEventListener('scroll',()=>{ if(startHint && scrollY>8) startHint.classList.add('gone'); },{passive:true});
const $=id=>document.getElementById(id);
const hud={score:$('score'),bits:$('bits'),bugs:$('bugs'),year:$('year')};
let hudCache='';

/* ================= main loop ================= */
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now; t+=dt;
  const maxS=pageMax;
  const p=clamp(scrollY/maxS,0,1);
  target = START + p*(END-START);
  let prev=hx;
  if(tpPending){ tpPending=false; hx=prev=target; jt=1; warpFx=1; }
  hx=target;   // follow the scroll exactly: the hero stops the moment scrolling stops
  vx=hx-prev; if(Math.abs(vx)>0.05) facing = vx<0; walkAcc+=Math.abs(vx);
  if(jt<1) jt=Math.min(1, jt+dt/0.42);

  const hs=Math.round(W*0.3);
  cam = clamp(hx-hs, 0, L-W);

  // interactions (crossings)
  for(const bl of blocks){ bl.bump=Math.max(0,bl.bump-dt*5); if(!bl.used && (prev-bl.x-8)*(hx-bl.x-8)<=0 && prev!==hx){ bl.used=true; bl.bump=1; hop(); score+=50; pop(bl.word, bl.x+8, GY-70, '#ffd23f'); } }
  for(const bg of bugs){ const bx0=bg.x; if(!bg.dead){ bg.x = bg.home + Math.sin(t*0.9+bg.seed)*20; bg.fx = Math.cos(t*0.9+bg.seed)<0; }
    if(!bg.dead && (prev-bx0-5)*(hx-bg.x-5)<=0 && Math.abs(hx-bg.x-5)<30){ bg.dead=true; hop(); score+=100; nBugs++; pop('BUG FIXED!', bg.x+5, GY-36, '#7dff9a'); } }
  for(const c of coins){ if(!c.got && (prev-c.x-3)*(hx-c.x-3)<=0 && prev!==hx){ c.got=true; c.pop=1; nBits++; score+=10; } if(c.pop>0) c.pop-=dt*2.5; }
  if(!clear && hx>=FLAG_X){ clear=true; pop('COURSE CLEAR!', FLAG_X, GY-130, '#ffd23f'); score+=1000; }
  if(clear) flagProg=Math.min(1,flagProg+dt*0.9);
  for(const f of floats){ f.y-=dt*14; f.life-=dt; } while(floats.length && floats[0].life<=0) floats.shift();

  // fireworks
  const zf = hx/Z, z = clamp(Math.floor(zf),0,NZ-1);
  if(clear && z===NZ-1 && !reduce){ fwTimer-=dt; if(fwTimer<=0){ fwTimer=0.5+Math.random()*0.5; const fx=W*(0.25+Math.random()*0.7), fy=GY*(0.38+Math.random()*0.22), col=['#ffd23f','#2ec4b6','#e84a5f','#ffffff','#9b7bff'][Math.floor(Math.random()*5)];
      for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, s=30+Math.random()*25; sparks.push({x:fx,y:fy,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1.3,c:col}); } } }
  for(const s of sparks){ s.x+=s.vx*dt; s.y+=s.vy*dt; s.vy+=40*dt; s.vx*=0.98; s.life-=dt; }
  for(let i=sparks.length-1;i>=0;i--) if(sparks[i].life<=0) sparks.splice(i,1);

  /* ---- draw ---- */
  ctx.globalAlpha=1; BA=1;
  const local = zf - Math.floor(zf);
  BG[z]();
  if(z<NZ-1 && local>0.8){ BA=(local-0.8)/0.2; ctx.globalAlpha=BA; BG[z+1](); BA=1; ctx.globalAlpha=1; }
  drawGround();
  drawDecor();
  for(const pr of props) drawProp(pr);
  for(const c of coins){ const x=c.x-cam; if(x<-10||x>W+10) continue; if(c.got){ if(c.pop>0){ alpha(c.pop); R(x,GY-c.yo-14-(1-c.pop)*16,4,6,'#ffd23f'); alpha(1);} continue; }
    const w=Math.max(1,Math.round(5*Math.abs(Math.cos(t*4+c.x*0.05)))); const y=GY-c.yo-8; R(x+3-w/2,y,w,7,'#ffd23f'); R(x+3-w/2,y+1,Math.max(1,w-1),5,'#e8a800'); if(w>2) R(x+3-w/2+1,y+1,1,5,'#fff2a8'); }
  for(const bl of blocks){ const x=bl.x-cam; if(x<-20||x>W+20) continue; const y=GY-58-Math.sin(bl.bump*Math.PI)*5;
    if(!bl.used){ R(x,y,16,16,'#5a3200'); R(x+1,y+1,14,14,'#e0a030'); R(x+1,y+1,14,1,'#ffd27a'); R(x+1,y+1,1,14,'#ffd27a'); R(x+14,y+2,1,13,'#a86a10'); R(x+2,y+14,13,1,'#a86a10');
      const sh=Math.sin(t*4+bl.x)>0.6?'#fff':'#5a3200'; GLY.forEach((r,ry)=>{ for(let k=0;k<r.length;k++) if(r[k]==='#') R(x+3+k,y+6+ry,1,1,sh); }); }
    else { R(x,y,16,16,'#3a2a1a'); R(x+1,y+1,14,14,'#8a6a4a'); R(x+2,y+2,1,1,'#3a2a1a'); R(x+13,y+2,1,1,'#3a2a1a'); R(x+2,y+13,1,1,'#3a2a1a'); R(x+13,y+13,1,1,'#3a2a1a'); } }
  for(const bg of bugs){ const x=bg.x-cam; if(x<-20||x>W+20) continue; if(bg.dead) spr(BUG_SQ,x,GY-3); else spr(BUG[Math.floor(t*6)%2],x,GY-8,bg.fx); }

  // hero
  const jy = jt<1 ? 4*18*jt*(1-jt) : 0;
  const moving=Math.abs(vx)>0.12;
  const fr = jt<1 ? HERO.jump : (moving ? (Math.floor(walkAcc/7)%2 ? HERO.walk1 : HERO.walk2) : HERO.stand);
  const bob = (!moving && jt>=1 && Math.sin(t*2.2)>0.85) ? 1 : 0;
  const ha = clamp((DOOR_X - hx)/18, 0, 1);
  if(ha>0){ alpha(ha); R(hx-cam-6, GY-1, 12, 1, 'rgba(0,0,0,0.35)'); spr(fr, hx-cam-8, GY-HERO_H-jy+bob, facing); alpha(1); }

  for(const f of floats){ alpha(clamp(f.life,0,1)); text(f.txt, f.x-cam, f.y, f.c, 8); } alpha(1);

  // teleport flash: screen snaps in from black while sparkles ring the hero
  if(warpFx>0){
    alpha(warpFx*warpFx); R(0,0,W,H,'#000'); alpha(1);
    const cx=hx-cam, cy=GY-8, r=4+(1-warpFx)*22;
    for(let i=0;i<12;i++){ const a=i/12*Math.PI*2+t*4; R(cx+Math.cos(a)*r, cy+Math.sin(a)*r*0.8, 2, 2, i%2?'#ffd23f':'#2ec4b6'); }
    warpFx=Math.max(0, warpFx-dt*2.6);
  }

  /* ---- DOM ---- */
  let card=-1; const lz=local;
  if(z===0) card = lz<0.88 ? 0 : -1;
  else if(z===NZ-1) card = lz>0.4 ? z : -1;
  else card = (lz>0.1 && lz<0.88) ? z : -1;
  if(card!==lastCard){ cards.forEach((c,i)=>{ const on=i===card; c.classList.toggle('on',on); c.setAttribute('aria-hidden', on?'false':'true'); if(on){ c.scrollTop=0; checkOverflow(c); } }); lastCard=card; }
  const pct=Math.round(p*100);
  if(pct!==lastPct){ lastPct=pct; fillEl.style.clipPath=`inset(0 ${100-pct}% 0 0)`; pctEl.textContent=pct+'%'; progEl.setAttribute('aria-valuenow',pct); }
  const hs2 = `${score}|${nBits}|${z}|${nBugs}`;
  if(hs2!==hudCache){ hudCache=hs2; hud.score.textContent=String(score).padStart(6,'0'); hud.bits.textContent=String(nBits).padStart(2,'0'); hud.bugs.textContent='×'+String(nBugs).padStart(2,'0'); hud.year.textContent=ZONES[z].year; }

  requestAnimationFrame(frame);
}

resize(); measure();
addEventListener('resize',()=>{ measure(); if(lastCard>=0) checkOverflow(cards[lastCard]); });
addEventListener('load', measure);
document.fonts && document.fonts.load('8px "Press Start 2P"').then(()=>{ fontsReady=true; measure(); }).catch(()=>{});

// pre-draw every tree, rock, bush, ground tile and water frame in idle time, nearest scenery first,
// so nothing has to be drawn for the first time in the middle of a fast scroll
const WARM=[];
const sizes=(a,b)=>[...new Set(Array.from({length:Math.round((b-a)*100)+1},(_,i)=>qs(a+i/100)))];
WARM.push(...[0,1,2,3].flatMap(f=>[()=>waterTile(f,'sunset'), ()=>waterTile(f,'day')]));
WARM.push(()=>{ const hz=Math.round(GY*0.56), by=hz-26; headland(-1,by,hz,hz+16); }, ()=>{ const hz=Math.round(GY*0.56), by=hz-26; headland(1,by,hz,hz+16); }, ()=>{ const hz=Math.round(GY*0.56), by=hz-26; bigHill(by,hz+16); });
for(const g of ['sand','grass','cliff','metal','street','circuit','snow','forest','stone']) for(let v=0;v<4;v++) WARM.push(()=>groundTile(g,v));
for(let i=0;i<5;i++) for(const sz of sizes(0.6,1.1)) for(const sn of [false,true]) WARM.push(()=>rock(i,sz,sn));
for(let i=0;i<6;i++) WARM.push(()=>bush(i,'day',null), ()=>bush(i,'day','#e8344a'), ()=>bush(i,'dusk',null), ()=>bush(i+20,'sea'));
for(let i=0;i<3;i++) WARM.push(()=>stump(i));
for(let i=0;i<7;i++) for(const sz of sizes(0.9,1.5)) WARM.push(()=>oak(i,sz));
for(let i=0;i<6;i++){ for(const sz of sizes(1.6,2.2)) WARM.push(()=>pine(i,sz,'day')); for(const sz of sizes(1.1,1.4)) WARM.push(()=>pine(i+10,sz,'day')); }
for(let i=0;i<6;i++){ for(const sz of sizes(0.9,1.4)) WARM.push(()=>pine(i+30,sz,'snow')); for(const sz of sizes(1.2,1.6)) WARM.push(()=>pine(i+40,sz,'snow')); }
for(let i=0;i<6;i++) for(const sz of sizes(1.2,1.7)) WARM.push(()=>pine(i+50,sz,'dusk'));
for(let i=0;i<7;i++) for(const sz of sizes(0.9,1.3)) WARM.push(()=>oak(i+20,sz,'dusk'));
for(let i=0;i<6;i++) if(i<3) WARM.push(()=>mountain([17,12,35][i],'big'));
const idle = window.requestIdleCallback ? (fn=>requestIdleCallback(fn,{timeout:120})) : (fn=>setTimeout(fn,16));
(function pump(){ const t0=performance.now(); while(WARM.length && performance.now()-t0<6) WARM.shift()(); if(WARM.length) idle(pump); })();
if('scrollRestoration' in history) history.scrollRestoration='manual';
scrollTo(0,0);
requestAnimationFrame(frame);
})();
