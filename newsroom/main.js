import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '/light-loft/vendor/meshopt_decoder.module.js';
const $=s=>document.querySelector(s),stage=$('#stage'),canvas=$('#scene'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,low=innerWidth<=700,params=new URLSearchParams(location.search);
const entries=[
 {id:'garage',screen:'NR_TV_10_Screen',name:'The Garage',type:'01 / Environment & camera',img:'/a/3d/lm3-garage-rackfocus-clean.webp',video:'/a/3d/lm3-garage-rackfocus-clean.mp4',copy:'A lived-in garage, carefully lit and framed. The moving rack focus shows the detail of an actual Blender scene.'},
 {id:'cabin',screen:'NR_TV_11_Screen',name:'The Cabin',type:'02 / Environment lighting',img:'/a/3d/cabin-room.webp',copy:'A warm cabin interior. Timber, surface detail, and practical lighting make the space feel inhabited.'},
 {id:'loft',screen:'NR_TV_12_Screen',name:'Light Loft',type:'03 / Interactive lighting',img:'/light-loft/poster.jpg',href:'/light-loft/',label:'Open Light Loft',copy:'The public interactive lighting studio: actual daylight, movable fixtures, camera and shutter, in one realistic loft.'},
 {id:'splitbone',screen:'NR_TV_00_Screen',name:'Splitbone',type:'04 / Website concept',img:'/a/3d/splitbone-room.webp',video:'/a/3d/splitbone-room.mp4',copy:'A modeled recording space from an unlaunched website concept. Pine-lined room, equipment and mixing desk.'},
 {id:'cassette',screen:'NR_TV_01_Screen',name:'LaB C60',type:'05 / Prop modeling',img:'/a/3d/cassette.webp',copy:'A cassette prop modeled for a mobile interface concept, down to the hubs and screws.'},
 {id:'anchor',screen:'NR_TV_02_Screen',name:'Anchor desk',type:'06 / Virtual production',img:'/a/3d/news-anchor.webp',copy:'A separate view of the existing Ballcap News anchor set, originally created for film.'}
];
const detail=$('#detail'),status=$('#stage-status'),hint=$('#hint'),intro=$('#intro');
let renderer,scene,camera,room,anim=null,shadowKey,entryFrames=0,frameGaps=[],lastFrame=0,ready=false,frame=0,selected=null,sourceFocus=null,lookOffset={yaw:0,pitch:0},mode='overview',screenMeshes=[],roomMeshes=0,triangles=0,disposed=false;
const V=(x,y,z)=>new THREE.Vector3(x,z,-y); // Blender to glTF Y-up
const shots={
 overview:{pos:V(-2.2,-17.3,2.3),target:V(-8,-25,.8),fov:60},
 wall:{pos:V(-6.2,-21.2,1.55),target:V(-11.918,-23.0,1.81),fov:45},
 entry:{pos:V(-2.05,-16.95,2.36),target:V(-8,-25,.8),fov:64}
};
function buttonList(){for(let i=0;i<entries.length;i++){const a=entries[i],b=document.createElement('button');b.type='button';b.dataset.channel=a.id;b.innerHTML='<b>CH '+String(i+1).padStart(2,'0')+'</b><span>'+a.name+'</span>';b.addEventListener('click',()=>open(a,b));$('#channel-buttons').append(b)}}
buttonList();
function open(a,focus){if(detail.open)return;selected=a;sourceFocus=focus||$('#channel-buttons [data-channel="'+a.id+'"]');$('#detail-type').textContent=a.type;$('#detail-title').textContent=a.name;$('#detail-copy').textContent=a.copy;const media=$('#detail-media');media.replaceChildren();const img=new Image();img.src=a.img;img.alt='Existing LaB Media rendered preview: '+a.name;media.append(img);const acts=$('#detail-actions');acts.replaceChildren();if(a.video){const b=document.createElement('button');b.type='button';b.textContent='Play the rendered shot';b.onclick=()=>{const v=document.createElement('video');v.controls=true;v.playsInline=true;v.src=a.video;v.poster=a.img;media.replaceChildren(v);v.play().catch(()=>{});b.hidden=true};acts.append(b)}
if(a.href){const l=document.createElement('a');l.href=a.href;l.textContent=a.label;acts.append(l)}
detail.showModal();$('#close-detail').focus();if(ready)stopMotion();}
$('#close-detail').onclick=()=>detail.close();detail.addEventListener('close',()=>{const v=detail.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}$('#detail-media').replaceChildren();sourceFocus?.focus({preventScroll:true});selected=null});
function fallback(reason){if(disposed)return;stage.classList.add('fallback');stage.classList.remove('loaded');anim=null;hint.hidden=true;canvas.hidden=true;intro.hidden=false;$('#skip-entry').hidden=true;$('#poster').hidden=false;status.textContent='ORIGINAL RENDER · STILLS MODE';$('#enter-3d').hidden=false;$('#mode-note').textContent='3D is unavailable on this device. These are the same six real portfolio projects, using original rendered media. '+reason;ready=false;if(renderer){renderer.dispose();renderer=null}cancelAnimationFrame(frame);frame=0;}
function texture(a,i){const c=document.createElement('canvas');c.width=512;c.height=288;const x=c.getContext('2d');const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=false;tex.anisotropy=2;function paint(im){x.fillStyle='#1f251f';x.fillRect(0,0,c.width,c.height);if(im){const f=Math.max(c.width/im.width,c.height/im.height);x.drawImage(im,(c.width-im.width*f)/2,(c.height-im.height*f)/2,im.width*f,im.height*f)}const g=x.createLinearGradient(0,130,0,288);g.addColorStop(0,'#12110d00');g.addColorStop(1,'#12110dff');x.fillStyle=g;x.fillRect(0,125,512,163);x.fillStyle='#e7b26a';x.font='bold 20px system-ui';x.fillText('CH '+String(i+1).padStart(2,'0')+'  /  LA B 3D',18,224);x.fillStyle='#fff4de';x.font='bold 34px system-ui';x.fillText(a.name,18,266);tex.needsUpdate=true;request()}paint();const img=new Image();img.onload=()=>paint(img);img.src=a.img;return tex}
function layout(){if(!renderer)return;const r=stage.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();request()}
function setShot(s){camera.position.copy(s.pos);camera.fov=s.fov+(innerWidth<700?11:0);camera.lookAt(s.target);camera.updateProjectionMatrix();lookOffset={yaw:0,pitch:0};request()}
function stopMotion(){anim=null}
function go(which,duration=1400){if(!ready)return;mode=which;$('#overview').setAttribute('aria-pressed',String(which==='overview'));$('#wall').setAttribute('aria-pressed',String(which==='wall'));status.textContent=which==='wall'?'CAM 02 · VIDEO WALL':'CAM 01 · NEWS FLOOR';intro.hidden=true;hint.hidden=false;const t=shots[which],from=camera.position.clone(),startFov=camera.fov,fromTarget=camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(7).add(camera.position),targetFov=t.fov+(innerWidth<700?11:0);
 if(reduce||duration===0){anim=null;setShot(t);return}const now=performance.now();anim={start:now,duration,from,fromTarget,startFov,t,targetFov};request()}
