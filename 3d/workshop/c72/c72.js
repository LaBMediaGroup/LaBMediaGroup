// The C72 cassette in the Workshop: Blender pictures round a full turn, no model file.
// s/ is a light view for every degree, shown while it turns. b/ is a sharp one every six, and it comes to rest on those.
const HERE=new URL('.',import.meta.url).href,Q='?v=1',V=360,SHARP=6,CX=220,CY=280,PW=1360,PH=1100,W=1800;
export const H=1500,FOV=24,EL=12*Math.PI/180,FRAME=.118,MID=.0319,DIST=FRAME/(2*Math.tan(FOV*Math.PI/360)),SIZE=[.1004,.0638],STEP=SHARP*Math.PI/180;
export async function load(angle,changed){
 const view=a=>((Math.round(a*V/2/Math.PI)%V)+V)%V,raw=new Map(),pic=new Map(),wait=new Map(),lost=new Set(),LIMIT={s:26,b:3};let clock=0,at=view(angle),last=-1,still=0;
 const id=(t,n)=>t+String((n+V)%V).padStart(3,'0');
 // files stay packed; only the few pictures near the view are opened, so a phone keeps its memory
 const get=k=>{if(!raw.has(k))raw.set(k,fetch(HERE+k[0]+'/'+k.slice(1)+'.webp'+Q).then(r=>{if(!r.ok)throw Error(k);return r.blob()}).catch(e=>{raw.delete(k);lost.add(k);throw e}));return raw.get(k)};
 const open=k=>{if(pic.has(k)){const p=pic.get(k);p.t=++clock;return Promise.resolve(p)}if(!wait.has(k))wait.set(k,get(k).then(b=>createImageBitmap(b)).then(i=>{const p={i,t:++clock};pic.set(k,p);const mine=[...pic].filter(([x])=>x[0]===k[0]);if(mine.length>LIMIT[k[0]]){const[o,q]=mine.sort((a,b)=>a[1].t-b[1].t)[0];pic.delete(o);q.i.close()}return p}).finally(()=>wait.delete(k)));return wait.get(k)};
 const have=(t,n)=>{const p=pic.get(id(t,n));if(p)p.t=++clock;return p?.i};
 await open(id('s',at));
 // the rest arrive quietly: every eighth view first, then the gaps, so it can turn early
 (async()=>{const L=[];for(const s of[8,4,2,1])for(let n=0;n<V;n+=s)if(s===8||n%(2*s))L.push(at+n);const lane=async()=>{while(L.length)await get(id('s',L.shift())).catch(()=>{})};await Promise.all(Array.from({length:6},lane))})();
 return{
  settled(){return at===last&&at%SHARP===0&&(!!have('b',at)||lost.has(id('b',at)))},
  step(){return false},
  draw(c,angle,x,y,k,dt){
   const n=view(angle),way=n===at?0:(n-at+V)%V<V/2?1:-1;at=n;still=n===last?still+dt:0;last=n;
   for(let q=0;q<=(way?8:1);q++){const j=id('s',n+q*(way||1));if(!pic.has(j)&&(raw.has(j)||!q))open(j).then(()=>!q&&at===n&&changed()).catch(()=>{})}
   if(still>.12&&n%SHARP===0&&!have('b',n)&&!lost.has(id('b',n)))open(id('b',n)).then(changed).catch(changed);
   let i=still>.12&&n%SHARP===0&&have('b',n);if(!i)i=have('s',n);for(let d=1;!i&&d<=V/2;d++)i=have('s',n-d)||have('s',n+d);if(!i)return;
   c.save();c.imageSmoothingQuality='high';c.drawImage(i,x+(CX-W/2)*k,y+(CY-H/2)*k,PW*k,PH*k);c.restore()},
  get stats(){return{raw:raw.size,open:pic.size,at,sharp:at%SHARP===0&&pic.has(id('b',at)),lost:lost.size}}}}
