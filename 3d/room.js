// The newsroom: land inside it, look around, tune the video wall.
import {THREE,V,makeRenderer,loadSet} from './set/engine.js';
const $=s=>document.querySelector(s),q=new URLSearchParams(location.search);
const sec=$('#set'),canvas=$('#scene'),load=$('#load'),card=$('#card'),acts=$('#card-acts'),hud=$('#hud');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<=700;
const CH=[
 {id:'garage',screen:'NR_TV_10_Screen',name:'The Garage',img:'/a/3d/lm3-garage-rackfocus-clean.webp',copy:'Brick, old Hondas and a sunset through the big window. One continuous camera move.',go:['See the full shot',()=>toGarage()]},
 {id:'cabin',screen:'NR_TV_11_Screen',name:'The Cabin',img:'/a/3d/cabin-room.webp',video:'/a/3d/cabin-dolly.mp4',copy:'A log cabin lit by one lantern and the fire.'},
 {id:'loft',screen:'NR_TV_12_Screen',name:'Light Loft',img:'/light-loft/poster.jpg',copy:'A loft you can light yourself, with real sun, fixtures and a camera.',href:['Open Light Loft','/light-loft/']},
 {id:'splitbone',screen:'NR_TV_00_Screen',name:'Splitbone',img:'/a/3d/splitbone-room.webp',video:'/a/3d/splitbone-room.mp4',copy:'A wood-lined recording studio, built for a website concept.'},
 {id:'cassette',screen:'NR_TV_01_Screen',name:'LaB C60',img:'/a/3d/cassette.webp',copy:'A cassette modeled for an app idea, down to the hubs and screws.'},
 {id:'studio',screen:'NR_TV_02_Screen',name:'Anchor studio',img:'/a/3d/news-anchor.webp',copy:'The set next door, where Ballcap News goes on air.',href:['Explore the anchor studio','/newsroom/?force3d=1']}
];
const SPOTS=[
 {id:'room',name:'Newsroom',pos:[-4.9,-18.7,1.75],at:[-9.6,-23.4,1.35],fov:52},
 {id:'wall',name:'Video wall',pos:[-7.2,-23,1.72],at:[-11.918,-23,1.6],fov:46,fit:4.6},
 {id:'desk',name:'Reporter’s desk',pos:[-5.75,-25.1,1.32],at:[-7.2,-26.2,.86],fov:48},
 {id:'weather',name:'Weather',pos:[-8.2,-27.4,1.6],at:[-11.9,-28.9,1.6],fov:50},
 {id:'awards',name:'Awards',pos:[-6.9,-18.9,1.6],at:[-6.9,-16.3,1.75],fov:44}
];
let renderer,scene,camera,set,wallTex,wallVid,raf=0,anim=null,spot=SPOTS[0],chan=null,yaw=0,pitch=0,vy=0,vp=0,onscreen=true,clip=null,live=false,last=0,booting=false;
const base={pos:new THREE.Vector3(),quat:new THREE.Quaternion(),fov:50},maps=new Map();

// ---- controls (they work with or without the 3D view)
CH.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.dataset.id=c.id;b.setAttribute('aria-pressed','false');b.innerHTML=`<i style="--x:${(i%3)*50}%;--y:${i>2?100:0}%"></i>${c.name}`;b.onclick=()=>tune(c);$('#channels').append(b)});
SPOTS.forEach(s=>{const b=document.createElement('button');b.type='button';b.dataset.id=s.id;b.textContent=s.name;b.setAttribute('aria-pressed',String(s===spot));b.onclick=()=>stand(s);$('#spots').append(b)});
const press=(box,id)=>{for(const b of $(box).children)b.setAttribute('aria-pressed',String(b.dataset.id===id))};
function act(label,fn,href){const e=document.createElement(href?'a':'button');if(href)e.href=href;else{e.type='button';e.onclick=fn}e.textContent=label;acts.append(e);return e}
function measure(){document.documentElement.style.setProperty('--hud',hud.offsetHeight+22+'px')}
function toGarage(){$('#garage').scrollIntoView({behavior:'instant',block:'start'})}
function showCard(c){card.hidden=true;void card.offsetWidth;$('#card-name').textContent=c.name;$('#card-copy').textContent=c.copy;acts.replaceChildren();
 if(c.go)act(...c.go);if(c.href)act(c.href[0],0,c.href[1]);if(c.video){if(live)act('Play it again',()=>playClip(c));else act('Play the shot',0,c.video)}
 act('Next channel',()=>tune(CH[(CH.indexOf(c)+1)%CH.length]));act('Back to the wall',()=>stand(SPOTS[1]));card.hidden=false}

