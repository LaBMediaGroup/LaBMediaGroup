/* The island is a set of finished Blender frames. Scrolling picks the frame, so the camera follows your thumb. */
(()=>{
const N=520,INTRO=48,$=s=>document.querySelector(s),B=document.body,S=[...document.querySelectorAll('section')],stops=S.slice(1).map(s=>+s.dataset.at);
const q=new URLSearchParams(location.search).get('view'),net=navigator.connection||{};
const kind=()=>innerWidth/innerHeight>.95?'d':'p';
/* Chrome sometimes labels a good line 3g, so on wide screens only 2g gets the stills */
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches||net.saveData||(kind()==='d'?/2g$/:/(^|-)[23]g$/).test(net.effectiveType||'');
if(q==='stills'||(quiet&&q!=='motion')){
  B.classList.add('stills');const k=kind();
  S.forEach((s,i)=>{const im=new Image;im.alt='';im.decoding='async';if(i>1)im.loading='lazy';im.src=`/3d/hub/still/${k}${s.dataset.still}.webp`;s.prepend(im)});
  $('#mode').textContent='Use motion';$('#mode').href='?view=motion';$('#again').onclick=()=>scrollTo(0,0);return}
history.scrollRestoration='auto';const door=window.door,END=door.END;B.classList.add('moving');
/* stops get more scroll than the trips between them */
const knots=[0];{const calm=S.slice(1).map(s=>[+s.dataset.a,+s.dataset.b]);const px=innerWidth<800?[10,19]:[9,17];
  for(let f=INTRO+1;f<=END;f++)knots.push(knots.at(-1)+(calm.some(([a,b])=>f>a&&f<=b)?px[1]:px[0]))}
const LEN=knots.at(-1),track=$('#track');track.style.height=`calc(${LEN}px + 100vh)`;
const toFrame=y=>{if(y<=0)return INTRO;if(y>=LEN)return END;let a=0,b=knots.length-1;while(b-a>1){const m=a+b>>1;knots[m]<=y?a=m:b=m}return INTRO+a+(y-knots[a])/(knots[b]-knots[a])};
const toY=f=>knots[Math.min(knots.length-1,Math.max(0,Math.round(f)-INTRO))];
/* loading: the opening first, then every 8th frame, then the gaps */
let K=kind(),blobs=[],live=0,gen=0;const bm=new Map,busy=new Set;
function load(){const g=++gen,k=K;blobs=Array(N);for(const b of bm.values())b.close();bm.clear();busy.clear();live=0;
  const seen=new Set,list=[],add=f=>{if(f<N&&!seen.has(f)){seen.add(f);list.push(f)}};
  const s0=Math.round(toFrame(scrollY));if(scrollY>10)for(let d=0;d<10;d++){add(s0+d);add(Math.max(0,s0-d))}
  for(let f=0;f<=INTRO;f+=2)add(f);for(const st of [8,4,2,1])for(let f=0;f<N;f+=st)add(f);add(N-1);
  const next=async tries=>{if(g!==gen||!list.length)return;
    /* whatever is closest to where you are jumps the queue */
    let j=0;if(list.length<N-40){let best=9;for(let n=0;n<list.length;n++){const d=Math.abs(list[n]-cur);if(d<best){best=d;j=n}}}
    const f=list.splice(j,1)[0];
    try{const r=await fetch(`/3d/hub/${k}/${String(f).padStart(4,'0')}.webp`);if(!r.ok)throw 0;const b=await r.blob();if(g===gen){blobs[f]=b;live++;dirty=true}}
    catch{if(g===gen&&tries<6){list.push(f);await new Promise(r=>setTimeout(r,600*(tries+1)));return next(tries+1)}return}
    return next(0)};
  for(let n=0;n<8;n++)next(0)}
const near=f=>{for(let d=0;d<N;d++){if(blobs[f-d])return f-d;if(blobs[f+d])return f+d}return -1};
function want(f){if(f<0||f>=N||!blobs[f]||bm.has(f)||busy.has(f)||busy.size>5)return;busy.add(f);const g=gen;
  createImageBitmap(blobs[f]).then(b=>{busy.delete(f);if(g!==gen)return b.close();bm.set(f,b);dirty=true;
    if(bm.size>26){let far=-1,fd=-1;for(const n of bm.keys()){const d=Math.abs(n-cur);if(d>fd){fd=d;far=n}}bm.get(far).close();bm.delete(far)}},()=>busy.delete(f))}
const cv=$('#view'),cx=cv.getContext('2d',{alpha:false}),shade=$('#shade'),paper=$('#paper'),count=$('#count');
let cur=0,dirty=true,shown=-1,dir=1,t0=0,intro=scrollY<10,last=0,W=0,H=0,jump=null;
function size(){const r=$('#stage').getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(w!==W||h!==H){W=cv.width=w;H=cv.height=h;shown=-1;dirty=true}}
function paint(f){let b=bm.get(f);if(!b){let bd=1e9;for(const [n,x] of bm){const d=Math.abs(n-f);if(d<bd){bd=d;b=x;}}}
  if(!b)return;const k=Math.max(W/b.width,H/b.height),w=b.width*k,h=b.height*k;cx.imageSmoothingQuality='high';cx.drawImage(b,(W-w)/2,(H-h)/2,w,h);cv.dataset.frame=f}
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
function tick(now){const dt=Math.min(60,now-last)/16.7;last=now;
  if(jump){const u=Math.min(1,(now-jump.t)/jump.d),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;scrollTo(0,jump.a+(jump.b-jump.a)*e);if(u===1)jump=null}
  let goal=toFrame(scrollY);const inn=door.frame(now);if(inn!==null){goal=cur=inn;dirty=true}
  if(intro){if(scrollY>10)intro=false;else if(live>12){t0||=now;const u=Math.min(1,(now-t0)/4600);goal=INTRO*(1-Math.pow(1-u,2.2));cur=goal;if(u===1)intro=false}else goal=cur=0}
  const d=goal-cur;if(Math.abs(d)>.02){cur+=d*(1-Math.pow(.80,dt));dirty=true;if(Math.abs(d)>.3)dir=Math.sign(d)}else cur=goal;
  if(dirty){dirty=false;const f=Math.round(cur),n=near(f);if(n>=0){want(n);for(let k=1;k<8;k++)want(f+dir*k);want(f-dir)}paint(f);words(cur)}
  requestAnimationFrame(tick)}
const go=y=>{jump={t:performance.now(),a:scrollY,b:y,d:Math.min(2600,900+Math.abs(y-scrollY)*.9)}};
$('#next').onclick=()=>at<stops.length?go(toY(stops[at])):door.enter();
$('#prev').onclick=()=>go(at>1?toY(stops[at-2]):0);
$('#again').onclick=()=>go(0);door.onfocus(()=>go(LEN));
for(const e of ['wheel','touchstart','keydown'])addEventListener(e,()=>{jump=null},{passive:true});
addEventListener('scroll',()=>dirty=true,{passive:true});
addEventListener('resize',()=>{size();if(kind()!==K){K=kind();load()}door.place(K);dirty=true});
door.place(K);size();load();requestAnimationFrame(tick);
window.hub={get frame(){return cur},get loaded(){return live},toY,LEN};
})();
