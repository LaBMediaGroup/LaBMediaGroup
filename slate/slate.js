// Slate: a clapperboard with a take log. Everything is kept in this browser; nothing is sent anywhere.
(()=>{
'use strict';
const $=id=>document.getElementById(id),KEY='lab-slate-v1',root=document.documentElement;
const START={prod:'Night Bus to Marlow',dir:'R. Vale',dp:'J. Okoro',roll:'A001',fps:'24',ie:'INT',dn:'NIGHT',mos:false,beep:true,scene:'12',shot:'A',take:1,takes:[]};
const MARKS=['circle','good','ng'],WORD={circle:'Circle',good:'Good',ng:'No good'};
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(!v||typeof v!=='object')return{...START,takes:[]};
  const s={...START};for(const k of Object.keys(START))if(typeof v[k]===typeof START[k])s[k]=v[k];
  s.takes=(Array.isArray(v.takes)?v.takes:[]).filter(t=>t&&t.id&&t.take>0);return s}catch(_){return{...START,takes:[]}}};
let s=read(),canSave=true,last=null,shown=null,shownTimer=0,lastClap=-9e9,openId=null,setupNote='';
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(s));canSave=true}catch(_){canSave=false}};
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const code=(sc,sh)=>/\d$/.test(sc)?sc+sh:sc+'-'+sh;
const mine=()=>s.takes.filter(t=>t.scene===s.scene&&t.shot===s.shot);
const nextTake=()=>mine().reduce((n,t)=>Math.max(n,t.take),0)+1;

/* ---- the board ---- */
const put=(id,v)=>{$(id).textContent=v||'–'};
const big=(id,v)=>{$(id).textContent=v;$(id).dataset.n=Math.min(6,String(v).length)};
function paintBoard(){
  const n=shown?shown.take:s.take;
  put('b-prod',s.prod);put('b-roll',s.roll);put('b-dir',s.dir);put('b-dp',s.dp);
  put('b-date',new Date().toLocaleDateString(undefined,{month:'short',day:'numeric'}));
  big('b-scene',s.scene);big('b-shot',s.shot);big('b-take',n);
  $('b-ie').textContent=s.ie;$('b-dn').textContent=s.dn;$('b-fps').textContent=s.fps+' fps';$('b-snd').textContent=s.mos?'MOS':'Sync';
  $('clap').setAttribute('aria-label',`Clap scene ${s.scene}, shot ${s.shot}, take ${s.take}`);
  for(const k of['scene','shot','take'])if(document.activeElement!==$(k))$(k).value=s[k];
}
function paintSaid(){
  const t=last&&s.takes.includes(last)?last:null;
  $('said').textContent=setupNote||(t?`${code(t.scene,t.shot)} take ${t.take} logged at ${t.tc.slice(0,8)}`:`Tap the slate to clap take ${s.take}`);
  $('undo').hidden=!t;$('undo').setAttribute('aria-label',t?`Undo take ${t.take}`:'Undo');
  $('marks').querySelectorAll('button').forEach(b=>{b.disabled=!t;b.setAttribute('aria-pressed',!!t&&t.mark===b.dataset.mark)});
}
const pad=n=>String(n).padStart(2,'0');
const tcAt=d=>`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}:${pad(Math.floor(d.getMilliseconds()/1000*Number(s.fps)))}`;
let holdTc='';
const tick=()=>{if(!document.hidden)$('b-tc').textContent=holdTc||tcAt(new Date());requestAnimationFrame(tick)};

