// The MEMO90 in the Workshop: Blender pictures, 180 round the turn. On the front third the keys, reels, counter and lamp are drawn over them.
import {machine,KEYS} from './machine.js';
const V=180,FR=30,HERE=new URL('.',import.meta.url).href,Q='?v=1',CX=204,CY=48,W=1200,H=1600,TAU=Math.PI*2;
export const FOV=24,EL=Math.PI/18,FRAME=.176,MID=.0725,DIST=FRAME/(2*Math.tan(FOV*Math.PI/360));
// where things are on the real model, mm: x right, y back, z up from the middle
const KX=[-19.8,0,19.8],KZ=[-22.8,-37.3],rect=(x0,x1,z0,z1,y)=>[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],round=(x,z,r,y)=>Array.from({length:24},(_,i)=>[x+r*Math.cos(i*TAU/24),y,z+r*Math.sin(i*TAU/24)]);
const KEY=Object.fromEntries(KEYS.map((k,i)=>{const x=KX[i%3],z=KZ[i/3|0];return[k,[...rect(x-9.15,x+9.15,z-6.65,z+6.65,0),...rect(x-8.4,x+8.4,z-5.8,z+5.9,-3.1)]]}));
const PART={SPEED:[...rect(-12.8,12.8,-51.5,-47.3,0),...rect(-11.4,11.4,-51.1,-47.7,-1.35)],RESET:[...rect(26.8,30.4,-12.9,-10.5,0),...rect(27,30.2,-12.8,-10.6,-.9)],LAMP:rect(-32,-22.2,-16.2,-7.6,-.3),HEADS:rect(-26.9,26.9,-1.6,5.2,-.9)};
const REEL=[-8.5,8.5].map(x=>round(x,16.4,4.72,2.6)),DRUM=[0,1,2].map(i=>rect(10.05+5.1*i,14.95+5.1*i,-14,-9.4,.1)),HIT={...KEY,SPEED:PART.SPEED,RESET:PART.RESET};
function lens(n){const a=n*Math.PI/90,ce=Math.cos(EL),se=Math.sin(EL),f=[-Math.sin(a)*ce,Math.cos(a)*ce,-se],r=[Math.cos(a),Math.sin(a),0],u=[r[1]*f[2],-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],k=H/2/Math.tan(FOV*Math.PI/360);
 return([x,y,z])=>{const q=[x*.001+f[0]*DIST,y*.001+f[1]*DIST,z*.001+.0743-MID+f[2]*DIST],d=(v)=>q[0]*v[0]+q[1]*v[1]+q[2]*v[2],w=d(f);return[W/2+d(r)*k/w-CX,H/2-d(u)*k/w-CY]}}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const h=[];for(const p of L){while(h.length>1&&c(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}h.pop();return h};return[...half(P),...half(P.reverse())]}
const shapes=new Map(),shape=n=>{if(!shapes.has(n)){const g=lens(n),h=P=>hull(P.map(g)),o=S=>Object.fromEntries(Object.entries(S).map(([k,P])=>[k,h(P)]));shapes.set(n,{key:o(KEY),part:o(PART),hit:o(HIT),reel:REEL.map(h),drum:DRUM.map(h)})}return shapes.get(n)};
const front=n=>n<=FR||n>=V-FR;

