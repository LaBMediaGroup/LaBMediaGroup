// The Light Loft: scene, light and picture. State goes in, a converged picture comes out.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js';
import {U,patch,mixMat,shMat,accMat,downMat,upMat,lookMat,skyMat,glassMat} from './shaders.js?v=20261223a';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), D=Math.PI/180, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mixn=(a,b,t)=>a+(b-a)*t, HF=THREE.HalfFloatType;
export const PLACE={lat:42.67,lon:-83.03,tz:'America/Detroit',faces:232};
export const PLACES={shelby:{lat:42.67,lon:-83.03,name:'Shelby Township'},detroit:{lat:42.3314,lon:-83.0458,name:'Detroit'}};
export const SPOT=V(-.5,1.02,-.1);                         // top of the posing stand
const SUNS=[[-52,12],[-52,24],[-52,50],[-25,10],[-25,28],[-25,58],[5,3],[5,18],[5,45],[38,5],[38,22],[38,40],[68,4]];
const FILMS={filmW:[-2.1,.7],filmS:[-.4,2.1],filmE:[1.5,.4],filmN:[-.4,-1.9]};
const SHELL=/^(Floor|Ceiling|Wall|Trim|Sill|Rug|Door)/;
const COARSE=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900;

/* ---------- colour ---------- */
function planck(T){ // blackbody in linear sRGB, luminance 1
  let x,y; const i=1e3/T; x=T<4000?-.2661239*i**3-.2343589*i*i+.8776956*i+.17991:-3.0258469*i**3+2.1070379*i*i+.2226347*i+.24039;
  y=T<2222?-1.1063814*x**3-1.3481102*x*x+2.18555832*x-.20219683:T<4000?-.9549476*x**3-1.37418593*x*x+2.09137015*x-.16748867:3.081758*x**3-5.8733867*x*x+3.75112997*x-.37001483;
  const X=x/y,Z=(1-x-y)/y; return V(3.2406*X-1.5372-.4986*Z,-.9689*X+1.8758+.0415*Z,.0557*X-.204+1.057*Z).max(V(.001,.001,.001));
}
const W56=planck(5600);
export const kelvin=T=>{const c=planck(T).divide(W56); return c.multiplyScalar(1/(.2126*c.x+.7152*c.y+.0722*c.z))};

/* ---------- sky ---------- */
const SKY=[[-18,.0004,.0006,.0012],[-12,.0009,.0015,.0034],[-6,.0042,.0078,.0185],[-3,.013,.021,.044],[0,.052,.062,.098],[4,.10,.112,.158],[10,.15,.182,.262],[25,.19,.25,.38],[60,.22,.30,.47]];
function skyAt(el,az,overcast,snow){
  let i=0; while(i<SKY.length-2&&SKY[i+1][0]<el)i++; const a=SKY[i],b=SKY[i+1],t=clamp((el-a[0])/(b[0]-a[0]),0,1),up=V(1,2,3).set(...[1,2,3].map(k=>Math.exp(mixn(Math.log(a[k]),Math.log(b[k]),t))));
  const s=Math.max(.0001,Math.sin(Math.max(el,.2)*D)), am=1/(s+.15*Math.pow(Math.max(el,0)+3.885,-1.253)), on=clamp((el+.8)/1.4,0,1);
  const sunT=V(Math.exp(-.095*am**.92),Math.exp(-.155*am**.92),Math.exp(-.29*am**.92)), sun=sunT.clone().multiplyScalar(4.6*on), front=Math.max(0,Math.cos(az*D));
  const warm=Math.exp(-(((el-1.5)/6.5)**2))*(.35+.65*front), glow=V(.36,.155,.045).multiplyScalar(warm).add(sunT.clone().multiplyScalar(on*.28*Math.exp(-Math.max(el,0)/30)));
  const hor=up.clone().multiplyScalar(1.35).add(V(.13,.062,.022).multiplyScalar(Math.exp(-(((el-.5)/5.5)**2))*(.4+.6*front)));
  if(overcast){const l=(.2126*up.x+.7152*up.y+.0722*up.z)*(el>6?mixn(.95,1.5,clamp((el-6)/40,0,1)):.75); up.set(.93,.985,1.12).multiplyScalar(l); hor.copy(up).multiplyScalar(.92); glow.multiplyScalar(0); sun.multiplyScalar(0)}
  const E=up.clone().multiplyScalar(Math.PI*.95).add(sun.clone().multiplyScalar(s*(el>0?1:0)));
  const win=up.clone().multiplyScalar(.55).add(hor.clone().multiplyScalar(.45)).add(glow.clone().multiplyScalar(.20*front));
  win.multiplyScalar(1.7);
  const alb=snow?V(.62,.64,.68):V(.10,.085,.055), ground=E.clone().multiply(alb).multiplyScalar(1/Math.PI);
  const land=E.clone().multiplyScalar(1/Math.PI).add(sun.clone().multiplyScalar(.10+.18*Math.max(0,-Math.cos(az*D)))).add(hor.clone().multiplyScalar(.25));
  const n=clamp((-el-3.5)/4.5,0,1),dark=n*n*(3-2*n); // 0 through blue hour, 1 once it is properly night
  return {up,hor,glow,sun,win,ground,land,dark,night:clamp((-el-7)/6,0,1)*(overcast?0:1)};
}
export function solar(date,min,location='shelby',facing=PLACE.faces){ // date 'YYYY-MM-DD', minutes after local midnight in Michigan
  const [y,m,d]=date.split('-').map(Number), guess=Date.UTC(y,m-1,d,0,min);
  const off=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:PLACE.tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(new Date(t)).map(q=>[q.type,+q.value]));return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(t/6e4)*6e4};
  let t=guess-off(guess); t=guess-off(t); const loc=PLACES[location]||PLACES.shelby,p=LaBSun.position(new Date(t),loc.lat,loc.lon); return {t,el:p.elevation,az:((p.azimuth-facing+540)%360)-180,compass:p.azimuth};
}
export function localMin(date){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:PLACE.tz,hourCycle:'h23',hour:'numeric',minute:'numeric',second:'numeric'}).formatToParts(date).map(q=>[q.type,+q.value]));return p.hour*60+p.minute+p.second/60}

