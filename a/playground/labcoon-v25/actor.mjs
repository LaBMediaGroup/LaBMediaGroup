// LaBcoon V2.4 actual card/video occlusion, distance-gait and aligned bed.
const DATA={"referenceHeight":224.4,"walkSequence":["w0","t0","w1","t1","w2","t2","w3","t3","w4","t4","w5","t5","w6","t6","w7","t7"],"scurrySequence":["sc0","sc1","sc2","sc3","sc4","sc5","sc6","sc7"],"depthSequence":["away","toward"],"frames":{"pullThreeQuarter":{"rect":[2,2,202,249],"anchor":[128.733,244.024],"support":[75.482,244.024],"grip":[166.991,141.658]},"t3":{"rect":[208,2,199,248],"anchor":[110.0,241.45],"support":[89.65,241.45],"grip":null},"w7":{"rect":[411,2,196,247],"anchor":[117.7,240.9],"support":[84.7,240.9],"grip":null},"w3":{"rect":[611,2,194,246],"anchor":[116.05,240.35],"support":[96.8,240.35],"grip":null},"t7":{"rect":[809,2,197,245],"anchor":[115.5,239.8],"support":[89.1,239.8],"grip":null},"t0":{"rect":[1010,2,199,243],"anchor":[119.35,237.6],"support":[151.25,237.6],"grip":null},"t2":{"rect":[1213,2,190,243],"anchor":[112.2,237.05],"support":[100.65,237.05],"grip":null},"inspectDelight":{"rect":[2,255,212,242],"anchor":[120.978,237.303],"support":null,"grip":[152.515,133.386]},"closeGrip":{"rect":[218,255,227,241],"anchor":[117.876,236.269],"support":[70.829,236.269],"grip":[209.902,123.046]},"w0":{"rect":[449,255,198,240],"anchor":[118.25,234.3],"support":[150.7,234.3],"grip":null},"w2":{"rect":[651,255,189,240],"anchor":[106.15,235.4],"support":[105.05,235.4],"grip":null},"gatherPeek":{"rect":[844,255,235,240],"anchor":[118.91,235.752],"support":[70.312,235.752],"grip":[219.725,102.883]},"t6":{"rect":[1083,255,195,239],"anchor":[115.5,233.2],"support":[94.6,233.2],"grip":null},"listenGather":{"rect":[1282,255,236,239],"anchor":[130.801,233.684],"support":[103.4,233.684],"grip":null},"w6":{"rect":[2,501,197,238],"anchor":[111.1,232.65],"support":[97.9,232.65],"grip":null},"t4":{"rect":[203,501,197,238],"anchor":[118.25,231.55],"support":[153.45,231.55],"grip":null},"w4":{"rect":[404,501,201,237],"anchor":[119.35,231.0],"support":[168.3,231.0],"grip":null},"squatSit":{"rect":[609,501,207,237],"anchor":[122.529,231.099],"support":null,"grip":[168.025,132.869]},"stop":{"rect":[820,501,194,235],"anchor":[122.65,229.35],"support":[91.85,229.35],"grip":null},"listen":{"rect":[1018,501,192,235],"anchor":[117.7,228.8],"support":[89.65,228.8],"grip":null},"halfPull":{"rect":[1214,501,229,234],"anchor":[139.508,228.107],"support":[87.621,228.107],"grip":[215.87,116.991]},"reach":{"rect":[2,743,224,232],"anchor":[110.55,225.5],"support":[47.3,225.5],"grip":[207.9,102.3]},"grip":{"rect":[230,743,194,232],"anchor":[118.8,225.5],"support":[68.2,225.5],"grip":[165.0,119.9]},"t1":{"rect":[428,743,195,230],"anchor":[119.9,223.85],"support":[131.45,223.85],"grip":null},"peek":{"rect":[627,743,207,229],"anchor":[108.35,224.4],"support":[52.25,224.4],"grip":[196.9,88.55]},"delight":{"rect":[838,743,202,229],"anchor":[114.95,223.3],"support":null,"grip":[140.25,133.1]},"w1":{"rect":[1044,743,194,228],"anchor":[113.85,221.65],"support":[128.15,221.65],"grip":null},"t5":{"rect":[1242,743,195,226],"anchor":[122.1,220.0],"support":[135.3,220.0],"grip":null},"w5":{"rect":[2,979,196,224],"anchor":[113.3,217.8],"support":[136.95,217.8],"grip":null},"squat":{"rect":[202,979,203,224],"anchor":[137.55,217.338],"support":[121.396,217.338],"grip":[184.052,117.97]},"inspect":{"rect":[409,979,196,221],"anchor":[122.1,214.5],"support":null,"grip":[163.9,134.2]},"away":{"rect":[609,979,188,216],"anchor":[91.553,202.499],"support":[64.944,202.499],"grip":null},"toward":{"rect":[801,979,201,207],"anchor":[114.554,202.048],"support":[125.829,202.048],"grip":null},"sniff":{"rect":[1006,979,226,199],"anchor":[102.377,194.832],"support":[118.162,194.832],"grip":null},"pagePeek":{"rect":[1236,979,184,191],"anchor":[92.004,186.263],"support":[92.004,186.263],"grip":null},"sc4":{"rect":[2,1207,224,186],"anchor":[74.041,180.147],"support":[65.879,180.147],"grip":null},"gather":{"rect":[230,1207,210,182],"anchor":[105.6,176.55],"support":[68.75,176.55],"grip":[136.4,138.6]},"sc3":{"rect":[444,1207,218,181],"anchor":[93.863,174.9],"support":[101.442,174.9],"grip":null},"sc5":{"rect":[666,1207,246,175],"anchor":[103.191,171.402],"support":[16.324,168.487],"grip":null},"sc2":{"rect":[916,1207,227,168],"anchor":[78.705,162.657],"support":[130.009,162.657],"grip":null},"sc7":{"rect":[1147,1207,255,168],"anchor":[105.523,162.074],"support":[172.568,160.908],"grip":null},"sc0":{"rect":[2,1397,252,164],"anchor":[111.936,160.908],"support":null,"grip":null},"sc1":{"rect":[258,1397,238,160],"anchor":[99.693,154.495],"support":[155.661,154.495],"grip":null},"sc6":{"rect":[500,1397,260,157],"anchor":[110.187,181.313],"support":null,"grip":null},"sleepy":{"rect":[0,0,167,220],"anchor":[84.788,215.578],"support":null,"grip":null}}};
export function startActor(resident,project){
 const pg=resident.closest('.pg-workshop'),canvas=pg?.querySelector('.pg-roamer'),ctx=canvas?.getContext('2d'),meet=resident.querySelector('.pg-resident-button'),meta=resident.querySelector('.pg-meet-meta'),den=resident.querySelector('.pg-den'),replay=resident.querySelector('[data-coon-replay]'),dialog=resident.querySelector('dialog'),still=resident.querySelector('.pg-coon-still');
 if(!pg||!ctx||!meet)return()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),atlas=new Image(),sleepyImage=new Image();let atlasReady=false,sleepyReady=false;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;let loaded=false,loading=false,disposed=false,inView=false,raf=0,prev=0,last=0,geometry=null,current=0,target=0,velocity=0,active=0,lastChapter=-1,restSince=0,bottomSince=0,bottomComplete=false,hasStarted=false,viewport=null,lastFacing=1,lastPose='stop',lastScrollY=null,scrollBudget=0,lastNudge=0,walkDistance=0,avoidanceCount=0;
 const ref=DATA.referenceHeight;let CW=156,CH=136,W=0,H=0,DPR=1,nudge=0;
 function status(mode,pose){canvas.dataset.motion=mode;canvas.dataset.beat=pose||lastPose;canvas.dataset.chapter=geometry?.chapters[active]?.name||''}
 function setCanvas(){DPR=Math.min(1.5,devicePixelRatio||1);canvas.style.width=CW+'px';canvas.style.height=CH+'px';canvas.width=Math.round(CW*DPR);canvas.height=Math.round(CH*DPR);ctx.setTransform(DPR,0,0,DPR,0,0)}
 function rect(el,p){const r=el.getBoundingClientRect();return{left:r.left-p.left,right:r.right-p.left,top:r.top-p.top,bottom:r.bottom-p.top,width:r.width,height:r.height}}
 function measure(){
  const p=pg.getBoundingClientRect();if(p.width<1||p.height<1)return;
  const previousGeometry=geometry,oldFraction=previousGeometry?.length?current/previousGeometry.length:0;W=p.width;H=p.height;
  const pr=project.getBoundingClientRect(),outerLeft=Math.max(0,pr.left)-p.left,outerRight=Math.min(innerWidth,pr.right)-p.left;
  const rightRoom=outerRight-W,leftRoom=-outerLeft,wide=innerWidth>=1040&&W>=850,gutter=wide||Math.max(rightRoom,leftRoom)>=156,side=wide?1:rightRoom>=leftRoom?1:-1;
  const lastVisual=pg.querySelector('.pg-tool.pg-story .pg-tool-visual'),vr=rect(lastVisual,p),h=wide?clamp(Math.round(W*.108),112,145):gutter?82:clamp(Math.floor(vr.height/1.24),43,53),speedCap=wide?Math.round(h*1.17):gutter?112:82;
  const nextW=wide?Math.ceil(h*1.86):156,nextH=wide?Math.ceil(h*1.55):136;
  if(CW!==nextW||CH!==nextH){CW=nextW;CH=nextH;if(loaded)setCanvas()}
  let nodes=[],chapters=[],distance=0;
  const add=(x,y,ch,kind='walk')=>{x=clamp(x,outerLeft+2,outerRight-2);if(nodes.length){const q=nodes.at(-1);const span=Math.hypot(x-q.x,y-q.y);if(span<.05)return;distance+=span}nodes.push({x,y,ch,kind,d:distance})};
  const cards=[...pg.querySelectorAll('.pg-tools .pg-tool')];let previousCard=null;
  for(let i=0;i<cards.length;i++){
   const card=cards[i],c=rect(card,p);
   if(wide){
    const edge=c.right,lane=Math.min(outerRight-h*.78,edge+h*.86);
    if(i===0){
      const y=c.top+h*1.55;add(edge-h*.45,y,i);const entry=distance;
      add(lane,y,i);add(lane,c.top+Math.max(h*1.85,c.height*.54),i,'depth');
      chapters.push({name:card.dataset.pgTool,entry,end:distance,trigger:c.top+6,ground:y,dir:-1,ix:i})
    }else{
      const last=nodes.at(-1),y=c.top-7,walkX=Math.max(c.left+h*.95,c.right-h*1.70);
      add(last.x,y,i,'depth');const entry=distance;add(walkX,y,i);
      chapters.push({name:card.dataset.pgTool,entry,end:distance,trigger:c.top-h*1.15,ground:y,dir:1,ix:i,returnEdge:edge})
    }
   }else if(gutter){
    // Actual clear margin, not a photo surface. Only the initial peek is occluded by the real card.
    const edge=side>0?c.right:c.left,y=c.top+Math.min(c.height*.58,185),start=edge-side*h*.38,end=edge+side*h*1.28,lane=edge+side*h*.87;
    if(nodes.length){const last=nodes.at(-1);add(lane,last.y,i);add(lane,y,i,'depth');add(start,y,i)}
    else add(start,y,i);
    const entry=distance;add(edge+side*h*.38,y,i);add(end,y,i);
    chapters.push({name:card.dataset.pgTool,entry,end:distance,trigger:c.top+8,ground:y,dir:-side,ix:i})
   }else{
    // Actual unboxed whitespace before each card. Enter behind its opaque upper-left edge.
    const x=c.left+h*.9,y=c.top-4,hiddenY=c.top+h*1.23,end=Math.min(c.right-h*.55,x+h*1.55);
    if(nodes.length&&previousCard){const last=nodes.at(-1),oldX=previousCard.left+h*.9;add(oldX,last.y,i);add(oldX,previousCard.top+h*1.23,i,'depth');add(x,hiddenY,i,'portal')}
    else add(x,hiddenY,i,'depth');
    const entry=distance;add(x,y,i,'depth');add(end,y,i);
    chapters.push({name:card.dataset.pgTool,entry,end:distance,trigger:c.top-h*.9,ground:y,dir:1,ix:i});
   }
   previousCard=c;
  }
  const footer=rect(resident,p),mr=rect(meta,p),bed=rect(den,p),bedX=(bed.left+bed.right)/2,bedY=bed.bottom-bed.height*.19;
  const ch=chapters.length,last=nodes.at(-1),facing=gutter?-side:1,approachX=bedX-facing*h*.55,approachY=bedY-3;
  let entry=distance;
  if(wide){
   // Leave Story through its actual opaque visual card, cross the right aisle and return in the real open den corridor.
   const hiddenY=previousCard.top+h*1.40,lane=Math.min(outerRight-h*.78,previousCard.right+h*.94);
   add(last.x,hiddenY,ch,'depth');add(previousCard.right-h*.85,hiddenY,ch,'portal');
   add(lane,hiddenY,ch);entry=distance;
   const corridorY=Math.min(mr.top-7,Math.max(previousCard.bottom+h*1.18+5,footer.top+h*.9));
   add(lane,corridorY,ch,'depth');add(approachX,corridorY,ch);
  }else if(gutter){
   const lane=last.x,corridorY=Math.min(mr.top-5,Math.max(previousCard.bottom+h*1.1+4,footer.top+h*.88));
   add(lane,corridorY,ch,'depth');entry=distance;add(approachX,corridorY,ch);
  }else{
   // Phone: migrate solely behind the genuine Story card, emerging near the bed; no text rectangle masks.
   const px=previousCard.left+h*.9,hiddenY=previousCard.top+h*1.23;
   add(px,last.y,ch);add(px,hiddenY,ch,'depth');
   add(bedX,previousCard.bottom-4,ch,'portal');entry=distance;
   add(bedX,Math.min(approachY,footer.top+h*1.12),ch,'depth');add(approachX,approachY,ch);
  }
  add(approachX,approachY,ch,'depth');
  chapters.push({name:'meet',entry,end:distance,trigger:footer.top,ground:bedY,dir:facing,ix:ch,bedX,bedY,approachX,approachY});
  // Only true opaque visual rectangles can actually hide the actor. Standalone
  // labels, copy, navigation and figcaption are forbidden collision space.
  const masks=[...pg.querySelectorAll('.pg-tool,.pg-split-example video')].map(e=>rect(e,p));
  const forbidden=[...pg.querySelectorAll('.pg-intro h3,.pg-intro p,.pg-comparison span,.pg-comparison a,.pg-examples h3,.pg-split-example figcaption,.pg-meet-meta .pg-resident-label,.pg-coon-links,.pg-resident-cue')].map(e=>rect(e,p));
  geometry={nodes,chapters,length:distance,h,masks,forbidden,p,gutter,wide,speedCap,outerLeft,outerRight};if(previousGeometry){current=clamp(oldFraction*distance,0,distance);target=chapters[Math.min(active,chapters.length-1)].end}else{current=0;target=chapters[0].end}
  updateViewport();if(loaded&&!canvas.hidden)render(current,'stop',lastFacing);
 }
 function updateViewport(){const p=pg.getBoundingClientRect(),r=project.getBoundingClientRect();viewport={top:Math.max(0,r.top)-p.top,bottom:Math.min(innerHeight,r.bottom)-p.top,left:Math.max(0,r.left)-p.left,right:Math.min(innerWidth,r.right)-p.left};return viewport}
 function pointAt(d){
  const n=geometry.nodes;if(d<=0)return{...n[0],seg:0,local:0,len:0,dx:1,dy:0};if(d>=geometry.length){const a=n.at(-2),b=n.at(-1);return{...b,seg:n.length-2,local:b.d-a.d,len:b.d-a.d,dx:b.x-a.x,dy:b.y-a.y}}
  let i=1;while(i<n.length&&n[i].d<d)i++;let a=n[i-1],b=n[i],len=b.d-a.d,t=len?(d-a.d)/len:0;
  return{x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),ch:b.ch,kind:b.kind,seg:i-1,local:d-a.d,len,dx:b.x-a.x,dy:b.y-a.y};
 }
 function visible(p){const h=geometry.h;return p.y>=viewport.top-h*.1&&p.y-h<=viewport.bottom&&p.x>=viewport.left-h&&p.x<=viewport.right+h}
 function hiddenBy(p){const h=geometry.h;return geometry.masks.some(r=>p.x-h*.59>r.left&&p.x+h*.59<r.right&&p.y-h*1.10>r.top&&p.y+3<r.bottom)}
 function picked(){
  const probe=viewport.top+(viewport.bottom-viewport.top)*.57;let i=0;
  for(let j=0;j<geometry.chapters.length;j++)if(probe>=geometry.chapters[j].trigger)i=j;
  // If footer is visible in its own right, finish there even on tall viewports.
  const bottom=geometry.chapters.at(-1),atBottom=(project.scrollHeight-project.clientHeight-project.scrollTop)<95;if(atBottom&&viewport.bottom>=bottom.ground+Math.max(65,geometry.h*.8)&&viewport.top<=bottom.trigger+30)i=geometry.chapters.length-1;else if(i===geometry.chapters.length-1&&viewport.bottom<bottom.ground+Math.max(65,geometry.h*.8))i=Math.max(0,i-1);
  return i;
 }
 function choose(){
  if(!geometry)return;updateViewport();const next=picked(),ch=geometry.chapters[next];
  if(next!==active){lastChapter=active;active=next;restSince=0;bottomSince=0;bottomComplete=false;nudge=0}
  if(!nudge)target=ch.end;
  const cp=pointAt(current),tp=pointAt(target);
  if(Math.abs(current-target)>geometry.h*4&&(!visible(cp)||hiddenBy(cp))&&visible(tp)){
   // Rapid viewport jump: old actor is already offscreen. Re-enter behind the real current image/page edge.
   current=ch.entry;velocity=0;hasStarted=true;status('reenter','stop');
  }
  if(!hasStarted){current=ch.entry;hasStarted=true}
  if(visible(pointAt(current))||visible(tp))wake();else halt('offscreen');
 }
 function drawPose(name,x,y,h,facing=1,cap=false){
  const f=DATA.frames[name]||DATA.frames.stop;lastPose=name;lastFacing=facing;
  const left=clamp(x-CW/2,geometry.outerLeft+2,Math.max(geometry.outerLeft+2,geometry.outerRight-CW-2)),top=clamp(y-CH+7,0,Math.max(0,H-CH));const lx=x-left,ly=y-top,u=h/ref;
  canvas.style.transform='translate3d('+left.toFixed(2)+'px,'+top.toFixed(2)+'px,0)';canvas.dataset.rootX=x.toFixed(2);canvas.dataset.rootY=y.toFixed(2);canvas.dataset.speed=Math.abs(velocity).toFixed(2);canvas.dataset.speedCap=geometry.speedCap;canvas.dataset.gutter=String(geometry.gutter);
  ctx.clearRect(0,0,CW,CH);
  const leftInk=x+u*(facing>0?-f.anchor[0]:-(f.rect[2]-f.anchor[0])),rightInk=x+u*(facing>0?f.rect[2]-f.anchor[0]:f.anchor[0]),topInk=y-u*f.anchor[1],bottomInk=y+u*(f.rect[3]-f.anchor[1]);
  const fullyOpaque=geometry.masks.some(r=>leftInk>=r.left&&rightInk<=r.right&&topInk>=r.top&&bottomInk<=r.bottom);
  if(!fullyOpaque&&geometry.forbidden.some(r=>rightInk>r.left+1&&leftInk<r.right-1&&bottomInk>r.top+1&&topInk<r.bottom-1)){avoidanceCount++;canvas.dataset.avoidance=avoidanceCount;canvas.dataset.wholeHidden='forbidden';return false}
  canvas.dataset.avoidance=avoidanceCount;canvas.dataset.wholeHidden=fullyOpaque?'opaque':'';
  ctx.save();ctx.translate(lx,ly);ctx.scale(1,.22);let g=ctx.createRadialGradient(0,0,0,0,0,h*.29);g.addColorStop(0,'rgba(38,32,20,.16)');g.addColorStop(1,'rgba(38,32,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,h*.29,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.save();ctx.translate(lx,ly);ctx.scale(facing*u,u);ctx.drawImage(name==='sleepy'?sleepyImage:atlas,...f.rect,-f.anchor[0],-f.anchor[1],f.rect[2],f.rect[3]);ctx.restore();
  if(cap&&f.grip){const px=lx+facing*u*(f.grip[0]-f.anchor[0]),py=ly+u*(f.grip[1]-f.anchor[1]);ctx.save();ctx.translate(px,py);ctx.rotate(-.24);ctx.lineWidth=.65;ctx.fillStyle='#aa3328';ctx.strokeStyle='#702522';ctx.beginPath();ctx.ellipse(0,0,h*.061,h*.04,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#e1795b';ctx.beginPath();ctx.ellipse(-.2,-1,h*.043,h*.024,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  // True opaque visual card/video foreground only. No translucent text-region cutouts.
  for(const a of geometry.masks)ctx.clearRect(a.left-left,a.top-top,a.width,a.height);
 }
 function render(d,mode,facing=lastFacing,now=performance.now()){
  const a=pointAt(d),h=geometry.h;let poseName='stop',x=a.x,y=a.y,scale=h,cap=false;
  if(mode==='walk'){
   const going=velocity>=0?1:-1,dx=a.dx*going;
   if(Math.abs(dx)>Math.abs(a.dy)*.25)facing=dx>0?1:-1;
   // Actual arc-length travel drives the complete walk sequence, including downward/diagonal travel.
   // Passive scrolling or a resting actor never advances gait phase.
   const seq=DATA.walkSequence,stride=h*.40,half=Math.floor(walkDistance/stride),sub=(walkDistance/stride)%1,phases=seq.length/2;
   poseName=seq[((half%2)*phases+Math.floor(sub*phases))%seq.length];
  }else if(mode==='peek'){const t=now-restSince;poseName=geometry.wide?(t<380?'sniff':t<920?'listen':t<1570?'pagePeek':'glance'):(t<440&&DATA.frames.sniff)?'sniff':DATA.frames.pagePeek?'pagePeek':'listen'}
  else if(mode==='turn'){poseName=DATA.frames.toward?'toward':'stop'}
  drawPose(poseName,x,y,scale,facing,cap);canvas.dataset.drawTs=now.toFixed(2);status(mode,poseName);canvas.dataset.route=geometry.chapters[a.ch]?.name||'';canvas.dataset.travel=walkDistance.toFixed(2)
 }
 function bottomAct(t){
  const b=geometry.chapters.at(-1),h=geometry.h,facing=b.dir;let name='listen',x=b.approachX,y=b.approachY;
  if(t<220)name='listen';else if(t<470)name='sniff';else if(t<1120){
   const q=clamp((t-470)/650,0,1),ease=q*q*(3-2*q);x=mix(b.approachX,b.bedX,ease);y=mix(b.approachY,b.bedY,ease);
   name=['sc3','sc4','gather'][Math.min(2,Math.floor(q*3))];
  }else{x=b.bedX;y=b.bedY;if(t<1370)name='squat';else if(t<1610)name='squatSit';else if(t<1870)name='inspect';else name='sleepy'}
  drawPose(name,x,y,h,facing,false);status(t>=2500?'settled':'nesting',name);canvas.dataset.route='meet'
 }
 function halt(mode='paused'){if(raf)cancelAnimationFrame(raf);raf=0;prev=0;velocity=0;status(mode)}
 function tick(ts){
  raf=0;if(disposed||!loaded||!inView||reduced.matches||dialog.open||document.hidden)return halt('paused');
  const dt=prev?Math.min(.065,(ts-prev)/1000):.016;prev=ts;
  const diff=target-current;
  if(Math.abs(diff)>1.6){
   restSince=bottomSince=0;bottomComplete=false;const speed=geometry.speedCap,want=Math.sign(diff)*speed;velocity=mix(velocity,want,1-Math.exp(-dt*7));
   let move=velocity*dt;if(Math.sign(move)!==Math.sign(diff))move=0;if(Math.abs(move)>Math.abs(diff))move=diff;current=clamp(current+move,0,geometry.length);walkDistance+=Math.abs(move);
   const cp=pointAt(current);
   if(cp.kind==='portal'){const a=geometry.nodes[cp.seg],b=geometry.nodes[cp.seg+1];current=diff>0?b.d:a.d;velocity=0;render(current,'stop',lastFacing,ts)}
   else render(current,Math.abs(move)>.02?'walk':'stop',lastFacing,ts);raf=requestAnimationFrame(tick);return
  }
  current=target;velocity=0;
  if(nudge===1){nudge=2;target=geometry.chapters[active].end;raf=requestAnimationFrame(tick);return}if(nudge===2)nudge=0;
  if(active===geometry.chapters.length-1){if(!bottomSince)bottomSince=ts;let t=ts-bottomSince;bottomAct(t);if(t<2500){raf=requestAnimationFrame(tick)}else{bottomComplete=true;halt('settled')}return}
  if(!restSince)restSince=ts;const t=ts-restSince;const facing=geometry.chapters[active].dir;
  if(t<220&&lastChapter!==active){render(current,'turn',facing,ts);raf=requestAnimationFrame(tick)}
  else if(t<(geometry.wide?1960:760)){render(current,'peek',facing,ts);raf=requestAnimationFrame(tick)}
  else{render(current,'stop',facing,ts);halt('resting')}
 }
 function wake(){if(disposed||!loaded||!geometry||!inView||reduced.matches||dialog.open||document.hidden||raf)return;if(Math.abs(current-target)<1.6&&(bottomComplete||restSince&&active!==geometry.chapters.length-1))return;prev=0;raf=requestAnimationFrame(tick)}
 function onScroll(){if(!geometry||disposed||!loaded)return;const y=project.scrollTop,old=active;scrollBudget+=lastScrollY===null?0:Math.abs(y-lastScrollY);lastScrollY=y;choose();
  if(active!==old){scrollBudget=0;lastNudge=performance.now();return}
  if(scrollBudget>=26&&!raf&&active!==geometry.chapters.length-1&&visible(pointAt(current))&&performance.now()-lastNudge>850){scrollBudget=0;lastNudge=performance.now();restSince=0;if(geometry.wide){const c=geometry.chapters[active];if(c.end-c.entry>geometry.h*.45){nudge=1;target=Math.max(c.entry,c.end-geometry.h*.42)}}wake()}
 }
 function onResize(){measure();if(loaded){choose()}}
 function onReplay(){if(!loaded||!geometry||reduced.matches)return;bottomSince=0;bottomComplete=false;restSince=0;const ch=geometry.chapters[active];current=ch.entry;target=ch.end;velocity=0;wake()}
 function onSeen(){if(!inView){halt('offscreen');return}if(reduced.matches){halt('still');still.hidden=false;canvas.hidden=true;return}ensure();if(loaded)choose()}
 function ensure(){if(disposed||loaded||loading||reduced.matches)return;loading=true;
  const ready=()=>{if(disposed||!atlasReady||!sleepyReady||loaded)return;loaded=true;loading=false;setCanvas();still.hidden=true;canvas.hidden=false;replay.hidden=false;measure();choose()};
  const fail=()=>{if(disposed)return;loading=false;still.hidden=false;canvas.hidden=true;replay.hidden=true;status('still')};
  atlas.onload=()=>{atlasReady=true;ready()};sleepyImage.onload=()=>{sleepyReady=true;ready()};atlas.onerror=sleepyImage.onerror=fail;
  atlas.src=new URL('../labcoon-v22/cels.webp',import.meta.url).href;sleepyImage.src=new URL('../labcoon-v24/sleepy.webp',import.meta.url).href
 }
 function onReduce(){if(reduced.matches){halt('still');still.hidden=false;canvas.hidden=true;replay.hidden=true}else{restSince=bottomSince=0;bottomComplete=false;if(loaded){still.hidden=true;canvas.hidden=false;replay.hidden=false;measure();choose()}else ensure()}}
 function onVisibility(){if(document.hidden)halt('paused');else onSeen()}
 function onDialogOpen(){halt('paused')}
 function onDialogClose(){if(loaded)choose()}
 replay.addEventListener('click',onReplay);meet.addEventListener('click',onDialogOpen);dialog.addEventListener('close',onDialogClose);project.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onResize,{passive:true});document.addEventListener('visibilitychange',onVisibility);reduced.addEventListener?.('change',onReduce);
 let io,ro;if(window.ResizeObserver){ro=new ResizeObserver(onResize);ro.observe(pg);for(const el of pg.querySelectorAll('.pg-tool-visual,.pg-split-example,.pg-resident'))ro.observe(el)}
 if(window.IntersectionObserver){io=new IntersectionObserver(([e])=>{inView=e.isIntersecting;onSeen()},{root:project});io.observe(pg)}else{inView=true;onSeen()}
 measure();lastScrollY=project.scrollTop;if(reduced.matches){status('still');still.hidden=false}
 return()=>{disposed=true;halt('disposed');io?.disconnect();ro?.disconnect();replay.removeEventListener('click',onReplay);meet.removeEventListener('click',onDialogOpen);dialog.removeEventListener('close',onDialogClose);project.removeEventListener('scroll',onScroll);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onResize);document.removeEventListener('visibilitychange',onVisibility);reduced.removeEventListener?.('change',onReduce);atlas.onload=atlas.onerror=sleepyImage.onload=sleepyImage.onerror=null;atlas.removeAttribute('src');sleepyImage.removeAttribute('src');canvas.width=canvas.height=1}
}
