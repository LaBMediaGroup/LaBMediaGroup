/* The way in: the scroll stops at the open door. The whole barn front is the button, and a tap carries you through it. */
window.door=(()=>{
const END=506,IN=519,a=document.querySelector('#door'),b=a.querySelector('b'),st=document.querySelector('#stage'),step=document.querySelector('#step'),shop=document.querySelector('.shop');
/* where the front and the doorway sit in the picture, as parts of it: left, top, width, height; button middle and width */
const AT={p:{r:.5,box:[0,.27,1,.49],btn:[.5,.462,.5]},d:{r:16/9,box:[.2,.16,.6,.76],btn:[.495,.42,.27]}};
let top=0,t=0,left=false,to=null;
const cl=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const place=k=>{const W=st.offsetWidth,H=st.offsetHeight,m=AT[k],w=Math.max(W,H*m.r),h=w/m.r,x=(W-w)/2,y=(H-h)/2,L=Math.max(0,x+m.box[0]*w),T=y+m.box[1]*h,R=Math.min(W,x+(m.box[0]+m.box[2])*w);
  a.style.cssText+=`;left:${L}px;top:${T}px;width:${R-L}px;height:${m.box[3]*h}px`;top=y+m.btn[1]*h-b.offsetHeight/2;b.style.cssText=`left:${x+m.btn[0]*w-L}px;top:${y+m.btn[1]*h-T}px;min-width:${Math.min(480,m.btn[2]*w)}px`};
/* past the last picture the scene slides up with the page, so the door never gets covered */
const show=(f,past)=>{const v=t?0:cl(500,505,f),y=past>0?-past:0;a.style.opacity=v;a.style.pointerEvents=v>.5?'auto':'none';a.classList.toggle('here',v>.9);for(const e of [st,step])e.style.transform=y?`translateY(${y}px)`:'';/* on short screens the button stops under the menu */a.style.transform=y?`translateY(${Math.max(y,Math.min(0,72-top))}px)`:'';return y};
const enter=()=>{if(!t){t=performance.now();left=false;document.body.classList.add('entering')}};
const frame=now=>{if(!t)return null;const u=Math.min(1,(now-t)/1200);if(u===1&&!left){left=true;location.href=a.href}return END+(IN-END)*(u*u*(3-2*u))};
a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;e.preventDefault();enter()});
a.addEventListener('focus',()=>{if(!a.classList.contains('here')&&a.matches(':focus-visible'))to?.()});
/* coming back from the Workshop: you are standing at the door again */
addEventListener('pageshow',e=>{if(e.persisted){t=0;left=false;document.body.classList.remove('entering');dispatchEvent(new Event('scroll'))}});
return{END,place,show,enter,frame,onfocus:f=>to=f}})();
