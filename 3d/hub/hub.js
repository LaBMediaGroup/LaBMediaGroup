/* The island is a set of finished Blender frames. Scrolling picks the frame, so the camera follows your thumb. */
(()=>{
const N=520,INTRO=48,$=s=>document.querySelector(s),B=document.body,S=[...document.querySelectorAll('section')],stops=S.slice(1).map(s=>+s.dataset.at);
const q=new URLSearchParams(location.search).get('view'),net=navigator.connection||{};
const kind=()=>innerWidth/innerHeight>.95?'d':'p';
/* Chrome sometimes labels a good line 3g, so on wide screens only 2g gets the stills */
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches||net.saveData||(kind()==='d'?/2g$/:/(^|-)[23]g$/).test(net.effectiveType||'');
if(q==='stills'||(quiet&&q!=='motion')){
  B.classList.add('stills');const k=kind();
  S.forEach((s,i)=>{const im=new Image;im.alt='';im.decoding='async';if(i>1)im.loading='lazy';im.src=`/3d/hub/still/${k}${s.dataset.still}.webp?v=3`;s.prepend(im)});
  $('#mode').textContent='Use motion';$('#mode').href='?view=motion';$('#again').onclick=()=>scrollTo(0,0);return}
history.scrollRestoration='auto';const door=window.door,END=door.END;B.classList.add('moving');
/* stops get more scroll than the trips between them */
const knots=[0];{const calm=S.slice(1).map(s=>[+s.dataset.a,+s.dataset.b]);const px=innerWidth<800?[10,19]:[9,17];
  for(let f=INTRO+1;f<=END;f++)knots.push(knots.at(-1)+(calm.some(([a,b])=>f>a&&f<=b)?px[1]:px[0]))}
const LEN=knots.at(-1),track=$('#track');track.style.height=`calc(${LEN}px + 100vh)`;
const toFrame=y=>{if(y<=0)return INTRO;if(y>=LEN)return END;let a=0,b=knots.length-1;while(b-a>1){const m=a+b>>1;knots[m]<=y?a=m:b=m}return INTRO+a+(y-knots[a])/(knots[b]-knots[a])};
const toY=f=>knots[Math.min(knots.length-1,Math.max(0,Math.round(f)-INTRO))];
/* The journey comes as two small tracks: a light one that loads first and always keeps up, and a sharp one laid over it in short pieces.
   Browsers that can't play them this way get the picture-by-picture version (frames.js). */
let dead=false,K=kind(),T=null,gen=0;const PER=2,HOLD=/Apple/.test(navigator.vendor);
function plain(why){if(dead)return;dead=true;gen++;if(T)for(const t of [T.l,T.h])t.stop();console.info('hub: pictures',why||'');const s=document.createElement('script');s.src='/3d/hub/frames.js?v=3';document.body.append(s)}
if(!self.VideoDecoder||!self.EncodedVideoChunk||q==='frames')return plain();
class Track{
  constructor(name,m,n,gop,keep){Object.assign(this,{name,m,n,gop,keep});this.parts=Array(m.parts);this.asked=new Set;this.got=0;this.pic=new Map;this.done=new Set;this.busy=-1;this.bad=0;this.per=m.step/gop;
    this.cfg={codec:m.codec,codedWidth:m.w,codedHeight:m.h,description:Uint8Array.from(atob(m.desc),c=>c.charCodeAt(0)),colorSpace:{primaries:'bt709',transfer:'iec61966-2-1',matrix:'bt709',fullRange:false}}}
  open(){this.dec=new VideoDecoder({output:v=>this.out(v),error:()=>{}});this.dec.configure(this.cfg)}
  out(v){const f=Math.round(v.timestamp/1e4);if(this.dead||!this.want?.has(Math.floor(f/this.gop)))return v.close();
    if(HOLD)return this.put(f,v);createImageBitmap(v).then(b=>{v.close();this.dead?b.close():this.put(f,b)},()=>v.close())}
  put(f,b){this.pic.get(f)?.close();this.pic.set(f,b);dirty=true}
  async part(p){this.asked.add(p);const g=gen;for(let k=0;k<7;k++){try{const r=await fetch(`/3d/hub/v2/${K}/${this.name}${String(p).padStart(3,'0')}.bin?v=3`);if(!r.ok)throw 0;const b=await r.arrayBuffer();if(g!==gen)return;
        const v=new DataView(b),a=[];for(let o=0;o<b.byteLength;){const n=v.getUint32(o);a.push(new Uint8Array(b,o+4,n));o+=4+n}this.parts[p]=a;this.got++;dirty=true;return}
      catch{if(g!==gen)return;await new Promise(r=>setTimeout(r,400*(k+1)))}}this.asked.delete(p)}
  has(g){return!!this.parts[Math.floor(g/this.per)]}
  async run(g){this.busy=g;const a=this.parts[Math.floor(g/this.per)],s=g*this.gop-Math.floor(g/this.per)*this.m.step;
    try{if(!this.dec||this.dec.state!=='configured')this.open();
      for(let k=0;k<this.gop&&s+k<a.length;k++)this.dec.decode(new EncodedVideoChunk({type:k?'delta':'key',timestamp:(g*this.gop+k)*1e4,data:a[s+k]}));
      await Promise.race([this.dec.flush(),new Promise((_,n)=>setTimeout(()=>n('slow'),4000))]);this.done.add(g);this.bad=0}
    catch(e){try{this.dec.close()}catch{}this.dec=null;if(!this.dead&&!document.hidden&&++this.bad>3)plain(e)}
    this.busy=-1;dirty=true}
  /* keep the pieces round frame f decoded, the way you are heading first */
  near(f,dir,on){const g=Math.floor(f/this.gop),max=Math.ceil(this.n/this.gop),L=[g];for(let k=1;k<=this.keep;k++)L.push(g+dir*k);const W=this.want=new Set([...L,g-dir]);
    for(const [n,b] of this.pic)if(!W.has(Math.floor(n/this.gop))){b.close();this.pic.delete(n)}
    for(const d of this.done)if(!W.has(d))this.done.delete(d);
    if(!on||this.busy>=0||this.dead)return;for(const x of L)if(x>=0&&x<max&&!this.done.has(x)&&this.has(x)){this.run(x);return}}
  close(f,r){for(let d=0;d<=r;d++){if(this.pic.has(f-d))return this.pic.get(f-d);if(this.pic.has(f+d))return this.pic.get(f+d)}}
  stop(){this.dead=true;try{this.dec?.close()}catch{}for(const b of this.pic.values())b.close();this.pic.clear();this.parts=[]}
}
const LAST=(N-1)*PER;
const READY='pd'; /* which sharp sets are in: p upright, d wide */
async function load(){const g=++gen;if(!READY.includes(K))return plain('wide set not in yet');if(T)for(const t of [T.l,T.h])t.stop();T=null;let m;
  for(let k=0;;k++){try{const r=await fetch(`/3d/hub/v2/${K}/info.json?v=3`);if(!r.ok)throw 0;m=await r.json();break}catch{if(g!==gen)return;if(k>4)return plain('info');await new Promise(r=>setTimeout(r,500*(k+1)))}}
  if(g!==gen)return;const t={l:new Track('l',m.l,m.n,m.gop,3),h:new Track('h',m.h,m.n,m.gop,1)};
  try{for(const x of [t.l,t.h])if(!(await VideoDecoder.isConfigSupported(x.cfg)).supported)return plain('format')}catch(e){return plain(e)}
  if(g!==gen||dead)return;T=t;SW=m.h.w;SH=m.h.h;size();
  /* light track: the part you are in, then outward. sharp track: a little behind, a good stretch ahead */
  const pick=(x,ahead,back)=>{const at=Math.floor(cur*PER/x.m.step);for(let d=0;d<=ahead;d++){const a=at+d*dir,b=at-d*dir;if(a>=0&&a<x.m.parts&&!x.asked.has(a))return a;if(d<=back&&b>=0&&b<x.m.parts&&!x.asked.has(b))return b}return -1};
  const lane=async(x,ahead,back,wait)=>{while(g===gen&&!dead){if(wait&&t.l.got<t.l.m.parts){await new Promise(r=>setTimeout(r,80));continue}const p=pick(x,ahead,back);if(p>=0)await x.part(p);else if(x.got>=x.m.parts)return;else await new Promise(r=>setTimeout(r,120))}};
  for(let k=0;k<3;k++)lane(t.l,99,99);lane(t.h,26,4);lane(t.h,26,4);for(let k=0;k<3;k++)lane(t.h,26,4,true)}
const cv=$('#view'),cx=cv.getContext('2d',{alpha:false}),shade=$('#shade'),paper=$('#paper'),count=$('#count');
let cur=0,dirty=true,dir=1,t0=0,tl=0,intro=scrollY<10,last=0,W=0,H=0,SW=0,SH=0,jump=null,speed=0,sharp=0,moved=0,soft=0;
/* the canvas holds the visible part of the picture dot for dot, never more than the screen can show */
function size(){if(!SW)return;const r=$('#stage').getBoundingClientRect(),d=devicePixelRatio||1,k=Math.min(1/Math.max(r.width/SW,r.height/SH),d),w=Math.round(r.width*k),h=Math.round(r.height*k);if(w!==W||h!==H){W=cv.width=w;H=cv.height=h;dirty=true}}
function put(b,a){const bw=b.displayWidth||b.width,bh=b.displayHeight||b.height,k=Math.max(W/bw,H/bh),w=bw*k,h=bh*k;cx.globalAlpha=a;cx.drawImage(b,(W-w)/2,(H-h)/2,w,h)}
/* between two steps, mix them, so slow scrolling glides */
function pair(t,x,a,r){const i=Math.floor(x),u=x-i,p=t.pic.get(i),n=t.pic.get(i+1);if(p){put(p,a);if(n&&u>.03)put(n,a*u);return i+(n?u:0)}const c=t.close(Math.round(x),r);if(c){put(c,a);return x}return -1}
let drawn=-1;
function paint(x,dt){const {l,h}=T,i=Math.round(x),ok=h.close(i,speed<1?2:1);sharp=ok?Math.min(1,sharp+dt*.12):0;let any=-1;
  if(sharp<1){any=pair(l,x,1,60);if(any<0&&!ok){const c=h.close(i,20);if(c){put(c,1);any=x}}}
  if(ok){const a=any<0?1:sharp;any=pair(h,x,a,2)}
  if(any>=0){drawn=any/PER;cv.dataset.frame=Math.round(any/PER);cv.dataset.sharp=sharp.toFixed(1)}if(sharp<1&&ok)dirty=true}
const cl=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
let at=-9;
/* the menu sits on the same colour as the sky behind it */
const SKY=[[0,159,208,220],[60,159,208,220],[88,240,138,108],[128,240,138,108],[156,243,178,60],[204,243,178,60],[232,228,87,46],[290,228,87,46],[314,143,195,214],[328,143,195,214],[346,150,120,88],[368,24,40,52],[519,24,30,44]];
const sky=f=>{let k=0;while(k<SKY.length-2&&f>SKY[k+1][0])k++;const a=SKY[k],b=SKY[k+1],u=cl(a[0],b[0],f);return`rgb(${[1,2,3].map(n=>Math.round(a[n]+(b[n]-a[n])*u))})`};const skyEl=$('#sky');
function words(f){let over=0;const past=door.show(f,scrollY-LEN);S.forEach((s,n)=>{const a=+s.dataset.a,b=+s.dataset.b,i=n?cl(a-4,a+6,f):1,o=1-cl(b-2,b+8,f),v=i*o;if(n)over=Math.max(over,v);
    s.style.opacity=v;s.style.transform=`translateY(${(1-i)*26-(1-o)*20+past}px)`;s.style.visibility=v<.02?'hidden':'visible'});
  shade.style.opacity=Math.max(over*(1-.3*cl(340,372,f)),cl(330,370,f)*.45*(1-cl(508,516,f)));paper.style.opacity=cl(511,518,f);skyEl.style.background=sky(f);skyEl.style.opacity=(.92-.55*cl(340,372,f))*cl(56,86,f)*(1-cl(508,515,f));
  B.classList.toggle('night',f>348&&f<511);B.classList.toggle('over',f>70&&f<511);
  let n=0;stops.forEach((s,k)=>{if(f>=+S[k+1].dataset.a-12)n=k+1});if(n!==at){at=n;count.textContent=n?`${n} of ${stops.length}`:'Start';$('#prev').disabled=!n}
  B.classList.toggle('done',scrollY>LEN+40)}
function tick(now){if(dead)return;const dt=Math.min(60,now-last)/16.7;last=now;
  if(jump){const u=Math.min(1,(now-jump.t)/jump.d),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;scrollTo(0,jump.a+(jump.b-jump.a)*e);if(u===1)jump=null}
  let goal=toFrame(scrollY);const inn=door.frame(now);if(inn!==null){goal=cur=inn;dirty=true}
  if(intro){const ready=T&&T.l.pic.size>0&&T.l.got>0;if(ready)tl||=now;
    if(scrollY>10)intro=false;else if(ready&&(T.h.got>4||now-tl>1800)){t0||=now;const u=Math.min(1,(now-t0)/4600);goal=INTRO*(1-Math.pow(1-u,2.2));cur=goal;dirty=true;if(u===1)intro=false}else goal=cur=0}
  /* once the thumb is still, rest on one whole picture so it is as sharp as it gets */
  else if(inn===null&&!jump&&now-moved>140)goal=Math.round(goal*PER)/PER;
  const was=cur,d=goal-cur;if(Math.abs(d)>.01){cur+=d*(1-Math.pow(.80,dt));dirty=true;if(Math.abs(d)>.3)dir=Math.sign(d)}else if(cur!==goal){cur=goal;dirty=true}
  speed=Math.abs(cur-was)*PER/Math.max(dt,.3);
  if(dirty){dirty=false;if(T){const x=Math.min(LAST,cur*PER);T.l.near(x,dir,true);if(T)T.h.near(x,dir,speed<5);if(T&&W&&!dead)paint(x,dt)}if(!dead)words(cur)}
  requestAnimationFrame(tick)}
const go=y=>{jump={t:performance.now(),a:scrollY,b:y,d:Math.min(2600,900+Math.abs(y-scrollY)*.9)}};
$('#next').onclick=()=>at<stops.length?go(toY(stops[at])):door.enter();
$('#prev').onclick=()=>go(at>1?toY(stops[at-2]):0);
$('#again').onclick=()=>go(0);door.onfocus(()=>go(LEN));
for(const e of ['wheel','touchstart','keydown'])addEventListener(e,()=>{jump=null},{passive:true});
addEventListener('scroll',()=>{dirty=true;moved=performance.now()},{passive:true});
addEventListener('resize',()=>{if(dead)return;size();if(kind()!==K){K=kind();load()}door.place(K);dirty=true});
door.place(K);size();load();requestAnimationFrame(tick);
window.hub={get frame(){return cur},get loaded(){return T?T.l.got+T.h.got:0},get total(){return T?T.l.m.parts:1e9},get drawn(){return drawn},get track(){return T},toY,LEN};
})();