/* ---------- sampling ---------- */
const PERM=[[0,1,2,3,4,5,6,7],[3,6,1,4,7,2,5,0],[5,0,7,2,1,6,3,4],[6,3,4,1,2,7,0,5],[2,7,0,5,6,3,4,1],[1,4,3,6,5,0,7,2],[7,5,2,0,3,1,6,4]];
function jit(i,p){const k=(i>>3)*8+PERM[p][i&7]+1; return [(.5+k*.7548776662+p*.137)%1,(.5+k*.5698402910+p*.271)%1]}
const disc=(u,v)=>{const a=2*u-1,b=2*v-1; if(!a&&!b)return[0,0]; const r=Math.abs(a)>Math.abs(b)?a:b,t=Math.abs(a)>Math.abs(b)?Math.PI/4*b/a:Math.PI/2-Math.PI/4*a/b; return[r*Math.cos(t),r*Math.sin(t)]};

class View{ // one accumulating picture plus its bloom chain
  constructor(eng){this.e=eng;this.w=this.h=0;this.n=0;this.frame=[0,0,1,1];this.k=eng.accType}
  size(w,h){w=Math.max(8,Math.round(w));h=Math.max(8,Math.round(h)); if(w===this.w&&h===this.h)return; this.dispose();this.w=w;this.h=h;this.n=0;
    this.raw=new THREE.WebGLRenderTarget(w,h,{type:HF,samples:4}); this.acc=[0,1].map(()=>new THREE.WebGLRenderTarget(w,h,{type:this.k,depthBuffer:false,minFilter:this.k===HF?THREE.LinearFilter:THREE.NearestFilter,magFilter:this.k===HF?THREE.LinearFilter:THREE.NearestFilter}));
    this.res=new THREE.WebGLRenderTarget(w,h,{type:HF,depthBuffer:false}); this.dn=[];this.up=[]; let a=w,b=h; for(let i=0;i<6&&Math.min(a,b)>12;i++){a=Math.ceil(a/2);b=Math.ceil(b/2);this.dn.push(new THREE.WebGLRenderTarget(a,b,{type:HF,depthBuffer:false}));this.up.push(new THREE.WebGLRenderTarget(a,b,{type:HF,depthBuffer:false}))}}
  dispose(){for(const t of [this.raw,this.res,...(this.acc||[]),...(this.dn||[]),...(this.up||[])])t?.dispose()}
  add(){const e=this.e,m=e.m.acc.uniforms; this.n++; m.a.value=this.acc[0].texture;m.b.value=this.raw.texture;m.k.value=1/this.n; e.blit(e.m.acc,this.acc[1]); this.acc.reverse()}
  finish(ex){const e=this.e,u=e.m.acc.uniforms; u.b.value=this.acc[0].texture;u.k.value=1;e.blit(e.m.acc,this.res);
    let src=this.res; for(let i=0;i<this.dn.length;i++){const q=e.m.down.uniforms;q.t.value=src.texture;q.px.value.set(1/src.width,1/src.height);q.first.value=i?0:ex;e.blit(e.m.down,this.dn[i]);src=this.dn[i]}
    for(let i=this.dn.length-2;i>=0;i--){const q=e.m.up.uniforms;q.t.value=src.texture;q.u.value=this.dn[i].texture;q.px.value.set(1/src.width,1/src.height);e.blit(e.m.up,this.up[i]);src=this.up[i]} this.bl=src}
}