/* ---- the clap: sticks, crack, tone and flash all land on the same moment ---- */
let ac=null,clapping=false;
const audio=()=>{const AC=window.AudioContext||window.webkitAudioContext;return ac=ac||(AC?new AC():null)};
setTimeout(()=>{try{audio()}catch(_){}},400); // waking the audio is slow, so do it before the first clap needs it
function sound(delay){
  if(s.mos)return;
  try{
    if(!audio())return;
    if(ac.state!=='running')ac.resume();
    const t=ac.currentTime+delay,n=Math.floor(ac.sampleRate*.07),buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(ac.sampleRate*.011));
    const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();src.buffer=buf;f.type='bandpass';f.frequency.value=1500;f.Q.value=1.6;g.gain.value=1.6;
    src.connect(f);f.connect(g);g.connect(ac.destination);src.start(t);
    if(s.beep){const o=ac.createOscillator(),b=ac.createGain();o.frequency.value=1000;b.gain.setValueAtTime(.5,t);b.gain.setValueAtTime(.5,t+.07);b.gain.linearRampToValueAtTime(0,t+.085);o.connect(b);b.connect(ac.destination);o.start(t);o.stop(t+.09)}
  }catch(e){console.warn('slate: no sound',e)}
}
function clap(){
  if(clapping||performance.now()-lastClap<1100)return; // a second tap on the same clap
  clapping=true;setupNote='';
  const wait=calm()?0:110,stick=$('stick');
  sound(wait/1000); // first: if it holds the page up, the sticks and flash wait with it
  if(wait)stick.animate([{transform:'rotate(var(--open))',easing:'cubic-bezier(.6,0,1,.7)'},{transform:'rotate(0deg)',offset:.14},{transform:'rotate(0deg)',offset:.62,easing:'cubic-bezier(.3,.7,.3,1)'},{transform:'rotate(var(--open))'}],{duration:786});
  setTimeout(()=>{
    const d=new Date();clapping=false;lastClap=performance.now();
    $('flash').animate([{opacity:.9},{opacity:0}],{duration:260,easing:'ease-out'});
    last={id:d.getTime().toString(36)+Math.random().toString(36).slice(2,6),scene:s.scene,shot:s.shot,take:s.take,roll:s.roll,tc:tcAt(d),at:d.toISOString(),fps:s.fps,mos:s.mos,mark:'',note:''};
    s.takes.push(last);shown=last;holdTc=last.tc;s.take+=1;store();
    clearTimeout(shownTimer);shownTimer=setTimeout(()=>{shown=null;holdTc='';paintBoard()},2200); // the clapped take stays readable for the camera
    paint();
  },wait);
}
const settle=()=>{clearTimeout(shownTimer);shown=null;holdTc=''};
function undo(){
  if(!last)return;const n=last.take;
  s.takes=s.takes.filter(t=>t!==last);settle();s.take=n;last=null;setupNote=`Take ${n} undone`;store();paint();$('clap').focus({preventScroll:true});
}

/* ---- scene, shot, take ---- */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ'; // slates skip I and O: they read as 1 and 0
function stepShot(v,by){
  if(/^\d+$/.test(v))return String(Math.max(1,+v+by));
  let n=0;for(const c of v.toUpperCase()){const i=LET.indexOf(c);if(i<0)return by>0?'A':v;n=n*24+i+1}
  n=Math.max(1,n+by);let o='';while(n>0){n-=1;o=LET[n%24]+o;n=Math.floor(n/24)}return o.slice(0,4);
}
function stepScene(v,by){const m=/^(\D*)(\d+)(.*)$/.exec(v);return m?`${m[1]}${Math.max(1,+m[2]+by)}`.slice(0,6):v}
function setup(k,v){
  settle();last=null;setupNote='';
  if(k==='take')s.take=Math.min(999,Math.max(1,parseInt(v,10)||1));
  else{v=String(v).trim().toUpperCase()||START[k];if(v!==s[k]){s[k]=v;if(k==='scene')s.shot='A';s.take=nextTake()}}
  store();paintBoard();paintSaid();
}
document.querySelector('.steps').addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(!b)return;const[k,by]=b.dataset.step.split(',');setup(k,k==='take'?s.take+ +by:(k==='shot'?stepShot:stepScene)(s[k],+by))});
for(const k of['scene','shot','take']){$(k).addEventListener('focus',e=>e.target.select());$(k).addEventListener('change',e=>{setup(k,e.target.value);e.target.value=s[k]});$(k).addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()})}
for(const k of['prod','dir','dp','roll','fps','ie','dn']){$(k).value=s[k];$(k).addEventListener('input',e=>{s[k]=e.target.value;store();paintBoard()})}
for(const k of['mos','beep']){$(k).checked=s[k];$(k).addEventListener('change',e=>{s[k]=e.target.checked;store();paintBoard()})}

