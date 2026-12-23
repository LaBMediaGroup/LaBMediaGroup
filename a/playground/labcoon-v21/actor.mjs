/* Scoped finite LaBcoon V2.1 authored cel scene. No simulation or model calls. */
const data={"referenceHeight":244.79999999999998,"walkSequence":["w0","t0","w1","t1","w2","t2","w3","t3","w4","t4","w5","t5","w6","t6","w7","t7"],"frames":{"w0":{"rect":[2,2,216,262],"anchor":[129.0,255.6],"support":[164.4,255.6],"grip":null},"w1":{"rect":[263,2,211,248],"anchor":[124.2,241.8],"support":[139.8,241.8],"grip":null},"w2":{"rect":[524,2,206,262],"anchor":[115.8,256.8],"support":[114.6,256.8],"grip":null},"w3":{"rect":[785,2,212,268],"anchor":[126.6,262.2],"support":[105.6,262.2],"grip":null},"w4":{"rect":[1046,2,219,259],"anchor":[130.2,252.0],"support":[183.6,252.0],"grip":null},"w5":{"rect":[1307,2,214,244],"anchor":[123.6,237.6],"support":[149.4,237.6],"grip":null},"w6":{"rect":[2,277,215,260],"anchor":[121.2,253.8],"support":[106.8,253.8],"grip":null},"w7":{"rect":[263,277,214,269],"anchor":[128.4,262.8],"support":[92.4,262.8],"grip":null},"stop":{"rect":[524,277,212,257],"anchor":[133.8,250.2],"support":[100.2,250.2],"grip":null},"listen":{"rect":[785,277,209,256],"anchor":[128.4,249.6],"support":[97.8,249.6],"grip":null},"gather":{"rect":[1046,277,229,199],"anchor":[115.2,192.6],"support":[75.0,192.6],"grip":[148.8,151.2]},"peek":{"rect":[1307,277,226,250],"anchor":[118.2,244.8],"support":[57.0,244.8],"grip":[214.8,96.6]},"reach":{"rect":[2,552,245,253],"anchor":[120.6,246.0],"support":[51.6,246.0],"grip":[226.8,111.6]},"grip":{"rect":[263,552,212,253],"anchor":[129.6,246.0],"support":[74.4,246.0],"grip":[180.0,130.8]},"inspect":{"rect":[524,552,214,241],"anchor":[133.2,234.0],"support":null,"grip":[178.8,146.4]},"delight":{"rect":[785,552,221,250],"anchor":[125.4,243.6],"support":null,"grip":[153.0,145.2]},"decel":{"rect":[1046,552,253,252],"anchor":[164.472,246.174],"support":[185.832,246.174],"grip":null},"halfPull":{"rect":[1307,552,250,255],"anchor":[152.19,248.844],"support":[95.586,248.844],"grip":[235.494,127.626]},"squat":{"rect":[2,827,221,244],"anchor":[150.054,237.096],"support":[132.432,237.096],"grip":[200.784,128.694]},"t0":{"rect":[263,827,217,265],"anchor":[130.2,259.2],"support":[165.0,259.2],"grip":null},"t1":{"rect":[524,827,213,251],"anchor":[130.8,244.2],"support":[143.4,244.2],"grip":null},"t2":{"rect":[785,827,207,265],"anchor":[122.4,258.6],"support":[109.8,258.6],"grip":null},"t3":{"rect":[1046,827,217,270],"anchor":[120.0,263.4],"support":[97.8,263.4],"grip":null},"t4":{"rect":[1307,827,215,259],"anchor":[129.0,252.6],"support":[167.4,252.6],"grip":null},"t5":{"rect":[2,1102,213,247],"anchor":[133.2,240.0],"support":[147.6,240.0],"grip":null},"t6":{"rect":[263,1102,213,260],"anchor":[126.0,254.4],"support":[103.2,254.4],"grip":null},"t7":{"rect":[524,1102,215,267],"anchor":[126.0,261.6],"support":[97.2,261.6],"grip":null},"listenGather":{"rect":[785,1102,257,260],"anchor":[142.692,254.928],"support":[112.8,254.928],"grip":null},"gatherPeek":{"rect":[1046,1102,257,262],"anchor":[129.72,257.184],"support":[76.704,257.184],"grip":[239.7,112.236]},"closeGrip":{"rect":[1307,1102,248,263],"anchor":[128.592,257.748],"support":[77.268,257.748],"grip":[228.984,134.232]},"pullThreeQuarter":{"rect":[2,1377,221,271],"anchor":[140.436,266.208],"support":[82.344,266.208],"grip":[182.172,154.536]},"squatSit":{"rect":[263,1377,226,258],"anchor":[133.668,252.108],"support":null,"grip":[183.3,144.948]},"inspectDelight":{"rect":[524,1377,232,264],"anchor":[131.976,258.876],"support":null,"grip":[166.38,145.512]}}};
export function startActor(resident,project){
const stage=resident.querySelector('.pg-coon-stage'),canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),meet=resident.querySelector('.pg-resident-button'),replay=resident.querySelector('[data-coon-replay]'),pauseBtn=resident.querySelector('[data-coon-pause]'),caption=resident.querySelector('.pg-resident-cue'),dialog=resident.querySelector('dialog'),fallback=stage.querySelector('.pg-coon-still');
if(!ctx)return()=>{};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let duration=7300,geometry=null,raf=0,elapsed=0,previous=0,running=false,inView=false,started=false,ended=false,paused=false,disposed=false,loaded=false,loading=false;
const atlas=new Image();const note='Authored animation, not live activity.';
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=t=>t*t*(3-2*t);