function tune(c){chan=c;sec.classList.add('moved');press('#channels',c.id);press('#spots','');showCard(c);const row=$('#channels'),b=Array.from(row.children).find(x=>x.dataset.id===c.id),r=b.getBoundingClientRect(),rr=row.getBoundingClientRect();if(r.left<rr.left)row.scrollLeft+=r.left-rr.left-16;else if(r.right>rr.right)row.scrollLeft+=r.right-rr.right+16;
 if(!live){stopClip();$('#poster').src=c.img;$('#poster').alt=c.name;return}
 stopClip();const m=set.screens[c.screen];still(c);
 fly(frame(m)).then(ok=>{if(ok&&chan===c&&c.video&&!reduce)playClip(c)})}
function stand(s){spot=s;chan=null;stopClip();card.hidden=true;press('#channels','');press('#spots',s.id);sec.classList.add('moved');if(live){fly(view(s));runWall()}else {$('#poster').src='/a/3d/news-floor.webp';$('#poster').alt='The Ballcap News newsroom rendered in Blender'}}

// ---- camera
const tmp=new THREE.PerspectiveCamera();
function view(s){tmp.position.copy(V(...s.pos));tmp.lookAt(V(...s.at));let fov=s.fov;const a=camera.aspect;
 if(s.fit){const d=tmp.position.distanceTo(V(...s.at));fov=Math.max(fov,2*Math.atan(s.fit/2/a/d)*180/Math.PI)}else if(a<1)fov=Math.min(74,fov*1.28);
 return{pos:tmp.position.clone(),quat:tmp.quaternion.clone(),fov:Math.min(fov,88)}}
function frame(m){ // put a wall screen in the clear space above the controls
 const b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),h=b.max.y-b.min.y,w=b.max.z-b.min.z,H=sec.clientHeight,free=Math.max(.34,(H-hud.offsetHeight-70)/H),fov=34,t=Math.tan(fov*Math.PI/360);
 const d=Math.max(h/(2*t*free*.94),w/(2*t*camera.aspect*.94)),down=(1-free)*t*d-(50/H)*t*d;
 tmp.position.set(c.x+d,c.y-down,c.z);tmp.lookAt(c.x,c.y-down,c.z);return{pos:tmp.position.clone(),quat:tmp.quaternion.clone(),fov}}
function place(v){base.pos.copy(v.pos);base.quat.copy(v.quat);base.fov=v.fov;yaw=pitch=vy=vp=0}
function fly(to,ms){if(anim){anim.done(false);anim=null}
 if(reduce){place(to);ask();return Promise.resolve(true)}
 aim();const from={pos:camera.position.clone(),quat:camera.quaternion.clone(),fov:camera.fov};yaw=pitch=vy=vp=0;const dist=from.pos.distanceTo(to.pos);
 return new Promise(done=>{anim={from,to,t:0,ms:ms||Math.min(2300,900+dist*230),lift:dist>2.5?Math.max(0,1.72-Math.min(from.pos.y,to.pos.y)):0,done};ask()})}
const ez=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,E=new THREE.Euler(0,0,0,'YXZ'),Q=new THREE.Quaternion();
function aim(){camera.position.copy(base.pos);E.setFromQuaternion(base.quat,'YXZ');E.y+=yaw;E.x=Math.max(-1.1,Math.min(1.1,E.x+pitch));camera.quaternion.setFromEuler(E);if(camera.fov!==base.fov){camera.fov=base.fov;camera.updateProjectionMatrix()}}
function ask(){if(!raf&&live&&onscreen&&!document.hidden)raf=requestAnimationFrame(draw)}
function draw(now){raf=0;if(!renderer)return;const dt=Math.min(50,now-last||16);last=now;
 if(anim){const a=anim;a.t=Math.min(1,a.t+dt/a.ms);const k=ez(a.t);base.pos.lerpVectors(a.from.pos,a.to.pos,k);base.pos.y+=Math.sin(Math.PI*k)*a.lift;Q.slerpQuaternions(a.from.quat,a.to.quat,k);base.quat.copy(Q);base.fov=a.from.fov+(a.to.fov-a.from.fov)*k;if(a.t===1){anim=null;place(a.to);a.done(true)}}
 if(!down&&(Math.abs(vy)>1e-4||Math.abs(vp)>1e-4)){yaw+=vy*dt;pitch+=vp*dt;const f=Math.pow(.994,dt);vy*=f;vp*=f}
 aim();renderer.render(scene,camera);
 const vid=[wallVid,clip?.v].some(v=>v&&!v.paused&&!v.ended);
 if(anim||down||Math.abs(vy)>1e-4||Math.abs(vp)>1e-4)ask();else if(vid)setTimeout(ask,small?50:26)}
