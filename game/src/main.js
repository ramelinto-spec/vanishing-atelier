// The Vanishing Atelier — a spot-the-difference mystery in six painted rooms.
// Every scene is drawn twice from the same vector painter; the right-hand
// copy quietly alters seven details. Find them before the candle timer ends.
// Six scenes, magnifier lens, hints, mistakes, streak scoring, keyboard
// crosshair, scene select, difficulty, sound, particles, campaign ending.
// No assets, no network: pure canvas.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
canvas.width = W; canvas.height = H;
const statusEl = document.getElementById('status');
const shot = new URLSearchParams(location.search || '').get('shot');
const PANEL = { y: 118, w: 584, h: 452, lx: 36, rx: 660 };
const DIFFS = [
  [{x:.16,y:.18,r:.075,label:'the moon changed phase'},{x:.82,y:.15,r:.07,label:'a star vanished'},{x:.34,y:.42,r:.08,label:'the curtains swapped colour'},{x:.63,y:.38,r:.075,label:'the clock lost its hands'},{x:.22,y:.72,r:.085,label:'the cat lost its stripes'},{x:.52,y:.78,r:.08,label:'a book changed colour'},{x:.86,y:.74,r:.08,label:'the plant grew a flower'}],
  [{x:.14,y:.16,r:.075,label:'the sun grew rays'},{x:.78,y:.22,r:.08,label:'a gull disappeared'},{x:.30,y:.48,r:.085,label:'the sail changed colour'},{x:.58,y:.44,r:.075,label:'the lighthouse lamp went dark'},{x:.20,y:.78,r:.08,label:'a barrel vanished'},{x:.50,y:.82,r:.075,label:'the buoy lost its stripe'},{x:.86,y:.68,r:.085,label:'the flag flipped'}],
  [{x:.18,y:.14,r:.075,label:'a lantern changed colour'},{x:.70,y:.16,r:.07,label:'the moon moved'},{x:.32,y:.40,r:.085,label:'the awning lost a stripe'},{x:.60,y:.46,r:.08,label:'the sign changed its letter'},{x:.24,y:.76,r:.08,label:'a melon vanished'},{x:.52,y:.80,r:.075,label:'the cat gained a collar'},{x:.84,y:.72,r:.085,label:'the drum lost its pattern'}],
  [{x:.15,y:.18,r:.075,label:'the peak lost its snowcap'},{x:.82,y:.14,r:.07,label:'a pine vanished'},{x:.36,y:.44,r:.08,label:'the cabin window went dark'},{x:.62,y:.40,r:.075,label:'the smoke curled the other way'},{x:.22,y:.78,r:.08,label:'the sled changed colour'},{x:.52,y:.84,r:.075,label:'a footprint trail appeared'},{x:.86,y:.76,r:.08,label:'the snowman lost a button'}],
  [{x:.16,y:.16,r:.075,label:'a constellation lost a star'},{x:.80,y:.18,r:.08,label:'the planet lost its ring'},{x:.34,y:.46,r:.085,label:'the telescope tilted'},{x:.60,y:.42,r:.075,label:'the dome slit closed'},{x:.22,y:.80,r:.08,label:'a cactus flower opened'},{x:.52,y:.84,r:.075,label:'the lantern went out'},{x:.86,y:.74,r:.08,label:'the chart changed its orbit'}],
  [{x:.14,y:.18,r:.075,label:'a bubble trail vanished'},{x:.80,y:.16,r:.08,label:'the turtle lost a spot'},{x:.32,y:.56,r:.09,label:'the coral changed colour'},{x:.60,y:.40,r:.075,label:'a fish changed direction'},{x:.22,y:.78,r:.08,label:'the chest lost its lock'},{x:.52,y:.84,r:.075,label:'a shell appeared'},{x:.86,y:.72,r:.08,label:'the seaweed grew taller'}],
];
const SCENES = [
  {name:'1 · The Painter\u2019s Room',sub:'where the mystery begins',sky:['#2b2350','#57407a'],ground:'#3a2a4d'},
  {name:'2 · Harbor at Dawn',sub:'salt, gulls and lamplight',sky:['#f7b267','#f4845f'],ground:'#2a6f77'},
  {name:'3 · The Night Market',sub:'lanterns over the stalls',sky:['#1d1b4b','#43307a'],ground:'#4a2c5a'},
  {name:'4 · Alpine Cabin',sub:'snow hush and woodsmoke',sky:['#a8d8ea','#e8f6fb'],ground:'#ffffff'},
  {name:'5 · Desert Observatory',sub:'charts under a violet sky',sky:['#24143d','#5b2a6e'],ground:'#c98a4b'},
  {name:'6 · The Coral Vault',sub:'the last, quietest room',sky:['#073b5a','#0e7c86'],ground:'#0a5c66'},
];
let mode='menu', scene=0, found=new Set(), score=0, totalScore=0;
let timeLeft=180, hints=3, mistakes=0, streak=0, bestStreak=0;
let message='', messageAt=0, hintPulse=null, wrongMark=null, lastFoundLabel='';
let mouse={x:-99,y:-99}, cross={x:.5,y:.5}, useCross=false;
let particles=[], shake=0, muted=false, unlocked=1, difficulty=1, buttons=[];
const DIFF_TIME=[240,180,120], DIFF_NAME=['Relaxed','Classic','Expert'];
let audio=null;
function beep(f,dur=.12,type='sine',gain=.05){ if(muted)return; try{
  audio=audio||new (window.AudioContext||window.webkitAudioContext)();
  const o=audio.createOscillator(),g=audio.createGain(); o.type=type; o.frequency.value=f;
  g.gain.setValueAtTime(gain,audio.currentTime);
  g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+dur);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime+dur);
}catch(e){} }
function say(t){ if(statusEl) statusEl.textContent=t; }
function circle(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=fill;c.fill();}
function ellipse(c,x,y,rx,ry,fill,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,7);c.fillStyle=fill;c.fill();}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function tri(c,a,b,d,e,f,g,fill){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.lineTo(f,g);c.closePath();c.fillStyle=fill;c.fill();}
function line(c,a,b,d,e,stroke,w=3){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.strokeStyle=stroke;c.lineWidth=w;c.lineCap='round';c.stroke();}
function rr(c,x,y,w,h,r,fill){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();}
function text(c,t,x,y,size,fill,align='center',weight='700'){c.fillStyle=fill;c.font=`${weight} ${size}px Georgia, serif`;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y);}