export class Engine{
  constructor(canvas,onProgress){this.canvas=canvas;this.prog=onProgress||(()=>{});this.phone=COARSE;this.still=COARSE?40:72;this.K=COARSE?1:2;this.listeners=[];this.mode='room';this.orbit={yaw:30,pitch:9,dist:6.4,x:-.3,y:1.35,z:0,fov:38};this.pipRect=null;this.fc=0;this.slow=0;this.fast=0}
  async init(){
    const r=this.r=new THREE.WebGLRenderer({canvas:this.canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
    r.outputColorSpace=THREE.LinearSRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.autoClear=false;r.shadowMap.enabled=true;r.shadowMap.type=THREE.BasicShadowMap;r.shadowMap.autoUpdate=false;r.setPixelRatio(1);
    this.accType=r.extensions.has('EXT_color_buffer_float')&&!COARSE?THREE.FloatType:HF;
    this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(40,1,.05,60);
    this.fsScene=new THREE.Scene();this.fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.fsq.frustumCulled=false;this.fsScene.add(this.fsq);
    this.m={mix:mixMat(),sh:shMat(),acc:accMat(),down:downMat(),up:upMat(),look:lookMat()};
    this.lights();
    const L=COARSE?1024:2048; this.lm=new THREE.WebGLRenderTarget(L,L,{type:HF,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:4}); this.lm.texture.channel=1;
    const C=COARSE?128:256; this.cube=new THREE.WebGLCubeRenderTarget(C,{type:HF,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}); this.cubeCam=new THREE.CubeCamera(.08,60,this.cube);this.cubeCam.position.set(-.4,1.5,-.1);this.scene.add(this.cubeCam);
    this.shT=new THREE.WebGLRenderTarget(9,1,{type:HF,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});U.uSH.value=this.shT.texture;
    this.pm=new THREE.PMREMGenerator(r);this.pmT=this.pm.fromCubemap(this.cube.texture);this.scene.environment=this.pmT.texture;
    const base=new URL('./',import.meta.url).href, got={},size={room:6.2e6,subjects:1.6e6,gear:.45e6,light:.9e6}; const tick=(k,v)=>{got[k]=v;this.prog(Object.keys(size).reduce((s,q)=>s+Math.min(got[q]||0,size[q]),0)/9.15e6)};
    const gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), glb=k=>new Promise((ok,no)=>gl.load(base+`models/${k}.glb`,ok,e=>tick(k,e.loaded),no));
    const TL=new THREE.TextureLoader(), tex=u=>new Promise((ok,no)=>TL.load(base+u,ok,undefined,no));
    this.texView=async k=>{this.views??={};if(!this.views[k]){const t=await tex(`view/view-${k}.webp`);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;this.views[k]=t}return this.views[k]};
    const J=await (await fetch(base+'light/light.json')).json(); this.layers={}; let n=0,N=Object.keys(J.layers).length;
    const lay=Promise.all(Object.entries(J.layers).map(async([k,v])=>{const t=await tex(`light/${k}.webp`);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;this.layers[k]={t,k:v.k,p:V(...v.p),w:V()};tick('light',++n/N*.9e6)}));
    const [room,gear,sub]=await Promise.all([glb('room'),glb('gear'),glb('subjects'),lay]);
    this.build(room.scene,gear.scene,sub.scene);
    this.main=new View(this);this.pip=new View(this);this.photo=new View(this);this.prog(1);
  }
  lights(){
    const s=this.scene, S=COARSE?1024:2048, sun=this.sun=new THREE.DirectionalLight(0xffffff,0); sun.castShadow=true;sun.shadow.mapSize.set(S,S);sun.shadow.bias=-.0006;sun.shadow.normalBias=.006;sun.shadow.radius=1.6;s.add(sun,sun.target);
    const mk=(ang,pen,map,rad,dyn)=>{const l=new THREE.SpotLight(0xffffff,0,0,ang*D,pen,2);l.castShadow=true;l.shadow.mapSize.set(map,map);l.shadow.bias=-.0012;l.shadow.normalBias=.012;l.shadow.radius=rad;l.shadow.camera.near=.04;l.shadow.camera.far=14;l.userData.dyn=dyn;s.add(l,l.target);return l};
    const M=COARSE?512:1024; this.L=[mk(74,.05,M,2.5,true),mk(66,.55,M,2,false),mk(25,.5,S/2,1.6,false),mk(70,.4,M/2,2,false),mk(66,.75,M/2,2,true)];
    const sm=this.r.shadowMap,go=sm.render.bind(sm); let first=true;
    sm.render=(ls,sc,c)=>{if(!sm.needsUpdate||!ls.length)return; const on=ls.filter(l=>first||l.intensity>0),dyn=on.filter(l=>l.userData.dyn),all=on.filter(l=>!l.userData.dyn);
      if(dyn.length){for(const o of this.statics)o.castShadow=false;go(dyn,sc,c);for(const o of this.statics)o.castShadow=true;sm.needsUpdate=true} if(all.length)go(all,sc,c); sm.needsUpdate=false;first=false};
  }
  build(room,gear,sub){
    const s=this.scene; this.statics=[];this.parts={}; const seen=new Map(), T=COARSE?4:6;
    const conv=(m,kind,obj)=>{const key=m.uuid+kind+(kind==='baked'?'':obj);if(seen.has(key))return seen.get(key);
      const std=new THREE.MeshStandardMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(std,m); std.name=m.name;std.envMapIntensity=1; if(m.map)m.map.anisotropy=8; if(/lens/.test(m.name)&&/Camera_01/.test(m.name)){std.color.set(0x050607);std.roughness=.06}
      if(kind==='baked'){std.lightMap=this.lm.texture;std.lightMapIntensity=1} patch(std,kind,T); seen.set(key,std); return std};
    const prep=(o,kind,name)=>{o.traverse(c=>{if(!c.isMesh)return;c.material=conv(c.material,kind,name);c.receiveShadow=true;c.castShadow=true;c.userData.root=name})};
    room.updateMatrixWorld(true);
    for(const o of [...room.children]){const n=o.name;this.parts[n]=o;prep(o,'baked',n);s.add(o);
      o.traverse(c=>{if(!c.isMesh)return;const m=c.material; if(SHELL.test(n)||/glass/.test(m.name)&&!/video/.test(m.name))c.castShadow=false;else this.statics.push(c);
        if(/clock_glass/.test(m.name))c.visible=false; if(/lamp_glass/.test(m.name)){m.transparent=false;m.opacity=1;m.color.set(0x15110c);m.emissive.set(0xffffff);m.emissiveMap=null;m.emissiveIntensity=0;(this.bulbs??=[]).push(m)} else if(/lamp/.test(m.name)){m.emissiveIntensity=0;m.emissive.set(0)}
        if(/leaves|potted_plant_04/.test(m.name)){m.alphaTest=.45;m.transparent=false} if(m.name==='floor')m.envMapIntensity=1.15; if(m.name==='sofa_02')m.metalness=0})}
    // the glass itself, the world outside, and a blackout blind
    const g=this.glass=new THREE.Mesh(new THREE.PlaneGeometry(3.8,2.5),glassMat());g.position.set(-3.37,1.75,0);g.rotation.y=Math.PI/2;g.material.uniforms.c.value=this.cube.texture;g.renderOrder=5;s.add(g);
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(40,48,24),skyMat());this.sky.frustumCulled=false;this.sky.renderOrder=4;s.add(this.sky);
    this.blind=new THREE.Mesh(new THREE.PlaneGeometry(3.84,2.54),patch(new THREE.MeshStandardMaterial({color:0x0c0b0b,roughness:.95,side:THREE.DoubleSide}),'dyn',T));this.blind.position.set(-3.23,1.75,0);this.blind.rotation.y=Math.PI/2;this.blind.receiveShadow=true;this.blind.visible=false;s.add(this.blind);
    // clock hands turn about the clock's centre
    this.hands=[['hours',-53.2],['minute',58.6],['second',170.5]].map(([k,a])=>{const o=this.parts[`wall_clock_${k}_hand`];const p=new THREE.Group();p.position.set(2.62,1.868258,0);s.add(p);o.position.x-=0;p.add(o);return{p,a}});
    // gear: every named piece gets its own pivot
    this.dyn=new THREE.Group();s.add(this.dyn); const G={}; gear.updateMatrixWorld(true); for(const o of [...gear.children])G[o.name]=o;
    const piv=(n,copy)=>{const p=new THREE.Group();const o=copy?G[n].clone(true):G[n];prep(o,'dyn',n);p.add(o);return p};
    const names=['cs_base','cs_r1','cs_r2']; for(const n of Object.keys(G)){}
    const stand=(k,copy)=>{const g=new THREE.Group();g.name=k;g.base=piv(names[0],copy);g.r1=piv(names[1],copy);g.r2=piv(names[2],copy);g.add(g.base,g.r1,g.r2);g.userData.pick=k;return g};
    // clones first, then the originals
    const spot=stand('spot',true),board=stand('board',true),soft=stand('soft',false);
    soft.head=piv('soft_head');soft.face=piv('SoftFace');soft.yoke=piv('soft_yoke');soft.head.add(soft.face);soft.add(soft.head,soft.yoke);
    spot.head=piv('spot_head');spot.yoke=piv('spot_yoke');spot.add(spot.head,spot.yoke);board.head=piv('board_head');board.add(board.head);
    const cam=new THREE.Group();cam.head=piv('cam_head');cam.tri=piv('cam_tripod');cam.add(cam.head,cam.tri);
    this.G={soft,spot,board,cam}; for(const k in this.G){this.G[k].traverse(o=>{o.userData.pick=k});this.dyn.add(this.G[k])}
    soft.traverse(o=>{if(o.isMesh&&o.material.name==='diffusion')this.faceMat=o.material=o.material});spot.traverse(o=>{if(o.isMesh&&/Fresnel_Lens/.test(o.material.name)){this.lensMat=o.material;o.material.emissiveMap=null}});
    board.traverse(o=>{if(o.isMesh&&o.material.name==='foamcore')this.boardMat=o.material});
    this.gearMats=[];this.dyn.traverse(o=>{if(o.isMesh&&/lcd|LCD/.test(o.material.name))this.gearMats.push(o.material)});
    // subject on its posing stand
    const sb=this.sub=new THREE.Group();sb.position.set(SPOT.x,0,SPOT.z);this.dyn.add(sb);sb.add(piv('stand_base'));const pl=this.plate=piv('stand_plate');pl.position.y=SPOT.y;sb.add(pl);sb.turn=new THREE.Group();sb.turn.position.y=SPOT.y;sb.add(sb.turn);
    sub.updateMatrixWorld(true);const Q={};for(const o of [...sub.children])Q[o.name]=o; this.subjects={portrait:['Head','Beanie','Sweater'],marble:['MarbleBust'],product:['Block','FilmCamera','SmallVase']};
    for(const k in this.subjects)this.subjects[k]=this.subjects[k].map(n=>{const o=Q[n];prep(o,n==='Head'?'skin':'dyn',n);sb.turn.add(o);return o});
    const tint=(n,c,r)=>Q[n].traverse(o=>{if(o.isMesh){o.material.color.setRGB(...c);if(r)o.material.roughness=r}});tint('Sweater',[.50,.39,.27]);tint('Beanie',[.055,.075,.085]);
    Q.Head.traverse(o=>{if(o.isMesh){o.material.normalScale.set(.8,.8);o.material.roughness=.46;o.material.envMapIntensity=.8;o.material.color.setRGB(1.05,1,.97)}});
    sb.traverse(o=>{o.userData.pick='subject'});
    sb.updateMatrixWorld(true);this.aim={};for(const k in this.subjects){const b=new THREE.Box3();this.subjects[k].forEach(o=>b.expandByObject(o));const h=b.max.y,l=b.min.y;this.aim[k]=k==='product'?mixn(l,h,.42):k==='marble'?mixn(l,h,.66):mixn(l,h,.60);this.subjects[k].box=b}
    this.solids=['Sofa','CoffeeTable','Lounge','Credenza','Shelves','SideTable','DiningChair','PlantBig','PlantFloor'].filter(n=>this.parts[n]).map(n=>{const b=new THREE.Box3().setFromObject(this.parts[n],true),k=/Plant/.test(n)?.55:/Lounge|Chair/.test(n)?.8:1,cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2,w=(b.max.x-b.min.x)/2*k,d=(b.max.z-b.min.z)/2*k;return[cx-w,cx+w,cz-d,cz+d,n]});
    this.pick=new THREE.Raycaster();
  }
  blit(mat,target){const r=this.r;this.fsq.material=mat;r.setRenderTarget(target);r.render(this.fsScene,this.fsCam)}

