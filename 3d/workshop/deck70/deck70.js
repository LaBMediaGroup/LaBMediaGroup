// The Analog 70 in the Workshop: Blender pictures round a full turn, no model file.
// The pictures have no needles. p/ holds the same view with a black card where the needles swing, so a needle is drawn
// by letting its shape through from p/: glass, bezel, hub and knob are already in front of it.
import {meters,degrees,REST} from './vu.js?v=2';
const HERE=new URL('.',import.meta.url).href,Q='?v=2',V=360,CX=60,CY=180,PW=1680,PH=1320,W=1800;
export const H=1500,FOV=24,EL=14*Math.PI/180,FRAME=.18,MID=.0515,DIST=FRAME/(2*Math.tan(FOV*Math.PI/360)),SIZE=[.156,.1132];
const facing=n=>Math.min(n,V-n)<=82;
// a point on the real model, mm (x right, y back, z up), to a place in the picture of view n
function lens(n){const a=n*2*Math.PI/V,ce=Math.cos(EL),se=Math.sin(EL),f=[-Math.sin(a)*ce,Math.cos(a)*ce,-se],r=[Math.cos(a),Math.sin(a),0],u=[r[1]*f[2],-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],k=H/2/Math.tan(FOV*Math.PI/360);
 return(x,y,z)=>{const q=[x*.001+f[0]*DIST,y*.001+f[1]*DIST,z*.001-MID+f[2]*DIST],d=v=>q[0]*v[0]+q[1]*v[1]+q[2]*v[2],w=d(f);return[W/2+d(r)*k/w-CX,H/2-d(u)*k/w-CY]}}
// needle outline: half width and distance from the pivot. y is its plane; the dial is 1.8 mm behind
const SHAPE=[[-.34,3],[.34,3],[.15,25.2],[-.15,25.2]],outline=(g,side,deg,y,wide=1,dx=0,dz=0)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return SHAPE.map(([x,z])=>g(side*28.6+x*wide*c+z*s+dx,y,17.5+z*c-x*wide*s+dz))};
export async function load(angle,changed){
 const info=await(await fetch(HERE+'info.json'+Q)).json(),vu=meters();
 const view=a=>((Math.round(a*V/2/Math.PI)%V)+V)%V,raw=new Map(),pic=new Map(),wait=new Map(),LIMIT={s:26,b:3,p:16};let shown=0,clock=0,at=view(angle),last=-1,still=0;
 const id=(t,n)=>t+String((n+V)%V).padStart(3,'0');
 // sharp pictures exist for every second degree, which is as near as the eye can tell once it stops
 // files stay packed; only the few pictures near the view are opened, so a phone keeps its memory
 const get=k=>{if(!raw.has(k))raw.set(k,fetch(HERE+k[0]+'/'+k.slice(1)+'.webp'+Q).then(r=>{if(!r.ok)throw Error(k);return r.blob()}).catch(e=>{raw.delete(k);throw e}));return raw.get(k)};
 const open=k=>{if(pic.has(k)){const p=pic.get(k);p.t=++clock;return Promise.resolve(p)}if(!wait.has(k))wait.set(k,get(k).then(b=>createImageBitmap(b)).then(i=>{const p={i,t:++clock};pic.set(k,p);const mine=[...pic].filter(([x])=>x[0]===k[0]);if(mine.length>LIMIT[k[0]]){const[o,q]=mine.sort((a,b)=>a[1].t-b[1].t)[0];pic.delete(o);q.i.close()}return p}).finally(()=>wait.delete(k)));return wait.get(k)};
 const have=(t,n)=>{const p=pic.get(id(t,n));if(p)p.t=++clock;return p?.i};
 const ready=(t,n)=>{n=(n+V)%V;const i=have(t,n);return i&&(!facing(n)||have('p',n))?i:null},wants=n=>{n=(n+V)%V;return facing(n)?[id('s',n),id('p',n)]:[id('s',n)]};
 await Promise.all(wants(at).map(open));
 // the rest arrive quietly: every eighth view first, then the gaps, so it can turn early
 (async()=>{const L=[];for(const s of[8,4,2,1])for(let n=0;n<V;n+=s)if(s===8||n%(2*s))L.push(at+n);const lane=async()=>{while(L.length)await Promise.all(wants(L.shift()).map(get)).catch(()=>{})};await Promise.all(Array.from({length:6},lane))})();
 return{
  settled(){return at===last&&!!ready('b',at&~1)},
  // moves the needles; true while there is something to see
  step(dt,rest){if(rest){vu.at[0]=REST[0];vu.at[1]=REST[1];return false}vu.step(dt);return facing(at)},
  draw(c,angle,x,y,k,dt){
   const n=view(angle),way=n===at?0:(n-at+V)%V<V/2?1:-1;at=n;still=n===last?still+dt:0;last=n;
   for(let q=0;q<=(way?8:1);q++)for(const j of wants(n+q*(way||1)))if(raw.has(j)||!q)open(j).then(()=>!q&&at===n&&changed()).catch(()=>{});
   if(still>.12&&!ready('b',n&~1))Promise.all([open(id('b',n&~1)),...wants(n&~1).slice(1).map(open)]).then(changed).catch(()=>{});
   let v=n&~1,i=(still>.12||!(n&1))&&ready('b',v);if(!i)i=ready('s',v=n);for(let d=1;!i&&d<=V/2;d++)i=ready('s',v=n-d)||ready('s',v=n+d);if(!i)return;v=(v+V)%V;shown=v;
   c.save();c.imageSmoothingQuality='high';c.translate(x+(CX-W/2)*k,y+(CY-H/2)*k);c.scale(k,k);c.drawImage(i,0,0,PW,PH);
   const p=facing(v)&&have('p',v),I=info[v];if(p&&I){const g=lens(v),cut=(P,al)=>{c.save();c.beginPath();P.forEach((q,j)=>j?c.lineTo(...q):c.moveTo(...q));c.closePath();c.clip();c.globalAlpha=al;c.drawImage(p,...I);c.restore()};
    vu.at.forEach((q,j)=>{const a=degrees(q),m=j?1:-1;cut(outline(g,m,a,-29.6,2.2,.5,-.4),.13);cut(outline(g,m,a,-31.4),1)})}
   c.restore()},
  needle(j){const g=lens(shown),P=outline(g,j?1:-1,degrees(vu.at[j]),-31.4);return P[2]},
  get stats(){return{raw:raw.size,open:pic.size,at,sharp:pic.has(id('b',at&~1)),vu:[...vu.at],facing:facing(at)}}}}