function drawScene(c,idx,px,py,pw,ph,variant){
  const s=SCENES[idx],u=pw/584,d=variant===1;
  const at=(x,y)=>[px+x*pw,py+y*ph];
  const g=c.createLinearGradient(0,py,0,py+ph); g.addColorStop(0,s.sky[0]); g.addColorStop(1,s.sky[1]);
  rect(c,px,py,pw,ph,g);
  if(idx===0){
    rect(c,px,py+ph*.62,pw,ph*.38,s.ground);
    for(let i=0;i<6;i++)line(c,px,py+ph*(.68+i*.06),px+pw,py+ph*(.68+i*.06),'rgba(255,255,255,.06)',2);
    let[x,y]=at(.16,.18);circle(c,x,y,34*u,'#f6e7b8');if(d)circle(c,x+16*u,y-6*u,30*u,s.sky[0]);
    if(!d)text(c,'✦',...at(.82,.15),34*u,'#ffe9a8');
    text(c,'✦',...at(.55,.12),22*u,'#d9c8ff');text(c,'✦',...at(.38,.26),16*u,'#d9c8ff');
    let[wx,wy]=at(.24,.30);rr(c,wx,wy,pw*.20,ph*.34,8*u,'#1e1838');
    rect(c,wx+6*u,wy+6*u,pw*.20-12*u,ph*.34-12*u,'#8fb7d9');
    rect(c,wx,wy,pw*.055,ph*.34,d?'#3fa7a0':'#c7516b');rect(c,wx+pw*.145,wy,pw*.055,ph*.34,d?'#c7516b':'#3fa7a0');
    let[cx,cy]=at(.63,.38);circle(c,cx,cy,40*u,'#f3e5c3');circle(c,cx,cy,34*u,'#fff8e6');
    if(!d){line(c,cx,cy,cx,cy-24*u,'#333',4*u);line(c,cx,cy,cx+18*u,cy+8*u,'#333',4*u);}
    circle(c,cx,cy,4*u,'#333');
    let[ex,ey]=at(.82,.42);rr(c,ex-46*u,ey-58*u,92*u,116*u,6*u,'#6b4a2f');rect(c,ex-36*u,ey-48*u,72*u,96*u,'#b8d8c8');
    tri(c,ex-36*u,ey+48*u,ex-4*u,ey-6*u,ex+20*u,ey+48*u,'#4a7a5c');circle(c,ex+18*u,ey-30*u,11*u,'#f2c14e');
    let[kx,ky]=at(.22,.72);ellipse(c,kx,ky,52*u,30*u,'#e8913a');circle(c,kx+44*u,ky-24*u,24*u,'#e8913a');
    tri(c,kx+28*u,ky-42*u,kx+36*u,ky-62*u,kx+46*u,ky-44*u,'#e8913a');tri(c,kx+50*u,ky-44*u,kx+62*u,ky-60*u,kx+64*u,ky-38*u,'#e8913a');
    if(!d)for(let i=-1;i<2;i++)line(c,kx+i*22*u,ky-26*u,kx+i*22*u-6*u,ky+22*u,'#b8641e',6*u);
    circle(c,kx+52*u,ky-26*u,3.5*u,'#222');line(c,kx-50*u,ky,kx-82*u,ky-30*u,'#e8913a',10*u);
    ['#c7516b','#3fa7a0','#f2c14e','#7a5cc7','#4a90c7'].forEach((col,i)=>{let[bx,by]=at(.42+i*.045,.86);rect(c,bx,by-64*u,20*u,64*u,(d&&i===2)?'#2e8b57':col);});
    let[tx,ty]=at(.52,.86);rect(c,tx-70*u,ty,pw*.24,10*u,'#6b4a2f');
    let[lx,ly]=at(.86,.82);tri(c,lx-30*u,ly,lx+30*u,ly,lx+20*u,ly+52*u,'#b85c38');tri(c,lx-30*u,ly,lx+30*u,ly,lx-20*u,ly+52*u,'#a04e2e');
    for(let i=-2;i<3;i++)ellipse(c,lx+i*16*u,ly-34*u+Math.abs(i)*4*u,11*u,30*u,'#3e9b5f',i*.35);
    if(d){circle(c,lx,ly-72*u,13*u,'#ff7fa5');circle(c,lx,ly-72*u,5*u,'#ffe9a8');}
    ellipse(c,...at(.50,.93),pw*.30,ph*.045,'#7a3b5c');
  }
  if(idx===1){
    let[sx,sy]=at(.14,.16);circle(c,sx,sy,36*u,'#fff3b0');
    if(d)for(let i=0;i<8;i++){const a=i*Math.PI/4;line(c,sx+Math.cos(a)*46*u,sy+Math.sin(a)*46*u,sx+Math.cos(a)*64*u,sy+Math.sin(a)*64*u,'#ffe08a',5*u);}
    ellipse(c,...at(.42,.14),70*u,18*u,'rgba(255,255,255,.75)');ellipse(c,...at(.66,.10),54*u,14*u,'rgba(255,255,255,.6)');
    const gull=(x,y,s2)=>{c.beginPath();c.arc(x-12*s2,y,12*s2,3.4,6);c.strokeStyle='#334';c.lineWidth=3*u;c.stroke();c.beginPath();c.arc(x+12*s2,y,12*s2,3.4,6);c.stroke();};
    gull(...at(.58,.20),u);if(!d)gull(...at(.78,.22),u*1.2);gull(...at(.88,.30),u*.8);
    rect(c,px,py+ph*.58,pw,ph*.42,s.ground);
    for(let i=0;i<14;i++){const yy=py+ph*(.62+(i%5)*.07);line(c,px+((i*83)%520)*u,yy,px+((i*83)%520+44)*u,yy,'rgba(255,255,255,.35)',3*u);}
    let[hx,hy]=at(.58,.58);tri(c,hx-26*u,hy,hx+26*u,hy,hx+16*u,hy-150*u,'#f4f1e6');tri(c,hx-22*u,hy-52*u,hx+22*u,hy-52*u,hx+19*u,hy-96*u,'#d64550');
    rect(c,hx-18*u,hy-178*u,36*u,28*u,'#33415c');circle(c,hx,hy-164*u,10*u,d?'#5a6a84':'#ffe66d');
    if(!d)tri(c,hx+10*u,hy-164*u,hx+130*u,hy-196*u,hx+130*u,hy-128*u,'rgba(255,230,109,.28)');
    let[bx,by]=at(.30,.62);tri(c,bx-78*u,by,bx+78*u,by,bx+48*u,by+38*u,'#7a4a2b');tri(c,bx-78*u,by,bx+78*u,by,bx-48*u,by+38*u,'#8f5a34');
    line(c,bx,by,bx,by-128*u,'#5a3a22',6*u);
    tri(c,bx+6*u,by-124*u,bx+6*u,by-16*u,bx+66*u,by-16*u,d?'#3fa7a0':'#f6e7b8');
    tri(c,bx-6*u,by-108*u,bx-6*u,by-16*u,bx-52*u,by-16*u,'#e8eef2');
    rect(c,px,py+ph*.84,pw*.42,14*u,'#6b4a2f');for(let i=0;i<5;i++)rect(c,px+i*pw*.09,py+ph*.84,10*u,ph*.13,'#54381f');
    let[ax,ay]=at(.20,.78);if(!d){rr(c,ax-24*u,ay-30*u,48*u,58*u,10*u,'#9c6642');line(c,ax-24*u,ay-8*u,ax+24*u,ay-8*u,'#6b4a2f',5*u);}
    rr(c,ax+44*u,ay-24*u,42*u,50*u,9*u,'#8a5836');
    let[ux,uy]=at(.50,.82);tri(c,ux,uy-34*u,ux+30*u,uy+22*u,ux-30*u,uy+22*u,'#d64550');if(!d)rect(c,ux-17*u,uy-2*u,34*u,10*u,'#fff');
    let[fx,fy]=at(.86,.68);line(c,fx,fy+52*u,fx,fy-52*u,'#ddd',5*u);
    tri(c,fx,fy-52*u,fx+(d?-58:58)*u,fy-34*u,fx,fy-14*u,'#f2c14e');
    ellipse(c,...at(.84,.90),90*u,16*u,'#8a6a4a');
  }
  if(idx===2){
    text(c,'✦',...at(.40,.10),18*u,'#ffe9a8');text(c,'✦',...at(.90,.08),16*u,'#ffe9a8');
    let[mx,my]=at(d?.70:.64,.16);circle(c,mx,my,28*u,'#f6e7b8');circle(c,mx+12*u,my-6*u,24*u,s.sky[0]);
    const lantern=(x,y,col)=>{line(c,x,y-52*u,x,y-24*u,'#222',2*u);ellipse(c,x,y,22*u,27*u,col);line(c,x-14*u,y-20*u,x-14*u,y+20*u,'rgba(0,0,0,.18)',2*u);line(c,x+14*u,y-20*u,x+14*u,y+20*u,'rgba(0,0,0,.18)',2*u);};
    lantern(...at(.18,.14),d?'#3fa7a0':'#ff5d5d');lantern(...at(.34,.10),'#f2c14e');lantern(...at(.52,.13),'#ff8fab');lantern(...at(.86,.12),'#7bd3a8');
    rect(c,px,py+ph*.80,pw,ph*.20,s.ground);
    let[ax,ay]=at(.14,.40);rect(c,ax,ay+70*u,pw*.36,ph*.30,'#6b3a4d');
    for(let i=0;i<6;i++)rect(c,ax+i*pw*.06,ay,pw*.06,44*u,i%2?'#f6e7b8':((d&&i===2)?'#f6e7b8':'#d64550'));
    tri(c,ax-8*u,ay+44*u,ax+pw*.36+8*u,ay+44*u,ax+pw*.36,ay+70*u,'#8a4a5c');tri(c,ax-8*u,ay+44*u,ax+pw*.36+8*u,ay+44*u,ax,ay+70*u,'#7a3f50');
    ['#7bd3a8','#f2c14e','#ff8fab','#a8d86e','#ff9f5a'].forEach((col,i)=>{for(let j=0;j<3;j++)circle(c,ax+34*u+i*38*u,ay+104*u-j*16*u,13*u,col);});
    let[gx,gy]=at(.60,.46);rr(c,gx-38*u,gy-44*u,76*u,88*u,8*u,'#2e8b74');text(c,d?'茶':'麺',gx,gy,44*u,'#fff8e6');
    let[hx,hy]=at(.72,.48);rect(c,hx,hy+40*u,pw*.22,ph*.32,'#54304f');rect(c,hx-8*u,hy,pw*.22+16*u,40*u,'#3fa7a0');
    for(let i=0;i<4;i++)circle(c,hx+26*u+i*34*u,hy+86*u,12*u,['#f2c14e','#ff5d5d','#7bd3a8','#ff8fab'][i]);
    let[lx,ly]=at(.24,.76);ellipse(c,lx,ly,34*u,24*u,'#4a9b5f');if(!d)ellipse(c,lx+56*u,ly+8*u,30*u,21*u,'#5cb06e');
    line(c,lx-20*u,ly-16*u,lx-14*u,ly+18*u,'#2e6b3f',3*u);line(c,lx+16*u,ly-18*u,lx+20*u,ly+16*u,'#2e6b3f',3*u);
    let[kx,ky]=at(.52,.80);ellipse(c,kx,ky,40*u,24*u,'#2b2b3a');circle(c,kx+34*u,ky-18*u,19*u,'#2b2b3a');
    tri(c,kx+22*u,ky-32*u,kx+28*u,ky-48*u,kx+36*u,ky-34*u,'#2b2b3a');tri(c,kx+40*u,ky-34*u,kx+50*u,ky-46*u,kx+50*u,ky-28*u,'#2b2b3a');
    circle(c,kx+40*u,ky-20*u,3*u,'#ffe66d');
    if(d){c.beginPath();c.arc(kx+28*u,ky-6*u,13*u,.3,2.6);c.strokeStyle='#ff5d5d';c.lineWidth=5*u;c.stroke();}
    let[dx,dy]=at(.84,.72);ellipse(c,dx,dy-28*u,44*u,15*u,'#f6e7b8');rect(c,dx-44*u,dy-28*u,88*u,56*u,'#c7516b');ellipse(c,dx,dy+28*u,44*u,15*u,'#a03a52');
    if(!d)for(let i=-1;i<2;i++)text(c,'◆',dx+i*26*u,dy,20*u,'#ffe9a8');
  }
  if(idx===3){
    let[ax,ay]=at(.15,.42);tri(c,ax-130*u,ay+90*u,ax,ay-150*u,ax+130*u,ay+90*u,'#7fa8c9');
    if(!d)tri(c,ax-42*u,ay-98*u,ax,ay-150*u,ax+42*u,ay-98*u,'#ffffff');
    let[qx,qy]=at(.48,.40);tri(c,qx-110*u,qy+90*u,qx,qy-110*u,qx+110*u,qy+90*u,'#93bcd8');tri(c,qx-34*u,qy-72*u,qx,qy-110*u,qx+34*u,qy-72*u,'#fff');
    circle(c,...at(.88,.12),30*u,'#fff3b0');
    rect(c,px,py+ph*.66,pw,ph*.34,s.ground);
    const pine=(x,y,s2)=>{rect(c,x-4*s2,y,8*s2,26*s2,'#6b4a2f');tri(c,x-30*s2,y+6*s2,x,y-58*s2,x+30*s2,y+6*s2,'#2e7a5b');tri(c,x-24*s2,y-28*s2,x,y-86*s2,x+24*s2,y-28*s2,'#35936c');};
    pine(...at(.06,.66),u);if(!d)pine(...at(.82,.62),u*1.1);pine(...at(.94,.70),u*.9);pine(...at(.70,.68),u*.75);
    let[hx,hy]=at(.36,.66);rect(c,hx-84*u,hy-84*u,168*u,84*u,'#8a5a34');
    for(let i=0;i<4;i++)line(c,hx-84*u,hy-64*u+i*20*u,hx+84*u,hy-64*u+i*20*u,'#6f4525',3*u);
    tri(c,hx-104*u,hy-84*u,hx,hy-152*u,hx+104*u,hy-84*u,'#5a3a22');tri(c,hx-104*u,hy-84*u,hx,hy-152*u,hx+30*u,hy-84*u,'#ffffff');
    rr(c,hx-58*u,hy-66*u,44*u,44*u,4*u,d?'#33415c':'#ffd97a');line(c,hx-36*u,hy-66*u,hx-36*u,hy-22*u,'#5a3a22',4*u);
    rect(c,hx+22*u,hy-70*u,42*u,70*u,'#5f3d20');circle(c,hx+54*u,hy-36*u,4*u,'#f2c14e');
    rect(c,hx+52*u,hy-150*u,24*u,52*u,'#9a8a7a');
    const dir=d?-1:1;
    for(let i=0;i<4;i++)circle(c,hx+64*u+dir*i*16*u,hy-166*u-i*20*u,(10+i*4)*u,'rgba(255,255,255,.85)');
    let[lx,ly]=at(.22,.78);rr(c,lx-52*u,ly-16*u,104*u,18*u,8*u,d?'#3fa7a0':'#d64550');
    line(c,lx-58*u,ly+16*u,lx+62*u,ly+16*u,'#8a5a34',6*u);line(c,lx-34*u,ly+2*u,lx-34*u,ly+16*u,'#8a5a34',5*u);line(c,lx+34*u,ly+2*u,lx+34*u,ly+16*u,'#8a5a34',5*u);
    if(d)for(let i=0;i<5;i++)ellipse(c,...at(.42+i*.045,.84+(i%2)*.025),9*u,5*u,'#c9dcea',.6);
    let[nx,ny]=at(.86,.76);circle(c,nx,ny+34*u,38*u,'#fff');circle(c,nx,ny-22*u,27*u,'#fff');
    circle(c,nx-9*u,ny-28*u,3.5*u,'#222');circle(c,nx+9*u,ny-28*u,3.5*u,'#222');tri(c,nx,ny-20*u,nx+26*u,ny-15*u,nx,ny-11*u,'#f28c28');
    circle(c,nx,ny+22*u,4.5*u,'#222');if(!d)circle(c,nx,ny+42*u,4.5*u,'#222');
    line(c,nx-24*u,ny+8*u,nx-58*u,ny-22*u,'#6b4a2f',5*u);line(c,nx+24*u,ny+8*u,nx+56*u,ny-26*u,'#6b4a2f',5*u);
    rect(c,nx-22*u,ny-58*u,44*u,10*u,'#33415c');rect(c,nx-14*u,ny-84*u,28*u,28*u,'#33415c');
  }
  if(idx===4){
    [[.08,.10],[.26,.06],[.44,.14],[.58,.08],[.92,.30],[.36,.26],[.66,.28]].forEach(([x,y])=>text(c,'✦',...at(x,y),15*u,'#e8dcff'));
    const cons=[[.10,.24],[.16,.16],[.22,.22],[.28,.12]];
    cons.forEach(([x,y],i)=>{if(d&&i===1)return;circle(c,...at(x,y),5*u,'#fff');if(i&&!(d&&i===2))line(c,...at(...cons[i-1]),...at(x,y),'rgba(255,255,255,.4)',2*u);});
    let[qx,qy]=at(.80,.18);circle(c,qx,qy,34*u,'#e8a87c');ellipse(c,qx,qy+6*u,34*u,10*u,'#d98a5f');
    if(!d){c.beginPath();c.ellipse(qx,qy,58*u,15*u,-.25,0,7);c.strokeStyle='#f2d5a0';c.lineWidth=7*u;c.stroke();}
    circle(c,...at(.94,.08),16*u,'#cfd8ff');
    rect(c,px,py+ph*.72,pw,ph*.28,s.ground);
    ellipse(c,...at(.24,.76),180*u,26*u,'#b87a3f');ellipse(c,...at(.80,.80),160*u,22*u,'#a86c34');
    let[hx,hy]=at(.60,.72);rect(c,hx-78*u,hy-70*u,156*u,70*u,'#e8e0d0');
    c.beginPath();c.arc(hx,hy-70*u,82*u,Math.PI,0);c.fillStyle='#8a94b8';c.fill();
    if(!d){c.save();c.beginPath();c.arc(hx,hy-70*u,82*u,Math.PI,0);c.clip();rect(c,hx+8*u,hy-160*u,26*u,92*u,'#24143d');c.restore();}
    rr(c,hx-18*u,hy-52*u,36*u,52*u,5*u,'#5a4632');circle(c,hx+10*u,hy-26*u,3.5*u,'#f2c14e');
    rr(c,hx-64*u,hy-50*u,28*u,28*u,4*u,'#ffd97a');
    let[tx,ty]=at(.34,.62);
    c.save();c.translate(tx,ty);c.rotate(d?-.95:-.62);rr(c,-16*u,-92*u,32*u,104*u,12*u,'#c7cede');rect(c,-16*u,-92*u,32*u,16*u,'#f2c14e');rect(c,-10*u,6*u,20*u,26*u,'#8a94b8');c.restore();
    line(c,tx,ty+18*u,tx-42*u,ty+86*u,'#5a4632',7*u);line(c,tx,ty+18*u,tx+42*u,ty+86*u,'#5a4632',7*u);line(c,tx,ty+18*u,tx,ty+88*u,'#5a4632',7*u);
    let[kx,ky]=at(.22,.80);rr(c,kx-14*u,ky-72*u,28*u,92*u,13*u,'#3e9b5f');
    rr(c,kx-44*u,ky-48*u,20*u,44*u,9*u,'#35936c');rr(c,kx+24*u,ky-58*u,20*u,52*u,9*u,'#35936c');
    if(d){circle(c,kx,ky-80*u,12*u,'#ff7fa5');circle(c,kx,ky-80*u,4*u,'#ffe9a8');}
    let[lx,ly]=at(.52,.84);rect(c,lx-16*u,ly-34*u,32*u,44*u,'#33415c');rect(c,lx-11*u,ly-28*u,22*u,30*u,d?'#4a5878':'#ffd97a');
    if(!d)circle(c,lx,ly-13*u,20*u,'rgba(255,217,122,.25)');
    let[cx,cy]=at(.86,.74);rr(c,cx-46*u,cy-58*u,92*u,116*u,6*u,'#f3e5c3');
    c.beginPath();c.ellipse(cx,cy-6*u,34*u,d?12*u:22*u,.4,0,7);c.strokeStyle='#5b2a6e';c.lineWidth=3*u;c.stroke();
    circle(c,cx,cy-6*u,7*u,'#f2a541');circle(c,cx+30*u,cy-24*u,5*u,'#3fa7a0');
    line(c,cx-34*u,cy+34*u,cx+34*u,cy+34*u,'#b8a888',3*u);line(c,cx-34*u,cy+46*u,cx+18*u,cy+46*u,'#b8a888',3*u);
  }
  if(idx===5){
    for(let i=0;i<5;i++)tri(c,px+pw*(.08+i*.2),py,px+pw*(.16+i*.2),py,px+pw*(.30+i*.2),py+ph*.7,'rgba(255,255,255,.07)');
    rect(c,px,py+ph*.84,pw,ph*.16,'#e8d8a8');
    if(!d)for(let i=0;i<6;i++)circle(c,...at(.10+i*.035,.18-i*.028),(5+i)*u,'rgba(255,255,255,.55)');
    for(let i=0;i<4;i++)circle(c,...at(.66+i*.03,.30-i*.03),(4+i)*u,'rgba(255,255,255,.4)');
    let[tx,ty]=at(.80,.16);ellipse(c,tx,ty,58*u,36*u,'#3e9b7a');ellipse(c,tx,ty,42*u,26*u,'#57b78d');
    circle(c,tx-18*u,ty-8*u,10*u,'#2e7a5b');if(!d)circle(c,tx+16*u,ty+6*u,9*u,'#2e7a5b');circle(c,tx+2*u,ty-14*u,7*u,'#2e7a5b');
    circle(c,tx+66*u,ty-6*u,17*u,'#57b78d');circle(c,tx+72*u,ty-10*u,3*u,'#123');
    ellipse(c,tx-34*u,ty+34*u,20*u,10*u,'#57b78d',.6);ellipse(c,tx+36*u,ty+34*u,20*u,10*u,'#57b78d',-.6);
    let[cx,cy]=at(.32,.62);const coralCol=d?'#7a5cc7':'#ff7f6e';
    for(let i=-2;i<3;i++){line(c,cx,cy+70*u,cx+i*26*u,cy+Math.abs(i)*8*u,coralCol,13*u);circle(c,cx+i*26*u,cy+Math.abs(i)*8*u,10*u,coralCol);}
    ellipse(c,...at(.12,.80),44*u,26*u,'#ff9fbe');ellipse(c,...at(.46,.86),36*u,20*u,'#f2a541');
    const fish=(x,y,col,flip)=>{ellipse(c,x,y,30*u,15*u,col);tri(c,x-flip*26*u,y,x-flip*48*u,y-16*u,x-flip*48*u,y+16*u,col);circle(c,x+flip*16*u,y-3*u,3.5*u,'#123');};
    fish(...at(.60,.40),'#f2c14e',d?-1:1);fish(...at(.44,.30),'#ff8fab',1);fish(...at(.24,.36),'#7bd3ff',1);fish(...at(.90,.48),'#a8e86e',-1);
    let[hx,hy]=at(.22,.78);rr(c,hx-52*u,hy-24*u,104*u,58*u,8*u,'#7a4a2b');
    c.beginPath();c.arc(hx,hy-24*u,52*u,Math.PI,0);c.fillStyle='#8f5a34';c.fill();
    rect(c,hx-52*u,hy-28*u,104*u,10*u,'#5a3a22');
    if(!d){rr(c,hx-11*u,hy-18*u,22*u,28*u,4*u,'#f2c14e');circle(c,hx,hy-4*u,4*u,'#7a5a1e');}
    circle(c,hx-30*u,hy-34*u,8*u,'#ffe66d');circle(c,hx+26*u,hy-36*u,7*u,'#ffe66d');
    if(d){let[sx,sy]=at(.52,.84);c.beginPath();c.arc(sx,sy,24*u,Math.PI,0);c.fillStyle='#ffb8d1';c.fill();for(let i=-2;i<3;i++)line(c,sx,sy,sx+i*10*u,sy-22*u,'#e87fa5',3*u);}
    let[wx,wy]=at(.86,.88);const tall=d?150:104;
    for(let i=-1;i<2;i++){c.beginPath();c.moveTo(wx+i*20*u,wy);c.quadraticCurveTo(wx+i*20*u+18*u,wy-tall*.5*u,wx+i*20*u-6*u,wy-tall*u);c.strokeStyle='#2e9b6e';c.lineWidth=11*u;c.lineCap='round';c.stroke();}
    text(c,'★',...at(.66,.86),34*u,'#ff9f5a');text(c,'★',...at(.06,.58),26*u,'#ffd97a');
  }
  c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=4;c.strokeRect(px,py,pw,ph);
}
function burst(x,y,col='#ffe66d'){for(let i=0;i<26;i++){const a=Math.random()*7,sp=1+Math.random()*3.4;
  particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1,life:1,col,r:2+Math.random()*3});}}