function size(){measure();if(!renderer||!camera||!set)return;const w=sec.clientWidth,h=sec.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(!anim)place(chan?frame(set.screens[chan.screen]):view(spot));ask()}

// ---- looking and tapping
let down=null;const ray=new THREE.Raycaster(),pt=new THREE.Vector2();
const hit=e=>{const r=canvas.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(pt,camera);const h=ray.intersectObjects(Object.values(set.screens),false)[0];return h&&CH.find(c=>set.screens[c.screen]===h.object)};
canvas.addEventListener('pointerdown',e=>{if(!live||anim||e.button)return;down={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,t:e.timeStamp,far:false};vy=vp=0;canvas.setPointerCapture(e.pointerId);ask()});
canvas.addEventListener('pointermove',e=>{if(!live)return;if(!down){if(e.pointerType==='mouse'&&!anim)canvas.classList.toggle('point',!!hit(e));return}
 if(!down.far&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6)return;if(!down.far){down.far=true;sec.classList.add('moved')}
 const k=camera.fov*Math.PI/180/canvas.clientHeight,dt=Math.max(1,e.timeStamp-down.t),dx=(e.clientX-down.px)*k,dy=e.pointerType==='mouse'?(e.clientY-down.py)*k:0;yaw+=dx;pitch=Math.max(-.7,Math.min(.7,pitch+dy));vy=vy*.4+dx/dt*.6;vp=vp*.4+dy/dt*.6;down.px=e.clientX;down.py=e.clientY;down.t=e.timeStamp;ask()});
const up=e=>{if(!down)return;const d=down;down=null;if(reduce||e.timeStamp-d.t>80)vy=vp=0;if(!d.far&&e.type==='pointerup'){const c=hit(e);if(c)tune(c)}ask()};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('keydown',e=>{const s={ArrowLeft:[.09,0],ArrowRight:[-.09,0],ArrowUp:[0,.06],ArrowDown:[0,-.06]}[e.key];if(s&&live){e.preventDefault();yaw+=s[0];pitch=Math.max(-.7,Math.min(.7,pitch+s[1]));sec.classList.add('moved');ask()}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&chan)stand(SPOTS[1])});

// ---- the wall: one film, six windows on it
function screenUV(o){const g=o.geometry=o.geometry.clone(),p=g.attributes.position,b=new THREE.Box3().setFromObject(o),v=new THREE.Vector3(),uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);uv[i*2]=(b.max.z-v.z)/(b.max.z-b.min.z);uv[i*2+1]=(v.y-b.min.y)/(b.max.y-b.min.y)}g.setAttribute('uv',new THREE.BufferAttribute(uv,2))}
const mat=map=>new THREE.MeshBasicMaterial({map,toneMapped:false,side:THREE.DoubleSide});
function cell(t,i){const c=t.clone();c.repeat.set(1/3,1/2);c.offset.set((i%3)/3,i>2?0:.5);return c}
function wallMaps(tex){CH.forEach((c,i)=>{const o=set.screens[c.screen],old=o.material;o.material=mat(cell(tex,i));maps.set(c.id,o.material);if(old!==o.material)old.dispose?.()})}
async function buildWall(){for(const c of CH)screenUV(set.screens[c.screen]);
 wallTex=await new THREE.TextureLoader().loadAsync('/3d/set/wall.webp');wallTex.colorSpace=THREE.SRGBColorSpace;wallMaps(wallTex)}
function runWall(){if(!live)return;for(const c of CH){if(maps.has(c.id))set.screens[c.screen].material=maps.get(c.id)}if(reduce){ask();return}if(!wallVid){const v=wallVid=document.createElement('video');Object.assign(v,{muted:true,playsInline:true,preload:'auto',src:'/3d/set/wall.mp4'});
  const start=()=>{const t=new THREE.VideoTexture(v);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;CH.forEach((c,i)=>{if(chan!==c){const k=new THREE.VideoTexture(v);k.colorSpace=THREE.SRGBColorSpace;k.repeat.set(1/3,1/2);k.offset.set((i%3)/3,i>2?0:.5);const m=mat(k);maps.set(c.id,m);set.screens[c.screen].material=m}});ask()};
  v.addEventListener('playing',start,{once:true});v.play().catch(()=>{})}
 else{for(const c of CH)set.screens[c.screen].material=maps.get(c.id);if(!wallVid.ended)wallVid.play().catch(()=>{})}ask()}