function syncLayout(){
  const r=canvas.getBoundingClientRect(),q=meet.getBoundingClientRect();
  if(r.width<1||r.height<1)return;
  const dpr=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  geometry={w:r.width,h:r.height,l:0,q:q.left-r.left,ground:q.bottom-r.top-2,H:clamp(Math.min((q.left-r.left)*.34,r.height*.90),64,108)};
  geometry.motion=pathPlan(geometry);duration=geometry.motion.walkMs+4650;
  if(loaded){draw(ended?duration:elapsed)}
}
function cap(x,y,r,angle=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.ellipse(1,3,r*1.06,r*.58,0,0,Math.PI*2);ctx.fillStyle='rgba(48,36,15,.19)';ctx.fill();
  ctx.beginPath();for(let i=0;i<32;i++){let a=i*Math.PI/16,rr=r*(i%2?0.9:1);let xx=Math.cos(a)*rr,yy=Math.sin(a)*rr*.62;if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy)}ctx.closePath();ctx.fillStyle='#a82d27';ctx.fill();ctx.strokeStyle='#702525';ctx.lineWidth=Math.max(.6,r*.09);ctx.stroke();ctx.beginPath();ctx.ellipse(0,0,r*.78,r*.42,0,0,Math.PI*2);ctx.fillStyle='#d95742';ctx.fill();ctx.strokeStyle='#ed9878';ctx.lineWidth=.7;ctx.stroke();ctx.beginPath();ctx.ellipse(-r*.12,-r*.09,r*.42,r*.19,0,Math.PI,Math.PI*2);ctx.strokeStyle='#f2b2a0';ctx.stroke();ctx.restore();
}
function pose(name) { return data?.frames?.[name]||data?.frames?.idle||null; }
function sprite(f,x,y,H,options={}){
  if(!f||!loaded)return;
  const u=H/data.referenceHeight,mirror=options.mirror?-1:1,squash=options.squash??1,stretch=1/Math.sqrt(squash);
  ctx.save();ctx.translate(x,y);ctx.scale(mirror*u*stretch,u*squash);ctx.rotate(options.rot||0);ctx.drawImage(atlas,...f.rect,-f.anchor[0],-f.anchor[1],f.rect[2],f.rect[3]);ctx.restore();
}
function handPoint(f,x,y,H,options={}){
  if(!f?.grip)return [x,y-H*.52];let u=H/data.referenceHeight,sq=options.squash??1,st=1/Math.sqrt(sq),sign=options.mirror?-1:1;
  const dx=f.grip[0]-f.anchor[0],dy=f.grip[1]-f.anchor[1],ang=options.rot||0,a=dx*Math.cos(ang)-dy*Math.sin(ang),b=dx*Math.sin(ang)+dy*Math.cos(ang);return[x+sign*u*st*a,y+u*sq*b];
}
function groundShadow(x,y,H){ctx.save();ctx.translate(x,y);ctx.scale(1,.2);let g=ctx.createRadialGradient(0,0,0,0,0,H*.32);g.addColorStop(0,'rgba(45,41,31,.20)');g.addColorStop(1,'rgba(45,41,31,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,H*.32,0,Math.PI*2);ctx.fill();ctx.restore()}
function localOffset(f,key,H,o={}){
  if(!f?.[key])return [0,0];let u=H/data.referenceHeight,sq=o.squash??1,st=1/Math.sqrt(sq),sign=o.mirror?-1:1;
  const dx=f[key][0]-f.anchor[0],dy=f[key][1]-f.anchor[1],ang=o.rot||0;
  return[sign*u*st*(dx*Math.cos(ang)-dy*Math.sin(ang)),u*sq*(dx*Math.sin(ang)+dy*Math.cos(ang))];
}
function pathPlan(g){
  const H=g.H,u=H/data.referenceHeight,peek=pose('peek'),stop=pose('stop'),begin=g.l-H*.43;
  // Palm touches exact foreground tile boundary; all standing acting keys keep rear foot at that world point.
  const grip=localOffset(peek,'grip',H),pf=localOffset(peek,'support',H),sf=localOffset(stop,'support',H);
  const standSupport=g.q-.8-grip[0]+pf[0],end=standSupport-sf[0];
  const names=data.walkSequence,f0=pose(names[0]),f7=pose(names[names.length-1]),first=begin+localOffset(f0,'support',H)[0],last=end+localOffset(f7,'support',H)[0];
  const idealHalf=(last-first)/(u*132*.6)+1;
  const half=Math.max(2,Math.round(idealHalf/2)*2),step=(last-first)/(half-1),halfMs=data.walkSequence.length>=16?1000/3:325,walkMs=half*halfMs;
  return {begin,end,standSupport,first,last,half,step,walkMs,halfMs};
}
function timeline(ms,g){
  const H=g.H, ground=g.ground,p=g.motion||pathPlan(g);
  const names=data.walkSequence;
  if(ms<p.walkMs){
    const stepf=clamp(ms/p.halfMs,0,p.half-0.00001),stepN=Math.min(p.half-1,Math.floor(stepf+1e-8)),sub=stepf-stepN;
    const phases=names.length/2,phase=Math.min(phases-1,Math.floor(sub*phases+1e-8)),index=(stepN%2)*phases+phase,f=pose(names[index]);
    // Support contact is world-fixed through each loaded half-step. Discrete cels retain
    // the authored down/pass/up silhouette; horizontal travel comes from the measured contact.
    const world=p.first+p.step*stepN,within=clamp(sub*phases-phase,0,1),pulse=Math.sin(Math.PI*within),o={rot:(phase%2===1?.015:0)*pulse,squash:1+(phase%2===1?.004:0)*pulse},off=localOffset(f,'support',H,o),x=world-off[0];
    return{f,x,y:ground-off[1],H,cap:false,state:names[index],stepN,world,contact:[world,ground],index,...o};
  }
  const t=ms-p.walkMs;
  const lock=(n,sq=1,extra={})=>{const f=pose(n),o={squash:sq,...extra},off=localOffset(f,'support',H,o);
    return{f,x:p.standSupport-off[0],y:ground-off[1],H,cap:false,state:n,contact:[p.standSupport,ground],...o}};
  const seat=(n,sq=1,extra={})=>({f:pose(n),x:p.end-H*.14,y:ground,H,squash:sq,cap:true,state:n,...extra});
  if(t<105&&data.frames.decel)return{f:pose('decel'),x:p.end-H*.025,y:ground,H,squash:.98,cap:false,state:'decel'};
  if(t<230)return lock('stop',1-(.018*Math.sin((t/230)*Math.PI)));
  if(t<580)return lock('listen',1+.012*Math.sin((t-230)/350*Math.PI));
  if(t<670)return lock(data.frames.listenGather?'listenGather':'listen',.9);
  if(t<790)return lock('gather',.988);
  if(t<920)return lock(data.frames.gatherPeek?'gatherPeek':'gather',.88);
  if(t<1300)return lock('peek',1);
  if(t<1410)return lock(data.frames.peekReach?'peekReach':'reach',.995);
  if(t<1540)return lock('reach',.995);
  if(t<1800)return lock(data.frames.closeGrip?'closeGrip':'reach',.965,{cap:true});
  if(t<2070)return lock(data.frames.halfPull?'halfPull':'grip',1.025,{cap:true});
  if(t<2270)return lock('grip',1.025-.04*Math.sin((t-2070)/200*Math.PI),{cap:true});
  if(t<2390)return lock(data.frames.pullThreeQuarter?'pullThreeQuarter':'grip',.94,{cap:true});
  if(t<2490)return data.frames.gripSquat?lock('gripSquat',1,{cap:true}):lock('squat',.995,{cap:true});
  if(t<2610)return lock('squat',.995,{cap:true});
  if(t<2750&&data.frames.squatSit)return seat('squatSit',.95);
  if(t<3140)return seat('inspect',1+ .014*Math.sin((t-2610)/650*Math.PI));
  if(t<3260&&data.frames.inspectDelight)return seat('inspectDelight',.94);
  if(t<3610)return seat('delight',1+.022*Math.sin((t-3260)/350*Math.PI));
  if(t<3710&&data.frames.inspectDelight)return seat('inspectDelight',.94);
  if(t<4230)return seat('inspect',1+.008*Math.sin((t-3710)/520*Math.PI));
  return seat('inspect',1);
}
function draw(ms){
  if(!geometry)return;const g=geometry;
  ctx.clearRect(0,0,g.w,g.h);
  if(!data)return;
  const a=timeline(clamp(ms,0,duration),g);groundShadow(a.x,a.y,g.H);sprite(a.f,a.x,a.y,a.H,a);
  if(a.cap){const [x,y]=handPoint(a.f,a.x,a.y,a.H,a),t=ms-g.motion.walkMs;let angle=.18; if(t>=2480&&t<2850)angle=lerp(.18,-.48,ease(clamp((t-2480)/370,0,1))); else if(t>=2850&&t<3140)angle=-.48;else if(t>=3140&&t<3400)angle=lerp(-.48,.18,ease(clamp((t-3140)/260,0,1)));else if(t>=3610&&t<3870)angle=lerp(.18,-.48,ease(clamp((t-3610)/260,0,1)));else if(t>=3870)angle=-.48;cap(x+Math.max(1,a.H*.018),y-Math.max(1,a.H*.018),Math.max(4,a.H*.065),angle);}
  stage.dataset.beat=a.state||'';
}
function halt(){if(raf)cancelAnimationFrame(raf);raf=0;previous=0;running=false;stage.dataset.motion='paused'}
function drawStill(){halt();fallback.hidden=false;canvas.hidden=true;stage.dataset.motion='still';replay.hidden=true;pauseBtn.hidden=true;caption.textContent='Still preview · '+note}
function tick(ts){if(!running||disposed)return;if(previous)elapsed=Math.min(duration,elapsed+Math.min(100,ts-previous));previous=ts;draw(elapsed);
 if(elapsed>=duration){halt();ended=true;stage.dataset.motion='complete';pauseBtn.hidden=true;caption.textContent=note;return}
 raf=requestAnimationFrame(tick)
}
function play(reset=false){if(disposed||reduced.matches||!loaded||!inView||dialog.open||document.hidden)return;
 if(reset){elapsed=0;started=true;ended=false;paused=false}
 halt();canvas.hidden=false;fallback.hidden=true;syncLayout();draw(elapsed);running=true;stage.dataset.motion='playing';pauseBtn.hidden=false;pauseBtn.textContent='Pause';replay.hidden=false;caption.textContent=note;raf=requestAnimationFrame(tick)
}
function ensure(){if(disposed||reduced.matches||loading||loaded)return;loading=true;atlas.onload=()=>{if(disposed)return;loaded=true;loading=false;replay.hidden=false;pauseBtn.hidden=true;caption.textContent=note;if(inView&&!started)play(true)};atlas.onerror=()=>{if(disposed)return;loading=false;drawStill();caption.textContent='Still preview · '+note};atlas.src=new URL('cels.webp',import.meta.url).href}
function onSeen(){if(!inView){halt();return}if(reduced.matches){drawStill();return}ensure();if(loaded&&!ended&&!paused&&!running){play(!started)}}
function onReplay(){if(loaded){paused=false;play(true)}}
function onPause(){if(running){halt();paused=true;pauseBtn.textContent='Continue'}else{paused=false;play(false)}}
function onVisibility(){if(document.hidden){halt()}else onSeen()}
function onReduce(){if(reduced.matches)drawStill();else if(!disposed){started=false;ended=false;paused=false;elapsed=0;onSeen()}}
function onDialogClose(){if(!disposed&&inView&&loaded&&!paused&&!ended&&!reduced.matches)play(!started)}
function onDialogOpen(){halt()}
replay.addEventListener('click',onReplay);pauseBtn.addEventListener('click',onPause);
meet.addEventListener('click',onDialogOpen);dialog.addEventListener('close',onDialogClose);
document.addEventListener('visibilitychange',onVisibility);reduced.addEventListener?.('change',onReduce);
let io=null,ro=null;if(window.ResizeObserver){ro=new ResizeObserver(()=>{if(!disposed&&!canvas.hidden)syncLayout()});ro.observe(stage)}else window.addEventListener('resize',syncLayout);
if(window.IntersectionObserver){io=new IntersectionObserver(([e])=>{inView=e.isIntersecting&&e.intersectionRatio>=.22;onSeen()},{root:project,threshold:[0,.22,.5]});io.observe(stage)}else{inView=true;onSeen()}
if(reduced.matches)drawStill();
return ()=>{disposed=true;halt();io?.disconnect();ro?.disconnect();window.removeEventListener('resize',syncLayout);reduced.removeEventListener?.('change',onReduce);document.removeEventListener('visibilitychange',onVisibility);replay.removeEventListener('click',onReplay);pauseBtn.removeEventListener('click',onPause);meet.removeEventListener('click',onDialogOpen);dialog.removeEventListener('close',onDialogClose);atlas.onload=atlas.onerror=null;atlas.removeAttribute('src');canvas.width=canvas.height=1;stage.dataset.motion='disposed'};
}