function startScene(i){scene=i;found=new Set();hints=3;mistakes=0;streak=0;
  timeLeft=DIFF_TIME[difficulty];mode='play';hintPulse=null;wrongMark=null;lastFoundLabel='';
  message='Find 7 differences';messageAt=performance.now();say(`${SCENES[i].name}. Find seven differences.`);}
function guess(nx,ny){
  if(mode!=='play')return;
  const list=DIFFS[scene];
  for(let i=0;i<list.length;i++){ if(found.has(i))continue; const d=list[i];
    if(Math.hypot(nx-d.x,(ny-d.y)*PANEL.h/PANEL.w)<d.r){
      found.add(i);streak++;bestStreak=Math.max(bestStreak,streak);
      const pts=100+streak*15;score+=pts;lastFoundLabel=d.label;
      message=`✓ ${d.label}  +${pts}`;messageAt=performance.now();
      burst(PANEL.lx+d.x*PANEL.w,PANEL.y+d.y*PANEL.h);burst(PANEL.rx+d.x*PANEL.w,PANEL.y+d.y*PANEL.h);
      beep(660+streak*60,.14);setTimeout(()=>beep(990,.12),70);
      say(`Found: ${d.label}. ${found.size} of 7.`);
      if(found.size===7){const bonus=Math.round(timeLeft)*2;score+=bonus;totalScore+=score;
        unlocked=Math.max(unlocked,Math.min(6,scene+2));mode=scene===5?'campaign':'done';
        message=`Scene complete! Time bonus +${bonus}`;beep(784,.2);setTimeout(()=>beep(1046,.25),140);}
      return;
    } }
  mistakes++;streak=0;timeLeft=Math.max(0,timeLeft-8);shake=8;
  wrongMark={x:nx,y:ny,at:performance.now()};
  message='✕ Not there — minus 8 seconds';messageAt=performance.now();beep(180,.18,'square',.04);
  say('Not a difference. Minus eight seconds.');
}
function useHint(){
  if(mode!=='play'||hints<=0)return;
  const left=DIFFS[scene].map((d,i)=>i).filter(i=>!found.has(i)); if(!left.length)return;
  const d=DIFFS[scene][left[Math.floor(Math.random()*left.length)]];
  hints--;score=Math.max(0,score-40);hintPulse={x:d.x,y:d.y,at:performance.now()};
  message='◉ A hint glows on both pictures (−40)';messageAt=performance.now();beep(520,.15);
}

