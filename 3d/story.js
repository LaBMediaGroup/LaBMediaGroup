(() => {
'use strict';
const $=s=>document.querySelector(s),mq=matchMedia('(prefers-reduced-motion:reduce)'),reduce=()=>mq.matches,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},progress=el=>{const r=el.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-innerHeight))},near=el=>{const r=el.getBoundingClientRect();return r.bottom>-160&&r.top<innerHeight+160};
const anchor=$('#top'),screen=$('#anchor-screen'),host=$('#model-host'),button=$('#track-toggle'),mesh=$('#mesh-toggle'),caption=$('#camera-caption');
let frame=null,ready=false,wanted=false,manual=false,meshOn=false,lastP=-1,lastPost=0,unloadTimer=0,loadTimer=0,failed=false,portalRect=[.24,.18,.24,.18];
function send(type,extra={}){if(frame?.contentWindow)frame.contentWindow.postMessage({type,...extra},location.origin)}
function updateMode(){
 button.setAttribute('aria-pressed',String(wanted));button.textContent=failed?'Retry live 3D':wanted&&!ready?'Loading live camera…':wanted?'Return to render':'Explore live 3D';
 mesh.disabled=!ready;mesh.setAttribute('aria-pressed',String(meshOn));mesh.textContent=meshOn?'Solid view':'Mesh view';
 caption.textContent=ready?(meshOn?'Live Blender mesh · Scroll camera':'Live Blender geometry · Scroll camera'):'Original Blender render';
}
function discard(){clearTimeout(loadTimer);clearTimeout(unloadTimer);unloadTimer=0;if(frame){frame.remove();frame=null}ready=false;meshOn=false;host.classList.remove('ready');lastP=-1;updateMode()}
function start(){
 if(frame||!wanted||failed)return;
 frame=document.createElement('iframe');frame.title='Actual Ballcap anchor set camera track';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');frame.src='/newsroom/?track=1&force3d=1&v=story1';host.replaceChildren(frame);updateMode();
 loadTimer=setTimeout(()=>{failed=true;wanted=false;discard();updateMode()},20000);
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow)return;
 if(e.data?.type==='lab3d-ready'){clearTimeout(loadTimer);ready=true;host.classList.add('ready');failed=false;updateMode();send('lab3d-progress',{progress:clamp(progress(anchor)/.82)});lastP=-1;requestTick()}
 if(e.data?.type==='lab3d-portal'&&Array.isArray(e.data.rect)&&e.data.rect.length===4&&e.data.rect.every(v=>Number.isFinite(v)&&v>=0&&v<=1)){portalRect=e.data.rect;requestTick()}
 if(e.data?.type==='lab3d-fallback'){failed=true;wanted=false;discard();updateMode()}
});
button.onclick=()=>{manual=true;if(wanted&&!failed){wanted=false;discard()}else{failed=false;wanted=true;start()}updateMode();requestTick()};
mesh.onclick=()=>{if(ready){meshOn=!meshOn;send('lab3d-mesh',{on:meshOn});updateMode()}};
const reel=$('#anchor-film');let reelReady=false,reelSeek=0;
reel.addEventListener('loadeddata',()=>{reelReady=true;screen.classList.add('reel-ready');requestTick()});
reel.addEventListener('error',()=>{reelReady=false;screen.classList.remove('reel-ready')});
reel.addEventListener('seeked',requestTick);
const garage=$('#garage'),visual=$('#garage-visual'),video=visual.querySelector('video'),poster=visual.querySelector('img'),play=$('#garage-play');
const shots={floor:{video:'/a/3d/lm3-garage-floor-push.mp4',poster:'/a/3d/lm3-garage-floor-push.webp',alt:'Original Blender low camera dolly through the garage'},focus:{video:'/a/3d/lm3-garage-rackfocus-clean.mp4',poster:'/a/3d/lm3-garage-rackfocus-clean.webp',alt:'Original rendered rack focus in the garage'}};
let shot='focus',loaded=false,playMode=false,lastSeek=0;
function loadGarage(){if(!video.getAttribute('src')){video.src=shots[shot].video;video.load()}}
function resetGarage(){video.pause();playMode=false;loaded=false;visual.classList.remove('ready');video.removeAttribute('src');video.poster=shots[shot].poster;poster.src=shots[shot].poster;video.setAttribute('aria-label',shots[shot].alt);if(near(garage)&&!reduce())loadGarage();play.innerHTML='Play shot <span aria-hidden="true">▶</span>'}
document.querySelectorAll('[data-shot]').forEach(b=>b.onclick=()=>{shot=b.dataset.shot;document.querySelectorAll('[data-shot]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));resetGarage();requestTick()});
video.addEventListener('loadeddata',()=>{loaded=true;visual.classList.add('ready');requestTick()});video.addEventListener('seeked',()=>{lastSeek=0;requestTick()});
video.addEventListener('error',()=>{loaded=false;visual.classList.remove('ready');play.textContent='Retry shot';playMode=false});
video.addEventListener('ended',()=>{playMode=false;play.innerHTML='Replay shot <span aria-hidden="true">▶</span>'});
play.onclick=async()=>{if(playMode){video.pause();playMode=false;play.innerHTML='Play shot <span aria-hidden="true">▶</span>';requestTick();return}loadGarage();playMode=true;try{if(video.readyState&&video.currentTime>=video.duration-.15)video.currentTime=0;await video.play();visual.classList.add('ready');play.innerHTML='Pause shot <span aria-hidden="true">Ⅱ</span>'}catch(e){playMode=false;play.textContent='Retry shot'}};
const clips=[...document.querySelectorAll('.motion-clip')],active=new Set();
function doLoad(v){if(!v.getAttribute('src')){v.src=v.dataset.src;v.load()}}
async function runClip(v,manual=false){if(v.ended)v.currentTime=0;for(const other of clips)if(other!==v&&!other.paused)other.pause();doLoad(v);try{await v.play();active.add(v);if(manual)v.dataset.watched='1'}catch(e){v.parentElement.querySelector('.clip-control').textContent='Play camera move'}}
for(const v of clips){const b=v.parentElement.querySelector('.clip-control');b.onclick=()=>v.paused?runClip(v,true):v.pause();v.addEventListener('play',()=>b.innerHTML='Pause shot <span aria-hidden="true">Ⅱ</span>');v.addEventListener('pause',()=>{active.delete(v);b.innerHTML=v.ended?'Replay shot <span aria-hidden="true">▶</span>':'Play shot <span aria-hidden="true">▶</span>'});v.addEventListener('ended',()=>{active.delete(v);v.dataset.watched='1';b.innerHTML='Replay shot <span aria-hidden="true">▶</span>'});v.addEventListener('error',()=>{active.delete(v);b.textContent='Retry shot'})}
if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>{for(const e of es){const v=e.target;if(e.isIntersecting&&e.intersectionRatio>=.63&&!reduce()&&!navigator.connection?.saveData&&!v.dataset.watched){v.dataset.watched='1';runClip(v)}else if(!e.isIntersecting||e.intersectionRatio<.35){v.pause()}}},{threshold:[0,.35,.63]});clips.forEach(v=>io.observe(v))}
const slider=$('#light-slider'),compare=$('#compare-stage');let sliderManual=false;
function setCut(v){slider.value=String(Math.round(v));slider.setAttribute('aria-valuetext',Math.round(v)+' percent daylight');compare.style.setProperty('--cut',v+'%')}
slider.addEventListener('input',()=>{sliderManual=true;setCut(Number(slider.value))});
const chapters=[...document.querySelectorAll('.shot-index a')].map(a=>[a,document.getElementById(a.dataset.chapter)]),cabin=$('.cabin-entrance');
let tick=0;
function timecode(seconds){const n=Math.round(Math.max(0,seconds)*24),s=Math.floor(n/24),f=n%24;return '00:'+String(s).padStart(2,'0')+':'+String(f).padStart(2,'0')}
function requestTick(){if(!tick)tick=requestAnimationFrame(onFrame)}
function onFrame(now){tick=0;
 const rp=reduce(),p=progress(anchor),ar=anchor.getBoundingClientRect(),g=progress(garage),gr=garage.getBoundingClientRect();
 if(!rp){
   screen.style.setProperty('--hero-opacity',String(1-smooth((p-.06)/.28)));screen.style.setProperty('--hero-y',(-32*smooth(p/.32))+'px');screen.style.setProperty('--poster-scale',String(1+.1*smooth(p)));
   const cut=smooth((p-.72)/.27);screen.classList.toggle('cut-active',cut>0);screen.style.setProperty('--cut',String(cut));const rect=ready?portalRect:[0,1,0,0];screen.querySelector('.control-cut').style.clipPath='inset('+rect.map(v=>(v*(1-cut)*100).toFixed(3)+'%').join(' ')+')';$('#anchor-progress').style.width=(p*100)+'%';$('#camera-time').textContent=timecode(p*8);
   $('#track-description').textContent=p>.72?(ready?'Through the monitor · control room':'Cut to control room'):p>.15?(ready?'Live camera follows your scroll':'Original camera move'):'Scroll to move through the set.';
   if(!wanted&&near(anchor)&&!navigator.connection?.saveData){if(!reel.getAttribute('src')){reel.src=reel.dataset.src;reel.load()}if(reelReady&&Number.isFinite(reel.duration)&&!reel.seeking&&now-reelSeek>42){const target=clamp(p/.72)*Math.max(.01,reel.duration-.045);if(Math.abs(reel.currentTime-target)>.035){reelSeek=now;reel.currentTime=target}}}
   if(wanted&&near(anchor)&&p<.9){clearTimeout(unloadTimer);unloadTimer=0;start();if(ready&&Math.abs(p-lastP)>.002&&now-lastPost>20){lastP=p;lastPost=now;send('lab3d-progress',{progress:clamp(p/.82)})}}
   if(frame&&ar.bottom<-160&&!unloadTimer)unloadTimer=setTimeout(()=>{unloadTimer=0;if(anchor.getBoundingClientRect().bottom<-160)discard()},400);
   $('#garage-progress').style.width=(g*100)+'%';$('.garage-screen').style.setProperty('--garage-title-opacity',String(1-.85*smooth((g-.1)/.65)));$('#garage-time').textContent=timecode(g*(video.duration||3));
   if(near(garage)&&!navigator.connection?.saveData)loadGarage();
   if(loaded&&!playMode&&Number.isFinite(video.duration)&&near(garage)&&now-lastSeek>55){const target=g*Math.max(.01,video.duration-.035);if(Math.abs(video.currentTime-target)>.045){lastSeek=now;try{if(!video.seeking)video.currentTime=target}catch(e){}}}
   const cr=cabin.getBoundingClientRect();cabin.style.setProperty('--cabin-scale',String(1+.045*clamp((innerHeight-cr.top)/(innerHeight+cr.height))));
   if(!sliderManual){const r=compare.getBoundingClientRect();setCut(100-100*smooth(clamp((innerHeight-r.top-100)/(innerHeight*.78))))}
 }else if(wanted&&!manual){wanted=false;discard()}
 if(playMode&&(gr.bottom<0||gr.top>innerHeight)){video.pause();playMode=false;play.innerHTML='Play shot <span aria-hidden="true">▶</span>'}
 let current=chapters[0][0];for(const [a,el] of chapters)if(el.getBoundingClientRect().top<=innerHeight*.42)current=a;chapters.forEach(([a])=>{if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
window.addEventListener('scroll',requestTick,{passive:true});window.addEventListener('resize',requestTick,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){video.pause();playMode=false;for(const v of clips)v.pause()}else requestTick()});
window.addEventListener('pagehide',()=>{discard();video.pause();clips.forEach(v=>v.pause())});window.addEventListener('pageshow',requestTick);
mq.addEventListener?.('change',()=>{if(reduce()&&!manual){wanted=false;discard()}requestTick()});updateMode();requestTick();
})();
