import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {loadBody} from '/pond/labcoon/v3/body.js';
import {buildPlaces,PLACES} from '/pond/labcoon-places.js';
const $=id=>document.getElementById(id), reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cfg=new URLSearchParams(location.search), test=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&cfg.get('test')==='1';
const times=test?{cast:250,wait:600,nibble:220,bite:2600,reel:250,miss:400}:{cast:1000,wait:9500,nibble:3500,bite:3000,reel:1600,miss:1800};
const states={overview:'overview',ready:'ready',casting:'casting',waiting:'waiting',bite:'bite',reel:'reel',caught:'caught',miss:'miss'};
let state='overview', phaseStart=0, elapsed=0, catchIndex=0, currentCatch=null, timer=null, nibbleTimer=null, generation=0, downAt=null, held=false, paused=false, pausedAt=0, remaining=0, scheduled=null, W=null, body=null, modelReady=false, fallback=false;
let camYaw=0, camPitch=0, freeYaw=0, friend='here', day='day', activeRound=0;
const catches=[
 {name:'A little perch',key:'fish',question:'Back into the pond it goes.',detail:'No score. No trophy. Just a fish.',action:'Release & cast again'},
 {name:'A dented brass bell',key:'bell',question:'Would it sound the same underwater?',detail:'Sample find — try ringing it above and below the surface later.',action:'Cast again'},
 {name:'A corked film canister',key:'canister',question:'Does it float with its cork in?',detail:'Sample find — compare sealed and open before drawing a conclusion.',action:'Cast again'},
 {name:'A blue spiral marble',key:'marble',question:'Does the spiral look larger underwater?',detail:'Sample find — compare it dry and submerged.',action:'Cast again'}];
const coon={envMats:[],irises:[],actions:{},current:null,clip:null,swimming:false,asleep:false};
const v=(x,y,z)=>new THREE.Vector3(x,y,z), Y=-.055;
let anchor, forward, right, rockPoint, shorePoint, targetPoint, rodTip, bob, line, ring, rod, catchGroup, coonRod, coonBob, coonLine, ambient, sun;
let cameraHeading=0, cameraFocus, baseCamera, time=0;
function encode(mat){const prev=mat.onBeforeCompile;mat.onBeforeCompile=(s,r)=>{prev?.call(mat,s,r);s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor.rgb=gl_FragColor.rgb*(2.51*gl_FragColor.rgb+.03)/(gl_FragColor.rgb*(2.43*gl_FragColor.rgb+.59)+.14);gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1./2.2));')};mat.toneMapped=false;mat.customProgramCacheKey=()=> 'fish-'+(prev?'prior':'base')+(mat.name||'');}
const material=(color,roughness=.7,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});encode(m);return m};
const mesh=(g,m)=>new THREE.Mesh(g,m);
function cylinderBetween(a,b,r1,r2,mat){const d=b.clone().sub(a);let m=mesh(new THREE.CylinderGeometry(r2,r1,d.length(),10),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return m;}
function makeBob(){const g=new THREE.Group(), white=mesh(new THREE.SphereGeometry(.062,14,10),material(0xf3e8c7,.4)),red=mesh(new THREE.SphereGeometry(.063,14,10,0,Math.PI*2,0,Math.PI/2),material(0xc9482d,.38));g.add(white,red);white.scale.y=.84;red.scale.y=.85;g.add(cylinderBetween(v(0,.045,0),v(0,.13,0),.008,.008,material(0xf8eace)));return g}
const ringMat=new THREE.MeshBasicMaterial({color:0xffe1a2,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide});
function makeLine(){const p=new Float32Array(18);return new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(p,3)),new THREE.LineBasicMaterial({color:0xf9eece,transparent:true,opacity:.9}))}
function setLine(obj,a,b,sag){const p=obj.geometry.attributes.position;for(let i=0;i<p.count;i++){let t=i/(p.count-1);const q=a.clone().lerp(b,t);q.y-=Math.sin(t*Math.PI)*sag;p.setXYZ(i,q.x,q.y,q.z)}p.needsUpdate=true;obj.geometry.computeBoundingSphere()}
function makeRod(base,tip){const g=new THREE.Group(), wood=material(0x9a7445,.52), grip=material(0x4a3c25,.85), ferrule=material(0x77766a,.38,.5);
 const mid=base.clone().lerp(tip,.56), last=base.clone().lerp(tip,.82);g.add(cylinderBetween(base,mid,.023,.013,wood),cylinderBetween(mid,last,.013,.008,wood),cylinderBetween(last,tip,.008,.003,wood),cylinderBetween(base,base.clone().lerp(tip,.19),.034,.031,grip));for(const t of [.2,.56,.82]){const a=base.clone().lerp(tip,t),b=base.clone().lerp(tip,t+.018);g.add(cylinderBetween(a,b,.015,.015,ferrule))}return g}
