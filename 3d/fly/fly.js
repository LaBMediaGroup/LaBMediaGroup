/* One continuous Blender camera move, as finished pictures. The wall is the map: every piece in its own window, and the camera flies in and out of them.
   Scrolling or Next plays the real move between neighbours. Picking on the wall goes straight there. */
(()=>{
const BASE='/3d/fly/',$=s=>document.querySelector(s),B=document.body;
const kind=()=>innerWidth/innerHeight>.95?'d':'p';let K=kind();
/* arr..rest is the little move that finishes as you land. fx, fy: what to keep in view while it is a window */
const P=[
 {id:'newsroom',name:'Newsroom',text:'We built the whole Ballcap News set.',arr:{p:14,d:14},rest:{p:46,d:46},on:{p:[38,66],d:[38,66]},f:{p:[.5,.66],d:[.5,.6]}},
 {id:'jib',name:'Camera jib',text:'It booms and swings on its own rig. In clay while we finish it.',arr:{p:102,d:102},rest:{p:128,d:128},on:{p:[114,152],d:[114,152]},f:{p:[.5,.46],d:[.5,.5]}},
 {id:'camera',name:'The camera',text:'Lens, cables and all. Next stop is the studio screen behind it.',arr:{p:166,d:166},rest:{p:188,d:188},on:{p:[174,214],d:[174,214]},f:{p:[.5,.5],d:[.5,.5]}},
 {id:'house',name:'Ranch house',text:'A 1980s house, built inside and out. Night falls, then you go in the window.',arr:{p:316,d:316},rest:{p:338,d:338},on:{p:[326,380],d:[326,380]},f:{p:[.62,.46],d:[.6,.55]}},
 {id:'cabin',name:'The cabin',text:'Built log by log, around a fire.',arr:{p:492,d:540},rest:{p:518,d:564},on:{p:[502,562],d:[550,584]},f:{p:[.5,.56],d:[.62,.6]}},
 {id:'deck90',name:'Deck90',text:'A tape recorder, modeled down to the last screw.',arr:{p:590,d:590},rest:{p:612,d:634},on:{p:[602,1165],d:[616,1165]},f:{p:[.5,.5],d:[.45,.6]}},
 {id:'workshop',name:'Workshop',href:'/3d/workshop/',light:true,side:.16,f:{p:[.5,.42],d:[.5,.42]}}];
const S=P.filter(p=>!p.href),rest=k=>S[k].rest[K],arr=k=>S[k].arr[K],N=644,GOP=10;
/* where each window sits on the wall, in parts of the screen */
const LAY={p:[[0,0,1,.27],[0,.27,.5,.18],[.5,.27,.5,.18],[0,.45,.56,.21],[0,.66,1,.18],[.56,.45,.44,.21],[0,.84,1,.16]],d:[[0,0,.5,.58],[.5,0,.25,.33],[.75,0,.25,.33],[.5,.33,.5,.34],[0,.58,.5,.42],[.5,.67,.25,.33],[.75,.67,.25,.33]]};
const q=new URLSearchParams(location.search).get('view'),net=navigator.connection||{};
let still=q==='stills'||(q!=='motion'&&(matchMedia('(prefers-reduced-motion: reduce)').matches||net.saveData||/2g$/.test(net.effectiveType||'')))||!self.VideoDecoder||!self.EncodedVideoChunk;
const cl=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,glide=u=>1-Math.pow(1-Math.pow(u,1.6),2.4)/* gets going, then a long settle */,io=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;

/* ---------- pictures ---------- */
const imgs={},src=(k,f)=>`${BASE}s/${k}${String(f).padStart(3,'0')}.webp?v=2`;
function pic(u){if(!imgs[u]){const i=imgs[u]=new Image;i.decoding='async';i.onload=()=>{i.ok=true;dirty=true};i.src=u}return imgs[u]}
const wallPic=i=>pic(P[i].href?BASE+'s/workshop.webp?v=2':src(K,arr(i))),restPic=i=>pic(src(K,rest(i)));

/* ---------- two tracks: a light one that loads first and keeps up, a sharp one laid over it ---------- */
let T=null,gen=0;const HOLD=/Apple/.test(navigator.vendor);
class Track{
  constructor(name,m,keep){Object.assign(this,{name,m,n:N,keep});this.parts=Array(m.parts);this.asked=new Set;this.got=0;this.pic=new Map;this.done=new Set;this.busy=-1;this.bad=0;this.per=m.step/GOP;
    this.cfg={codec:m.codec,codedWidth:m.w,codedHeight:m.h,description:Uint8Array.from(atob(m.desc),c=>c.charCodeAt(0)),colorSpace:{primaries:'bt709',transfer:'iec61966-2-1',matrix:'bt709',fullRange:false}}}
  open(){this.dec=new VideoDecoder({output:v=>this.out(v),error:()=>{}});this.dec.configure(this.cfg)}
  out(v){const f=Math.round(v.timestamp/1e4);if(this.dead||!this.want?.has(Math.floor(f/GOP)))return v.close();
    if(HOLD)return this.put(f,v);createImageBitmap(v).then(b=>{v.close();this.dead?b.close():this.put(f,b)},()=>v.close())}
  put(f,b){this.pic.get(f)?.close();this.pic.set(f,b);dirty=true}
  async part(p){this.asked.add(p);const g=gen;for(let k=0;k<7;k++){try{const r=await fetch(`${BASE}v/${K}/${this.name}${String(p).padStart(3,'0')}.bin?v=2`);if(!r.ok)throw 0;const b=await r.arrayBuffer();if(g!==gen)return;
        const v=new DataView(b),a=[];for(let o=0;o<b.byteLength;){const n=v.getUint32(o);a.push(new Uint8Array(b,o+4,n));o+=4+n}this.parts[p]=a;this.got++;dirty=true;return}
      catch{if(g!==gen)return;await new Promise(r=>setTimeout(r,400*(k+1)))}}this.asked.delete(p)}
  has(g){return!!this.parts[Math.floor(g/this.per)]}
  async run(g){this.busy=g;const a=this.parts[Math.floor(g/this.per)],s=g*GOP-Math.floor(g/this.per)*this.m.step;
    try{if(!this.dec||this.dec.state!=='configured')this.open();
      for(let k=0;k<GOP&&s+k<a.length;k++)this.dec.decode(new EncodedVideoChunk({type:k?'delta':'key',timestamp:(g*GOP+k)*1e4,data:a[s+k]}));
      await Promise.race([this.dec.flush(),new Promise((_,n)=>setTimeout(()=>n('slow'),4000))]);this.done.add(g);this.bad=0}
    catch(e){try{this.dec.close()}catch{}this.dec=null;if(!this.dead&&!document.hidden&&++this.bad>3)plain(e)}
    this.busy=-1;dirty=true}
  near(f,dir,on){const g=Math.floor(f/GOP),max=Math.ceil(N/GOP),L=[g];for(let k=1;k<=this.keep;k++)L.push(g+dir*k);const W=this.want=new Set([...L,g-dir]);
    for(const [n,b] of this.pic)if(!W.has(Math.floor(n/GOP))){b.close();this.pic.delete(n)}
    for(const d of this.done)if(!W.has(d))this.done.delete(d);
    if(!on||this.busy>=0||this.dead)return;for(const x of L)if(x>=0&&x<max&&!this.done.has(x)&&this.has(x)){this.run(x);return}}
  close(f,r){for(let d=0;d<=r;d++){if(this.pic.has(f-d))return this.pic.get(f-d);if(this.pic.has(f+d))return this.pic.get(f+d)}}
  stop(){this.dead=true;try{this.dec?.close()}catch{}for(const b of this.pic.values())b.close();this.pic.clear();this.parts=[]}
}
function plain(why){if(still)return;still=true;gen++;console.info('fly: stills',why||'');if(T)for(const t of [T.l,T.h])t.stop();T=null;track();if(mode==='scene'){at=near(cur);cur=rest(at)}dirty=true}
async function load(){if(still)return;const g=++gen;if(T)for(const t of [T.l,T.h])t.stop();T=null;let m;
  for(let k=0;;k++){try{const r=await fetch(`${BASE}v/${K}/info.json?v=2`);if(!r.ok)throw 0;m=await r.json();break}catch{if(g!==gen)return;if(k>4)return plain('info');await new Promise(r=>setTimeout(r,500*(k+1)))}}
  if(g!==gen)return;const t={l:new Track('l',m.l,3),h:new Track('h',m.h,1)};
  try{for(const x of [t.l,t.h])if(!(await VideoDecoder.isConfigSupported(x.cfg)).supported)return plain('format')}catch(e){return plain(e)}
  if(g!==gen||still)return;T=t;dirty=true;
  const pick=(x,ahead,back)=>{
    if(x===t.h&&mode==='wall')for(const s of S)for(let f=s.arr[K];f<=s.rest[K];f+=GOP){const p=Math.floor(f/x.m.step);if(!x.asked.has(p))return p}
    const c=Math.floor(cur/x.m.step);for(let d=0;d<=ahead;d++){const a=c+d*dir,b=c-d*dir;if(a>=0&&a<x.m.parts&&!x.asked.has(a))return a;if(d<=back&&b>=0&&b<x.m.parts&&!x.asked.has(b))return b}return -1};
  const lane=async(x,ahead,back,wait)=>{while(g===gen&&!still){if(wait&&t.l.got<t.l.m.parts){await new Promise(r=>setTimeout(r,80));continue}const p=pick(x,ahead,back);if(p>=0)await x.part(p);else if(x.got>=x.m.parts)return;else await new Promise(r=>setTimeout(r,120))}};
  for(let k=0;k<3;k++)lane(t.l,99,99);lane(t.h,24,4);for(let k=0;k<3;k++)lane(t.h,24,4,true)}

/* ---------- scroll: slower near a stop, brisk between ---------- */
let knots=[[0,46]],LEN=0;
function track(){let y=0;const a=rest(0),b=rest(S.length-1);knots=[[0,a]];for(let f=a+1;f<=b;f++){const d=Math.min(...S.map((_,k)=>Math.abs(rest(k)-f)));y+=d<7?26:12;knots.push([y,f])}LEN=still?0:y;$('#track').style.height=`calc(${LEN}px + 100vh)`}
const toFrame=y=>{if(y<=0)return knots[0][1];if(y>=LEN)return knots.at(-1)[1];let a=0,b=knots.length-1;while(b-a>1){const m=a+b>>1;knots[m][0]<=y?a=m:b=m}const p=knots[a],n=knots[b];return p[1]+(y-p[0])/(n[0]-p[0])};
const toY=f=>knots[Math.min(knots.length-1,Math.max(0,Math.round(f)-knots[0][1]))][0];
const near=f=>S.reduce((b,_,k)=>Math.abs(rest(k)-f)<Math.abs(rest(b)-f)?k:b,0);

/* ---------- drawing ---------- */
const cv=$('#view'),cx=cv.getContext('2d',{alpha:false}),shade=$('#shade');
let mode='wall',cur=46,at=0,z=0,who=0,dir=1,dirty=true,last=0,W=0,H=0,D=1,SW=0,SH=0,jump=null,fly=null,speed=0,sharp=0,moved=0,touch=false,trav=1,fade=null,hot=-1,vel=0;const zoom=P.map(()=>0);
function size(){const r=$('#stage').getBoundingClientRect();SW=r.width;SH=r.height;D=Math.min(devicePixelRatio||1,3,2600/Math.max(SW,SH));const w=Math.round(SW*D),h=Math.round(SH*D);if(w!==W||h!==H){W=cv.width=w;H=cv.height=h}dirty=true;lay()}
let R=[];
/* the wall fills what you can see; the bottom row runs on under a phone's toolbar */
function lay(){const vh=Math.min(innerHeight,SH);R=LAY[K].map(([x,y,w,h])=>{const X=Math.round(x*SW),Y=Math.round(y*vh),X2=Math.round((x+w)*SW),Y2=y+h>.999?SH:Math.round((y+h)*vh);return[X,Y,X2-X,Y2-Y]});
  tiles.forEach((b,i)=>{const [x,y,w,h]=R[i];b.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${Math.min(h,vh-y)}px`;if(!x)b.style.setProperty('--l','var(--g)')})}
function put(b,a,r,f,m=1){const bw=b.displayWidth||b.naturalWidth||b.width,bh=b.displayHeight||b.naturalHeight||b.height,k=Math.max(r[2]/bw,r[3]/bh)*m,w=bw*k,h=bh*k;cx.globalAlpha=a;cx.drawImage(b,r[0]+(r[2]-w)*f[0],r[1]+(r[3]-h)*f[1],w,h)}
function pair(t,x,a,r,...o){const i=Math.floor(x),u=x-i,p=t.pic.get(i),n=t.pic.get(i+1);if(p){put(p,a,...o);if(n&&u>.03)put(n,a*u,...o);return i+(n?u:0)}const c=t.close(Math.round(x),r);if(c){put(c,a,...o);return x}return -1}
function live(x,dt,...o){if(!T)return false;const {l,h}=T,i=Math.round(x),ok=h.close(i,speed<1?1:2);sharp=ok?Math.min(1,sharp+dt*.14):0;let any=-1;
  if(sharp<1)any=pair(l,x,1,40,...o);if(ok)any=pair(h,x,any<0?1:sharp,2,...o);if(sharp<1&&ok)dirty=true;
  if(any>=0){cv.dataset.frame=any.toFixed(1);cv.dataset.sharp=sharp.toFixed(1)}return any>=0}
const FULL=()=>[0,0,W,H];
function paint(dt){
  if(z>=1){const f=[.5,.5];if(still||!live(cur,dt,FULL(),f)){const i=near(cur),a=Math.abs(cur-arr(i))<Math.abs(cur-rest(i))?wallPic(i):restPic(i);if(a.ok)put(a,1,FULL(),f)}
    if(fade){const u=Math.min(1,(performance.now()-fade.t)/450);if(fade.from?.ok)put(fade.from,1-u,FULL(),f);u<1?dirty=true:fade=null}return}
  /* the camera over the wall: V is the part of it you can see */
  const w=R[who],ln=(a,b)=>a*Math.pow(b/a,z),vw=ln(SW,w[2]),vh=ln(SH,w[3]),vx=SW-w[2]>1?w[0]*(SW-vw)/(SW-w[2]):w[0]*z,vy=SH-w[3]>1?w[1]*(SH-vh)/(SH-w[3]):w[1]*z,kx=W/vw,ky=H/vh;
  P.forEach((p,i)=>{const r=R[i],x=Math.round((r[0]-vx)*kx),y=Math.round((r[1]-vy)*ky),x2=Math.round((r[0]+r[2]-vx)*kx),y2=Math.round((r[1]+r[3]-vy)*ky);if(x2<=0||y2<=0||x>=W||y>=H)return;
    const b=[x,y,x2-x,y2-y],me=i===who,g=me?z:0,f=[mix(p.f[K][0],.5,g),mix(p.f[K][1],.5,g)],m=1+zoom[i]*.05*(1-g);cx.save();cx.beginPath();cx.rect(...b);cx.clip();
    const a=wallPic(i);if(a.ok){if(p.side){cx.fillStyle='#b8c4dd';cx.fillRect(...b);put(a,1,[b[0]+b[2]*p.side,b[1],b[2],b[3]],f,m)}else put(a,1,b,f,m)}else{cx.globalAlpha=1;cx.fillStyle='#26222b';cx.fillRect(...b)}
    if(me&&!p.href&&fly&&!still){const far=fly.far?cl(.25,.8,z):1;if(far>0){cx.globalAlpha=1;if(far===1)live(cur,dt,b,f,m);else{live(cur,dt,b,f,m);if(a.ok)put(a,1-far,b,f,m)}}}
    cx.restore()})}

/* ---------- words and controls ---------- */
const tilesEl=$('#tiles'),tiles=P.map((p,i)=>{const b=document.createElement('button');b.type='button';if(p.light)b.className='light';const t=document.createElement('b'),s=document.createElement('small');t.textContent=p.name;if(p.href)s.textContent='Turn the models yourself';b.append(t,s);b.onclick=()=>dive(i);
  b.onpointerenter=b.onpointerdown=b.onfocus=()=>{hot=i;dirty=true};b.onpointerleave=b.onblur=()=>{if(hot===i)hot=-1;dirty=true};tilesEl.append(b);return b});
const words=S.map(p=>{const s=document.createElement('section');s.className='words';const h=document.createElement('h2'),t=document.createElement('p');h.textContent=p.name;t.textContent=p.text;s.append(h,t);$('#words').append(s);return s});
const mini=$('#mini'),bits=P.map(()=>mini.appendChild(document.createElement('i')));
function pics(){P.forEach((p,i)=>{const [x,y,w,h]=LAY[innerWidth<800&&K==='p'?'p':'d'][i];bits[i].style.cssText=`left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%;background-image:url(${wallPic(i).src});background-position:${p.f[K][0]*100}% ${p.f[K][1]*100}%`});bar(true)}
let shown=-1;
function bar(force){const k=near(cur);if(k===shown&&!force)return;shown=k;const n=P[k+1];$('#next b').textContent=n.name;$('#next i').style.setProperty('--u',`url(${wallPic(k+1).src})`);$('#next i').style.setProperty('--p',`${n.f[K][0]*100}% ${n.f[K][1]*100}%`);$('#next').href=n.href||'#'+n.id;$('#prev').hidden=!k;bits.forEach((b,i)=>b.classList.toggle('on',i===k));
  tiles.forEach((b,i)=>b.classList.toggle('here',visited&&i===k));if(mode==='scene'&&visited)$('#say').textContent=S[k].name}
let visited=false;
function text(){B.classList.toggle('done',mode==='scene'&&scrollY>LEN+40);let over=0;words.forEach((s,k)=>{const [a,b]=S[k].on[K],i=cl(a,a+8,cur),o=1-cl(b-8,b,cur),v=(mode==='scene'||still)&&z>=1?i*o:mode==='fly'&&fly?.in?i*o*cl(.86,1,z):0;over=Math.max(over,v);s.style.opacity=v;s.style.transform=`translateY(${(1-i)*24-(1-o)*18}px)`;s.style.visibility=v<.02?'hidden':'visible'});shade.style.opacity=over}
function set(m){mode=m;B.classList.toggle('wall',m==='wall');B.classList.toggle('flying',m==='fly');tilesEl.inert=m!=='wall';$('#end').inert=m!=='scene';$('#bar').inert=m!=='scene';dirty=true}

/* ---------- moves ---------- */
const now=()=>performance.now();
function open(){if(mode!=='scene')return;jump=null;who=at=near(cur);bar(true);if(still){z=0;set('wall');tiles[who].focus({preventScroll:true});return}
  const near_=Math.abs(cur-arr(who))<50&&cur>=arr(who)-2;fly={t:now(),d:950,a:cur,b:near_?arr(who):cur,far:!near_};set('fly')}
function dive(i){if(mode!=='wall')return;who=i;hot=-1;if(P[i].href){fly={t:now(),d:750,in:true,a:cur,b:cur,go:P[i].href};if(still)return leave(P[i].href);set('fly');return}
  visited=true;at=i;if(still){cur=rest(i);z=1;set('scene');bar(true);return}
  cur=arr(i);dir=1;trav=1;fly={t:now(),d:1250,in:true,a:cur,b:rest(i),run:0};set('fly');bar(true)}
function leave(u){const a=document.createElement('a');a.href=u;document.body.append(a);a.click();a.remove();setTimeout(()=>{z=0;fly=null;set('wall')},700)}
function go(k){if(mode!=='scene')return;if(k<0)return open();if(k>=S.length){leave(P.at(-1).href);return}
  if(still){fade={t:now(),from:restPic(near(cur))};cur=rest(k);at=k;bar(true);dirty=true;return}
  const y=toY(rest(k)),df=Math.abs(rest(k)-cur);trav=Math.sign(rest(k)-cur)||1;jump={t:now(),a:scrollY,b:y,d:Math.min(8500,900+df*32)}}
/* where Next leads from here, mid-trip or not */
const ahead=()=>{const k=near(cur);return rest(k)>cur+3&&mode==='scene'&&!still?k:k+1},behind=()=>{const k=near(cur);return rest(k)<cur-3&&!still?k:k-1};

function tick(t){const dt=Math.min(60,t-last)/16.7;last=t;const was=cur;
  if(fly){dirty=true;const u=Math.min(1,(t-fly.t)/fly.d);
    if(fly.in){z=io(u);if(fly.run!==undefined){/* the move inside starts once its first pictures are here */
        if(T&&T.l.close(Math.round(fly.a),3)||T&&fly.run>0)fly.run+=dt*16.7;const v=Math.min(1,fly.run/1750);cur=mix(fly.a,fly.b,1-Math.pow(1-v,2.2));
        if(u===1&&v<1&&T){z=1;if(mode==='fly'&&v>.7){scrollTo(0,toY(fly.b))}}
        if(u===1&&v===1||u===1&&t-fly.t>9000){z=1;cur=fly.b;fly=null;scrollTo(0,toY(cur));set('scene');scrollTo(0,toY(cur));moved=0;try{history.replaceState(null,'','#'+S[at].id)}catch{}}}
      else if(u===1){const g=fly.go;fly=null;leave(g)}}
    else{z=1-io(u);if(!fly.far)cur=mix(fly.a,fly.b,cl(0,.8,u));if(u===1){z=0;fly=null;set('wall');if(keys)tiles[who].focus({preventScroll:true})}}}
  else if(mode==='scene'&&!still){
    if(jump){const u=Math.min(1,(t-jump.t)/jump.d);scrollTo(0,mix(jump.a,jump.b,glide(u)));if(u===1)jump=null}
    /* left between two scenes: carry on the way you were going */
    else if(!touch&&moved&&t-moved>420){moved=0;const f=toFrame(scrollY),k=near(f);if(Math.abs(rest(k)-f)>14){const L=S.map((_,k)=>k).filter(k=>trav>0?rest(k)>f:rest(k)<f);const to=trav>0?L[0]:L.at(-1);if(to!==undefined)go(to)}}
    let goal=toFrame(scrollY);if(!jump&&t-moved>140)goal=Math.round(goal);const d=goal-cur;
    if(Math.abs(d)>.02||Math.abs(vel)>.02){/* the camera has weight: it leans into a move, has a top speed and settles, however fast the finger was */
      const top=1.5,want=Math.max(-top,Math.min(top,d*.09));vel+=(want-vel)*(1-Math.pow(.7,dt));cur=Math.min(knots.at(-1)[1],Math.max(knots[0][1],cur+vel*dt));dirty=true;if(Math.abs(d)>.3)dir=trav=Math.sign(d)}else if(cur!==goal){cur=goal;vel=0;dirty=true}}
  else vel=0;
  zoom.forEach((v,i)=>{const g=hot===i&&mode==='wall'&&!still?1:0;if(Math.abs(g-v)>.002){zoom[i]=v+(g-v)*(1-Math.pow(.86,dt));dirty=true}});
  speed=Math.abs(cur-was)/Math.max(dt,.3);
  if(dirty){dirty=false;if(T&&(mode!=='wall')){T.l.near(cur,dir,true);if(T)T.h.near(cur,dir,speed<5)}if(W)paint(dt);text();bar()}
  requestAnimationFrame(tick)}

/* ---------- hands ---------- */
let keys=false,wy=0,wt=0,ty=0;
$('#map').onclick=open;$('#again').onclick=()=>{scrollTo(0,LEN);open()};$('#mode').textContent=still?'Use motion':'Use stills';$('#mode').href=still?'?view=motion':'?view=stills';
$('#prev').onclick=()=>go(behind());$('#next').onclick=e=>{const k=ahead();if(k<S.length||mode!=='scene'){e.preventDefault();go(k)}};
/* on the wall, a scroll or swipe up flies into the piece you were at */
addEventListener('wheel',e=>{jump=null;if(mode==='wall'&&!still){const t=now();if(t-wt>250)wy=0;wt=t;wy+=e.deltaY;if(wy>50){wy=0;dive(at)}}},{passive:true});
addEventListener('touchstart',e=>{touch=true;jump=null;keys=false;ty=e.touches[0].clientY},{passive:true});
addEventListener('touchmove',e=>{if(mode!=='scene')e.preventDefault()},{passive:false});
for(const n of ['touchend','touchcancel'])addEventListener(n,e=>{touch=e.touches.length>0;if(moved)moved=now();if(mode==='wall'&&ty-e.changedTouches[0].clientY>50)dive(at)},{passive:true});
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;keys=true;const k=e.key;if(k==='Escape'||k==='m'){mode==='wall'&&visited?dive(at):open();return}
  if(mode!=='scene')return;const f=/^(ArrowRight|ArrowDown|PageDown)$/.test(k),b=/^(ArrowLeft|ArrowUp|PageUp)$/.test(k);if(f||b){e.preventDefault();if(!jump)go(f?Math.min(ahead(),S.length-1):Math.max(0,behind()))}});
addEventListener('scroll',()=>{if(mode==='scene'){dirty=true;if(!jump)moved=now()}},{passive:true});
addEventListener('resize',()=>{const k=kind();if(k!==K){const a=at;K=k;track();pics();load();if(mode==='scene'){cur=rest(a);scrollTo(0,toY(cur))}}size()});
addEventListener('hashchange',()=>{const i=S.findIndex(p=>'#'+p.id===location.hash);if(i>=0&&i!==at&&mode==='scene')go(i)});
history.scrollRestoration='manual';track();size();pics();set('wall');load();
{const i=S.findIndex(p=>'#'+p.id===location.hash);if(i>=0)dive(i)}
requestAnimationFrame(tick);
window.fly={get s(){return{mode,cur,z,at,who,shown,still,got:T?[T.l.got,T.h.got]:null}},LEN:()=>LEN,rest,toY};
})();