const stills=new Map();
function still(c){const o=set.screens[c.screen];const put=t=>{if(chan===c&&!clip){o.material=stills.get(c.id);ask()}};if(stills.has(c.id)){put();return}
 new THREE.TextureLoader().load(c.img,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;cover(t,t.image.width/t.image.height);stills.set(c.id,mat(t));put()})}
function cover(t,a){const s=16/9;if(a>s){t.repeat.set(s/a,1);t.offset.set((1-s/a)/2,0)}else{t.repeat.set(1,a/s);t.offset.set(0,(1-a/s)/2)}}
function playClip(c){stopClip();const v=document.createElement('video');Object.assign(v,{muted:true,playsInline:true,src:c.video});v.playbackRate=.7;const me=clip={v,c};
 v.addEventListener('playing',()=>{if(clip!==me)return;v.playbackRate=.7;const t=new THREE.VideoTexture(v);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;cover(t,v.videoWidth/v.videoHeight);me.m=mat(t);set.screens[c.screen].material=me.m;ask()},{once:true});v.play().catch(()=>{if(clip===me)clip=null})}
function stopClip(){if(!clip)return;const c=clip;clip=null;c.v.pause();if(set)set.screens[c.c.screen].material=stills.get(c.c.id)||maps.get(c.c.id);c.m?.map.dispose();c.m?.dispose();c.v.removeAttribute('src');c.v.load()}

// ---- start
function flat(msg){live=false;booting=false;sec.classList.remove('live');canvas.tabIndex=-1;sec.dataset.mode='stills';$('#spots').hidden=true;load.replaceChildren();
 const b=document.createElement('button');b.type='button';b.textContent=msg||'Load the 3D room';b.className='retry';b.style.cssText='min-height:44px;padding:0 16px;border:1px solid #f1ece066;background:#0f1112c9;border-radius:3px';b.onclick=()=>boot();load.append(b);measure()}
async function boot(){if(booting||live)return;booting=true;load.textContent='Opening the room';$('#spots').hidden=false;
 try{renderer=makeRenderer(canvas,{small});canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;flat('Reload the 3D room')},{once:true});
  scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0c0d);camera=new THREE.PerspectiveCamera(50,1,.05,80);
  set=await loadSet(renderer,'/3d/set/news',{small,onProgress:(a,b)=>{load.textContent='Opening the room '+(b?Math.min(99,Math.round(a/b*100))+'%':'')}});
  scene.environment=set.env;scene.add(set.root);await buildWall();
  size();await renderer.compileAsync(scene,camera);live=true;booting=false;canvas.tabIndex=0;draw(performance.now());load.textContent='';
  requestAnimationFrame(()=>{sec.classList.add('live');sec.dataset.mode='3d';if(chan)tune(chan);else runWall()});
 }catch(e){console.warn(e);renderer?.dispose();renderer=null;flat('Try the 3D room again')}}
new ResizeObserver(size).observe(sec);new ResizeObserver(measure).observe(hud);
new IntersectionObserver(e=>{onscreen=e[0].isIntersecting;if(!onscreen){wallVid?.pause();clip?.v.pause()}else if(live){if(!chan)runWall();ask()}}).observe(sec);
document.addEventListener('visibilitychange',()=>{if(document.hidden){wallVid?.pause();clip?.v.pause()}else if(live){if(!chan)runWall();ask()}});
window.ROOM={get live(){return live},get moving(){return !!anim},get channel(){return chan?.id},get spot(){return spot.id},get yaw(){return yaw},get info(){return renderer?.info.render},get wall(){return wallVid&&{t:wallVid.currentTime,paused:wallVid.paused}},get clip(){return clip&&{t:clip.v.currentTime,on:!!clip.m}},
 point(id){const o=set.screens[CH.find(c=>c.id===id).screen],v=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).project(camera),r=canvas.getBoundingClientRect();return{x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}}};
measure();
if(q.get('view')==='stills'||(!q.has('force3d')&&navigator.connection?.saveData))flat();else boot();