/* ---- the take log ---- */
const el=(tag,o={},...kids)=>{const n=Object.assign(document.createElement(tag),o);n.append(...kids);return n};
function paintLog(){
  const box=$('log');box.textContent='';
  for(const t of s.takes.slice().reverse()){
    const b=el('b',{textContent:`${code(t.scene,t.shot)}  T${t.take}`}),info=el('span'),tag=el('em');
    const li=el('li'),d=el('details',{open:t.id===openId});
    const line=()=>{info.textContent=[t.note,t.tc.slice(0,8),t.roll,t.mos?'MOS':''].filter(Boolean).join(' · ');tag.textContent=WORD[t.mark]||'';li.dataset.r=t.mark};
    const marks=el('div',{className:'marks'});marks.setAttribute('role','group');marks.setAttribute('aria-label',`Mark ${b.textContent}`);
    for(const m of MARKS){const x=el('button',{type:'button',textContent:WORD[m]});x.dataset.mark=m;x.setAttribute('aria-pressed',t.mark===m);x.addEventListener('click',()=>{t.mark=t.mark===m?'':m;store();line();marks.querySelectorAll('button').forEach(y=>y.setAttribute('aria-pressed',y.dataset.mark===t.mark));paintSaid()});marks.append(x)}
    const note=el('input',{value:t.note,maxLength:200,placeholder:'Note: focus, sound, anything'});note.setAttribute('aria-label',`Note for ${b.textContent}`);note.addEventListener('input',()=>{t.note=note.value;store();line()});
    const del=el('button',{type:'button',className:'btn line',textContent:'Delete take'});
    del.addEventListener('click',()=>{if(!del.dataset.sure){del.dataset.sure=1;del.textContent='Tap again to delete';return}s.takes=s.takes.filter(x=>x!==t);if(last===t){last=null;settle()}if(t.scene===s.scene&&t.shot===s.shot)s.take=nextTake();store();paint();$('h-log').setAttribute('tabindex','-1');$('h-log').focus()});
    line();d.append(el('summary',{},b,info,tag),el('div',{className:'more'},marks,note,del));
    d.addEventListener('toggle',()=>{if(d.open)openId=t.id;else if(openId===t.id)openId=null});
    li.append(d);box.append(li);
  }
  const n=s.takes.length;$('empty').hidden=n>0;$('log-acts').hidden=!n;$('count').textContent=n?`${n} logged`:'';
  $('clear').textContent='Clear takes';delete $('clear').dataset.sure;
  $('save-note').textContent=canSave?'':'This browser isn’t keeping the list. Save the sheet before you close the page.';
}
const paint=()=>{paintBoard();paintSaid();paintLog()};
$('marks').addEventListener('click',e=>{const b=e.target.closest('[data-mark]');if(!b||!last)return;last.mark=last.mark===b.dataset.mark?'':b.dataset.mark;store();paintSaid();paintLog()});
$('undo').addEventListener('click',undo);$('clap').addEventListener('click',clap);
$('clear').addEventListener('click',e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent=`Tap again to clear ${s.takes.length}`;return}s.takes=[];last=null;settle();s.take=1;store();paint()});
const cell=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`};
const csv=()=>[['Production','Scene','Shot','Take','Mark','Note','Roll','Clock','Date','Frame rate','Sound'],...s.takes.map(t=>[s.prod,t.scene,t.shot,t.take,WORD[t.mark]||'',t.note,t.roll,t.tc,new Date(t.at).toLocaleDateString(),t.fps,t.mos?'MOS':'Sync'])].map(r=>r.map(cell).join(',')).join('\r\n');
$('save').addEventListener('click',async()=>{
  const name=`${(s.prod||'takes').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'takes'}-takes.csv`,file=new File(['\ufeff'+csv()],name,{type:'text/csv'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
  const a=el('a',{href:URL.createObjectURL(file),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
  $('save-note').textContent=`Saved ${name}`;
});

/* ---- full screen, and keeping the screen awake there ---- */
let lock=null;
const awake=async on=>{try{if(on&&!lock&&navigator.wakeLock&&!document.hidden){const l=await navigator.wakeLock.request('screen');if(!root.classList.contains('on-set')){l.release();return}lock=l;l.addEventListener('release',()=>{lock=null})}else if(!on&&lock){lock.release();lock=null}}catch(_){}};
function onSet(on,fromBrowser){
  if(on===root.classList.contains('on-set'))return;
  root.classList.toggle('on-set',on);$('leave-set').hidden=!on;document.querySelector('meta[name=theme-color]').content=on?'#12140f':'#e9e4d8';
  awake(on);
  if(on){history.pushState({slate:1},'');root.requestFullscreen?.().catch(()=>{});$('clap').focus({preventScroll:true})}
  else{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});if(fromBrowser!=='pop'&&history.state?.slate)history.back();$('go-set').focus({preventScroll:true})}
}
$('go-set').addEventListener('click',()=>onSet(true));$('leave-set').addEventListener('click',()=>onSet(false));
addEventListener('popstate',()=>onSet(false,'pop'));
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)onSet(false)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){paintBoard();awake(root.classList.contains('on-set'))}});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,select,summary'))return;
  if(e.key==='Escape')onSet(false);
  else if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();if(!e.repeat)clap()}
  else if(e.key.toLowerCase()==='u'&&!$('undo').hidden)undo();
});
if(history.state?.slate)history.replaceState(null,'');
paint();tick();
})();