  /* ---------- state to scene ---------- */
  apply(S){
    this.S=S; const G=this.G, sol=solar(S.date,S.min,S.place,S.window.facing), sk=skyAt(sol.el,sol.az,S.sky==='overcast',S.view==='snow'), winOn=S.window.on; this.sol=sol;this.sk=sk;
    const a=sol.az*D,e=sol.el*D,sd=this.sd=V(-Math.cos(a)*Math.cos(e),Math.sin(e),-Math.sin(a)*Math.cos(e)); const sunIn=winOn&&sol.el>-.6&&Math.cos(a)>.02&&S.sky!=='overcast'; this.sunIn=sunIn;this.sunC=sunIn?sk.sun.clone():V();
    const zero=V(); this.winUp=winOn?sk.win:zero;this.winDn=winOn?sk.ground.clone().add(sk.land.clone().multiplyScalar(.06)):zero;
    const u=this.sky.material.uniforms;u.up.value=sk.up;u.hor.value=sk.hor;u.glow.value=sk.glow;u.sunC.value=S.sky==='overcast'?zero:sk.sun;u.sun.value=sd;u.land.value=sk.land;u.haze.value=S.sky==='overcast'?.9:.45;u.night.value=sk.night;u.dark.value=sk.dark;u.town.value=S.view==='snow'?1:0;
    if(this.viewKey!==S.view){const key=this.viewKey=S.view;this.texView(key).then(t=>{if(this.viewKey!==key)return;u.view.value=t;this.touch()})}
    this.blind.visible=!winOn;this.glass.visible=winOn;this.glass.material.uniforms.blur.value=sk.dark;
    // subject
    for(const k in this.subjects)for(const o of this.subjects[k])o.visible=k===S.subject; this.sub.turn.rotation.y=S.turn*D; const tgt=this.tgt=V(SPOT.x,this.aim[S.subject],SPOT.z);
    // clock
    const m=S.min%720;[m/720*360,(S.min%60)*6,(S.min*60%60)*6].forEach((t,i)=>{this.hands[i].p.rotation.z=-(t-this.hands[i].a)*D});
    // stands
    const place=(g,q,len,on)=>{g.visible=on;if(!on)return;const yaw=Math.atan2(tgt.x-q.x,tgt.z-q.z),y=q.h-len;g.position.set(q.x,0,q.z);g.base.rotation.y=yaw+.5;const y2=Math.max(y,1.06),y1=(1.02+y2)/2;g.r1.position.y=y1;g.r2.position.y=y2;
      const d=Math.hypot(tgt.x-q.x,tgt.z-q.z),pit=Math.atan2(q.h-tgt.y-(q.dy||0),d);g.head.position.y=q.h;g.head.rotation.set(0,0,0);g.head.rotation.order='YXZ';g.head.rotation.y=yaw;g.head.rotation.x=pit;if(g.yoke){g.yoke.position.y=q.h;g.yoke.rotation.y=yaw}g.updateMatrixWorld(true)};
    place(G.soft,S.soft,.20*mixn(1,S.soft.size,.0),S.soft.on);place(G.spot,S.spot,.47,S.spot.on);place(G.board,S.board,.50,S.board.on);
    G.soft.head.scale.setScalar(S.soft.size);
    const c=S.cam,ch=G.cam;ch.position.set(c.x,0,c.z);const cy=this.camYaw=Math.atan2(tgt.x-c.x,tgt.z-c.z);ch.tri.position.y=c.h-.115;ch.tri.rotation.y=cy;ch.tri.scale.y=1;ch.tri.scale.y=(c.h-.115)/1.2;ch.head.position.y=c.h;ch.head.rotation.order='YXZ';ch.head.rotation.y=cy;ch.head.rotation.x=Math.atan2(c.h-tgt.y,Math.hypot(tgt.x-c.x,tgt.z-c.z));
    // power
    const sI=S.soft.on?1.15*S.soft.p**2:0,bm=S.spot.beam,fI=S.spot.on?3.2*S.spot.p**2*Math.pow(24/bm,1.1):0,LS=S.lamps.on?.010:0; this.softC=kelvin(S.soft.k).multiplyScalar(sI);this.spotC=kelvin(S.spot.k).multiplyScalar(fI);this.lampC=kelvin(2750).multiplyScalar(LS);
    const head=(g,z)=>g.head.localToWorld(V(0,0,z)); this.softP=S.soft.on?head(G.soft,.66):V();this.spotP=S.spot.on?head(G.spot,.30):V();
    const aimed=(P)=>tgt.clone().sub(P).normalize();
    // what lands on the bounce board, and so what leaves it
    this.boardC=V(); if(S.board.on){const P=head(G.board,.07),n=aimed(P);this.boardP=P;let E=this.windowE(P,n,true);const q=Math.max(0,n.dot(sd));let lit=0;for(const [i,j] of [[0,0],[-.25,.3],[.25,.3],[-.25,-.3],[.25,-.3]])lit+=this.gate(G.board.head.localToWorld(V(i,j,.02)))/5;E.add(this.sunC.clone().multiplyScalar(q*lit));
      for(const [C,L,cs] of [[this.softC,this.softP,1],[this.spotC,this.spotP,0]])if(C.y>0){const d=P.clone().sub(L),r2=d.lengthSq();d.normalize();const c0=aimed(L).dot(d),em=cs?Math.max(0,c0):THREE.MathUtils.smoothstep(c0,Math.cos(bm*D),Math.cos(bm*.5*D));E.add(C.clone().multiplyScalar(em*Math.max(0,-d.dot(n))/r2))}
      E.add(this.lampC.clone().multiplyScalar(.6)); if(S.board.side==='white')this.boardC=E.multiplyScalar(.86/Math.PI*.88)}
    this.boardMat.color.setRGB(...(S.board.side==='white'?[.86,.86,.84]:[.018,.018,.018]));
    this.faceMat.emissive.setRGB(...this.softC.clone().multiplyScalar(1/(.69*S.soft.size**2)).toArray());this.faceMat.emissiveIntensity=1;this.lensMat.emissive.setRGB(...this.spotC.clone().multiplyScalar(6).toArray());this.lensMat.emissiveIntensity=1;
    for(const b of this.bulbs||[]){b.emissive.setRGB(...this.lampC.toArray());b.emissiveIntensity=/pipe/.test(b.name)?70:55} for(const q of this.gearMats)q.emissiveIntensity=winOn||S.soft.on||S.spot.on||S.lamps.on?.03:0;
    U.uPipe.value.copy(this.lampC).multiplyScalar(.477);
    // which baked layers, and how much of each
    const w={};for(const k in this.layers)w[k]=V(); const add=(k,c,s=1)=>w[k]&&w[k].addScaledVector(c,s);
    add('skyU',this.winUp);add('skyL',this.winDn);add('lamps',this.lampC);
    if(sunIn){const fl=(A,E)=>Math.max(0,3.8-.3*Math.abs(Math.tan(A*D)))*Math.max(0,2.5-.3*Math.tan(E*D)/Math.max(.05,Math.cos(A*D)))*Math.cos(A*D)*Math.cos(E*D);const el=Math.max(sol.el,0),F=fl(clamp(sol.az,-85,85),el);let t=0;const q=SUNS.map(([A,E])=>{const d=Math.hypot((A-sol.az)*Math.cos(el*D),(E-el)*1.25)+.5,v=Math.max(1e-6,(34-d)/(34*d))**2;t+=v;return v});SUNS.forEach(([A,E],i)=>add(`sun_${A}_${E}`,this.sunC,q[i]/t*F/Math.max(fl(A,E),.5)))}
    for(const [C,P,f] of [[this.softC,this.softP,Math.PI*.85],[this.spotC,this.spotP,2*Math.PI*(1-Math.cos(bm*.8*D))]])if(C.y>0){let t=0;const q=Object.entries(FILMS).map(([k,[x,z]])=>{const v=1/((P.x-x)**2+(P.z-z)**2+.25)**1.5;t+=v;return[k,v]});for(const [k,v] of q)add(k,C,v/t*f/18.5)}
    for(const k in w)this.layers[k].w=w[k];
    // light meter at the subject: average over every direction
    const M=V();for(const k in w)M.add(w[k].clone().multiply(this.layers[k].p).multiplyScalar(Math.PI)); const Mi=.2126*M.x+.7152*M.y+.0722*M.z; const lit=(this.gate(tgt)+this.gate(tgt.clone().add(V(0,-.2,0))))/2;M.addScaledVector(this.sunC,lit/4);
    for(const [C,L] of [[this.softC,this.softP],[this.spotC,this.spotP]])if(C.y>0)M.addScaledVector(C,1/tgt.distanceToSquared(L)/4);
    const lum=this.meter=Math.max(.2126*M.x+.7152*M.y+.0722*M.z,6e-5);U.uAmb.value=lum;this.lit=lit;
    // At true blackout do not auto-gain the tiny renderer floor or camera electronics into a false key light.
    const noLight=!winOn&&!S.soft.on&&!S.spot.on&&!S.lamps.on;const floor=noLight?.025:5e-5;
    // At night neither the eye nor the camera gains the room back up to daytime: moonlight stays dim, lamps carry the picture.
    const made=V();for(const k in w)if(/^(film|lamps)/.test(k))made.add(w[k].clone().multiply(this.layers[k].p).multiplyScalar(Math.PI));
    const share=clamp((.2126*made.x+.7152*made.y+.0722*made.z)/lum*2,0,1),nite=noLight?0:sk.dark,dim=(x,f)=>Math.hypot(Math.max(x,floor),f*nite);
    this.exposure=1.42/Math.pow(dim(lum,.00075),.93)*Math.pow(2,c.ev); this.eyeEx=1.9/Math.pow(dim(Mi*1.15+(lum-Mi)*.10,.0010),.90)*(1+.35*nite*share); this.wb=V(1,1,1).divide(kelvin(c.wb));
    // eyes half adjust to the colour of the room, a camera doesn't
    const a3=[M.x,M.y,M.z].map(x=>Math.pow(clamp(x/lum,.25,4),-.52*(1-.4*nite))),al=.2126*a3[0]*M.x/lum+.7152*a3[1]*M.y/lum+.0722*a3[2]*M.z/lum;this.eyeWb=al>1e-8?V(...a3).divideScalar(al):V(1,1,1);
    const moon=nite*(1-share);this.eyeWb.lerp(V(.86,.99,1.16),moon); // by moonlight alone the room reads blue
    const v=.0011/this.eyeEx;u.voidC.value.set(v*1.1,v,v*.9);
    this.mixDirty=this.cubeDirty=true;this.touch();
  }
  gate(p){const d=this.sd;if(d.x>-.001)return 0;for(const x of [-3.2,-3.5]){const t=(x-p.x)/d.x,y=p.y+d.y*t,z=p.z+d.z*t;if(t>0&&(Math.abs(z)>1.9||y<.5||y>3))return 0}return 1}
  windowE(p,n){const E=V(),d=V();for(let i=0;i<4;i++)for(let j=0;j<3;j++){d.set(-3.2,.5+(j+.5)*2.5/3,-1.9+(i+.5)*.95).sub(p);const r=Math.max(d.lengthSq(),.1);d.normalize();const k=Math.max(0,-d.x)*Math.max(0,d.dot(n))/r*9.5/12;E.addScaledVector(d.y>0?this.winUp:this.winDn,k)}return E}
  touch(){this.dirty=true;this.wake?.()}