function drawHUD(){
  rect(ctx,0,0,W,96,'#1d1533');
  text(ctx,'THE VANISHING ATELIER',36,30,25,'#f6e7b8','left');
  text(ctx,mode==='menu'?'six painted rooms · seven changes in each':SCENES[scene].name+' — '+SCENES[scene].sub,36,64,17,'#cbbfe8','left','400');
  if(mode!=='menu'){
    const mm=Math.floor(timeLeft/60),ss=String(Math.floor(timeLeft%60)).padStart(2,'0');
    text(ctx,`${mm}:${ss}`,760,38,34,(mode==='play'&&timeLeft<30)?'#ff7f7f':'#fff');
    text(ctx,`found ${found.size}/7 · hints ${hints} · mistakes ${mistakes}`,760,72,16,'#cbbfe8');
    for(let i=0;i<7;i++){circle(ctx,520+i*26,38,9,found.has(i)?'#7bd3a8':'#453a63');if(found.has(i))text(ctx,'✓',520+i*26,38,12,'#123');}
  }
  text(ctx,`score ${totalScore+score}`,1244,38,24,'#ffe66d','right');
  text(ctx,mode==='menu'?DIFF_NAME[difficulty]+' difficulty':`streak ${streak} · best ${bestStreak}`,1244,72,16,'#cbbfe8','right');
}
function button(x,y,w,h,label,fill='#f2c14e',col='#2b1d12'){rr(ctx,x,y,w,h,12,fill);text(ctx,label,x+w/2,y+h/2,19,col);return{x,y,w,h};}
function drawMenu(){
  buttons=[];
  const g=ctx.createLinearGradient(0,96,0,H);g.addColorStop(0,'#2b2350');g.addColorStop(1,'#171126');
  rect(ctx,0,96,W,H-96,g);
  text(ctx,'One picture is lying. Find where.',W/2,150,36,'#fff8e6');
  text(ctx,'Click a difference on either picture · hover for the magnifier · H = hint · arrows + Enter also work',W/2,188,18,'#cbbfe8','center','400');
  for(let i=0;i<6;i++){
    const x=70+(i%3)*400,y=224+Math.floor(i/3)*196,w=360,h=150,locked=i>=unlocked;
    drawScene(ctx,i,x,y,w,h,0);
    if(locked){rect(ctx,x,y,w,h,'rgba(10,6,24,.72)');text(ctx,'🔒',x+w/2,y+h/2-12,34,'#fff');text(ctx,'finish the room before',x+w/2,y+h/2+30,16,'#cbbfe8');}
    text(ctx,SCENES[i].name,x+w/2,y+h+24,19,locked?'#8a7fb0':'#f6e7b8');
    if(!locked)buttons.push({x,y,w,h,act:()=>{score=0;startScene(i);}});
  }
  buttons.push({...button(490,648,300,48,`Difficulty: ${DIFF_NAME[difficulty]} (${DIFF_TIME[difficulty]}s)`,'#453a63','#fff'),act:()=>{difficulty=(difficulty+1)%3;beep(440,.08);}});
}
function drawPlay(now){
  buttons=[];rect(ctx,0,96,W,H-96,'#241a40');
  const dx=shake>0?(Math.random()-.5)*shake:0;
  drawScene(ctx,scene,PANEL.lx+dx,PANEL.y,PANEL.w,PANEL.h,0);
  drawScene(ctx,scene,PANEL.rx+dx,PANEL.y,PANEL.w,PANEL.h,1);
  text(ctx,'ORIGINAL',PANEL.lx+PANEL.w/2,PANEL.y-14,15,'#cbbfe8');
  text(ctx,'THE COPY',PANEL.rx+PANEL.w/2,PANEL.y-14,15,'#ffe66d');
  for(const i of found){const d=DIFFS[scene][i];
    for(const px of[PANEL.lx,PANEL.rx]){ctx.beginPath();ctx.arc(px+d.x*PANEL.w,PANEL.y+d.y*PANEL.h,d.r*PANEL.w*.92,0,7);
      ctx.strokeStyle='#7bd3a8';ctx.lineWidth=5;ctx.stroke();
      ctx.beginPath();ctx.arc(px+d.x*PANEL.w,PANEL.y+d.y*PANEL.h,d.r*PANEL.w*.92+6,0,7);
      ctx.strokeStyle='rgba(123,211,168,.35)';ctx.lineWidth=3;ctx.stroke();}}
  if(hintPulse&&now-hintPulse.at<2600){const r=54+Math.sin(now/140)*12;
    for(const px of[PANEL.lx,PANEL.rx]){ctx.beginPath();ctx.arc(px+hintPulse.x*PANEL.w,PANEL.y+hintPulse.y*PANEL.h,r,0,7);
      ctx.strokeStyle='#ffe66d';ctx.lineWidth=4;ctx.setLineDash([10,8]);ctx.stroke();ctx.setLineDash([]);}}
  if(wrongMark&&now-wrongMark.at<900)for(const px of[PANEL.lx,PANEL.rx]){
    const x=px+wrongMark.x*PANEL.w,y=PANEL.y+wrongMark.y*PANEL.h;
    line(ctx,x-16,y-16,x+16,y+16,'#ff5d5d',6);line(ctx,x+16,y-16,x-16,y+16,'#ff5d5d',6);}
  const over=[PANEL.lx,PANEL.rx].find(px=>mouse.x>=px&&mouse.x<px+PANEL.w&&mouse.y>=PANEL.y&&mouse.y<PANEL.y+PANEL.h);
  if(over!==undefined&&mode==='play'&&!shot){
    const R=86,zoom=1.7;
    ctx.save();ctx.beginPath();ctx.arc(mouse.x,mouse.y,R,0,7);ctx.clip();
    ctx.translate(mouse.x,mouse.y);ctx.scale(zoom,zoom);ctx.translate(-mouse.x,-mouse.y);
    drawScene(ctx,scene,over,PANEL.y,PANEL.w,PANEL.h,over===PANEL.lx?0:1);ctx.restore();
    ctx.beginPath();ctx.arc(mouse.x,mouse.y,R,0,7);ctx.strokeStyle='#f2c14e';ctx.lineWidth=5;ctx.stroke();
    line(ctx,mouse.x+R*.7,mouse.y+R*.7,mouse.x+R*1.25,mouse.y+R*1.25,'#8a5a34',13);
  }
  if(useCross){const x=PANEL.rx+cross.x*PANEL.w,y=PANEL.y+cross.y*PANEL.h;
    ctx.beginPath();ctx.arc(x,y,26,0,7);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
    line(ctx,x-36,y,x-14,y,'#fff',3);line(ctx,x+14,y,x+36,y,'#fff',3);
    line(ctx,x,y-36,x,y-14,'#fff',3);line(ctx,x,y+14,x,y+36,'#fff',3);}
  if(message&&now-messageAt<4200)text(ctx,message,W/2,606,23,'#fff8e6');
  else if(lastFoundLabel)text(ctx,'last found: '+lastFoundLabel,W/2,606,18,'#cbbfe8','center','400');
  buttons.push({...button(36,640,170,48,'⌂  Rooms','#453a63','#fff'),act:()=>{mode='menu';}});
  buttons.push({...button(226,640,170,48,`◉  Hint (${hints})`,'#3fa7a0','#062b28'),act:useHint});
  buttons.push({...button(884,640,170,48,muted?'🔇  Sound off':'🔊  Sound on','#453a63','#fff'),act:()=>{muted=!muted;}});
  buttons.push({...button(1074,640,170,48,'↻  Restart'),act:()=>startScene(scene)});
  if(mode==='done'||mode==='campaign'||timeLeft<=0){
    rect(ctx,0,96,W,H-96,'rgba(12,8,28,.78)');
    const won=found.size===7;
    text(ctx,mode==='campaign'?'✦ The atelier is honest again ✦':won?'Room restored!':'The candle went out…',W/2,268,44,'#f6e7b8');
    text(ctx,won?`All seven differences found · scene score ${score}`:`You found ${found.size} of 7 in ${SCENES[scene].name}`,W/2,322,22,'#fff');
    text(ctx,`mistakes ${mistakes} · best streak ${bestStreak} · total score ${totalScore+(won?0:score)}`,W/2,360,19,'#cbbfe8');
    if(mode==='campaign')text(ctx,'Six rooms, forty-two quiet lies — every one caught. Thank you for looking closely.',W/2,402,19,'#ffe66d');
    buttons=[];
    if(won&&scene<5)buttons.push({...button(430,448,420,58,'Next room  →'),act:()=>{score=0;startScene(scene+1);}});
    buttons.push({...button(430,won&&scene<5?524:448,420,58,won?'Replay this room':'Try again','#453a63','#fff'),act:()=>{if(won)totalScore-=score;score=0;startScene(scene);}});
    buttons.push({...button(430,won&&scene<5?596:524,420,52,'⌂  All rooms','#2e2450','#cbbfe8'),act:()=>{mode='menu';score=0;}});
  }
}
let prev=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-prev)/1000);prev=now;
  if(mode==='play'&&!shot){timeLeft-=dt;if(timeLeft<=0){timeLeft=0;message='Time up';messageAt=now;beep(160,.4,'square',.05);}}
  if(shake>0)shake=Math.max(0,shake-dt*26);
  drawHUD(); if(mode==='menu')drawMenu(); else drawPlay(now);
  particles=particles.filter(p=>p.life>0);
  for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.life-=.018;circle(ctx,p.x,p.y,p.r,p.col);}
  requestAnimationFrame(frame);
}
if(shot==='play'){startScene(0);found=new Set([0,2,4]);score=385;streak=3;timeLeft=142;message='✓ the cat lost its stripes  +145';messageAt=performance.now();}
if(shot==='market'){startScene(2);found=new Set([0,3]);score=240;timeLeft=161;hintPulse={x:DIFFS[2][5].x,y:DIFFS[2][5].y,at:performance.now()};message='◉ A hint glows on both pictures (−40)';messageAt=performance.now();}
if(shot==='reef'){startScene(5);found=new Set([1,2,6]);score=420;streak=3;timeLeft=118;message='✓ the seaweed grew taller  +145';messageAt=performance.now();}
if(shot==='end'){startScene(5);found=new Set([0,1,2,3,4,5,6]);score=1180;totalScore=6420;mode='campaign';mistakes=2;bestStreak=7;}
requestAnimationFrame(frame);
function toGame(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
canvas.addEventListener('pointermove',e=>{mouse=toGame(e);useCross=false;});
canvas.addEventListener('pointerdown',e=>{
  const p=toGame(e);mouse=p;
  for(const b of buttons)if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){b.act();return;}
  if(mode!=='play')return;
  for(const px of[PANEL.lx,PANEL.rx])
    if(p.x>=px&&p.x<px+PANEL.w&&p.y>=PANEL.y&&p.y<PANEL.y+PANEL.h)guess((p.x-px)/PANEL.w,(p.y-PANEL.y)/PANEL.h);
});
addEventListener('keydown',e=>{
  const step=e.shiftKey?.012:.035;
  if(e.key==='ArrowLeft'){cross.x=Math.max(0,cross.x-step);useCross=true;}
  if(e.key==='ArrowRight'){cross.x=Math.min(1,cross.x+step);useCross=true;}
  if(e.key==='ArrowUp'){cross.y=Math.max(0,cross.y-step);useCross=true;}
  if(e.key==='ArrowDown'){cross.y=Math.min(1,cross.y+step);useCross=true;}
  if(e.key==='Enter'&&mode==='play')guess(cross.x,cross.y);
  if(e.key==='h'||e.key==='H')useHint();
  if(e.key==='m'||e.key==='M')muted=!muted;
  if(e.key==='Escape')mode='menu';
  if(mode==='menu'&&e.key>='1'&&e.key<='6'){const i=+e.key-1;if(i<unlocked){score=0;startScene(i);}}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)&&e.preventDefault)e.preventDefault();
});
