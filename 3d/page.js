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
const old={'#ballcap-copy':'#top'};if(old[location.hash])location.replace(old[location.hash]);
})();