$('#overview').onclick=()=>go('overview');$('#wall').onclick=()=>go('wall');$('#stills').onclick=()=>{location.assign('/newsroom/?view=stills')};$('#skip-entry').onclick=()=>go('wall',0);
function request(){if(!frame&&!disposed&&renderer)frame=requestAnimationFrame(render)}
function render(now){frame=0;if(!renderer||disposed)return;if(anim){if(lastFrame){frameGaps.push(now-lastFrame)}lastFrame=now;entryFrames++;const a=anim,p=Math.min(1,(now-a.start)/a.duration),q=p*p*(3-2*p);camera.position.lerpVectors(a.from,a.t.pos,q);camera.lookAt(new THREE.Vector3().lerpVectors(a.fromTarget,a.t.target,q));camera.fov=a.startFov+(a.targetFov-a.startFov)*q;camera.updateProjectionMatrix();if(p===1){anim=null;lastFrame=0}}
renderer.render(scene,camera);if(anim)request()}
function applyScreenUV(o){
 // Optimizer prunes unused source-screen UVs after removing private placeholder texture.
 // Recreate UV coordinates from the *actual* screen mesh in world space: no new plane.
 const g=o.geometry.clone(),positions=g.attributes.position,pts=[],bb=new THREE.Box3();
 for(let i=0;i<positions.count;i++){const q=new THREE.Vector3().fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld);pts.push(q);bb.expandByPoint(q)}
 const uvs=new Float32Array(positions.count*2),dz=bb.max.z-bb.min.z,dy=bb.max.y-bb.min.y;
 for(let i=0;i<pts.length;i++){uvs[i*2]=(bb.max.z-pts[i].z)/Math.max(dz,1e-6);uvs[i*2+1]=(bb.max.y-pts[i].y)/Math.max(dy,1e-6)}
 g.setAttribute('uv',new THREE.BufferAttribute(uvs,2));o.geometry=g;
}
function injectLights(){scene.add(new THREE.HemisphereLight(0xe7e3db,0x938d84,1.8));const key=shadowKey=new THREE.DirectionalLight(0xfff4e1,1.4);key.position.copy(V(-5,-21,5));key.target.position.copy(V(-7,-23,0));key.castShadow=true;key.shadow.mapSize.set(low?512:1024,low?512:1024);Object.assign(key.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:20});key.shadow.bias=-.0008;key.shadow.normalBias=.03;scene.add(key,key.target);for(const [x,y] of [[-5,-20],[-8.5,-21],[-6,-25],[-9,-27],[-3,-28]]){const l=new THREE.PointLight(0xfff0d9,7,7,2);l.position.copy(V(x,y,2.76));scene.add(l)}}
function materialRepair(m){
 if(!m?.isMeshStandardMaterial)return;const name=m.name||'';
 // Blender procedural materials cannot export perfectly. Preserve actual geometry and maps;
 // approximate lost procedural base colors using the named material's intended look.
 if(/MAT_NR_Floor_SkinnyPlanks/i.test(name)){m.color.setHex(/PathGrey|Apron/.test(name)?0x63635e:0x4d5050);m.roughness=.92;m.metalness=0}
 if(/MAT_Chair_Mesh/i.test(name)){m.color.setHex(0x4a4a47);m.roughness=.87;m.metalness=0}
 if(/MAT_Chair_Leather/i.test(name)){m.color.setHex(0x89877f);m.roughness=.8}
 if(/FusionMaple/i.test(name)){m.color.setHex(0xcfc6ae);m.roughness=.64}
 if(/Blockout_Ceiling/i.test(name)){m.color.setHex(0xd0ccc1);m.roughness=.84;m.metalness=0}
 if(/Paint_SW7069/i.test(name)){m.color.setHex(0x62605b);m.roughness=.85}
 if(/Blockout_Glass/i.test(name)){m.color.setHex(0xa6b1b0);m.opacity=.23;m.transparent=true;m.depthWrite=false;m.metalness=.05;m.roughness=.25;m.transmission=0}
}
function boot(){if(params.get('view')==='stills'||(!params.has('force3d')&&(navigator.connection?.saveData||navigator.deviceMemory&&navigator.deviceMemory<3))){fallback('Choose a channel below, or enter the 3D room when ready.');return}
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:!low,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.15:1.4));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;scene=new THREE.Scene();scene.background=new THREE.Color(0x252422);camera=new THREE.PerspectiveCamera(60,1,.04,80);injectLights();layout();canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('WebGL context lost.')},{once:true});
 new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('room-web.glb',g=>{if(disposed)return;room=g.scene;scene.add(room);room.updateMatrixWorld(true);room.traverse(o=>{if(o.isMesh){roomMeshes++;const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(materialRepair);o.castShadow=!/Office_News|Floor|Ceiling|Glass|Screen|Light/i.test(o.name);o.receiveShadow=true;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;const i=entries.findIndex(a=>a.screen===o.name||a.screen===o.parent?.name);if(i>=0){applyScreenUV(o);o.material=new THREE.MeshBasicMaterial({map:texture(entries[i],i),toneMapped:false,side:THREE.DoubleSide});o.userData.channel=entries[i].id;screenMeshes.push(o)}}});
 if(screenMeshes.length!==entries.length){fallback('Interactive screens are not available here.');return}ready=true;renderer.shadowMap.needsUpdate=true;stage.classList.add('loaded');canvas.hidden=false;setShot(shots.entry);layout();if(reduce)go('wall',0);else {status.textContent='CAM 01 · ENTERING NEWSROOM';setTimeout(()=>{if(ready&&!disposed)go('wall',2200)},700)};request();},x=>{if(x.total)status.textContent='Opening actual newsroom · '+Math.round(x.loaded/x.total*100)+'%'},e=>fallback('Model loader unavailable.'));
 }catch(e){fallback('WebGL unavailable.')}}
