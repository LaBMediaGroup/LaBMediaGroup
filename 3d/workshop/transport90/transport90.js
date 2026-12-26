// The Transport90 in the Workshop: Blender pictures, 180 round the turn, with the works drawn live over them.
// From the front: keys, head bridge, idlers, gears, spindles, counter. From the back: motor pulley, belt, flywheel, rubber wheel. Edge-on, only the keys and bridge.
import {machine,KEYS} from './machine.js';
const V=180,FR=33,RR=32,HERE=new URL('.',import.meta.url).href,Q='?v=2',W=1240,H=1480,TAU=Math.PI*2,UP=.101;
export const FOV=24,EL=Math.PI/18,FRAME=.212,MID=.079,DIST=FRAME/(2*Math.tan(FOV*Math.PI/360)),PX=H,STEP=Math.PI/30;   // sharp pictures every 6 degrees; it settles onto the nearest
const front=n=>Math.min(n,V-n)<=FR,rear=n=>Math.abs(n-90)<=RR,HX=21.25,THROW=14*Math.PI/180;
const box=(x0,x1,y0,y1,z0,z1)=>[x0,x1].flatMap(x=>[y0,y1].flatMap(y=>[z0,z1].map(z=>[x,y,z])));
const disc=([x,y],r,z0,z1)=>Array.from({length:28},(_,i)=>[x+r*Math.cos(i*TAU/28),y+r*Math.sin(i*TAU/28)]).flatMap(([a,b])=>[[a,b,z0],[a,b,z1]]);
const across=([,y0],x0,x1,r,z)=>Array.from({length:24},(_,i)=>[y0+r*Math.cos(i*TAU/24),z+r*Math.sin(i*TAU/24)]).flatMap(([y,q])=>[[x0,y,q],[x1,y,q]]);
// a key swings on its rod at y -60.4, z -6; its outline covers both ends of the swing
const swing=P=>P.flatMap(([x,y,z])=>[0,THROW/2,THROW].map(a=>{const p=y+60.4,q=z+6;return[x,p*Math.cos(a)-q*Math.sin(a)-60.4,p*Math.sin(a)+q*Math.cos(a)-6]}));
const both=(x,d,L)=>[-d,d].flatMap(e=>L.map(([y,z])=>[x+e,y,z])),CAPS={},NOSE={};
KEYS.forEach((k,i)=>{const x=-42.5+17*i;CAPS[k]=swing(both(x,7.9,[[-66.2,-11],[-66.2,-3.2],[-74,-2.5],[-81.6,-4],[-83.2,-5.5],[-83.2,-11]]));NOSE[k]=swing(both(x,2.6,[[-56.2,-9],[-56.2,-19.2],[-61.8,-19.2],[-61.8,-9]]))});
const BRIDGE=[box(-49.4,49.4,-60.6,-27,.5,17),box(-31,46,-56,-29,8,20.6),box(-57.6,-40.6,-60.6,-17,0,9),box(39.6,49.4,-60.6,-17,0,4)],TAB=[box(-49.4,49.4,-60.6,-55.4,.5,17),box(-12,-5,-57,-52,-19.6,1)],RESET=box(-52.6,-47.4,44.8,51.2,8.4,15.6);
function lens(n,cx,cy){const a=n*Math.PI/90,ce=Math.cos(EL),se=Math.sin(EL),f=[-Math.sin(a)*ce,Math.cos(a)*ce,-se],r=[Math.cos(a),Math.sin(a),0],u=[r[1]*f[2],-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],k=H/2/Math.tan(FOV*Math.PI/360);
 return([x,y,z])=>{const q=[x*.001+f[0]*DIST,-z*.001+f[1]*DIST,y*.001+UP-MID+f[2]*DIST],d=v=>q[0]*v[0]+q[1]*v[1]+q[2]*v[2],w=d(f);return[W/2+d(r)*k/w-cx,H/2-d(u)*k/w-cy]}}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const h=[];for(const p of L){while(h.length>1&&c(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}h.pop();return h};return[...half(P),...half(P.reverse())]}
const mod=(a,b)=>((a%b)+b)%b,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

