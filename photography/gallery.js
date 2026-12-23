'use strict';
{
const gallery=document.querySelector('.gallery'),figures=[...gallery.querySelectorAll('.photograph')],dialog=document.querySelector('#viewer'),image=dialog.querySelector('#viewer-image'),caption=dialog.querySelector('#viewer-caption'),number=dialog.querySelector('#viewer-count'),prev=dialog.querySelector('.previous'),next=dialog.querySelector('.next'),closeButton=dialog.querySelector('.close');
// Justified contact-sheet rows: retain every photo's original aspect, with no crops or layout gaps. Last row stays at its natural scale.
if(figures.length){
const ratio=f=>Number(f.dataset.width)/Number(f.dataset.height);let frame=0;
function arrange(){frame=0;const w=gallery.clientWidth;if(w<568){figures.forEach(f=>f.style.width='100%');return}const gap=parseFloat(getComputedStyle(gallery).columnGap)||16,target=Math.max(190,Math.min(450,w*.25));let row=[],sum=0;function finish(last=false){if(!row.length)return;const full=(w-gap*(row.length-1))/sum,h=last?Math.min(row.length>1?target*1.25:target,full):Math.min(full,Math.max(target*1.5,520));let used=0;row.forEach((f,i)=>{const n=i===row.length-1&&!last&&h===full?w-gap*(row.length-1)-used:Math.floor(ratio(f)*h);f.style.width=`${Math.max(1,n)}px`;used+=Math.max(1,n)});row=[];sum=0}for(const f of figures){const r=ratio(f);if(row.length&&((sum+r)*target+gap*row.length>w)){const before=Math.abs(sum*target+gap*(row.length-1)-w),after=Math.abs((sum+r)*target+gap*row.length-w);if(before<after)finish();}row.push(f);sum+=r;if(sum*target+gap*(row.length-1)>=w)finish()}finish(true)}
const schedule=()=>{if(!frame)frame=requestAnimationFrame(arrange)};if('ResizeObserver'in window)new ResizeObserver(schedule).observe(gallery);else window.addEventListener('resize',schedule);schedule();
let active=0,opener=null;
function show(i){active=Math.max(0,Math.min(figures.length-1,i));const f=figures[active],a=f.querySelector('a'),im=f.querySelector('img');image.src=a.href;image.alt=im.alt;caption.textContent=f.querySelector('.caption').textContent;number.textContent=`${active+1} / ${figures.length}`;prev.disabled=active===0;next.disabled=active===figures.length-1;}
figures.forEach((f,i)=>f.querySelector('a').addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!dialog.showModal)return;e.preventDefault();opener=e.currentTarget;show(i);dialog.showModal();closeButton.focus()}));
prev.addEventListener('click',()=>show(active-1));next.addEventListener('click',()=>show(active+1));closeButton.addEventListener('click',()=>dialog.close());dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();show(active-1)}if(e.key==='ArrowRight'){e.preventDefault();show(active+1)}});dialog.addEventListener('close',()=>{image.removeAttribute('src');opener?.focus({preventScroll:true})});

}
}
