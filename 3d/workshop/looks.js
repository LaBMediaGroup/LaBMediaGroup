// Clay and wire for the pieces made of finished pictures. No model file: m/c000.avif (clay) and m/w000.avif (wire), a view every 2 degrees,
// taken from the same camera as the finished pictures so the two line up. Nothing loads until Clay or Wire is pressed.
// crop: left, top, width, height inside an 1800 by 1500 picture
export function looks(at,[CX,CY,PW,PH],changed){
 const V=180,LIMIT=26,raw=new Map(),pic=new Map(),wait=new Map(),lost=new Set(),begun=new Set(),got=new Set();let clock=0,last='',sure=false;
 const mod=n=>((n%V)+V)%V,id=(t,n)=>t+String(mod(n)*2).padStart(3,'0');
 const get=k=>{if(!raw.has(k))raw.set(k,fetch(at+k+'.avif?v=1').then(r=>{if(!r.ok)throw Error(k);return r.blob()}).then(b=>{got.add(k);return b}).catch(e=>{raw.delete(k);lost.add(k);throw e}));return raw.get(k)};
 // files stay packed; only the few pictures near the view are opened, so a phone keeps its memory
 const open=k=>{if(pic.has(k)){const p=pic.get(k);p.t=++clock;return Promise.resolve(p)}
  if(!wait.has(k))wait.set(k,get(k).then(b=>createImageBitmap(b)).then(i=>{const p={i,t:++clock};pic.set(k,p);if(pic.size>LIMIT){const[o,q]=[...pic].sort((a,b)=>a[1].t-b[1].t)[0];pic.delete(o);q.i.close()}return p}).catch(e=>{lost.add(k);throw e}).finally(()=>wait.delete(k)));return wait.get(k)};
 // the rest of a set arrives quietly: every eighth view first, then the gaps
 const begin=(t,n)=>{begun.add(t);open(id(t,n)).catch(()=>{}).then(async()=>{changed();const L=[];for(const s of[8,4,2,1])for(let j=0;j<V;j+=s)if(s===8||j%(2*s))L.push(n+j);const lane=async()=>{while(L.length)await get(id(t,L.shift())).catch(()=>{})};await Promise.all([lane(),lane(),lane(),lane(),lane()])})};
 return{
  // true once the exact view is on screen, or can't be had
  settled:()=>sure,
  // how many of the next views (up to 12) have arrived; asks for them first
  ahead(){if(!last)return 0;let n=0,run=true;const t=last[0],at=+last.slice(1)/2;for(let q=1;q<=16;q++){const k=id(t,at+q);if(!lost.has(k))get(k).catch(()=>{});if(run&&q<=12&&(got.has(k)||lost.has(k)))n++;else run=false}return n},
  // draws it and says so; false while nothing has arrived yet
  draw(c,t,angle,x,y,k){const n=mod(Math.round(angle*V/2/Math.PI)),key=id(t,n);if(!begun.has(t))begin(t,n);
   const old=last[0]===t?+last.slice(1)/2:n,way=n===old?0:mod(n-old)<V/2?1:-1;last=key;
   for(let q=0;q<=(way?5:1);q++){const j=id(t,n+q*(way||1));if(!pic.has(j)&&!lost.has(j)&&(raw.has(j)||!q))open(j).then(()=>!q&&changed(),()=>!q&&changed())}
   let p=pic.get(key);sure=!!p||lost.has(key);for(let d=1;!p&&d<=V/2;d++)p=pic.get(id(t,n-d))||pic.get(id(t,n+d));if(!p)return false;p.t=++clock;
   c.save();c.imageSmoothingQuality='high';c.drawImage(p.i,x+(CX-900)*k,y+(CY-750)*k,PW*k,PH*k);c.restore();return true},
  get stats(){return{raw:raw.size,open:pic.size,lost:lost.size,last,sure}}}}