let down=null;const ray=new THREE.Raycaster();
canvas.addEventListener('pointerdown',e=>{if(!ready)return;down={x:e.clientX,y:e.clientY,prevX:e.clientX,prevY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!down||!ready)return;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down.moved=true;if(down.moved){stopMotion();const dx=e.clientX-down.prevX,dy=e.clientY-down.prevY;camera.rotateY(-dx*.004);camera.rotateX(-dy*.003);request()}down.prevX=e.clientX;down.prevY=e.clientY});
canvas.addEventListener('pointerup',e=>{if(!down)return;const moved=down.moved;down=null;if(moved||!ready)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),camera);const hit=ray.intersectObjects(screenMeshes,false)[0];if(hit){const a=entries.find(x=>x.id===hit.object.userData.channel);if(a)open(a)}});
canvas.addEventListener('pointercancel',()=>{down=null});new ResizeObserver(layout).observe(stage);
window.addEventListener('pageshow',e=>{if(e.persisted&&disposed)location.reload()});
window.addEventListener('pagehide',()=>{disposed=true;cancelAnimationFrame(frame);if(renderer){scene?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){m?.map?.dispose();m?.dispose()}}});renderer.dispose();renderer=null}},{once:true});
window.NEWSROOM={get ready(){return ready},get meshes(){return roomMeshes},get triangles(){return triangles},get screens(){return screenMeshes.map(o=>o.name)},get screenUV(){return screenMeshes.map(o=>[o.name,...(o.geometry.attributes.uv?.array||[]).slice(0,8)])},get mode(){return mode},get moving(){return !!anim},get calls(){return renderer?.info.render.calls||0},get metrics(){return {entryFrames,frameGaps:frameGaps.slice(0,200),geometries:renderer?.info.memory.geometries||0,textures:renderer?.info.memory.textures||0,heap:performance.memory?.usedJSHeapSize||null}},get selected(){return selected?.id},screenPoint(id){const m=screenMeshes.find(o=>o.userData.channel===id);if(!m||!camera)return null;const v=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).project(camera),r=canvas.getBoundingClientRect();return{x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}}};
boot();
