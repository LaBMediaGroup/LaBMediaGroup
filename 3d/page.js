// Garage scrub, small clips and the day/night slider. The 3D room lives in room.js.
(()=>{'use strict';
const $=s=>document.querySelector(s),reduce=matchMedia('(prefers-reduced-motion:reduce)'),clamp=x=>Math.max(0,Math.min(1,x));
const sec=$('#garage'),film=$('#garage-film'),bar=$('#garage-bar'),btn=$('#garage-play');
let want=0,cur=0,raf=0,solo=false;
const arm=v=>{if(!v.getAttribute('src')&&v.dataset.src){v.preload='auto';v.src=v.dataset.src;v.load()}};
const progress=()=>{const r=sec.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-innerHeight))};
function paint(p){bar.style.transform=`scaleX(${p})`;sec.style.setProperty('--words',solo?0:clamp(1-(p-.04)/.12))}
function tick(){raf=0;if(solo||reduce.matches)return;const d=film.duration;if(!d){return}
 cur+=(want-cur)*.2;if(Math.abs(want-cur)<.0006)cur=want;
 if(film.readyState>=1&&!film.seeking&&Math.abs(film.currentTime-cur*(d-.05))>.012)film.currentTime=cur*(d-.05);
 paint(cur);if(cur!==want||film.seeking)raf=requestAnimationFrame(tick)}
const kick=()=>{if(!raf)raf=requestAnimationFrame(tick)};
addEventListener('scroll',()=>{const p=progress();if(solo&&Math.abs(p-want)>.02){stop()}want=p;kick()},{passive:true});
film.addEventListener('loadedmetadata',()=>{want=progress();kick()});film.addEventListener('seeked',kick);
function stop(){solo=false;film.pause();btn.textContent='Play the shot';cur=film.duration?film.currentTime/film.duration:0;kick()}
btn.onclick=()=>{arm(film);if(solo){stop();return}solo=true;btn.textContent='Stop';if(film.ended||film.currentTime>film.duration-.3)film.currentTime=0;paint(0);film.play().catch(stop)};
film.addEventListener('timeupdate',()=>{if(solo)paint(film.currentTime/film.duration)});film.addEventListener('ended',()=>{if(solo){solo=false;btn.textContent='Play it again';paint(1)}});
new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)&&!reduce.matches){arm(film);o.disconnect()}},{rootMargin:'120% 0px'}).observe(sec);
// small clips play once and rest on their last frame
for(const b of document.querySelectorAll('.play')){const box=b.parentElement,v=box.querySelector('video');const go=()=>{arm(v);if(v.ended)v.currentTime=0;v.playbackRate=.6;v.play().then(()=>box.classList.add('playing')).catch(()=>{})};
 b.onclick=()=>v.paused?go():v.pause();v.addEventListener('pause',()=>box.classList.remove('playing'));if(matchMedia('(hover:hover)').matches&&!reduce.matches)b.addEventListener('pointerenter',()=>{if(v.paused&&!v.currentTime||v.ended)go()})}
const hint=()=>$('#garage-hint').textContent=reduce.matches?'One take. Play the shot.':'One take. Your scroll moves the camera.';hint();reduce.addEventListener('change',hint);
const sun=$('#sun');sun.oninput=()=>$('#compare').style.setProperty('--sun',sun.value+'%');
// props: 48 rendered pictures per turn. No model file is on the site.
{const box=$('#spin'),cv=$('#spin-view'),pic=$('#spin-pic'),g=cv.getContext('2d'),N=48,copy=$('#spin-copy'),picks=[...document.querySelectorAll('#spin-pick button')],sets={},
 P={deck90:['the Deck90','A LaB cassette recorder, with a tape in it.'],can:['the trash can','A shop can on its dolly, down to the bag tabs.'],jerry:['the jerry can','Twenty liters of pressed steel.']};
 const wide=innerWidth*Math.min(2,devicePixelRatio)>900,size=wide?'l':'s',order=[0];for(const k of[24,12,6,3,1])for(let i=0;i<N;i+=k)if(!order.includes(i))order.push(i);
 let name='deck90',at=0,near=false,drag=null,run=0,hinted=false;
 const url=(n,i,z=size)=>`/a/3d/spin/${n}/${z}-${String(i).padStart(2,'0')}.webp`,mod=i=>(i%N+N)%N;
 function draw(){const s=sets[name]?.f;if(!s)return;const i=mod(Math.round(at));let k=null;for(let d=0;d<=N/2&&!k;d++)k=s[mod(i+d)]||s[mod(i-d)];if(!k)return;
  if(cv.width!==k.naturalWidth){cv.width=k.naturalWidth;cv.height=k.naturalHeight}g.clearRect(0,0,cv.width,cv.height);g.drawImage(k,0,0);box.classList.add('on');const a=Math.round(mod(at)*360/N)%360;box.setAttribute('aria-valuenow',a);box.setAttribute('aria-valuetext',a+' degrees')}
 function load(n){if(sets[n])return;const s=sets[n]={f:[],n:0};let q=0;const next=()=>{if(q>=N)return;const i=order[q++],m=new Image();m.decoding='async';m.onload=()=>m.decode().catch(()=>{}).then(()=>{s.f[i]=m;s.n++;if(n===name){draw();if(s.n===N)hint()}next()});m.onerror=next;m.src=url(n,i)};for(let k=0;k<6;k++)next()}
 function glide(v){cancelAnimationFrame(run);const f=()=>{at+=v;v*=.94;draw();if(Math.abs(v)>.02)run=requestAnimationFrame(f)};run=requestAnimationFrame(f)}
 function hint(){if(hinted||!near||drag||reduce.matches)return;hinted=true;glide(.3)}
 box.addEventListener('pointerdown',e=>{if(e.button)return;cancelAnimationFrame(run);hinted=true;load(name);box.setPointerCapture(e.pointerId);drag={x:e.clientX,a:at,v:0,l:e.clientX,t:e.timeStamp}});
 box.addEventListener('pointermove',e=>{if(!drag)return;const w=box.clientWidth;at=drag.a-(e.clientX-drag.x)/w*N*.9;const dt=Math.max(8,e.timeStamp-drag.t);drag.v=-(e.clientX-drag.l)/w*N*.9*16/dt;drag.l=e.clientX;drag.t=e.timeStamp;draw()});
 const up=e=>{if(!drag)return;const v=e.timeStamp-drag.t<70?Math.max(-2,Math.min(2,drag.v)):0;drag=null;if(!reduce.matches&&Math.abs(v)>.1)glide(v)};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
 box.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageUp:6,PageDown:-6}[e.key];if(d===undefined&&e.key!=='Home')return;e.preventDefault();cancelAnimationFrame(run);hinted=true;load(name);at=d===undefined?0:Math.round(at)+d;draw()});
 for(const b of picks)b.onclick=()=>{cancelAnimationFrame(run);name=b.dataset.prop;at=0;for(const x of picks)x.setAttribute('aria-pressed',x===b);copy.textContent=P[name][1]+' Drag to turn it.';box.setAttribute('aria-label','Turn '+P[name][0]);box.classList.remove('on');pic.removeAttribute('srcset');pic.src=url(name,0);pic.alt=P[name][1];load(name);draw()};
 new IntersectionObserver(e=>{near=e[0].isIntersecting;if(near&&!reduce.matches&&!navigator.connection?.saveData){load(name);if(sets[name].n===N)hint()}},{rootMargin:'0px 0px -30% 0px'}).observe(box)}
const old={'#ballcap-copy':'#top'};if(old[location.hash])location.replace(old[location.hash]);
})();
