// Small clips, props and the day/night slider. The 3D room lives in room.js.
(()=>{'use strict';
const $=s=>document.querySelector(s),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const arm=v=>{if(!v.getAttribute('src')&&v.dataset.src){v.preload='auto';v.src=v.dataset.src;v.load()}};
// small clips play once and rest on their last frame
for(const b of document.querySelectorAll('.play')){const box=b.parentElement,v=box.querySelector('video');const go=()=>{arm(v);if(v.ended)v.currentTime=0;v.playbackRate=.6;v.play().then(()=>box.classList.add('playing')).catch(()=>{})};
 let hov=0;b.onclick=()=>{if(performance.now()-hov<700)return;v.paused?go():v.pause()};v.addEventListener('pause',()=>box.classList.remove('playing'));if(matchMedia('(hover:hover)').matches&&!reduce.matches)b.addEventListener('pointerenter',()=>{if(v.paused&&!v.currentTime||v.ended){hov=performance.now();go()}})}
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