function setClip(name,once=false){if(!body)return;const a=coon.actions[name]||coon.actions.idle;if(!a||coon.current===a&&!once)return;a.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;if(coon.current&&coon.current!==a)a.crossFadeFrom(coon.current,.25,false);a.play();coon.current=a;coon.clip=name}
function companionClip(name,once=false){if(friend==='here')setClip(name,once)}
function setFriend(){friend=$('friend').value;if(body){body.root.visible=body.coat.visible=friend!=='away';coon.asleep=friend==='asleep';setClip(friend==='asleep'?'sleep_curl':state==='overview'?'idle':'pole');}if(coonRod)coonRod.visible=friend==='here'&&state!=='overview';if(coonBob)coonBob.visible=coonLine.visible=friend==='here'&&state!=='overview';$('companion').textContent=friend==='away'?'LaBcoon is away. A spare pole is waiting.':friend==='asleep'?'LaBcoon is asleep. Let him rest.':'A quiet moment by the pond with LaBcoon.';$('rock').querySelector('span:nth-child(2)').firstChild.nodeValue=friend==='here'?'Fish with him':'Use the spare pole'}
function announce(s){$('live').textContent=s}
function clearTimers(){clearTimeout(timer);clearTimeout(nibbleTimer);timer=nibbleTimer=null;scheduled=null;remaining=0;generation++}
function schedule(ms,fn){clearTimeout(timer);const gen=generation;scheduled=fn;remaining=ms;phaseStart=performance.now();timer=setTimeout(()=>{if(gen===generation&&!paused){scheduled=null;remaining=0;fn()}},ms)}
function phase(next,title,hint,primary,label){state=next;elapsed=0;phaseStart=performance.now();$('dock').hidden=next==='overview';$('rock').hidden=next!=='overview';$('message').textContent=title;$('hint').textContent=hint;$('roundLabel').textContent=label||'WASHING ROCK';$('primary').textContent=primary;$('primary').setAttribute('aria-disabled',String(['casting','waiting','reel','miss'].includes(next)));$('primary').classList.toggle('is-pull',next==='bite');$('catchNote').hidden=true;$('bobcue').hidden=!['waiting','bite'].includes(next)||!W;$('bobcue').classList.toggle('bite',next==='bite');$('bobcue').querySelector('b').textContent=next==='bite'?'PULL!':'Your float';if(bob)bob.visible=['casting','waiting','bite','reel'].includes(next);if(line)line.visible=bob.visible;if(rod)rod.visible=next!=='overview';if(ring)ring.visible=['waiting','bite'].includes(next);if(catchGroup)catchGroup.visible=next==='caught';setFriend();announce(title+'. '+hint);}
function focusPrimary(){requestAnimationFrame(()=>$('primary').focus({preventScroll:true}))}
function ready(){clearTimers();phase('ready','Make a cast.','Hold and release, or tap once.','Hold to cast','01 · THE CAST');companionClip('pole');focusPrimary();}
function beginCast(){if(state!=='ready'||paused)return;clearTimers();activeRound++;held=false;phase('casting','There it goes.','Watch your float land in the pond.','Casting…','01 · THE CAST');companionClip('look_back',true);if(body&&friend==='here')setTimeout(()=>{if(state==='waiting')companionClip('pole')},1250);schedule(times.cast,wait);}
function splash(){if(W&&!reduce){const p=screen(targetPoint);LabWorld.drop(p.x,p.y,.045,.16)}}
function wait(){splash();phase('waiting','Wait for the dip.','Little ripples are only nibbles.','Waiting…','02 · THE BITE');companionClip('pole');const gen=generation;nibbleTimer=setTimeout(()=>{if(gen!==generation||state!=='waiting'||paused)return;announce('A small ripple. Wait for the real bite.');ring?.scale.setScalar(.85);companionClip('listen',true)},times.nibble);schedule(times.wait+(test?0:(activeRound%3)*1050),bite)}
function bite(){phase('bite','A bite!', $('timing').value==='relaxed'?'Pull when you’re ready.':'Tap Pull before the float comes back up.','Pull!','02 · THE BITE');companionClip('fish',true);if($('timing').value!=='relaxed')schedule(times.bite,miss);}
function pull(){if(state!=='bite'||paused)return;clearTimers();phase('reel','Bring it in.','The line reels in by itself.','Reeling…','03 · THE CATCH');companionClip('look_back',true);schedule(times.reel,caught)}
function miss(){splash();clearTimers();phase('miss','It got away.','Nothing lost. Try another cast.','One more…','02 · THE BITE');companionClip('sniff',true);schedule(times.miss,ready)}
function caught(){clearTimers();currentCatch=catches[catchIndex++%catches.length];if(W)showCatch(currentCatch.key);phase('caught',currentCatch.name,currentCatch.question,currentCatch.action,'03 · THE CATCH');$('catchNote').textContent=currentCatch.detail;$('catchNote').hidden=false;companionClip('look_back',true);announce(currentCatch.name+'. '+currentCatch.question+' '+currentCatch.detail);focusPrimary()}
function done(){clearTimers();downAt=null;held=false;paused=false;phase('overview','At the washing rock.','','','');companionClip('idle');$('rock').focus({preventScroll:true})}
function activate(){if(state==='ready')beginCast();else if(state==='bite')pull();else if(state==='caught')ready()}
$('rock').addEventListener('click',ready);$('cancel').addEventListener('click',done);
$('primary').addEventListener('pointerdown',e=>{if(state!=='ready')return;downAt=performance.now();held=true;try{$('primary').setPointerCapture(e.pointerId)}catch{};$('primary').textContent='Release to cast'});
$('primary').addEventListener('pointerup',e=>{if(state!=='ready'||downAt===null)return;downAt=null;held=false;beginCast()});
$('primary').addEventListener('pointercancel',()=>{downAt=null;held=false;if(state==='ready')$('primary').textContent='Hold to cast'});
$('primary').addEventListener('click',e=>{if(state==='ready'&&e.detail===0)activate();else if(state==='bite'||state==='caught')activate()});
$('settings').addEventListener('click',()=>{const open=$('options').hidden;$('options').hidden=!open;$('settings').setAttribute('aria-expanded',String(open));if(open)$('light').focus()});
$('closeOptions').addEventListener('click',()=>{$('options').hidden=true;$('settings').setAttribute('aria-expanded','false');$('settings').focus()});
$('friend').addEventListener('change',setFriend);$('thumb').addEventListener('change',()=>document.body.classList.toggle('left',$('thumb').value==='left'));
$('timing').addEventListener('change',()=>{if(state==='bite'){clearTimers();if($('timing').value==='normal')schedule(times.bite,miss);$('hint').textContent=$('timing').value==='normal'?'Tap Pull before the float comes back up.':'Pull when you’re ready.'}});
$('light').addEventListener('change',()=>{day=$('light').value;applySky()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('options').hidden){$('closeOptions').click();return}if(state!=='overview')done()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){paused=true;pausedAt=performance.now();if(scheduled){remaining=Math.max(0,remaining-(pausedAt-phaseStart));clearTimeout(timer)}clearTimeout(nibbleTimer)}else{paused=false;if(scheduled){const resume=scheduled;schedule(remaining,resume)}}});
let drag=null;$('world').addEventListener('pointerdown',e=>{if(state!=='overview'&&state!=='ready'&&state!=='caught')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:freeYaw};$('world').setPointerCapture(e.pointerId)});$('world').addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;freeYaw=THREE.MathUtils.clamp(drag.angle+(e.clientX-drag.x)*.0017,-.28,.28)});$('world').addEventListener('pointerup',()=>drag=null);$('world').addEventListener('pointercancel',()=>drag=null);
function showCatch(key){for(const child of [...catchGroup.children]){child.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});catchGroup.remove(child)}
 const obj=new THREE.Group(), add=(geo,mat,pos,scale)=>{const m=mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);obj.add(m);return m};
 if(key==='fish'){let f=add(new THREE.SphereGeometry(.11,22,12),material(0x9ba55d,.4,.2),[0,.03,0],[1.65,.56,.42]);let tail=add(new THREE.ConeGeometry(.075,.12,3),material(0x6c7948),[-.19,.03,0]);tail.rotation.z=Math.PI/2;add(new THREE.SphereGeometry(.016,12,8),material(0x111914),[.12,.05,.034]);add(new THREE.SphereGeometry(.016,12,8),material(0x111914),[.12,.05,-.034])}
 if(key==='bell'){let brass=material(0x9c763d,.38,.7);add(new THREE.CylinderGeometry(.035,.095,.11,22,3,true),brass,[0,.06,0]);add(new THREE.TorusGeometry(.095,.008,7,20),material(0xc39b50,.37,.65),[0,.005,0]).rotation.x=Math.PI/2;add(new THREE.TorusGeometry(.021,.007,7,16),material(0xae8741,.4,.7),[0,.13,0]);add(new THREE.SphereGeometry(.013,10,8),material(0x826632,.4,.65),[0,.012,0])}
 if(key==='canister'){add(new THREE.CylinderGeometry(.041,.041,.13,24),material(0x364940,.6),[0,.07,0]);add(new THREE.CylinderGeometry(.045,.045,.026,24),material(0x9a6d3e,.88),[0,.148,0]);add(new THREE.CylinderGeometry(.042,.042,.045,24),material(0xd9cbb0,.9),[0,.08,0])}
 if(key==='marble'){add(new THREE.SphereGeometry(.074,28,18),material(0x3978a0,.15,.22),[0,.075,0]);const pts=[];for(let i=0;i<48;i++){let t=i/47*5.5;pts.push(v(Math.sin(t)*.065*(1-i/58),.075+Math.cos(t)*.065*(1-i/58),.028))}add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),32,.009,6),material(0xf2b95d,.4),[0,0,0])}
 catchGroup.add(obj);catchGroup.position.copy(shorePoint.clone().lerp(targetPoint,.08));catchGroup.position.y=Math.max(W.ground(catchGroup.position.x,catchGroup.position.z),Y)+.20;catchGroup.visible=true;
}
function applySky(){if(!W)return;LabWorld.setSun(day==='night'?-19:42,day==='night'?10:36);LabWorld.setWind(day==='night'?2:4,5,270,200);LabWorld.setCloud(.25);let night=day==='night';ambient.color.set(night?0x9fb8e8:0xffeac6);ambient.intensity=night?1.0:1.65;sun.color.set(night?0xbbd6ff:0xffe6b4);sun.intensity=night?1.35:2.2;sun.position.copy(anchor).add(v(4,7,-3));sun.target.position.copy(anchor)}
function screen(obj){const p=obj.clone().project(W.camera);return {x:(p.x+1)*innerWidth*.5,y:(1-p.y)*innerHeight*.5,show:p.z<1}}
function placeOverlay(el,p,offset=0){const s=screen(p);const pad=el.id==="bobcue"?37:110;el.style.left=Math.max(pad,Math.min(innerWidth-pad,s.x))+'px';el.style.top=Math.max(130,Math.min(innerHeight-135,s.y+offset))+'px'}
function update(dt,camera){if(!W)return;time+=Math.min(dt,.05);if(!paused)elapsed+=Math.min(dt,.05);const t=elapsed, cam=baseCamera.clone().sub(cameraFocus).applyAxisAngle(v(0,1,0),freeYaw).add(cameraFocus);camera.position.copy(cam);camera.lookAt(cameraFocus);camera.updateMatrixWorld(true);
 if(body){if(!paused)coon.mixer.update(reduce?Math.min(dt,.012):dt);body.update(reduce?.012:dt,{hemi:ambient,sun,night:day==='night'?1:0,facing:.45});}
 if(!bob)return;const p=targetPoint.clone(), f=reduce?0:Math.sin(time*2.2)*.007;p.y=Y+.047+f;
 if(state==='casting'){let u=Math.min(1,(performance.now()-phaseStart)/times.cast);p.lerpVectors(rodTip,targetPoint,u);p.y=THREE.MathUtils.lerp(rodTip.y,Y+.047,u)+(reduce?0:Math.sin(Math.PI*u)*.52)}
 if(state==='bite')p.y=Y+.008+(reduce?0:Math.sin(time*8)*.031);
 if(state==='reel'){const u=Math.min(1,(performance.now()-phaseStart)/times.reel);p.lerpVectors(targetPoint,shorePoint,u);p.y=Y+.052+Math.sin(u*Math.PI)*.12}
 bob.position.copy(p);setLine(line,rodTip,p,.055);ring.position.set(targetPoint.x,Y+.014,targetPoint.z);const scale=state==='bite'?(reduce?1.35:1.15+.18*Math.sin(time*8)):.8;ring.scale.setScalar(scale);ringMat.opacity=state==='bite'?.95:.38;
 if(coonBob?.visible){coonBob.position.copy(targetPoint).addScaledVector(right,-.65);coonBob.position.y=Y+.04+(reduce?0:Math.sin(time*2)*.009);const paw=coon.bone?.getWorldPosition(v(0,0,0));if(paw&&paw.distanceTo(body.root.position)<.8){coonRod.position.copy(paw)}else coonRod.position.copy(coonRod.userData.rest);setLine(coonLine,coonRod.position.clone().add(coonRod.userData.tip),coonBob.position,.06)}
 if(catchGroup.visible&&!reduce)catchGroup.rotation.y=time*.4;
 placeOverlay($('rock'),rockPoint,-12);if(!$('bobcue').hidden)placeOverlay($('bobcue'),bob.position,-12)
}
async function boot(){try{
 await import('/pond/fishing-world.js?v=1');W=LabWorld.explore(update);
 const [x,z]=PLACES.washing_rock.at,[sx,sz]=PLACES.washing_rock.stand;
 anchor=v(sx,W.ground(sx,sz),sz);forward=v(W.pond.center.x-sx,0,W.pond.center.y-sz).normalize();right=v(forward.z,0,-forward.x);
 rockPoint=v(x,Math.max(W.ground(x,z),Y)+.23,z);shorePoint=anchor.clone().addScaledVector(forward,.65).addScaledVector(right,.43);shorePoint.y=Y+.04;
 targetPoint=anchor.clone().addScaledVector(forward,3.0).addScaledVector(right,.38);targetPoint.y=Y+.045;
 W.camera.fov=innerWidth<650?74:54;W.camera.updateProjectionMatrix();
 const phone=innerWidth<650, camBack=phone?2.45:1.65;
 baseCamera=anchor.clone().addScaledVector(forward,-camBack).addScaledVector(right,phone?1.25:2.1);baseCamera.y=W.ground(baseCamera.x,baseCamera.z)+(phone?1.35:1.16);
 cameraFocus=anchor.clone().addScaledVector(forward,1.36).addScaledVector(right,phone?-.30:-.14);cameraFocus.y=.28;
 W.scene.add(buildPlaces({THREE,ground:W.ground,encode}).group);
 ambient=new THREE.HemisphereLight(0xffecd1,0x5d513e,1.4);sun=new THREE.DirectionalLight(0xffe6b4,2.2);W.scene.add(ambient,sun,sun.target);
 const pm=new THREE.PMREMGenerator(W.renderer),env=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose();
 body=await loadBody({coon,W,env,coarse:matchMedia('(pointer:coarse)').matches,displayEncode:encode,camera:W.camera});W.scene.add(body.root);
 const cp=anchor.clone().addScaledVector(right,-.54).addScaledVector(forward,.10);cp.y=W.ground(cp.x,cp.z);body.root.position.copy(cp);body.root.rotation.y=Math.atan2(forward.x,forward.z)+1.12;
 const rb=anchor.clone().addScaledVector(right,.56).addScaledVector(forward,-.48).add(v(0,.08,0));rodTip=rb.clone().addScaledVector(forward,1.56);rodTip.y=.55;rod=makeRod(rb,rodTip);W.scene.add(rod);
 const crb=cp.clone().addScaledVector(forward,.10).addScaledVector(right,.10).add(v(0,.16,0)),ct=crb.clone().addScaledVector(forward,1.10);ct.y=.55;coonRod=makeRod(v(0,0,0),ct.clone().sub(crb));coonRod.position.copy(crb);coonRod.userData.tip=ct.clone().sub(crb);coonRod.userData.rest=crb.clone();W.scene.add(coonRod);
 line=makeLine();bob=makeBob();ring=mesh(new THREE.RingGeometry(.14,.155,40).rotateX(-Math.PI/2),ringMat);coonBob=makeBob();coonBob.scale.setScalar(.75);coonLine=makeLine();catchGroup=new THREE.Group();W.scene.add(bob,line,ring,coonBob,coonLine,catchGroup);applySky();modelReady=true;phase('overview','','','','');setFriend();
 $('loading').hidden=true;$('rock').disabled=false;window.FishPreview={get bone(){return coon.bone?.getWorldPosition(v(0,0,0)).toArray()},get framing(){const a=screen(body.root.position.clone().add(v(0,.27,0))),b=screen(targetPoint);return {coon:a,bob:b}},get state(){return state},get modelReady(){return modelReady},get lit(){return day},get friend(){return friend},get catchKey(){return currentCatch?.key},get round(){return activeRound},get bob(){return bob.position.toArray()},get target(){return targetPoint.toArray()},get terrain(){return W.ground(targetPoint.x,targetPoint.z)},get camera(){return W.camera.position.toArray()},get clip(){return coon.clip},get network(){return 'offline authored replay'}};document.body.dataset.ready='3d';
 }catch(err){console.error('Fishing 3D:',err);fallback=true;$('loading').hidden=true;$('fallback').hidden=false;$('rock').disabled=false;$('rock').style.left='50%';$('rock').style.top='56%';document.body.dataset.ready='fallback';window.FishPreview={get state(){return state},get round(){return activeRound},get catchKey(){return currentCatch?.key},get modelReady(){return false}};}}
boot();