  /* ---------- light transport updates ---------- */
  mix(){const t=this.lm.texture,L=Object.values(this.layers).filter(l=>l.w.x+l.w.y+l.w.z>1e-7),r=this.r;t.generateMipmaps=false;r.setRenderTarget(this.lm);r.setClearColor(0,0);r.clear();
    L.forEach((l,i)=>{const u=this.m.mix.uniforms;u.t.value=l.t;u.k.value.copy(l.w).multiplyScalar(l.k);if(i===L.length-1)t.generateMipmaps=true;this.blit(this.m.mix,this.lm)});this.mixDirty=false}
  capture(){const r=this.r;this.dyn.visible=false;this.glass.visible=false;const s=this.parts.WallE;this.jitter(0,1);r.shadowMap.needsUpdate=false;r.autoClear=true;this.cull(false);this.cubeCam.update(r,this.scene);r.autoClear=false;this.dyn.visible=true;this.glass.visible=this.S.window.on;
    this.m.sh.uniforms.c.value=this.cube.texture;this.blit(this.m.sh,this.shT);this.pm.fromCubemap(this.cube.texture,this.pmT);this.cubeDirty=false;this.cubeAt=performance.now()}
  cull(open,p){const P=this.parts,v=(n,b)=>{if(P[n])P[n].visible=b};const c=p||V(),up=open&&c.y>3.25,z=open&&c.z>3,nz=open&&c.z<-3,x=open&&c.x>3.6,w=open&&c.x<-3.2;
    for(const n of ['Beam0','Beam1','Beam2','Conduit'])v(n,!up);v('Pendant',!up);v('FrameS',!z);v('FramesN',!nz);v('Clock',!nz);this.hands.forEach(h=>h.p.visible=!nz);v('Door',!x);v('Trim',!(z||nz||x));v('Shelves',!x);for(const n of ['TV','Basket','VideoCam','VaseB','Books2','VaseC','Ukulele','VaseD'])v(n,!x);v('Sofa',true);
    v('WindowFrame',!w);v('Sill',!w);v('Radiator',!w);this.blind.visible=!this.S?.window.on&&!w;}