export async function load(first,changed){
 const info=await(await fetch(HERE+'info.json'+Q)).json(),[CX,CY,CW,CH]=info.crop,G=info.geo,raw=new Map(),pic=new Map(),wait=new Map();let clock=0;
 // outlines of every moving part, in millimetres
 const belt=(()=>{const a=G.CAP,b=G.MO,ra=21.2,rb=3.8,d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d),t=Math.atan2(d[1],d[0]),g=Math.acos((ra-rb)/L);return[1,-1].map(s=>{const w=t+s*g,c=[Math.cos(w),Math.sin(w)];return[-1.1,1.1].flatMap(e=>[[a,ra],[b,rb]].flatMap(([p,r])=>[-11.1,-8.9].map(z=>[p[0]+c[0]*(r+e),p[1]+c[1]*(r+e),z])))})})();
 const OUTLINE={cap:CAPS,nose:NOSE,bridge:BRIDGE,tab:TAB,ring:[HX,-HX].map(x=>disc([x,0],14.7,1.1,3.1)),table:[HX,-HX].map(x=>disc([x,0],11.8,3.4,5.1)),spin:[HX,-HX].map(x=>disc([x,0],4.7,5,18.3)),
  idler:[[...disc(G.IDL,5.6,1,4.9),...disc([G.IDL[0]+2.4,G.IDL[1]-.7],5.6,1,4.9)]],lever:[[...disc(G.FF,5,0,1.2),...disc(G.PVF,4.4,0,2.4)],[...disc(G.PVF,4.4,0,2.4),...disc([G.PVF[0]+15,G.PVF[1]+9.5],3,0,3.3),...disc([G.PVF[0]+14.06,G.PVF[1]+11],3,0,3.3)],box(G.PVF[0]+12,G.PVF[0]+28.5,G.PVF[1]+7.4,G.PVF[1]+13.6,.4,3.9)],
  wind:[[...disc(G.FF,6.9,1,4.4),...disc(G.FF1,6.9,1,4.4)],[...disc(G.REV,4.2,1,5.5),...disc([G.REV[0]+1.4,G.REV[1]+1.6],4.4,1,5.5)],[...disc(G.FF,3,4,5.7),...disc(G.FF1,3,4,5.7),...disc(G.REV,3.4,4,5.5)]],
  drum:[-40.2,-33.6,-27].map(x=>across([0,50],x-2.65,x+2.65,8.1,12)),worm:[disc(G.WXY,4.4,4,7.6),disc(G.WXY,2.5,7,16.4),across([0,50],-19.8,-17,6.1,12)],motor:[disc(G.MO,2.1,25.4,28.3)],
  fly:[disc(G.CAP,22.1,-12.5,-6.5)],wheel:[[...disc(G.FF,19.4,-8.6,-6.8),...disc(G.FF1,19.4,-8.6,-6.8)]],belt,pulley:[disc(G.MO,5,-12.2,-7)],reset:[RESET]};
 const shapes=new Map(),shape=n=>{if(!shapes.has(n)){const g=lens(n,CX,CY),o={};for(const k in OUTLINE)o[k]=Array.isArray(OUTLINE[k])?OUTLINE[k].map(P=>hull(P.map(g))):Object.fromEntries(Object.entries(OUTLINE[k]).map(([a,P])=>[a,hull(P.map(g))]));shapes.set(n,o)}return shapes.get(n)};
 // files stay packed; only the few near the view are opened, so a phone keeps its memory
 const LIMIT={s:22,q:9,b:2,p:2},got=new Set(),pair=n=>[id('s',n),id('q',n)];
 const get=k=>{if(!raw.has(k))raw.set(k,fetch(HERE+k[0]+'/'+k.slice(1)+'.webp'+Q).then(r=>{if(!r.ok)throw Error(k);return r.blob()}).then(b=>{got.add(k);return b}).catch(e=>{raw.delete(k);throw e}));return raw.get(k)};
 const open=k=>{if(pic.has(k)){const p=pic.get(k);p.t=++clock;return Promise.resolve(p)}if(!wait.has(k))wait.set(k,get(k).then(b=>createImageBitmap(b)).then(i=>{const p={i,t:++clock};pic.set(k,p);const mine=[...pic].filter(([x])=>x[0]===k[0]);if(mine.length>LIMIT[k[0]]){const[o,q]=mine.sort((a,b)=>a[1].t-b[1].t)[0];pic.delete(o);q.i.close()}return p}).finally(()=>wait.delete(k)));return wait.get(k)};
 const id=(t,n)=>t+String(n).padStart(3,'0'),have=(t,n)=>{const p=pic.get(id(t,n));if(p)p.t=++clock;return p?.i};
 const m=machine(),ease={};let at=first,last=-1,still=0,dts=1/60;
 await Promise.all([open(id('s',first)),open(id('q',first))]);
 // the light set arrives quietly, nearest views first; the sharp ones only where the turning stops
 const near=(a,b)=>Math.min(mod(a-b,V),mod(b-a,V)),quiet=async L=>{const lane=async()=>{while(L.length){const[t,n]=L.shift();await get(id(t,n)).catch(()=>{})}};await Promise.all([lane(),lane(),lane()])};
 const views=[...Array(V).keys()].sort((a,b)=>near(a,first)-near(b,first));let all=false;
 quiet(views.flatMap(n=>near(n,first)<9?[['s',n],['q',n]]:[['s',n]]));
 const rest=()=>{if(!all){all=true;quiet(views.map(n=>['q',n]))}};
 const trace=(c,P)=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath()};
 return{m,memo:true,front:true,get view(){return at},
  step(dt){m.step(dt);if(dt)dts=dts*.8+dt*.2;let on=m.busy;const to=(k,v,r)=>{const o=ease[k]??0,d=v-o;ease[k]=Math.abs(d)<.01?v:o+d*(1-Math.exp(-dt*r));if(Math.abs(d)>=.01)on=true};
   for(const k of KEYS)to(k,+m.down(k),30);to('BRIDGE',+m.engaged,16);to('IDLER',+m.engaged,18);to('FF',+(m.mode==='ff'),18);to('REV',+(m.mode==='rew'),18);return on},
 // how many of the next views (up to 12) have arrived whole; asks for them first, before the quiet lanes get there
 ahead(){let n=0,run=true;for(let q=1;q<=16;q++){const L=pair((at+q)%V);for(const k of L)get(k).catch(()=>{});if(run&&q<=12&&L.every(k=>got.has(k)))n++;else run=false}return n},
  settled(){return at%3===0&&at===last&&!!have('b',at)&&!!have('p',at)},
  draw(c,angle,x,y,k,dt){const n=mod(Math.round(angle*90/Math.PI),V),way=n===at?0:mod(n-at,V)<V/2?1:-1;at=n;if(near(n,first)>3)rest();still=n===last?still+dt:0;last=n;
   for(const t of'sq'){if(!pic.has(id(t,n)))open(id(t,n)).then(changed).catch(()=>{});for(let j=1;j<=(way?t==='s'?5:3:1);j++)open(id(t,mod(n+j*(way||1),V))).catch(()=>{})}
   if(still>.12&&n%3===0)for(const t of'bp')if(!have(t,n))open(id(t,n)).then(changed).catch(()=>{});
   const whole=v=>(have('q',v)||have('p',v))&&(have('b',v)||have('s',v));let v=n,i=whole(n);for(let d=1;!i&&d<9;d++)for(const e of[-d,d])if(!i&&(i=whole(mod(n+e,V))))v=mod(n+e,V);if(!i)i=have('b',n)||have('s',n);for(let d=1;!i&&d<60;d++)for(const e of[-d,d])if(!i&&(i=have('s',mod(n+e,V))))v=mod(n+e,V);if(!i)return;
   c.save();c.translate(x+(CX-W/2)*k,y+(CY-H/2)*k);c.scale(k,k);c.imageSmoothingQuality='high';c.drawImage(i,0,0,CW,CH);
   let a=have('p',v),z=1;if(!a){a=have('q',v);z=.5}const I=info.v[v];
   if(a&&I){const O=shape(v),// each patch replaces what is under it, holes included: cut it out, then add the pictures in their shares, which come to exactly one
     put=(P,L,cells)=>{const r=I[L];if(!r)return;const[y0,w,h,dx,dy,col]=r;let W=[];for(const[j,al]of cells){const a=clamp(al);if(a<.004)continue;W=W.map(([q,b])=>[q,b*(1-a)]);W.push([j,a])}
      c.save();trace(c,P);c.clip();c.globalCompositeOperation='destination-out';c.globalAlpha=Math.min(1,W.reduce((t,q)=>t+q[1],0)+.002);c.fillRect(dx,dy,w,h);c.globalCompositeOperation='lighter';
      for(const[j,al]of W)if(al>.003){c.globalAlpha=al;c.drawImage(a,j%col*w*z,(y0+(j/col|0)*h)*z,w*z,h*z,dx,dy,w,h)}c.restore()},
     // a part partway between two pictures, softened as it speeds up. p: turns of its own repeat; r: how far it moves in one frame, in repeats; o: first picture; blur: the averaged one
     run=(p,N,r,blur,o=0,al=1)=>{const q=mod(p,1)*N,j=Math.floor(q)%N,f=q-Math.floor(q);return[[o+j,al],[o+(j+1)%N,al*f],[blur,al*clamp((Math.abs(r)-.12)/.3)*.82]]};
    const R=m.rate,e=ease,g=o=>e[o]||0,moved=g('BRIDGE')>0;
    if(moved){const b=g('BRIDGE'),L=b<.67?[[0,b/.67]]:[[0,1],[1,(b-.67)/.33]];for(const P of Math.abs(v-90)<45?O.tab:O.bridge)put(P,'S',L)}
    KEYS.forEach((key,i)=>{const d=g(key);if(d<=0)return;const o=i%2*2,L=d<.5?[[o,d*2]]:[[o,1],[o+1,d*2-1]];put(O.cap[key],'K',L);if(Math.abs(v-90)<45)put(O.nose[key],'K',L)});
    if(front(v)){const ff=g('FF'),rev=g('REV'),
      ring=(j,a,r)=>put(O.ring[j],'TU'[j],run(a*56/TAU,6,r*dts*56/TAU,12)),
      wind=P=>{const p=m.wheel*25/TAU,r=m.w*22/19.2*dts*25/TAU;put(P,'F',[...run(p,3,r,3),...(ff>0?run(p,3,r,7,4,ff):[]),...(rev>0?run(p,3,r,11,8,rev):[])])};
     for(const P of O.lever)put(P,'F',[[0,1],[4,ff],[8,rev]]);
     ring(0,m.ring,R.ring);ring(1,m.supply,R.supply);
     {const p=m.idler*20/TAU,r=R.idler*dts*20/TAU,b=g('IDLER');put(O.idler[0],'I',[[7,1],[8,clamp((r-.12)/.3)*.82],...(b>0?run(p,6,r,6,0,b):[])])}
     O.wind.forEach(wind);
     [m.take,m.supply].forEach((q,j)=>{const L=run(j===0||q===q?mod(q,TAU/3)/(TAU/3):0,12,(j?R.supply:R.take)*dts*3/TAU,12);put(O.table[j],'TU'[j],L);put(O.spin[j],'TU'[j],L)});
     {const L=run(m.supply*2.113/TAU,12,R.supply*2.113*dts/TAU,12);for(const P of O.worm)put(P,'W',L)}
     for(let j=0;j<3;j++){const q=mod(m.drum(j)*2,20),s=Math.floor(q);put(O.drum[j],'D',[[s,1],[(s+1)%20,q-s]])}
     put(O.motor[0],'M',run(m.fly*6.4/Math.PI,6,m.w*6.4*dts/Math.PI,6))}
    if(rear(v)){const ff=g('FF'),p=m.wheel*5/TAU,r=m.w*1.146*dts*5/TAU;
     put(O.wheel[0],'X',[...run(p,12,r,12),...(ff>0?run(p,4,r,17,13,ff):[])]);
     const s=m.fly*21.2/BELT,d=m.w*21.2/BELT*dts;for(const P of O.belt)put(P,'E',run(s,6,d,6));
     put(O.fly[0],'Y',run(m.fly*3/TAU,12,m.w*dts*3/TAU,12));put(O.pulley[0],'E',run(s,6,d,6))}}
   c.restore();this.map=[x+(CX-W/2)*k,y+(CY-H/2)*k,k]},
  hits(){const O=shape(at),o={...O.cap};if(front(at))o.RESET=O.reset[0];return o},
  hit(px,py,pad=6){if(!this.map)return null;const[ox,oy,k]=this.map,S=this.hits(),X=(px-ox)/k,Y=(py-oy)/k;let best=null,bd=pad;for(const n in S){const P=S[n];let ins=true,d=1e9;for(let i=0;i<P.length;i++){const[a,b]=P[i],[e,f]=P[(i+1)%P.length],l=Math.hypot(e-a,f-b)||1;if((e-a)*(Y-b)-(f-b)*(X-a)<0)ins=false;const t=clamp(((X-a)*(e-a)+(Y-b)*(f-b))/l/l);d=Math.min(d,Math.hypot(X-a-t*(e-a),Y-b-t*(f-b))*k)}if(ins)return n;if(d<bd){bd=d;best=n}}return best},
  box(n){const P=this.map&&this.hits()[n];if(!P)return null;const[ox,oy,k]=this.map,X=P.map(p=>p[0]),Y=P.map(p=>p[1]),x=Math.min(...X),y=Math.min(...Y);return[ox+x*k,oy+y*k,(Math.max(...X)-x)*k,(Math.max(...Y)-y)*k]},
  get stats(){return{raw:raw.size,open:pic.size,at,mode:m.mode,pause:m.pause,w:m.w,v:m.v,x:m.x,take:m.take,supply:m.supply,ring:m.ring,fly:m.fly,count:m.count,ease:{...ease}}}}}
const BELT=10.3462;