export async function load(first,changed){
 const info=await(await fetch(HERE+'info.json'+Q)).json(),raw=new Map(),pic=new Map(),wait=new Map();let clock=0,dead=false;
 // files stay packed; only the few pictures near the view are opened, so a phone keeps its memory
 const LIMIT={s:26,b:3,p:10},got=new Set(),pair=n=>front(n)?[id('s',n),id('p',n)]:[id('s',n)];
 const get=k=>{if(!raw.has(k))raw.set(k,fetch(HERE+k.replace(/(.)(.*)/,'$1/$2')+'.webp'+Q).then(r=>{if(!r.ok)throw Error(k);return r.blob()}).then(b=>{got.add(k);return b}).catch(e=>{raw.delete(k);throw e}));return raw.get(k)};
 const open=k=>{if(pic.has(k)){const p=pic.get(k);p.t=++clock;return Promise.resolve(p)}if(!wait.has(k))wait.set(k,get(k).then(b=>createImageBitmap(b)).then(i=>{const p={i,t:++clock};pic.set(k,p);const mine=[...pic].filter(([x])=>x[0]===k[0]);if(mine.length>LIMIT[k[0]]){const[o,q]=mine.sort((a,b)=>a[1].t-b[1].t)[0];pic.delete(o);q.i.close()}return p}).finally(()=>wait.delete(k)));return wait.get(k)};
 const id=(t,n)=>t+String(n).padStart(3,'0'),have=(t,n)=>{const p=pic.get(id(t,n));if(p)p.t=++clock;return p?.i};
 const m=machine(),ease={};let at=first,last=-1,still=0,rate=0,lt=0;
 await Promise.all([open(id('s',first)),open(id('p',first))]);
 // the rest arrive quietly, nearest views first
 (async()=>{const near=(a,b)=>Math.min((a-b+V)%V,(b-a+V)%V),L=[];for(let n=0;n<V;n++){L.push(['s',n,near(n,first)]);if(front(n))L.push(['p',n,near(n,first)*1.5+4])}L.sort((a,b)=>a[2]-b[2]);
  const lane=async()=>{while(L.length&&!dead){const[t,n]=L.shift();await get(id(t,n)).catch(()=>{})}};await Promise.all([lane(),lane(),lane(),lane()])})();
 const fill=(c,P)=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath()};
 return{m,memo:true,get view(){return at},get front(){return front(at)},
  // moves everything on; true while something still moves
  step(dt){m.step(dt);let on=m.busy;const to=(k,v,r)=>{const d=v-(ease[k]??0);ease[k]=Math.abs(d)<.01?v:(ease[k]??0)+d*(1-Math.exp(-dt*r));if(Math.abs(d)>=.01)on=true};
   for(const k of KEYS)to(k,+m.down(k),34);to('HEADS',+m.engaged,20);to('LAMP',+m.lamp,30);to('SPEED',+m.slow,24);to('RESET',+(m.tap.RESET>0),34);
   rate=dt?Math.abs(m.take-lt)/dt:rate;lt=m.take;return on},
 // how many of the next views (up to 12) have arrived whole; asks for them first, before the quiet lanes get there
 ahead(){let n=0,run=true;for(let q=1;q<=16;q++){const L=pair((at+q)%V);for(const k of L)get(k).catch(()=>{});if(run&&q<=12&&L.every(k=>got.has(k)))n++;else run=false}return n},
  settled(){return at===last&&!!have('b',at)},
  draw(c,angle,x,y,k,dt){const n=((Math.round(angle*90/Math.PI)%V)+V)%V,way=n===at?0:(n-at+V)%V<V/2?1:-1;at=n;still=n===last?still+dt:0;last=n;
   open(id('s',n)).then(p=>p.t===clock&&changed()).catch(()=>{});for(let q=1;q<=(way?5:1);q++){const j=(n+q*(way||1)+V)%V;open(id('s',j)).catch(()=>{});if(q<4&&front(j))open(id('p',j)).catch(()=>{})}
   if(still>.12&&!have('b',n))open(id('b',n)).then(changed).catch(()=>{});if(front(n)&&!have('p',n))open(id('p',n)).then(changed).catch(()=>{});
   const whole=v=>(!front(v)||have('p',v))&&(have('b',v)||have('s',v));let v=n,i=whole(n);for(let d=1;!i&&d<9;d++)for(const e of[-d,d])if(!i&&(i=whole((n+e+V)%V)))v=(n+e+V)%V;if(!i)i=have('b',n)||have('s',n);for(let d=1;!i&&d<60;d++)for(const e of[-d,d])if(!i&&(i=have('s',(n+e+V)%V)))v=(n+e+V)%V;if(!i)return;
   c.save();c.translate(x+(CX-W/2)*k,y+(CY-H/2)*k);c.scale(k,k);c.imageSmoothingQuality='high';c.drawImage(i,0,0,792,1424);
   const a=front(v)&&have('p',v),I=info[v];if(a&&I){const S=shape(v),[dx,dy,dw,dh,rx,ry,rw,rh,cx,cy,cw,ch]=I,cell=(P,al,sx,sy,sw,sh,X,Y)=>{if(al<=0)return;c.save();fill(c,P);c.clip();c.globalAlpha=Math.min(1,al);c.drawImage(a,sx,sy,sw,sh,X,Y,sw,sh);c.restore()};
    for(const[k,P]of[...Object.entries(S.part),...Object.entries(S.key)])cell(P,ease[k]||0,0,0,dw,dh,dx,dy);
    [m.take,m.supply].forEach((r,j)=>{const s=((Math.round(r/TAU*72)%12)+12)%12,b=Math.min(1,Math.max(0,(rate-9)/12)),A=(s,al)=>cell(S.reel[j],al,s%4*rw,dh+(s>>2)*rh,rw,rh,rx,ry);A(s,1);A(12,b)});
    for(let j=0;j<3;j++){const s=Math.round(m.drum(j)*2)%20;cell(S.drum[j],1,s%5*cw,dh+rh*4+(s/5|0)*ch,cw,ch,cx,cy)}}
   c.restore();this.map=[x+(CX-W/2)*k,y+(CY-H/2)*k,k]},
  // which control is under a point; a little room round each for fingers
  hit(px,py,pad=6){if(!this.map||!front(at))return null;const[ox,oy,k]=this.map,S=shape(at).hit;let best=null,bd=pad;for(const n in S){const P=S[n],X=(px-ox)/k,Y=(py-oy)/k;let ins=true,d=1e9;for(let i=0;i<P.length;i++){const[a,b]=P[i],[e,f]=P[(i+1)%P.length],l=Math.hypot(e-a,f-b)||1;if((e-a)*(Y-b)-(f-b)*(X-a)<0)ins=false;const t=Math.max(0,Math.min(1,((X-a)*(e-a)+(Y-b)*(f-b))/l/l));d=Math.min(d,Math.hypot(X-a-t*(e-a),Y-b-t*(f-b))*k)}if(ins)return n;if(d<bd){bd=d;best=n}}return best},
  box(n){if(!this.map||!front(at))return null;const[ox,oy,k]=this.map,P=shape(at).hit[n],X=P.map(p=>p[0]),Y=P.map(p=>p[1]),x=Math.min(...X),y=Math.min(...Y);return[ox+x*k,oy+y*k,(Math.max(...X)-x)*k,(Math.max(...Y)-y)*k]},
  get stats(){return{raw:raw.size,open:pic.size,at,mode:m.mode,pause:m.pause,slow:m.slow,take:m.take,supply:m.supply,count:m.count,v:m.v,ease:{...ease}}}}}