  /* ---------- one jittered sample of every light ---------- */
  jitter(i,n){const S=this.S,one=n<2,J=p=>one?[.5,.5]:jit(i,p),L=this.L,tgt=this.tgt; U.uJ.value=i;U.uTap.value=one?2.2:n<9?1.5:1;
    const set=(l,P,dir,C,g)=>{l.position.copy(P);l.target.position.copy(P).add(dir);l.color.setRGB(C.x,C.y,C.z);l.intensity=(C.x+C.y+C.z)>1e-8?1:0;l.updateMatrixWorld();l.target.updateMatrixWorld()};
    // sun: half a degree wide
    let [a,b]=disc(...J(0));const d=this.sd.clone().add(V(0,b*.0055,a*.0055)).normalize();U.uSun.value.copy(d);const C=this.sunC;this.sun.color.setRGB(C.x,C.y,C.z);this.sun.intensity=C.x>1e-6?1:0;
    if(this.sun.intensity){const t=V(-3.2,1.75,0),z=d,x=V(0,1,0).cross(z).normalize(),y=z.clone().cross(x);let X=[1e9,-1e9],Y=[1e9,-1e9];for(const px of [-3.2,-3.5])for(const py of [.5,3])for(const pz of [-1.9,1.9]){const q=V(px,py,pz).sub(t),u=q.dot(x),v=q.dot(y);X=[Math.min(X[0],u),Math.max(X[1],u)];Y=[Math.min(Y[0],v),Math.max(Y[1],v)]}
      const c=this.sun.shadow.camera;c.left=X[0]-.02;c.right=X[1]+.02;c.bottom=Y[0]-.02;c.top=Y[1]+.02;c.near=.1;c.far=16;c.updateProjectionMatrix();this.sun.target.position.copy(t);this.sun.position.copy(t).addScaledVector(d,5);this.sun.updateMatrixWorld();this.sun.target.updateMatrixWorld()}
    [a,b]=J(1);set(L[0],V(-3.2,.5+b*2.5,-1.9+a*3.8),V(1,0,0),S.window.on?V(9.5,9.5,9.5):V());U.uWinUp.value.copy(this.winUp);U.uWinDn.value.copy(this.winDn);
    if(S.soft.on){[a,b]=J(2);const h=this.G.soft.head,k=.40;set(L[1],h.localToWorld(V((a*2-1)*k,(b*2-1)*k,.665)),V(0,0,1).transformDirection(h.matrixWorld),this.softC)}else L[1].intensity=0,L[1].color.setRGB(0,0,0);
    if(S.spot.on){[a,b]=disc(...J(3));const h=this.G.spot.head;L[2].angle=S.spot.beam*D;L[2].penumbra=.45;set(L[2],h.localToWorld(V(a*.055,b*.055,.29)),V(0,0,1).transformDirection(h.matrixWorld),this.spotC)}else L[2].intensity=0,L[2].color.setRGB(0,0,0);
    if(S.board.on&&this.boardC.y>1e-7){[a,b]=J(4);const h=this.G.board.head;set(L[3],h.localToWorld(V((a-.5)*.8,(b-.5)*1.05+.05,.05)),V(0,0,1).transformDirection(h.matrixWorld),this.boardC)}else L[3].intensity=0,L[3].color.setRGB(0,0,0);
    [a,b]=disc(...J(5));const l=this.lampC;set(L[4],V(1.6+a*.05,2.0,1.30+b*.05),V(0,-1,0),l.clone().multiplyScalar(3.183));
  }
  /* ---------- cameras ---------- */
  setRoomCam(W,H,jx,jy){const o=this.orbit,c=this.cam,y=o.yaw*D,p=o.pitch*D;c.fov=o.fov;c.aspect=W/H;c.up.set(0,1,0);const pos=V(o.x+Math.sin(y)*Math.cos(p)*o.dist,o.y+Math.sin(p)*o.dist,o.z+Math.cos(y)*Math.cos(p)*o.dist);c.position.copy(pos);
    if(p>1.45){c.up.set(-Math.sin(y),0,-Math.cos(y))} c.lookAt(o.x,o.y,o.z);const s=this.shift||[0,0];c.setViewOffset(W,H,jx-s[0]*W/2,jy+s[1]*H/2,W,H);c.updateMatrixWorld();c.near=.05;this.cull(true,pos);this.G.cam.visible=true}
  eye(){const S=this.S,t=S.turn*D,f=V(Math.sin(t),0,Math.cos(t));return S.subject==='product'?this.tgt.clone().addScaledVector(f,.08):this.tgt.clone().addScaledVector(f,.085).add(V(0,.02,0))}
  setShotCam(W,H,frame,jx,jy,la,lb){const q=this.S.cam,c=this.cam,[fx,fy,fw,fh]=frame,FW=fw*W,FH=fh*H;c.up.set(0,1,0);c.fov=2*Math.atan((q.tall?18:12)/q.lens)/D;c.aspect=FW/FH;c.near=.05;const pos=V(q.x,q.h,q.z);c.position.copy(pos);c.lookAt(this.tgt.x,this.tgt.y,this.tgt.z);c.updateMatrixWorld();
    const fwd=V(0,0,-1).transformDirection(c.matrixWorld);pos.addScaledVector(fwd,.12);const F=Math.max(.25,this.eye().sub(pos).dot(fwd)),r=q.lens/1000/2/q.f;const R=V(1,0,0).transformDirection(c.matrixWorld),Up=V(0,1,0).transformDirection(c.matrixWorld);
    c.position.copy(pos).addScaledVector(R,la*r).addScaledVector(Up,lb*r);c.setViewOffset(FW,FH,-fx*W+jx-(q.sx||0)*FW*.5,-(1-fy-fh)*H+jy+(q.sy||0)*FH*.5,W,H);const e=c.projectionMatrix.elements;e[8]-=e[0]*la*r/F;e[9]-=e[5]*lb*r/F;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.updateMatrixWorld();this.cull(false);this.G.cam.visible=false}
  sample(view,i,n,shot,first){const r=this.r;this.shiftless=false;const [a,b]=n<2?[.5,.5]:jit(i,6),jx=(a-.5)*1.2,jy=(b-.5)*1.2;let l=[0,0];
    if(shot){const [u,v]=jit(i,0);l=n<2?[0,0]:disc((u+.37)%1,(v+.61)%1);this.setShotCam(view.w,view.h,view.frame,jx,jy,l[0],l[1])}else this.setRoomCam(view.w,view.h,jx,jy);
    r.shadowMap.needsUpdate=!!first;r.setRenderTarget(view.raw);r.setClearColor(0,0);r.clear();r.render(this.scene,this.cam);view.add()}

