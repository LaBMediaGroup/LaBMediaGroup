// The C72 cassette in the Workshop: ten looks from three sets of Blender pictures, no model file.
// c/ is the clear tape. d/ and l/ are the same printed tape with a dark and a light shell and a blank label:
// any shell colour is a mix of the two, and the label artwork (art/) is laid on by the small shader below.
// c/ and p/ hold colour on top and see-through-ness below in one picture, which packs far smaller.
// c0 d0 l0 hold every eighth view, c1 d1 l1 the rest, art the labels, play the reels.
// Each set has a view every 1.5 degrees and a sharp one (cb/ db/ lb/) every six. p/ is the clear tape playing, seen from the front.
const HERE=new URL('.',import.meta.url).href,Q='?v=2',V=240,SHARP=4,CX=220,CY=280,PW=1360,PH=1100,W=1800,REST=224,RUN=96;
// the running reels are not rendered yet. when play.bin exists, set this to true (see HANDOFF.md in 20261226-duet-c72-looks)
const REELS=false;
export const H=1500,FOV=24,EL=12*Math.PI/180,FRAME=.118,MID=.0319,DIST=FRAME/(2*Math.tan(FOV*Math.PI/360)),SIZE=[.1004,.0638],STEP=SHARP*2*Math.PI/V,TURN=9;
// id, name, shell colour, then the room: soft, base, hue, and two colours for its button
export const LOOKS=[
 ['clear','Clear',null,['#d6ece7','#74aca8','#a9d1cc'],'#ffffff66','#e0573c'],
 ['lab','LaB original',[0,0,0],['#f9e8da','#cb947a','#e0b197'],'#35332f','#ece4d0'],
 ['love','Love mix',[1,.98,.97],['#fde7e6','#d98d95','#efbbbe'],'#fffaf5','#f28ba3'],
 ['metal','Heavy metal',[0,0,0],['#f0dad4','#ad6c65','#cf9d95'],'#1a1a1c','#f3f1ea'],
 ['store','Store brand',[.94,.83,.62],['#f5ebd0','#bd9556','#dfc48f'],'#e9d9b4','#8a4a24'],
 ['neon','Neon night',[.33,.17,.62],['#ebddf8','#9f7fcc','#c7aee4'],'#4b2a86','#ffe257'],
 ['demo','Garage demo',[.56,.56,.55],['#eeece6','#a3a199','#cac8bf'],'#9b9a96','#f3f1ea'],
 ['road','Road trip',[.46,.74,.82],['#fdeccf','#dba05e','#f0c894'],'#86b9c6','#efb063'],
 ['over','Taped over',[.15,.21,.36],['#e0e9f3','#86a0c3','#b4c7df'],'#3d4a63','#f7f6f1'],
 ['beat','Beat up',[.23,.23,.12],['#e8edda','#98a880','#c2cdac'],'#55553c','#e6d6a4']
].map(([id,name,shell,room,a,b])=>({id,name,shell,room,chip:[a,b],sets:!shell?['c']:shell.some(Boolean)?['d','l']:['d']}));
const VERT='#version 300 es\nin vec2 p;out vec2 q;void main(){q=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}';
const FRAG=`#version 300 es
precision highp float;in vec2 q;out vec4 o;
uniform sampler2D D,L,C,A0,A1;uniform vec3 T0,T1,eye,X,Y,Z;uniform float clear0,clear1,wipe;
// where this pixel's line of sight meets the label
vec3 at(){vec2 n=vec2((${CX}.+q.x*${PW}.)/${W}.*2.-1.,1.-(${CY}.+q.y*${PH}.)/${H}.*2.);float t=${Math.tan(FOV*Math.PI/360).toFixed(7)};vec3 r=X*n.x*t*${(W/H).toFixed(5)}+Y*n.y*t-Z;float s=eye.z<0.?-1.:1.;vec3 h=eye+r*((s*.0041-eye.z)/r.z);return vec3((s*h.x+.0447)/.0894,(.05935-h.y)/.0418,abs(eye.z)>.0041?1.:0.);}
vec4 tape(vec4 d,vec3 l,vec3 tint,vec4 art,float on){
 vec3 c=max(d.rgb+(l-d.rgb)*tint,0.);
 // only the white paper takes ink; the shell's lip can cover it at low angles
 float w=smoothstep(.4,.56,min(d.r,min(d.g,d.b)))*on;
 return vec4(min(c*(1.-art.a*w)+min(d.rgb*1.07,1.)*art.rgb*w,vec3(d.a)),d.a);}
void main(){vec4 d=texture(D,q),c=vec4(texture(C,vec2(q.x,min(q.y,.998)*.5)).rgb,texture(C,vec2(q.x,.5+max(q.y,.002)*.5)).g);c.rgb=min(c.rgb,vec3(c.a));vec3 l=texture(L,q).rgb,u=at();float on=u.z*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
 vec4 a0=texture(A0,u.xy),a1=texture(A1,u.xy);
 vec4 x=clear0>.5?c:tape(d,l,T0,a0,on),y=clear1>.5?c:tape(d,l,T1,a1,on);
 // the change runs across the tape with a thin glint at its edge
 float e=wipe*1.5-.25-(q.x*.86+q.y*.14),m=wipe>=1.?1.:smoothstep(-.02,.02,e);o=mix(x,y,m);
 if(wipe>0.&&wipe<1.)o.rgb+=o.a*.5*exp(-e*e*900.);o.rgb=min(o.rgb,vec3(o.a));}`;
