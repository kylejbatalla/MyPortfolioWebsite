(() => {
'use strict';
const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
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
 [7,'truck',60],[7,'fire',250],[7,'hoop',440],[7,'golf',560],[7,'tripod',680],[8,'flag',380],[8,'castle',520]]
 .forEach(([z,type,o])=>props.push({type, x:z*Z+o, z}));

/* ================= backgrounds ================= */
function cypress(x,b,s){ const c='#1d1530'; R(x+12,b-24,3,24,c); R(x+10,b-14,3,6,c); R(x-6,b-30,40,5,c); R(x,b-35,30,5,c); R(x+6,b-39,16,4,c); if(s>.5){R(x+26,b-24,14,4,c);} }
const BG = [
 // 0 Monterey Bay sunset
 () => {
  const hz=Math.round(GY*0.6);
  bands(['#2b1d4e','#3f2462','#5e2c75','#8a3a7e','#b8507a','#e0706c','#f6955a','#ffbe6b'],0,hz);
  stars(25, hz*0.3, 3);
  const sx=W*0.7-cam*0.02, sy=hz-4; disc(sx,sy,22,'#ffe08a');
  for(let i=0;i<4;i++) R(sx-24, sy-8+i*5, 48, 1+(i>>1), '#f6955a');
  R(0,hz,W,GY-hz,'#22507e'); R(0,hz,W,1,'#f6a35e');
  for(let i=0;i<6;i++) R(sx-12+Math.sin(t*3+i)*3+i, hz+3+i*4, 24-i*4, 1, '#ffe08a');
  for(let row=0;row<6;row++){ const y=hz+5+row*((GY-hz-16)/6), spd=(row%2?1:-1)*(5+row*2);
    for(let i=0;i<W/24+2;i++){ const x=mod(i*41+row*17+t*spd-cam*(0.2+row*0.07), W+40)-20; R(x,y,5+row,1,row<2?'#f7b36a':'#3f7fb3'); } }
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
  repeat(0.15,150,(x,k)=>{ if(hash(k)<0.35) return; const y=18+hash(k+4)*50; disc(x+12,y,7,'#fff'); disc(x+22,y-4,9,'#fff'); disc(x+33,y,7,'#fff'); R(x+5,y,36,7,'#fff'); R(x+5,y+6,36,2,'#cfe4ff'); }, t*4);
  repeat(0.25,170,(x,k)=>{ const r=50+hash(k)*40; for(let dx=-r;dx<=r;dx++){ const h=r*0.8*Math.sqrt(1-(dx/r)**2); R(x+dx+85,GY-h,1,h,'#3f9a5c'); } });
  repeat(0.5,230,(x,k)=>{ const r=34+hash(k+2)*26; for(let dx=-r;dx<=r;dx++){ const h=r*0.9*Math.sqrt(1-(dx/r)**2); R(x+dx+110,GY-h,1,h,'#5cc46c'); }
    R(x+102,GY-r*0.6,2,4,'#3e9b5a'); R(x+118,GY-r*0.45,2,4,'#3e9b5a'); R(x+110,GY-r*0.3,2,4,'#3e9b5a'); });
 },
 // 2 Big Sur
 () => {
  bands(['#79c4da','#91d0e0','#acdde7','#c6e8ea','#e0f1ea'],0,GY);
  const hz=Math.round(GY*0.56); R(0,hz,W,GY-hz,'#3d8fb0');
  for(let i=0;i<30;i++){ const x=mod(hash(i)*W*2+t*6-cam*0.2,W); R(x, hz+3+hash(i+40)*(GY-hz-6), 4, 1, '#8fd0e6'); }
  repeat(0.22,700,(x)=>{ const bx=x+140, by=hz-26;
    R(bx-8,by,10,60,'#bdb8ae'); R(bx+200,by,10,60,'#bdb8ae');
    for(let i=0;i<=200;i++){ const ay=by+7+32*((i-100)/100)**2; R(bx+i,ay,1,3,'#e2ddd2'); if(i%10===0) R(bx+i,by+3,1,ay-by-3,'#d4cfc4'); }
    R(bx-8,by,218,3,'#efebe2'); R(bx-8,by-2,218,1,'#cfcac0');
    alpha(0.9); for(let i=0;i<6;i++){ const cx=mod(t*30+i*37,240)-20; if(cx>0&&cx<210) R(bx+cx,by-3,3,2,['#e63946','#2ec4b6','#ffd23f'][i%3]); } alpha(1);
  });
  const off=cam*0.35; for(let sx=-mod(off,6)-6; sx<W+6; sx+=6){ const k=Math.floor((sx+off)/6); const h=26+20*Math.sin(k*0.19)+10*hash(k); R(sx,GY-h,6,h,'#5d6b4c'); R(sx,GY-h,6,2,'#7f9160'); }
  alpha(0.35); repeat(0.3,260,(x)=>{ R(x,hz-6,180,5,'#fff'); R(x+30,hz-10,110,4,'#fff'); }, t*8); alpha(1);
  repeat(0.6,36,(x,k)=>{ if(hash(k)<0.25) return; const h=70+hash(k+1)*50; R(x+9,GY-h,6,h,'#7a3e2a'); R(x+12,GY-h,2,h,'#94503a');
    for(let j=0;j<5;j++) tri(x+12, GY-h-10+j*13, 16+j*5, 16, j%2?'#1f5a3a':'#246b44'); });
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
  repeat(0.25,34,(x,k)=>{ const h=50+hash(k)*70; R(x,GY-h,30,h,'#3a2a6e'); for(let r=GY-h+5;r<GY-8;r+=6) for(let c=4;c<26;c+=6) if(hash(k*31+r*7+c)>0.62) R(x+c,r,2,3,'#ffcf5a'); });
  repeat(0.5,54,(x,k)=>{ const h=38+hash(k+50)*64; R(x,GY-h,46,h,'#1d1538'); R(x,GY-h,46,2,'#2e2356');
    for(let r=GY-h+6;r<GY-6;r+=8) for(let c=5;c<41;c+=8){ const s=hash(k*17+r*3+c); const fl=hash(k*7+r+c+Math.floor(t*3))>0.985; R(x+c,r,4,4, fl?'#ffffff':(s>0.55?'#ffd23f':'#2a2050')); }
    if(hash(k+3)>0.6) R(x+30,GY-h-10,1,10,'#1d1538');
    if(mod(k,4)===0){ const by=GY-h-24; R(x+5,by+18,2,6,'#1d1538'); R(x+38,by+18,2,6,'#1d1538'); R(x+2,by,42,18,'#111'); R(x+3,by+1,40,16,'#ffd23f');
      R(x+9,by+6,11,6,'#111'); R(x+25,by+6,11,6,'#111'); R(x+20,by+7,5,2,'#111'); R(x+10,by+7,3,2,'#6ad8ff'); R(x+26,by+7,3,2,'#6ad8ff'); R(x+6,by+7,3,1,'#111'); R(x+36,by+7,3,1,'#111'); } });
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
  bands(['#2f3b5e','#435278','#5c6e96','#7f93b6','#a9bad4'],0,GY);
  repeat(0.2,560,(x)=>{ const b=GY-22, c='#4a5a80', d='#3c4a6e';
    R(x+60,b-92,22,92,c); R(x+90,b-92,22,92,c); tri(x+71,b-122,24,30,d); tri(x+101,b-122,24,30,d); R(x+70,b-124,2,3,'#ffd88a'); R(x+100,b-124,2,3,'#ffd88a');
    R(x+112,b-58,96,58,c); for(let i=0;i<10;i++) R(x+110+i,b-58-i,100-2*i,1,d); disc(x+214,b-34,14,c); R(x+200,b-34,28,34,c);
    [68,98].forEach(o=>{ R(o+x,b-74,6,12,'#ffd88a'); R(o+x+1,b-75,4,1,'#ffd88a'); R(o+x,b-40,6,12,'#2b3554'); });
    for(let i=0;i<5;i++) R(x+122+i*18,b-44,5,12,'#ffd88a'); disc(x+86,b-60,4,'#ffe7a8');
    R(x+60,b-92,22,2,'#fff'); R(x+90,b-92,22,2,'#fff'); R(x+108,b-58,100,2,'#fff'); });
  R(0,GY-22,W,22,'#dfe8f4'); R(0,GY-22,W,2,'#ffffff');
  repeat(0.55,30,(x,k)=>{ if(hash(k)<0.25) return; const h=26+hash(k+5)*28, b=GY-6; R(x+14,b-6,3,6,'#3b2a20');
    for(let j=0;j<3;j++){ const yy=b-h+j*h/3.2; tri(x+15,yy,10+j*8,h/2.2,'#2d4a3e'); R(x+15-(5+j*4)/2,yy+h/2.2-1,5+j*4,1,'#fff'); } });
  for(let i=0;i<110;i++){ const sp=10+hash(i)*22; const x=mod(hash(i+1)*W*1.5-cam*0.7+Math.sin(t+i)*6, W), y=mod(hash(i+2)*GY+t*sp, GY); R(x,y,hash(i+3)>0.7?2:1,hash(i+3)>0.7?2:1,'#ffffff'); }
 },
 // 7 Base camp
 () => {
  bands(['#0f1630','#1c2550','#2e3570','#4f3d78','#8a4a6e','#d9725e','#f2a15a'],0,GY);
  stars(40, GY*0.3, 31);
  repeat(0.15,130,(x,k)=>{ const h=60+hash(k)*55; tri(x+65,GY-h-14,190,h,'#2a2c4a'); tri(x+65,GY-h-14,46,h*0.24,'#e6e9f5'); });
  repeat(0.3,60,(x,k)=>{ const h=40+hash(k+3)*25; tri(x+30,GY-h,90,h,'#20233e'); });
  repeat(0.5,20,(x,k)=>{ const h=26+hash(k)*30; tri(x+10,GY-h,16,h,'#141d33'); R(x+9,GY-4,2,4,'#141d33'); });
  for(let i=0;i<14;i++){ const x=mod(hash(i)*W*2-cam*0.6+Math.sin(t*0.7+i)*10,W), y=GY-12-hash(i+9)*50+Math.sin(t*1.3+i)*4; if(Math.sin(t*2+i*1.9)>0.2) R(x,y,1,1,'#d4ff7a'); }
 },
 // 8 Castle night + fireworks
 () => {
  bands(['#05030f','#0c0826','#160f3c','#231a52','#33256a'],0,GY);
  stars(100, GY*0.7, 41);
  const mx=W*0.18-cam*0.02; disc(mx,30,12,'#f7f3d8'); R(mx-4,26,3,3,'#d8d3b0'); R(mx+3,32,4,3,'#d8d3b0');
  repeat(0.2,200,(x,k)=>{ const r=60+hash(k)*30; for(let dx=-r;dx<=r;dx+=1){ const h=r*0.5*Math.sqrt(1-(dx/r)**2); R(x+100+dx,GY-h,1,h,'#140f30'); } });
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
function drawGround(){
  for(let wx=Math.floor(cam/16)*16; wx<cam+W+16; wx+=16){
    const z=clamp(Math.floor(wx/Z),0,NZ-1), d=TILE[ZONES[z].ground], sx=wx-cam, i=Math.floor(wx/16), gh=H-GY;
    R(sx,GY,16,gh,d.body); R(sx,GY,16,d.th,d.top); if(d.edge) R(sx,GY+d.th,16,1,d.edge);
    for(let y=GY+d.th+1, r=0; y<H; y+=8, r++){
      if(d.pat==='brick'){ R(sx,y+7,16,1,d.dot); R(sx+((r%2)?4:12),y,1,7,d.dot); }
      else if(d.pat==='speck'){ for(let k=0;k<3;k++){ const h=hash(i*13+r*7+k); R(sx+Math.floor(h*15), y+Math.floor(hash(h*99)*7), 1+(h>.7), 1, d.dot);} }
      else if(d.pat==='rock'){ if(hash(i*5+r)>0.4) R(sx+Math.floor(hash(i+r)*10),y+3,6,1,d.dot); R(sx+15,y,1,8,r%2?d.dot:d.body); }
      else if(d.pat==='plate'){ if(r%2===0){ R(sx,y,16,1,d.dot); R(sx+2,y+3,1,1,'#c0c8d8'); R(sx+13,y+3,1,1,'#c0c8d8'); } R(sx+15,y,1,8,d.dot); }
      else if(d.pat==='lane'){ if(r===1 && i%2===0) R(sx+2,y+2,12,2,d.dot); }
      else if(d.pat==='trace'){ const h=hash(i*3+r); if(h>.5) R(sx,y+3,16,1,d.dot); if(h>.75){ R(sx+7,y,1,8,d.dot); R(sx+6,y+2,3,3,'#ffd23f'); } }
    }
    if(i%Math.round(Z/16)===0 && wx>0){ R(sx,GY,1,gh,'#000'); }
  }
}

/* ================= props ================= */
function drawProp(p){
  const x=p.x-cam; if(x<-140||x>W+40) return; const b=GY;
  switch(p.type){
    case 'sign': { const lbl=ZONES[p.z].sign; ctx.font='6px "Press Start 2P", monospace'; const w=Math.ceil(ctx.measureText(lbl).width)+10;
      R(x+w/2-1,b-26,3,26,'#6b4220'); R(x,b-38,w,14,'#2a1606'); R(x+1,b-37,w-2,12,'#a0652a'); R(x+1,b-37,w-2,1,'#c98a4a'); text(lbl,x+w/2,b-34,'#fff4d6',6); break; }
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

function resize(){
  S = Math.max(2, Math.floor(Math.min(innerHeight/200, innerWidth/160)));
  W = Math.ceil(innerWidth/S); H = Math.ceil(innerHeight/S);
  cvs.width=W; cvs.height=H; ctx.imageSmoothingEnabled=false;
  GY = H - 34;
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
cards.forEach(c=>{ const m=document.createElement('div'); m.className='more'; m.setAttribute('aria-hidden','true'); m.innerHTML='<span>▼ SCROLL HERE TO VIEW MORE ▼</span>'; c.appendChild(m);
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
  const maxS=Math.max(1,document.documentElement.scrollHeight-innerHeight);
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
  if(pct!==lastPct){ lastPct=pct; fillEl.style.width=pct+'%'; pctEl.textContent=pct+'%'; progEl.setAttribute('aria-valuenow',pct); }
  const hs2 = `${score}|${nBits}|${z}|${nBugs}`;
  if(hs2!==hudCache){ hudCache=hs2; hud.score.textContent=String(score).padStart(6,'0'); hud.bits.textContent=String(nBits).padStart(2,'0'); hud.bugs.textContent='×'+String(nBugs).padStart(2,'0'); hud.year.textContent=ZONES[z].year; }

  requestAnimationFrame(frame);
}

resize();
addEventListener('resize',()=>{ if(lastCard>=0) checkOverflow(cards[lastCard]); });
document.fonts && document.fonts.load('8px "Press Start 2P"').catch(()=>{});
if('scrollRestoration' in history) history.scrollRestoration='manual';
scrollTo(0,0);
requestAnimationFrame(frame);
})();