  draw(view,x,y,w,h,opt={}){const r=this.r,u=this.m.look.uniforms;u.con.value=opt.eye?1.18:1.08;u.eye.value=opt.eye?.27:0;u.t.value=view.res.texture;u.bl.value=view.bl.texture;u.ex.value=opt.eye?this.eyeEx:this.exposure;u.wb.value.copy(opt.eye?this.eyeWb:this.wb);u.fc.value=opt.fc?1:0;u.dim.value=opt.dim||0;u.frame.value.set(...(opt.frame||[0,0,1,1]));u.vig.value=opt.vig??.22;u.grain.value=opt.grain??.018;u.seed.value=0;u.bloom.value=.055;
    this.fsq.material=this.m.look;r.setRenderTarget(opt.to||null);if(opt.to){r.render(this.fsScene,this.fsCam);return} r.setViewport(x,y,w,h);r.setScissor(x,y,w,h);r.setScissorTest(true);r.render(this.fsScene,this.fsCam);r.setScissorTest(false)}

  /* ---------- the loop ---------- */
  layout(W,H,dpr,frame,pip){this.W=W;this.H=H;this.dpr=dpr;this.r.setSize(Math.round(W*dpr),Math.round(H*dpr),false);this.main.size(W*dpr,H*dpr);this.main.frame=frame;this.pipCss=pip;if(pip){this.pip.size(pip[2]*dpr*1.0,pip[3]*dpr*1.0);this.pip.frame=[0,0,1,1]}this.touch()}
  frame(now){ // returns true while there is still something to refine
    if(!this.S||!this.main.w)return false; const shot=this.mode==='shot',dt=now-(this.last||now);this.last=now; const pip=!shot&&this.pipCss;
    if(this.dirty){this.main.n=0;this.pip.n=0;this.i=0;this.dirty=false;this.moved=now;
      if(this.busy){if(dt>27){this.slow++;this.fast=0}else if(dt<18.5){this.fast++;this.slow=0} if(this.slow>3){if(this.K===1)this.strain=(this.strain||0)+1;this.K=Math.max(1,this.K-1);this.slow=0} if(this.fast>24){this.K=Math.min(COARSE?3:6,this.K+1);this.fast=0}} this.busy=true}
    else this.busy=false;
    if(this.mixDirty)this.mix();
    if(this.cubeDirty&&(!this.cubeAt||now-this.cubeAt>140||now-this.moved>60)){this.jitter(0,1);this.capture();if(now-this.moved>60){this.main.n=0;this.pip.n=0;this.i=0}}
    if(this.main.n>=this.still&&!this.cubeDirty)return false;
    const k=this.busy||this.main.n<4?this.K:Math.max(this.K,COARSE?1:3),tot=this.main.n+k;
    for(let j=0;j<k;j++){const i=this.i++;this.jitter(i,tot);this.sample(this.main,i,tot,shot,true);if(pip)this.sample(this.pip,i,tot,true,false)}
    this.show(pip,shot);return true}
  show(pip,shot){const d=this.dpr;this.main.finish(shot?this.exposure:this.eyeEx);this.draw(this.main,0,0,this.main.w,this.main.h,{eye:!shot,fc:this.fc&&shot,frame:shot?this.main.frame:null,dim:shot?.72:0,vig:shot?.16:.10});
    if(pip){this.pip.finish(this.exposure);const [x,y,w,h]=pip;this.draw(this.pip,Math.round(x*d),Math.round((this.H-y-h)*d),Math.round(w*d),Math.round(h*d),{fc:this.fc,vig:.16})}}
  // full-quality still, a few samples per frame so the page stays alive
  async shoot(long=1500,n=COARSE?40:80,step=()=>{}){const t=this.S.cam.tall,w=t?Math.round(long*.8):long,h=t?long:Math.round(long*2/3),v=this.photo;v.size(w,h);v.n=0;v.frame=[0,0,1,1];
    if(this.mixDirty)this.mix();if(this.cubeDirty){this.jitter(0,1);this.capture()}
    for(let i=0;i<n;){for(let j=0;j<4&&i<n;j++,i++){this.jitter(i,n);this.sample(v,i,n,true,true)}step(i/n);await new Promise(r=>setTimeout(r,0))}
    v.finish(this.exposure);const o=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false});this.draw(v,0,0,w,h,{to:o,vig:.16,grain:.03});const px=new Uint8Array(w*h*4);this.r.readRenderTargetPixels(o,0,0,w,h,px);o.dispose();v.dispose();v.w=0;this.touch();
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);return c}

  /* ---------- picking and projecting ---------- */
  ray(x,y){const W=this.W,H=this.H;this.mode==='shot'?this.setShotCam(W,H,this.main.frame,0,0,0,0):this.setRoomCam(W,H,0,0);this.pick.setFromCamera(new THREE.Vector2(x/W*2-1,1-y/H*2),this.cam);return this.pick.ray}
  hit(x,y,pad=.1){const r=this.ray(x,y),S=this.S;let best=null,bd=1e9;const seg=(k,a,b,rad)=>{const p=V(),q=V(),d=Math.sqrt(r.distanceSqToSegment(a,b,p,q))-rad;const t=p.distanceTo(r.origin);if(d<pad&&d*3+t*.05<bd){bd=d*3+t*.05;best=k}};
    if(this.mode==='shot'){const t=this.tgt;seg('subject',V(t.x,1.05,t.z),V(t.x,t.y+.12,t.z),.13);return best}
    for(const k of ['soft','spot','board'])if(S[k].on){const q=S[k];seg(k,V(q.x,.05,q.z),V(q.x,q.h,q.z),.05);seg(k,V(q.x,q.h-.1,q.z),V(q.x,q.h+.1,q.z),k==='spot'?.24:.42)}
    const c=S.cam;seg('cam',V(c.x,.1,c.z),V(c.x,c.h,c.z),.16);seg('subject',V(SPOT.x,.2,SPOT.z),V(SPOT.x,this.tgt.y+.1,SPOT.z),.12);return best}
  floor(x,y,h=0){const r=this.ray(x,y),t=(h-r.origin.y)/r.direction.y;return t>0?r.origin.clone().addScaledVector(r.direction,t):null}
  screen(p){this.mode==='shot'?this.setShotCam(this.W,this.H,this.main.frame,0,0,0,0):this.setRoomCam(this.W,this.H,0,0);const q=p.clone().project(this.cam);return{x:(q.x+1)/2*this.W,y:(1-q.y)/2*this.H,ok:q.z<1}}
}