const premul={premultiplyAlpha:'premultiply'};
const bitmap=b=>createImageBitmap(b,premul).catch(()=>createImageBitmap(b));
export async function load(angle,changed){
 const view=a=>((Math.round(a*V/2/Math.PI)%V)+V)%V,mod=n=>((n%V)+V)%V,key=(s,n)=>s+'/'+String(n).padStart(3,'0');
 const raw=new Map(),pic=new Map(),wait=new Map(),lost=new Set();let clock=0,at=view(angle),last=-1,still=0,seen=angle,was=null;
 // files stay packed; only the few pictures near the view are opened, so a phone keeps its memory
 // the turning pictures come in eight parcels, not a thousand little files. each is unpacked while it is still arriving
 const got=new Set(),due=new Map(),coming=k=>{if(!due.has(k)){let ok;const p=new Promise(r=>ok=r);due.set(k,{p,ok})}return due.get(k)};
 const get=k=>{if(k[1]!=='b')return coming(k).p;if(!raw.has(k))raw.set(k,fetch(HERE+k+'.webp'+Q).then(r=>{if(!r.ok)throw Error(k);return r.blob()}).then(b=>{got.add(k);return b}).catch(e=>{raw.delete(k);lost.add(k);throw e}));return raw.get(k)};
 const parcel=async(name,tries=2)=>{try{
   const r=await fetch(HERE+name+'.bin'+Q);if(!r.ok)throw Error(name);const rd=r.body.getReader();let parts=[],size=0,list=null,n=0;
   const take=len=>{const o=new Uint8Array(len);let p=0;while(p<len){const x=parts[0],m=Math.min(x.length,len-p);o.set(x.subarray(0,m),p);p+=m;if(m===x.length)parts.shift();else parts[0]=x.subarray(m)}size-=len;return o};let head=0;
   for(;;){const{done,value}=await rd.read();if(value){parts.push(value);size+=value.length}
    if(!head&&size>=4)head=new DataView(take(4).buffer).getUint32(0,true);
    if(head&&!list&&size>=head)list=JSON.parse(new TextDecoder().decode(take(head)));
    while(list&&n<list.length&&size>=list[n][1]){const[k,len]=list[n++],b=new Blob([take(len)],{type:'image/webp'});if(!got.has(k)){got.add(k);coming(k).ok(b)}}
    if(done)break}
   if(!list||n<list.length)throw Error(name+' cut short')
  }catch(e){if(tries>0){await new Promise(r=>setTimeout(r,1500));return parcel(name,tries-1)}lost.add(name);throw e}};
 const kind=k=>k[0]==='p'?'p':k[1]==='b'?'b':'s',LIMIT={s:26,b:4,p:9};
 const open=k=>{if(pic.has(k)){pic.get(k).t=++clock;return Promise.resolve()}if(!wait.has(k))wait.set(k,get(k).then(bitmap).then(i=>{pic.set(k,{i,t:++clock});const mine=[...pic].filter(([x])=>kind(x)===kind(k));if(mine.length>LIMIT[kind(k)]){const[o,q]=mine.sort((a,b)=>a[1].t-b[1].t)[0];pic.delete(o);q.i.close()}}).finally(()=>wait.delete(k)));return wait.get(k)};
 const have=(sets,n)=>sets.every(s=>pic.has(key(s,n)));
 // ---- the small painter
 const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;let gl,U,slot,art=new Map();
 const tex=(unit,i,mips)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);const P=(a,b)=>gl.texParameteri(gl.TEXTURE_2D,a,b);P(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);P(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);P(gl.TEXTURE_MAG_FILTER,gl.LINEAR);P(gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(i)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));if(mips&&i){gl.generateMipmap(gl.TEXTURE_2D);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)P(x.TEXTURE_MAX_ANISOTROPY_EXT,8)}return t};
 const setup=()=>{gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)throw Error('no webgl2');
  const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  U=n=>gl.getUniformLocation(p,n);const all={};for(const n of['T0','T1','eye','X','Y','Z','clear0','clear1','wipe'])all[n]=U(n);['D','L','C','A0','A1'].forEach((n,i)=>gl.uniform1i(U(n),i));U=all;
  slot=['d','l','c'].map((s,i)=>({t:tex(i),k:''}));art=new Map();blank=tex(5);painted=''};
 let blank,painted='';setup();
 cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{setup();changed()});
 const put=(i,k)=>{const s=slot[i];if(s.k===k)return;s.k=k;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,s.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic.get(k).i)};
 // both sides of a look's label go up together, so nothing has to load half way round
 const label=n=>{const l=LOOKS[n];if(!l.shell)return true;if(art.has(n)){art.get(n).t=++clock;return art.get(n).s}art.set(n,{t:++clock,s:null});Promise.all(['A','B'].map(s=>get('art/'+l.id+'-'+s).then(bitmap))).then(b=>{if(gl.isContextLost()){art.delete(n);return}art.set(n,{t:++clock,s:b.map(i=>{const t=tex(6,i,true);i.close();return t})});if(art.size>5){const[o,q]=[...art].filter(([k,v])=>v.s&&k!==look&&k!==next).sort((a,b)=>a[1].t-b[1].t)[0]||[];if(q){q.s.forEach(t=>gl.deleteTexture(t));art.delete(o)}}changed()}).catch(()=>art.delete(n));return null};
 // ---- what is on show
 let look=0,next=null,wipe=0,auto=true,timer=.9,reel='off',f=0,rest=0,tell=()=>{};
 const need=()=>[...new Set([...LOOKS[look].sets,...(next===null?[]:LOOKS[next].sets)])];
 const reels=()=>got.size&&[...Array(RUN).keys()].every(n=>got.has(key('p',n)));
 let ready=false;
 const change=n=>{if(n===look&&next===null)return;if(wipe>.5&&next!==null)look=next;next=n===look?null:n;wipe=0;timer=0;if(reel!=='off'){reel='off';f=0}tell(n);changed()};
 const first=parcel('c0');await Promise.race([open(key('c',REST)),first.then(()=>open(key('c',REST)))]);
 (async()=>{const all=L=>Promise.allSettled(L.map(n=>parcel(n)));await first.catch(()=>{});changed();await all(['d0','l0','art']);changed();await all(['c1','d1','l1']);if(REELS){await all(['play']);ready=reels()}changed()})();
 const api={looks:LOOKS,face:false,
  get look(){return next??look},get auto(){return auto},
  // the page's turn waits while the reels run
  get hold(){return reel!=='off'},
  onlook(fn){tell=fn;fn(next??look)},
  pick(n){auto=false;change(n);if(!LOOKS[n].shell)want=true},
  flash(){auto=true;timer=9;changed()},stop(){auto=false},
  settled(){return next===null&&at===last&&at%SHARP===0&&LOOKS[look].sets.every(s=>pic.has(key(s+'b',at))||lost.has(key(s+'b',at)))},
  step(dt,calm,playing,held,homing){
   if(calm){if(next!==null&&label(next)&&have(LOOKS[next].sets,at)){look=next;next=null;wipe=0}reel='off';f=0;want=false;return next!==null}
   const clear=!LOOKS[look].shell&&next===null;
   if(next!==null){for(const s of need())if(!pic.has(key(s,at)))open(key(s,at)).catch(()=>{});if(wipe||label(next)&&best(need(),at,V/8)!==null)wipe+=dt/.34;if(wipe>=1){look=next;next=null;wipe=0;timer=0}}
   else if(auto&&playing&&reel==='off'){
    timer+=dt;const n=(look+1)%LOOKS.length;if(timer>.4)label(n);
    // the clear one stays on until it faces front and its reels have run
    if(timer>1.5&&!(clear&&ready&&ran===false)&&label(n)){ran=false;change(n)}}
   if(held&&reel!=='off'){reel='off';f=0}
   const off=Math.atan2(Math.sin(seen-angle),Math.cos(seen-angle));
   if(clear&&ready&&!held){
    if(reel==='off'){const cross=playing&&was!==null&&was<0&&off>=0&&off-was<.5;if(want||cross){want=false;reel='face';api.face=true}else if(!playing&&at===REST&&!homing){rest+=dt;if(rest>.9)reel='face'}else rest=0}
    else if(reel==='face'){for(let n=0;n<6;n++)open(key('p',n)).catch(()=>{});if(!homing&&!api.face&&Math.abs(off)<.01&&pic.has(key('p',0))){reel='run';f=0}}
    else{
     const way=reel==='run'?1:-1,rate=reel==='run'?20:85,to=clamp(f+way*rate*dt),step=way>0?1:3;for(let n=1;n<=5;n++)open(key('p',Math.round(clamp(Math.round(f)+way*n*step)))).catch(()=>{});
     f=to;if(reel==='run'&&f>=RUN-1)reel='back';else if(reel==='back'&&f<=0){reel='off';f=0;rest=-.6;ran=true;timer=auto?9:0}}
   }else if(!clear)rest=0;
   was=off;return reel!=='off'||next!==null||(clear&&ready&&!playing&&at===REST)},
  draw(c,a,x,y,k,dt){
   seen=a;const n=view(a),way=n===at?0:mod(n-at)<V/2?1:-1;at=n;still=n===last?still+dt:0;last=n;const S=need();
   for(let q=0;q<=(way?6:1);q++)for(const s of S){const j=key(s,mod(n+q*(way||1)));if(!pic.has(j)&&(got.has(j)||!q))open(j).then(()=>!q&&at===n&&changed()).catch(()=>{})}
   const B=S.map(s=>s+'b'),calm=still>.12&&n%SHARP===0&&wipe===0;if(calm)for(const s of B)if(!pic.has(key(s,n))&&!lost.has(key(s,n)))open(key(s,n)).then(changed).catch(changed);
   let m=n,use=S;if(calm&&have(B,n))use=B;else{m=best(S,n,V/2);if(m===null){m=best(LOOKS[look].sets,n,V/2);use=LOOKS[look].sets}}
   if(m!==null){for(const s of use)pic.get(key(s,m)).t=++clock}
   const run=(reel==='run'||reel==='back')&&frameNear();
   if(m!==null||run){
    if(run)put(2,run);else for(const s of use)put('dlc'.indexOf(s[0]),key(s,m));
    paint(run||use.map(s=>key(s,m)).join(),a,m)}
   c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(cv,x+(CX-W/2)*k,y+(CY-H/2)*k,PW*k,PH*k);c.restore()},
  get stats(){return{raw:got.size,open:pic.size,at,look:LOOKS[look].id,next:next===null?'':LOOKS[next].id,auto,reel,reelAt:Math.round(f),ready,sharp:at%SHARP===0&&have(LOOKS[look].sets.map(s=>s+'b'),at),lost:lost.size,art:art.size}}};
 let want=false,ran=true;
 const clamp=n=>Math.max(0,Math.min(RUN-1,n));
 function best(sets,n,far){for(let d=0;d<=far;d++){if(have(sets,mod(n-d)))return mod(n-d);if(have(sets,mod(n+d)))return mod(n+d)}return null}
 function frameNear(){const n=Math.round(f);for(let d=0;d<12;d++)for(const j of[n-d,n+d])if(pic.has(key('p',j))){pic.get(key('p',j)).t=++clock;return key('p',j)}return null}
 function paint(what,a,m){
  // the label follows the picture that is really on show, not the one that was asked for
  const g=m===null?a:m*2*Math.PI/V,c=Math.cos(EL),s=Math.sin(EL),side=Math.cos(g)*c*DIST<0?1:0,sig=[what,look,next,wipe,side,!!art.get(look)?.s,!!art.get(next)?.s].join();if(sig===painted||gl.isContextLost())return;painted=sig;
  const E=[Math.sin(g)*c,s,Math.cos(g)*c];gl.uniform3f(U.eye,E[0]*DIST,MID+E[1]*DIST,E[2]*DIST);gl.uniform3f(U.X,Math.cos(g),0,-Math.sin(g));gl.uniform3f(U.Y,-Math.sin(g)*s,c,-Math.cos(g)*s);gl.uniform3f(U.Z,...E);
  [[look,0],[next??look,1]].forEach(([n,i])=>{const l=LOOKS[n],t=l.shell&&label(n);gl.activeTexture(gl.TEXTURE3+i);gl.bindTexture(gl.TEXTURE_2D,t&&t!==true?t[side]:blank);gl.uniform1f(U['clear'+i],l.shell?0:1);gl.uniform3f(U['T'+i],...(l.shell||[0,0,0]))});
  gl.uniform1f(U.wipe,next===null?0:wipe);gl.viewport(0,0,PW,PH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3)}
 return api}
