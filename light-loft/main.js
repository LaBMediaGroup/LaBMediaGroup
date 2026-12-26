import {Engine,solar,localMin,PLACE,PLACES,SPOT} from './engine.js?v=20261223b';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,body=document.body;
const NAMES={window:'Window',soft:'Softbox',spot:'Spot',board:'Bounce',lamps:'Room lamps',cam:'Camera',subject:'Subject'};
const today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:PLACE.tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(q=>[q.type,q.value]));return p.year+'-'+p.month+'-'+p.day},YR=today().slice(0,4);
const DATES=[['Mar 20',YR+'-03-20'],['Jun 21',YR+'-06-21'],['Oct 18',YR+'-10-18'],['Dec 21',YR+'-12-21']];
const base=()=>({date:YR+'-10-18',place:'shelby',outside:'auto',min:1052,sky:'clear',view:'fall',subject:'portrait',turn:-25,window:{on:true,facing:PLACE.faces},soft:{on:false,x:-1.45,z:1.15,h:1.95,p:.7,k:5600,size:1},spot:{on:false,x:.75,z:-1.25,h:2.1,p:.55,k:3600,beam:24},board:{on:false,x:.45,z:.35,h:1.5,side:'white'},lamps:{on:false},cam:{x:-.62,z:1.75,h:1.5,lens:85,f:2.8,ev:0,wb:5600,tall:false}});
// each setup only names what it changes; everything else goes back to rest
const LOOKS={
 'Golden hour':{min:1052,turn:-34,board:{on:true,x:.42,z:-.42,h:1.4},cam:{x:-.78,z:1.72,ev:.45,wb:5000}},
 'Window light':{min:780,sky:'overcast',turn:-42,board:{on:true,x:.35,z:.3},cam:{x:-.35,z:1.8,f:2}},
 'Soft interview':{min:1290,turn:-12,soft:{on:true,x:-1.5,z:1.0,h:1.95,p:.72},spot:{on:true,x:.8,z:-1.3,h:2.15,p:.42,k:4200},lamps:{on:true},cam:{x:-.2,z:1.85,f:2.8,wb:4800}},
 'Half and half':{min:1290,turn:0,window:{on:false},soft:{on:true,x:-1.75,z:-.05,h:1.6,p:.75,size:.8},board:{on:true,x:.25,z:-.05,side:'black'},cam:{x:-.5,z:1.85,f:4}},
 'Rim':{min:1290,turn:-30,window:{on:false},soft:{on:true,x:-1.8,z:-.85,h:1.9,p:.66,k:6800},spot:{on:true,x:.65,z:-1.1,h:2.05,p:.6,k:3000},cam:{x:-.75,z:1.8,f:2.8,ev:.5}},
 'Blue hour':{date:YR+'-12-21',view:'snow',min:1052,turn:-35,lamps:{on:true},soft:{on:true,x:-1.0,z:1.35,h:2.05,p:.13,k:3000},cam:{x:-.2,z:1.9,f:2,wb:4300}}
};
function apply(a,b){for(const k in b)b[k]&&typeof b[k]==='object'?apply(a[k],b[k]):a[k]=b[k]}
const S=base();apply(S,LOOKS['Golden hour']);let sel=null,E,raf=0,tween=null,playing=0,shots=[],mode='room',lastStudio='board',lastCamera='cam';
const copy=o=>JSON.parse(JSON.stringify(o));
const phone=()=>innerWidth<=900||(innerHeight<=480&&innerWidth<=1000&&innerWidth>innerHeight);

/* ---------- share links ---------- */
const enc=s=>btoa(JSON.stringify([s.date.slice(5),s.min|0,s.sky[0],s.subject[0],s.turn|0,+s.window.on,+s.lamps.on,...['soft','spot','board'].map(k=>[+s[k].on,...['x','z','h','p','k','size','beam'].map(q=>s[k][q]===undefined?0:+(+s[k][q]).toFixed(2))]),s.board.side[0],...['x','z','h','lens','f','ev','wb'].map(q=>+(+s.cam[q]).toFixed(2)), +s.cam.tall,s.date,s.place,s.outside,s.window.facing])).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
function dec(h){try{const a=JSON.parse(atob(h.replace(/-/g,'+').replace(/_/g,'/'))),s=base(),n=(v,lo,hi,d)=>Number.isFinite(+v)?clamp(+v,lo,hi):d;if(/^\d\d-\d\d$/.test(a[0]))s.date=YR+'-'+a[0];s.min=n(a[1],0,1439,s.min);s.sky=a[2]==='o'?'overcast':'clear';s.subject={p:'portrait',m:'marble'}[a[3]]||'portrait';if(a[3]==='P')s.subject='product';s.turn=n(a[4],-180,180,0);s.window.on=!!a[5];s.lamps.on=!!a[6];
  ['soft','spot','board'].forEach((k,i)=>{const q=a[7+i],o=s[k];o.on=!!q[0];o.x=n(q[1],-2.9,3.2,o.x);o.z=n(q[2],-2.7,2.7,o.z);o.h=n(q[3],.9,2.6,o.h);if(k!=='board'){o.p=n(q[4],0,1,o.p);o.k=n(q[5],2500,8000,o.k)}if(k==='soft')o.size=n(q[6],.5,1.4,1);if(k==='spot')o.beam=n(q[7],10,45,24)});
  s.board.side=a[10]==='b'?'black':'white';[['x',-2.9,3.2],['z',-2.7,2.7],['h',.5,2.4],['lens',24,135],['f',1.4,16],['ev',-3,3],['wb',2800,8000]].forEach(([k,l,h],i)=>s.cam[k]=n(a[11+i],l,h,s.cam[k]));s.cam.tall=!!a[18];if(validDate(a[19]))s.date=a[19];s.place=a[20]==='detroit'?'detroit':'shelby';s.outside=['fall','snow'].includes(a[21])?a[21]:'auto';s.window.facing=Number.isInteger(a[22])&&a[22]>=0&&a[22]<360?a[22]:PLACE.faces;s.view=outsideView(s);return s}catch{return null}}
const snow=d=>/-(12|01|02)-/.test(d)?'snow':'fall';
const outsideView=s=>s.outside==='snow'?'snow':s.outside==='fall'?'fall':snow(s.date);
function validDate(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<'2000-01-01'||v>'2099-12-31')return false;const t=new Date(v+'T12:00:00Z');return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===v}
const phases=[
 {key:'blue-dawn',name:'Dawn blue',start:'civilDawn',end:'sunrise'},
 {key:'golden-morning',name:'Morning golden',start:'sunrise',end:'morningGoldenEnd'},
 {key:'golden-evening',name:'Evening golden',start:'eveningGoldenStart',end:'sunset'},
 {key:'blue-dusk',name:'Dusk blue',start:'sunset',end:'civilDusk'}
];
const solarFmt=new Intl.DateTimeFormat('en-US',{timeZone:PLACE.tz,hour:'numeric',minute:'2-digit'});
let dayKey='',computedDay=null;
function realDay(){
 const key=S.date+'|'+S.place,loc=PLACES[S.place]||PLACES.shelby;
 if(dayKey!==key){dayKey=key;computedDay=LaBSun.getDay(S.date,loc.lat,loc.lon)}
 return computedDay;
}
function phaseRange(d,p){return d&&d[p.start]&&d[p.end]?solarFmt.format(d[p.start])+' – '+solarFmt.format(d[p.end]):'Unavailable'}
function phaseMid(d,p){return d&&d[p.start]&&d[p.end]?Math.round(localMin(new Date((d[p.start].getTime()+d[p.end].getTime())/2))):null}
function paintDayPlan(){
 const d=realDay(),loc=PLACES[S.place]||PLACES.shelby;
 $('#plan-date').value=S.date;$('#plan-time').value=exactTime(S.min);$('#plan-location').value=S.place;$('#plan-outside').value=S.outside;
 $('#plan-rises').textContent=d?loc.name+' · Sunrise '+solarFmt.format(d.sunrise)+' · Sunset '+solarFmt.format(d.sunset):'Sunrise and sunset unavailable for this date.';
 $('#plan-windows').innerHTML=phases.map((p,i)=>`<button type="button" data-phase="${i}" ${d&&d[p.start]&&d[p.end]?'':'disabled'}><span>${p.name}</span><strong>${phaseRange(d,p).replace(/\s([AP]M)(?=.*\1)/,'<i> $1</i>')}</strong><small>${d&&d[p.start]&&d[p.end]?Math.round((d[p.end]-d[p.start])/60000)+' min<i> · jump to midpoint</i>':'Unavailable'}</small></button>`).join('');
}
const exactTime=m=>{m=Math.round(m)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const direction=a=>['N','NE','E','SE','S','SW','W','NW'][Math.round(a/45)%8];
const labelFacing=a=>a+'° '+direction(a);
function setFacing(a){if(!Number.isInteger(a)||a<0||a>359)return;halt();stop();S.window.facing=a;sky();go()}
$('#face-main').onclick=e=>{const b=e.target.closest('[data-face]');if(b)setFacing(+b.dataset.face)};
$('#face-detail').onclick=()=>{readCompass();$('#face-dialog').showModal()};
$('#face-close').onclick=$('#face-done').onclick=()=>$('#face-dialog').close();
$('#face-azimuth').oninput=e=>setFacing(+e.target.value);
$('#face-default').onclick=()=>setFacing(PLACE.faces);
$('#day-now').onclick=()=>{halt();stop();const now=new Date();S.date=today();S.min=Math.floor(localMin(now));S.view=outsideView(S);evening();sky();go()};
// Now after dark, with nothing lit: put the room lamps on, as you would. Now in daylight turns them back off. A blackout or a lamp you set yourself is left alone.
let eveningLamps=null;function evening(){const dark=solar(S.date,S.min,S.place,S.window.facing).el<-6;if(eveningLamps==='yours'||savedLights||!S.window.on)return;if(dark&&!S.soft.on&&!S.spot.on&&!S.lamps.on){S.lamps.on=true;eveningLamps='on'}else if(!dark&&eveningLamps==='on'){S.lamps.on=false;eveningLamps=null}chips();card()}
$('#day-plan').onclick=()=>{paintDayPlan();$('#day-planner').showModal()};
$('#day-plan-close').onclick=()=>$('#day-planner').close();
$('#plan-date').onchange=e=>{if(!validDate(e.target.value)){e.target.value=S.date;return}halt();stop();S.date=e.target.value;S.view=outsideView(S);sky();go();paintDayPlan()};
$('#plan-time').onchange=e=>{if(!/^\d{2}:\d{2}$/.test(e.target.value)){e.target.value=exactTime(S.min);return}halt();stop();const [h,m]=e.target.value.split(':').map(Number);S.min=h*60+m;go()};
$('#plan-location').onchange=e=>{if(!PLACES[e.target.value])return;halt();stop();S.place=e.target.value;sky();go();paintDayPlan()};
$('#plan-outside').onchange=e=>{if(!['auto','fall','snow'].includes(e.target.value))return;halt();stop();S.outside=e.target.value;S.view=outsideView(S);sky();go();paintDayPlan()};
$('#plan-windows').onclick=e=>{const b=e.target.closest('[data-phase]');if(!b||b.disabled)return;const p=phases[+b.dataset.phase],m=p&&phaseMid(realDay(),p);if(!Number.isFinite(m))return;halt();stop();S.min=m;sky();go();$('#day-planner').close()};
const toolSlug={golden:'golden-hour',room:'room-light',loft:'light-loft'};
const fromURL=()=>({golden:'golden','golden-hour':'golden',room:'room','room-light':'room',loft:'loft','light-loft':'loft'})[new URLSearchParams(location.search).get('mode')]||'loft';
let tool=fromURL(),lastLoftTab='sun',introReturn=null;
const link=s=>location.origin+location.pathname+'?mode='+toolSlug[tool]+'#'+enc(s)+(s.subject==='product'?'.P':'');
const introCopy={
 golden:{n:'01',title:'Golden Hour',summary:'See how real daylight moves through the loft, then plan a shoot around it.',steps:[['Slide the sun','Drag the time bar from dawn to dusk. Watch the shadows move across the same room.'],['Plan the window','Choose a date, Michigan location and window bearing to see the real sun path and light windows.'],['Explore the light','Change clear or overcast conditions or close the blinds. Use a view button to inspect the light.']],guide:'/sun.html?legacy=1'},
 room:{n:'02',title:'Room Light',summary:'Build a lighting setup with actual fixtures in the same three-dimensional loft.',steps:[['Choose a fixture','Tap Softbox, Spot or Bounce to turn it on and select its controls.'],['Place the light','Switch to Above for a floor plan view; drag the fixture or its yellow label. Arrow keys also move it.'],['Shape your scene','Expand Controls to adjust power, height, color and beam. Switch to Room or Shot to see the result.']],guide:'/room-light.html?legacy=1'},
 loft:{n:'03',title:'Light Loft',summary:'The full lighting workshop: sunlight, studio fixtures and a camera, together in one room.',steps:[['Work across tools','Choose Daylight, Studio, Camera or Setups in Controls. All three lighting tools share this exact scene.'],['Frame your shot','Room, Above and Shot views let you move lights, position the camera and choose a lens.'],['Take a picture','Use the shutter to save an image or copy a link to re-open your lighting setup.']],guide:'/light-loft/credits.html'}
};
function storageGet(k){try{return sessionStorage.getItem(k)}catch{return null}}
function storageSet(k,v){try{sessionStorage.setItem(k,v)}catch{}}
function showIntro(force=false){
 const k='loft-intro-v1:'+tool,d=$('#mode-intro'),c=introCopy[tool];
 if(!force&&(storageGet('loft-intro-v1:skip')||storageGet(k)))return;
 if(!E?.S||d.open||document.querySelector('dialog[open]'))return;
 introReturn=document.activeElement instanceof HTMLElement&&document.activeElement!==body?document.activeElement:$('#mode-help');
 $('#intro-kicker').textContent=c.n+' / LIGHTING LAB';
 $('#intro-title').textContent=c.title;
 $('#intro-summary').textContent=c.summary;
 $('#intro-steps').innerHTML=c.steps.map(([n,txt],i)=>'<li><span>'+String(i+1).padStart(2,'0')+'</span><div><strong>'+n+'</strong><p>'+txt+'</p></div></li>').join('');
 $('#intro-legacy').href=c.guide;$('#intro-legacy').textContent=tool==='loft'?'Scene credits ↗':'Original field guide ↗';
 $('#intro-skip').checked=!!storageGet('loft-intro-v1:skip');
 d.showModal();storageSet(k,'1');
}
$('#intro-close').onclick=$('#intro-done').onclick=()=>$('#mode-intro').close();
$('#intro-skip').onchange=e=>{if(e.target.checked)storageSet('loft-intro-v1:skip','1');else try{sessionStorage.removeItem('loft-intro-v1:skip')}catch{}};
$('#mode-intro').addEventListener('close',()=>{introReturn?.focus({preventScroll:true});introReturn=null});
$('#mode-intro').onclick=e=>{if(e.target!==$('#mode-intro'))return;const b=e.currentTarget.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.currentTarget.close()};
$('#mode-help').onclick=()=>showIntro(true);
function syncDock(){
 const desk=!phone()&&body.dataset.tab==='sun',gold=desk;
 const clock=$('#tray .clock'),time=$('#time'),say=$('#say'),strip=$('.window-strip'),toggle=$('#controls-toggle'),head=$('#tray .drawer-head');
 if(desk){if(time.parentNode!==$('#dock-readout'))$('#dock-readout').append(time,say);if(strip.parentNode!==$('#dock-window'))$('#dock-window').append(strip)}
 else{if(time.parentNode!==clock)clock.prepend(time,say);if(strip.parentNode!==$('.day-stack'))$('.day-stack').prepend(strip)}
 if(gold){if(toggle.parentNode!==$('#dock-more'))$('#dock-more').append(toggle)}else if(toggle.parentNode!==head)head.insertBefore(toggle,$('#drawer-more'));
 body.dataset.dock=desk?'daylight':'normal';
}
function setControls(expanded){
 const keepFocus=document.activeElement===$('#controls-toggle');
 body.dataset.controls=expanded?'expanded':'collapsed';
 $('#controls-toggle').setAttribute('aria-expanded',String(expanded));
 $('#controls-text').textContent=expanded?'Less':'More';
 if(E?.S){syncDock();sky();layout();over()}
 if(keepFocus){$('#controls-toggle').focus({preventScroll:true});requestAnimationFrame(()=>$('#controls-toggle').focus({preventScroll:true}))}
}
$('#controls-toggle').onclick=()=>setControls(body.dataset.controls!=='expanded');
$('#drawer-more').onclick=()=>{const tray=$('#tray'),tiles=$('#day-tiles'),header=tray.querySelector('.drawer-head');tray.scrollTop=Math.max(0,tiles.getBoundingClientRect().top-tray.getBoundingClientRect().top+tray.scrollTop-header.offsetHeight-8);tiles.querySelector('button')?.focus({preventScroll:true})};
function setTool(t,{initial=false,prompt=true}={}){
 if(!introCopy[t]||!E?.S)return;
 if(t===tool&&!initial)return;
 if(tool==='loft'&&!initial)lastLoftTab=body.dataset.tab;
 tool=t;body.dataset.tool=t;
 $$('.tool-modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.toolSelect===t)));
 $('#mode-label').textContent=introCopy[t].title;
 document.title=introCopy[t].title+' · LaB Media';
 const url=new URL(location.href);url.searchParams.set('mode',toolSlug[t]);history.replaceState(history.state,'',url);
 tab(t==='golden'?'sun':t==='room'?'lights':lastLoftTab);
 $('#hint').textContent=t==='golden'?'Slide the sun. Drag to inspect the daylight.':t==='room'?'Choose a light; use Above to move it.':'Drag to look around. Choose Daylight or Studio below.';
 if(!initial)hush();
 go();if(prompt)showIntro();
}
$$('.tool-modes button').forEach(b=>b.onclick=()=>setTool(b.dataset.toolSelect));

/* ---------- words ---------- */
const hhmm=m=>{m=Math.round(m)%1440;const h=m/60|0;return `${h%12||12}:${String(m%60).padStart(2,'0')} ${h<12?'AM':'PM'}`};
function say(){const e=E.sol.el;if(!S.window.on)return'The blind is down';if(e<-12)return'Night';if(e<-6)return'Last blue in the sky';if(e<-.8)return'Blue hour';if(S.sky==='overcast')return'Even and soft, no hard shadows';if(E.sunIn&&E.lit)return e<9?'Low gold sun on your subject':'Direct sun on your subject';if(E.sunIn)return e<9?'Low gold sun enters window':'Direct sun enters window';return phone()?'Soft light, the sun is behind the wall':'Diffuse light · sun behind window'}

/* ---------- card ---------- */
const F={p:['Power',0,1,.01,v=>Math.round(v*100)+'%'],k:['Temperature',2700,7500,50,v=>v+' K'],h:['Height',.95,2.55,.01,v=>v.toFixed(1)+' m'],size:['Size',.5,1.35,.01,v=>Math.round(v*83)+' cm'],beam:['Beam',10,42,.5,v=>Math.round(v*2)+'°'],lens:['Lens',24,135,1,v=>v+' mm'],f:['Blur',0,1,.01,null],ev:['Brightness',-2.5,2.5,.1,v=>(v>0?'+':'')+(+v).toFixed(1)],wb:['White balance',2800,7500,50,v=>v+' K'],turn:['Turn',-180,180,1,v=>Math.round(v)+'°']};
const fT=f=>1-Math.log2(f/1.4)/Math.log2(16/1.4),Tf=t=>1.4*Math.pow(16/1.4,1-t);
const row=(o,k)=>{const [n,a,b,s,f]=F[k],v=k==='f'?fT(o.f):o[k],t=k==='f'?'f/'+(o.f<10?(+o.f).toFixed(1):Math.round(o.f)):f(v);return`<label class="row"><span>${n}<output>${t}</output></span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${v}" class="${/^(k|wb)$/.test(k)?'kel':''}" style="--v:${(v-a)/(b-a)*100}%"></label>`};
const seg=(k,v,l)=>`<div class="seg" role="group">${l.map(([a,b])=>`<button data-s="${k}" data-v="${a}" aria-pressed="${String(v)===String(a)}">${b}</button>`).join('')}</div>`;
function card(){const c=$('#card'),t=body.dataset.tab;let k=t==='shot'?(sel==='subject'?'subject':'cam'):t==='lights'?(lightKeys.includes(sel)?sel:lastStudio):null;if(!k){c.innerHTML='';delete c.dataset.k;return}const o=k==='subject'?S:S[k];
  const sw='on'in o&&k!=='subject'?`<button class="sw" role="switch" aria-checked="${o.on}" aria-label="${NAMES[k]} on or off"></button>`:'';let r='';
  if(k==='soft')r=['p','k','h','size'].map(q=>row(o,q)).join('');if(k==='spot')r=['p','k','h','beam'].map(q=>row(o,q)).join('');if(k==='board')r=row(o,'h');if(k==='cam')r=['lens','f','ev','wb'].map(q=>row(o,q)).join('');if(k==='subject')r=row(S,'turn');
  let x='';if(k==='board')x=seg('side',o.side,[['white','White, fills'],['black','Black, deepens']]);if(k==='cam')x='<div class="pair">'+seg('tall',o.tall,[[false,'Wide'],[true,'Tall']])+seg('fc',E.fc,[[0,'Picture'],[1,'Exposure']])+'</div>';if(k==='subject')x+=seg('subject',S.subject,[['portrait','Portrait'],['marble','Marble'],['product','Product']]);
  c.innerHTML=`<h2>${NAMES[k]}${sw}</h2><div class="loft-measure" id="light-measure"></div><div class="rows">${r}</div>${x}`;c.dataset.k=k;lightReadout()}
let savedLights=null;
const lightKeys=['window','soft','spot','board','lamps'];
function lightReadout(){
  const out=$('#light-measure'),k=$('#card').dataset.k;
  if(!out||!E?.tgt)return;
  let label='';
  if(k==='lamps')label='Room practicals · fixed 2750 K';
  if(k==='window')label='Blinds '+(S.window.on?'open':'closed')+' · '+(PLACES[S.place]||PLACES.shelby).name+' daylight';
  if(['soft','spot','board','cam'].includes(k)){
    const q=S[k];let distance=0;
    if(q.on===false)label='Light off · switch on to measure';
    else{
      const emitter=k==='soft'?E.softP:k==='spot'?E.spotP:k==='board'?E.boardP:null;
      distance=emitter?emitter.distanceTo(E.tgt):Math.hypot(q.x-E.tgt.x,q.h-E.tgt.y,q.z-E.tgt.z);
      if(Number.isFinite(distance))label='Est. '+distance.toFixed(1)+' m / '+(distance*3.28084).toFixed(1)+' ft '+(k==='cam'?'camera to subject':k==='board'?'board to subject':'light to subject');
    }
  }
  if(out.textContent!==label)out.textContent=label;
  out.hidden=!label;
}
let compassKey='';function readCompass(){
 if(!E?.sol)return;
 const a=S.window.facing,az=E.sol.compass,lab=labelFacing(a),key=[a,az,E.sol.el,S.window.on,S.sky].join('|');if(key===compassKey)return;compassKey=key;
 $('#face-bearing').textContent=lab;
 $('#face-detail').setAttribute('aria-label','Adjust window bearing, currently '+lab);
 $('#face-needle-small').setAttribute('transform','rotate('+a+' 14 14)');
 $$('#face-main button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.face===a)));
 $('#face-window-arrow').setAttribute('transform','rotate('+a+' 90 90)');
 $('#face-sun-arrow').setAttribute('transform','rotate('+az+' 90 90)');
 $('#face-sun-arrow').style.opacity=E.sol.el<-.6?'.32':'1';
 $('#face-visual-label').textContent=lab;$('#face-value').textContent=a+'°';
 const r=$('#face-azimuth');if(+r.value!==a)r.value=a;r.setAttribute('aria-valuetext',lab);
 $('#face-sun-label').textContent='Sun '+Math.round(az)%360+'° '+direction(az)+' · '+Math.abs(Math.round(E.sol.el))+'° '+(E.sol.el<0?'below':'above')+' horizon';
 const t=!S.window.on?'Blinds closed':E.sol.el<=-.6?'Sun below horizon':S.sky==='overcast'?'Overcast scenario · diffuse light':E.sunIn?'Direct sun can enter the window':'Sun behind window · diffuse sky light';
 const out=$('#window-light-status');if(out.textContent!==t)out.textContent=t;out.classList.toggle('direct',E.sunIn);
}
// phone: four tiles under the sun slider say what each thing is now, and change it
const COMPASS=['North','Northeast','East','Southeast','South','Southwest','West','Northwest'];
function dayTiles(){
  if(!phone())return;const d=realDay(),t=(q,n,v,on)=>{const b=$('#day-tiles [data-q='+q+']'),h='<small>'+n+'</small><b>'+v+'</b>';if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}if(on!==undefined){b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}};
  t('blinds','Blinds',S.window.on?'Open':'Closed',S.window.on);t('sky','Sky',S.sky==='overcast'?'Cloudy':'Clear');t('window','Window faces',COMPASS[Math.round(S.window.facing/45)%8]);t('date','Date',new Date(S.date+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}));
  const e=$$('#day-ends span');e[0].textContent=d?'Sunrise '+solarFmt.format(d.sunrise):'';e[1].textContent=d?'Sunset '+solarFmt.format(d.sunset):'';
}
$('#day-tiles').onclick=e=>{const q=e.target.closest('button')?.dataset.q;if(!q||!E?.S)return;hush();if(q==='blinds')toggle('window');if(q==='sky'){S.sky=S.sky==='overcast'?'clear':'overcast';stop();sky();go()}if(q==='window')$('#face-detail').click();if(q==='date')$('#day-plan').click()};
function sunReadout(){
  if(!E?.sol)return;
  readCompass();dayTiles();
  const deg=Math.round((E.sol.compass+360)%360),dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8],alt=Math.round(E.sol.el);
  const label=(PLACES[S.place]||PLACES.shelby).name+' sun · '+Math.abs(alt)+'° '+(alt<0?'below':'above')+' horizon · '+deg+'° '+dir;
  const d=realDay(),current=d?LaBSun.phaseAt(new Date(E.sol.t),d):'',p=phases.find(q=>q.key===current);
  const phaseText=p?p.name+' · '+phaseRange(d,p):d?(current==='night'?'Night':'Daylight')+' · Sunrise '+solarFmt.format(d.sunrise)+' / Sunset '+solarFmt.format(d.sunset):'Light windows unavailable';
  if($('#sun-phase').textContent!==phaseText)$('#sun-phase').textContent=phaseText;
  if($('#sun-position').textContent!==label)$('#sun-position').textContent=label;
  const b=$('#blind-toggle'),txt=S.window.on?'Close blinds':'Open blinds';
  if(b.textContent!==txt)b.textContent=txt;
  b.setAttribute('aria-pressed',String(!S.window.on));
  $('#blackout').disabled=lightKeys.every(k=>!S[k].on);
  $('#restore-lights').hidden=!savedLights;
  const live=lightKeys.filter(k=>k!=='window'&&S[k].on).map(k=>NAMES[k]);
  const rig='Blinds '+(S.window.on?'open':'closed')+' · '+(live.length?live.join(', '):'No studio lights');
  const state=$('#workshop-state');if(state.textContent!==rig)state.textContent=rig;const ds=$('#drawer-state'),text=tool==='golden'?(p?p.name+' · '+phaseRange(d,p):'Plan daylight and window direction'):rig;if(ds.textContent!==text)ds.textContent=text;
}
$('#blind-toggle').onclick=()=>{if(E?.S){hush();toggle('window')}};
$('#blackout').onclick=()=>{
  if(!E?.S||lightKeys.every(k=>!S[k].on))return;
  hush();halt();stop();savedLights=Object.fromEntries(lightKeys.map(k=>[k,copy(S[k])]));
  lightKeys.forEach(k=>S[k].on=false);chips();card();go();
};
$('#restore-lights').onclick=()=>{
  if(!E?.S||!savedLights)return;halt();stop();
  const facing=S.window.facing;lightKeys.forEach(k=>Object.assign(S[k],savedLights[k]));S.window.facing=facing;savedLights=null;sky();chips();card();go();
};
$('#card').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;stop();const w=$('#card').dataset.k,o=w==='subject'?S:S[w],v=+e.target.value;if('on'in o&&!o.on&&w!=='subject'){o.on=true;chips();const s=$('#card .sw');s&&s.setAttribute('aria-checked',true)}o[k]=k==='f'?Tf(v):v;const [,a,b,,f]=F[k];e.target.style.setProperty('--v',(v-a)/(b-a)*100+'%');e.target.parentNode.querySelector('output').textContent=k==='f'?'f/'+(o.f<10?o.f.toFixed(1):Math.round(o.f)):f(v);go()});
$('#card').addEventListener('click',e=>{const w=$('#card').dataset.k;if(e.target.matches('.sw'))return toggle(w);const b=e.target.closest('[data-s]');if(!b)return;const {s,v}=b.dataset;if(s==='side')S.board.side=v;if(s==='tall'){S.cam.tall=v==='true';layout()}if(s==='fc'){E.fc=+v;if(+v&&mode!=='shot')view('shot')}if(s==='subject')S.subject=v;card();go()});
function toggle(k){if(k==='lamps')eveningLamps='yours';stop();S[k].on=!S[k].on;chips();card();go()}
function pick(k){if(tool==='golden'||(tool==='room'&&!lightKeys.includes(k)))k=null;if(!k){sel=null;chips();card();over();return}sel=k;if(k==='cam'||k==='subject'){lastCamera=k;tab('shot',true)}else if(lightKeys.includes(k)){lastStudio=k;tab('lights',true)}else{chips();card();over()}}

/* ---------- chips, setups, dates ---------- */
function chips(){
 const selected=body.dataset.tab==='lights'?(lightKeys.includes(sel)?sel:lastStudio):null;
 $('#chips').innerHTML=lightKeys.map(k=>'<button data-l="'+k+'" class="'+(S[k].on?'on':'')+' '+(selected===k?'sel':'')+'" aria-pressed="'+(selected===k)+'" aria-label="'+NAMES[k]+', '+(S[k].on?'on, select controls':selected===k?'off, controls selected':'off, turn on and select controls')+'"><i aria-hidden="true"></i><span>'+NAMES[k]+'</span><small>'+(S[k].on?'On':'Off')+'</small></button>').join('')+(phone()?(()=>{const dark=lightKeys.every(k=>!S[k].on),back=dark&&savedLights;return'<button data-all="'+(back?'back':'off')+'" class="all" '+(dark&&!back?'disabled':'')+'><i aria-hidden="true"></i><span>'+(back?'Bring back':'All off')+'</span></button>'})():'');
 const fs=$('#fixture-select'),ft=$('#compact-light-toggle');fs.innerHTML=lightKeys.map(k=>'<option value="'+k+'">'+NAMES[k]+'</option>').join('');fs.value=selected||lastStudio;ft.textContent=S[fs.value].on?'On':'Off';ft.setAttribute('aria-pressed',String(S[fs.value].on));ft.setAttribute('aria-label',NAMES[fs.value]+' on or off');
 $('#camera-chips').innerHTML=['cam','subject'].map(k=>'<button data-camera-control="'+k+'" class="'+(lastCamera===k?'sel':'')+'" aria-pressed="'+(lastCamera===k)+'">'+NAMES[k]+'</button>').join('');
}
$('#chips').addEventListener('click',e=>{const all=e.target.closest('button')?.dataset.all;if(all){$(all==='back'?'#restore-lights':'#blackout').click();$('#chips .all')?.focus({preventScroll:true});return}const k=e.target.closest('button')?.dataset.l;if(!lightKeys.includes(k))return;hush();const prev=lightKeys.includes(sel)?sel:lastStudio;if(!S[k].on)S[k].on=true;sel=lastStudio=k;chips();card();go();$('#chips [data-l='+k+']')?.focus({preventScroll:true})});
$('#fixture-select').onchange=e=>{$('#chips [data-l='+e.target.value+']')?.click();e.target.focus({preventScroll:true})};
$('#compact-light-toggle').onclick=()=>{const k=$('#fixture-select').value;if(lightKeys.includes(k))toggle(k)};
$('#camera-chips').addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.cameraControl;if(!['cam','subject'].includes(k))return;sel=lastCamera=k;chips();card();over();$('#camera-chips [data-camera-control='+k+']')?.focus({preventScroll:true})});
const LOOKNOTE={'Golden hour':'Low warm sun','Window light':'Soft and natural','Soft interview':'Flattering, for talking','Half and half':'One side bright, one dark','Rim':'Glow around the edge','Blue hour':'Just after sunset'};
$('#looks').innerHTML=Object.keys(LOOKS).map(k=>`<button data-look="${k}"><span>${k}</span><small class="ph">${LOOKNOTE[k]||''}</small></button>`).join('');
$('#looks').addEventListener('click',e=>{const pick=e.target.closest('[data-look]'),k=pick?.dataset.look;if(!k)return;hush();const t=base();apply(t,LOOKS[k]);t.date=S.date;t.place=S.place;t.outside=S.outside;t.window.facing=S.window.facing;t.view=outsideView(t);const d=realDay();if(k==='Golden hour'&&d)t.min=phaseMid(d,phases[2])??t.min;if(k==='Blue hour'&&d)t.min=phaseMid(d,phases[3])??t.min;if(k==='Window light'&&d&&d.solarNoon)t.min=Math.round(localMin(d.solarNoon));t.subject=S.subject;t.cam.tall=S.cam.tall;glide(t);$$('#looks button').forEach(b=>b.classList.toggle('sel',b===pick))});
$('#dates').innerHTML=DATES.map(([n,d])=>`<button data-d="${d}">${n}</button>`).join('');$('#skies').innerHTML='<button data-c="clear">Clear</button><button data-c="overcast">Overcast</button>';
$('#dates').addEventListener('click',e=>{const d=e.target.dataset.d;if(!d)return;S.date=d;S.view=outsideView(S);halt();stop();sky();go();if($('#day-planner').open)paintDayPlan()});
$('#skies').addEventListener('click',e=>{const c=e.target.dataset.c;if(c){S.sky=c;sky();go()}});
$('#min').addEventListener('input',e=>{halt();stop();S.min=+e.target.value;hush();go()});
$('#play').addEventListener('click',()=>{if(playing)return halt();hush();stop();playing=performance.now();$('#play').setAttribute('aria-pressed',true);let a=0,b=1439;for(let m=0;m<1440;m+=4)if(solar(S.date,m,S.place,S.window.facing).el>-7){a=m;break}for(let m=1439;m>0;m-=4)if(solar(S.date,m,S.place,S.window.facing).el>-9){b=m;break}playA=a;playB=b;if(S.min<a||S.min>b-15)S.min=a;run()});
let playA=0,playB=1439;const halt=()=>{if(playing){playing=0;$('#play').setAttribute('aria-pressed',false)}};
function sky(){const c=$('#sky'),r=Math.min(devicePixelRatio,2),w=c.width=c.clientWidth*r|0,h=c.height=c.clientHeight*r|0,x=c.getContext('2d');if(!w)return;const g=x.createLinearGradient(0,0,w,0),pts=[];
  for(let i=0;i<=96;i++){const q=solar(S.date,i*15-(i===96),S.place,S.window.facing);pts.push(q);const e=q.el,o=S.sky==='overcast',k=[[-18,[10,12,20]],[-8,[24,32,62]],[-3,[84,82,120]],[1,[226,132,78]],[7,[236,186,120]],[16,[150,182,206]],[60,[108,158,204]]];let j=0;while(j<k.length-2&&k[j+1][0]<e)j++;const t=clamp((e-k[j][0])/(k[j+1][0]-k[j][0]),0,1);let C=k[j][1].map((v,n)=>v+(k[j+1][1][n]-v)*t);if(o){const l=C[0]*.3+C[1]*.6+C[2]*.1;C=C.map(v=>(v*.12+l*.88)*.86)}g.addColorStop(i/96,`rgb(${C.map(Math.round)})`)}
  x.fillStyle=g;x.fillRect(0,0,w,h);const Y=e=>h*(.80-.66*Math.max(0,e)/75);x.beginPath();let up=0;pts.forEach((p,i)=>{if(p.el>0){up++?x.lineTo(i/96*w,Y(p.el)):x.moveTo(i/96*w,Y(p.el))}});x.strokeStyle='#fff9';x.lineWidth=1.5*r;x.setLineDash([2*r,5*r]);x.stroke();x.setLineDash([]);
  if(S.sky!=='overcast'&&S.window.on){x.fillStyle='#f0a64a';for(let i=0;i<w;i+=2*r){const q=solar(S.date,i/w*1440,S.place,S.window.facing);if(q.el>-.6&&Math.cos(q.az*Math.PI/180)>.02)x.fillRect(i,h-5*r,2*r+1,5*r)}}
  $$('#dates button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===S.date));$$('#skies button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===S.sky))}

/* ---------- moving between states ---------- */
const stop=()=>{tween=null;$$('#looks .sel').forEach(b=>b.classList.remove('sel'))};
function glide(t,ms=1100){halt();const from=copy(S);if(calm){Object.assign(S,t);after();return}
  // lights that arrive start dark, lights that leave fade out
  for(const k of ['soft','spot']){if(t[k].on&&!S[k].on){Object.assign(S[k],t[k],{p:0,on:true});from[k]=copy(S[k])}}if(t.board.on&&!S.board.on){Object.assign(S.board,t.board)}
  Object.assign(S,{subject:t.subject,sky:t.sky,date:t.date,place:t.place,outside:t.outside,view:t.view});S.window.on=t.window.on;S.window.facing=t.window.facing;S.lamps.on=t.lamps.on;S.cam.tall=t.cam.tall;S.board.side=t.board.side;sky();chips();card();layout();
  if(t[sel]?.on===false){sel=null;chips();card()}const t0=performance.now();tween=now=>{let a=clamp((now-t0)/ms,0,1);const e=a<.5?4*a**3:1-(-2*a+2)**3/2;for(const k of ['min','turn'])S[k]=from[k]+(t[k]-from[k])*e;for(const k of ['soft','spot','board','cam'])for(const q in t[k])if(typeof t[k][q]==='number'){const goal=q==='p'&&!t[k].on?0:t[k][q];S[k][q]=from[k][q]+(goal-from[k][q])*e}if(a===1){tween=null;Object.assign(S,copy(t));after()}}
  run()}
function after(){if(body.dataset.tab==='lights'&&!lightKeys.includes(sel))sel=lastStudio;sky();chips();card();layout();go()}

/* ---------- loop ---------- */
let Q=1; // drops when a device can't keep up
const run=()=>{raf||=requestAnimationFrame(loop)};let last=0;
function loop(now){raf=0;const dt=Math.min(60,now-last);last=now;let more=false;if(tween){tween(now);go();more=true}if(playing){S.min+=dt*(playB-playA)/22000;if(S.min>=playB){S.min=playB;halt()}go();more=true}
  if(document.hidden)return;if(E.strain>2&&Q>.4){Q*=.75;E.strain=0;layout()}if(E.frame(now)||more)run()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&E)run()});
let skyKey='';function go(){E.apply(S);const key=[S.date,S.place,S.sky,S.window.facing,S.window.on].join('|');if(skyKey!==key){skyKey=key;sky();}const m=Math.round(S.min);$('#min').value=m;$('#min').setAttribute('aria-valuetext',hhmm(m));$('#time').textContent=hhmm(m);$('#say').textContent=say();sunReadout();lightReadout();over();run()}
function layout(){if(!E)return;const st=$('#stage').getBoundingClientRect(),W=st.width,H=st.height,dpr=Math.min(devicePixelRatio||1,2,Math.sqrt((E.phone?1.1e6:2.3e6)*Q/(W*H))),ph=phone(),as=S.cam.tall?.8:1.5;
  document.documentElement.style.removeProperty('--dock');
  const hd=$('header').getBoundingClientRect().height+10,top=hd,bot=ph?12:18,L=ph?10:28,R=ph?10:28;let fw=W-L-R,fh=Math.max(40,H-top-bot);fw/fh>as?fw=fh*as:fh=fw/as;const cx=W/2,x0=cx-fw/2,y0=top+(H-top-bot-fh)/2;
  E.shift=ph?[0,.06]:[0,.06];const mw=(ph?W*.30:Math.min(245,W*.19))*(S.cam.tall?.66:1),mh=mw/as,mx=W-mw-(ph?10:18),my=hd;const m=$('#mon');Object.assign(m.style,{left:mx+'px',top:my+'px',width:mw+'px',height:mh+'px'});
  E.layout(W,H,dpr,[x0/W,1-(y0+fh)/H,fw/W,fh/H],[mx,my,mw,mh]);over();run()}
function view(v){const from={...E.orbit};E.mode=v==='shot'?'shot':'room';mode=v;body.dataset.mode=v;$$('.views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===v));
  if(v==='shot'&&!phone()&&!sel){sel='cam';chips()}if(v==='shot'&&phone()&&tool==='loft')tab('shot',true);card();layout();
  if(v!=='shot'){const ph=phone(),to=v==='above'?{yaw:0,pitch:84,dist:ph?14.5:11.5,x:.1,y:.6,z:0}:{yaw:30,pitch:9,dist:ph?6.6:6.4,x:ph?-.9:-.3,y:1.35,z:0};if(calm){Object.assign(E.orbit,to);E.touch();run();return}const t0=performance.now();const f=n=>{const a=clamp((n-t0)/800,0,1),e=1-(1-a)**3;for(const k in to)E.orbit[k]=from[k]+(to[k]-from[k])*e;E.touch();over();run();if(a<1)requestAnimationFrame(f)};requestAnimationFrame(f)}else{E.touch();run()}}
$$('.views button').forEach(b=>b.onclick=()=>{hush();view(b.dataset.view)});$('#mon').onclick=()=>{hush();view('shot')};
function tab(t,quiet=false){
 if(tool==='golden')t='sun';else if(tool==='room')t='lights';
 if(!['sun','lights','shot','looks'].includes(t))return;
 if(lightKeys.includes(sel))lastStudio=sel;
 if(['cam','subject'].includes(sel))lastCamera=sel;
 body.dataset.tab=t;
 $$('.tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===t)));
 $$('#tray .p').forEach(p=>p.hidden=p.dataset.p!==t);
 $('#rig-actions').hidden=t!=='sun'&&t!=='lights';
 if(t==='lights'){if(!quiet||!lightKeys.includes(sel))sel=lastStudio}
 else if(t==='shot'){if(!quiet||!['cam','subject'].includes(sel))sel=lastCamera}
 else sel=null;
 chips();card();syncDock();if(t==='sun')sky();
 if(E?.S)layout();over();
}
$$('.tabs button').forEach(b=>b.onclick=()=>{if(phone())hush();tab(b.dataset.t)});
const hush=()=>$('#hint').classList.add('off');

/* ---------- handles drawn over the picture ---------- */
const V3=(x,y,z)=>SPOT.clone().set(x,y,z);
function over(){if(!E?.S)return;const k=sel,q=k==='cam'?S.cam:k==='subject'?{x:SPOT.x,z:SPOT.z,h:E.tgt.y+.22}:S[k],show=mode!=='shot'&&q&&'x'in q&&(q.on!==false);$('#ov').style.display=show?'':'none';$('#tag').hidden=!show;$('#lift').hidden=!show||k==='subject';if(!show)return;
  const R=k==='subject'?.34:.5,p=[];for(let i=0;i<40;i++){const a=i/40*6.283,s=E.screen(V3(q.x+Math.cos(a)*R,.01,q.z+Math.sin(a)*R));p.push(s.x.toFixed(1)+','+s.y.toFixed(1))}$('#ring').setAttribute('points',p.join(' '));$('#ring2').setAttribute('points',p.join(' '));
  const b=E.screen(V3(q.x,.01,q.z)),t=E.screen(V3(q.x,q.h+(k==='subject'?.1:k==='cam'?.2:.42),q.z)),l=$('#stem');l.setAttribute('x1',t.x);l.setAttribute('x2',b.x);l.setAttribute('y1',t.y);l.setAttribute('y2',b.y);const H=E.H,W=E.W,tx=clamp(t.x,30,W-30),pip=phone()&&E.pipCss;let ty=clamp(t.y,$('header').offsetHeight+28,H-60);if(pip&&tx+24>pip[0]&&tx-24<pip[0]+pip[2]&&ty-24<pip[1]+pip[3])ty=pip[1]+pip[3]+28; // keep the height handle off the small camera picture

  // the shutter button always wins its corner: a label or handle that would land under it slides to its left
  const s0=$('#stage').getBoundingClientRect(),s1=$('#shoot').getBoundingClientRect(),clear=(x,y,w,h)=>{const l=s1.left-s0.left-8,r=s1.right-s0.left+8,u=s1.top-s0.top-8,d=s1.bottom-s0.top+8;return x+w>l&&x<r&&y+h>u&&y<d?l-w:x};
  $('#lift').style.transform=`translate(${clear(tx-22,ty-22,44,44)+22}px,${ty}px)`;const g=$('#tag');g.textContent=NAMES[k];const gw=g.offsetWidth,gy=clamp(b.y+14,70,H-(phone()?40:200));g.style.transform=`translate(${clear(clamp(b.x-gw/2,8,W-gw-8),gy,gw,g.offsetHeight)}px,${gy}px)`}
function put(k,x,z){const q=S[k];x=clamp(x,-2.8,3.2);z=clamp(z,-2.6,2.6);const g=k==='cam'?.42:.40;let dx=x-SPOT.x,dz=z-SPOT.z,d=Math.hypot(dx,dz)||1e-3,m=k==='cam'?.75:.55;if(d<m){x=SPOT.x+dx/d*m;z=SPOT.z+dz/d*m}
  for(const [a,b,c,e] of E.solids){if(x>a-.12&&x<b+.12&&z>c-.12&&z<e+.12){const o=[[x-a+.12,-1,0],[b+.12-x,1,0],[z-c+.12,0,-1],[e+.12-z,0,1]].filter(([v,i,j])=>{const X=x+i*v,Z=z+j*v;return X>-2.85&&X<3.25&&Z>-2.65&&Z<2.65}).sort((u,v)=>u[0]-v[0])[0];if(o){x+=o[1]*o[0];z+=o[2]*o[0]}}}q.x=x;q.z=z}

/* ---------- hands on the picture ---------- */
const C=$('#c'),P=new Map();let act=null;
const at=e=>{const r=C.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
C.addEventListener('pointerdown',e=>{if(!E?.S)return;C.setPointerCapture(e.pointerId);const p=at(e);P.set(e.pointerId,p);if(P.size===2){const [a,b]=[...P.values()];act={t:'pinch',d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return}if(P.size>2)return;stopLite();
  let k=E.hit(...p,e.pointerType==='touch'?.16:.06);if(tool==='golden'||(tool==='room'&&!lightKeys.includes(k)))k=null;if(k&&mode!=='shot'&&k!=='subject')act={t:'move',k,p0:p};else if(k==='subject')act={t:'turn',p0:p,v:S.turn,k};else act={t:'look',p0:p,last:p};C.classList.add('grab')});
const stopLite=()=>{if(tween)stop()};
C.addEventListener('pointermove',e=>{const p=at(e);if(!P.has(e.pointerId)){if(e.pointerType==='mouse'&&E?.S&&!raf){C.classList.toggle('over',!!E.hit(...p,.05))}return}const o=P.get(e.pointerId);P.set(e.pointerId,p);if(!act)return;const dx=p[0]-o[0],dy=p[1]-o[1];
  if(act.t==='pinch'&&P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];zoom(act.d/d);if(mode!=='shot')pan(m[0]-act.m[0],m[1]-act.m[1]);act.d=d;act.m=m;return}
  if(Math.hypot(p[0]-act.p0?.[0],p[1]-act.p0?.[1])>4){if(!act.moved){act.moved=1;hush();if(act.k)pick(act.k)}}else if(!act.moved)return;
  if(act.t==='move'){if(act.start===undefined){act.start=E.screen(V3(S[act.k].x,0,S[act.k].z));act.g=[act.p0[0]-act.start.x,act.p0[1]-act.start.y]}const f=E.floor(p[0]-act.g[0],Math.max(p[1]-act.g[1],horizon()),0);if(f){put(act.k,f.x,f.z);go()}}
  else if(act.t==='turn'){S.turn=((act.v+(p[0]-act.p0[0])*.6+540)%360)-180;if($('#card').dataset.k==='subject')card();go()}
  else if(mode==='shot')around(-dx*.35,dy*.004);else{const q=E.orbit;q.yaw=(q.yaw-dx*.28)%360;q.pitch=clamp(q.pitch+dy*.22,2,88);E.touch();over();run()}});
const horizon=()=>{const q=E.screen(V3(E.orbit.x-Math.sin(E.orbit.yaw*Math.PI/180)*3.2,0,E.orbit.z-Math.cos(E.orbit.yaw*Math.PI/180)*3.2));return q.y};
const up=e=>{const was=P.delete(e.pointerId);if(!was)return;if(act&&!act.moved&&act.t!=='pinch'){pick(act.k||null);if(!act.k&&!phone()){sel=null;chips();card();over()}}act=P.size===1?{t:'look',p0:[...P.values()][0],moved:1}:null;C.classList.remove('grab')};C.addEventListener('pointerup',up);C.addEventListener('pointercancel',up);
function zoom(k){if(mode==='shot'){const q=S.cam,dx=q.x-SPOT.x,dz=q.z-SPOT.z,d=Math.hypot(dx,dz),n=clamp(d*k,.75,3.4);put('cam',SPOT.x+dx/d*n,SPOT.z+dz/d*n);go()}else{E.orbit.dist=clamp(E.orbit.dist*k,1.6,16);E.touch();over();run()}}
function pan(dx,dy){const o=E.orbit,k=o.dist/E.H*.75,y=o.yaw*Math.PI/180;o.x=clamp(o.x-dx*k*Math.cos(y),-2.6,3);o.z=clamp(o.z+dx*k*Math.sin(y),-2.6,2.6);if(o.pitch>50){o.x=clamp(o.x-dy*k*Math.sin(y),-2.6,3);o.z=clamp(o.z-dy*k*Math.cos(y),-2.6,2.6)}else o.y=clamp(o.y+dy*k,.4,2.4);E.touch();over();run()}
function around(a,h){const q=S.cam,dx=q.x-SPOT.x,dz=q.z-SPOT.z,d=Math.hypot(dx,dz),t=Math.atan2(dx,dz)+a*Math.PI/180;q.h=clamp(q.h+h,.55,2.35);put('cam',SPOT.x+Math.sin(t)*d,SPOT.z+Math.cos(t)*d);go()}
C.addEventListener('wheel',e=>{e.preventDefault();stopLite();hush();if(e.shiftKey&&mode!=='shot')pan(-e.deltaX-e.deltaY,0);else zoom(Math.exp(clamp(e.deltaY,-60,60)*(e.ctrlKey?.012:.0022)))},{passive:false});
C.addEventListener('dblclick',e=>{const k=E.hit(...at(e),.08);if(tool==='golden'||(tool==='room'&&!lightKeys.includes(k)))return;if(S[k]?.on!==undefined)toggle(k);if(k==='cam')view('shot')});
{ // height handle and name tag
  const L=$('#lift');let y0,h0;L.addEventListener('pointerdown',e=>{L.setPointerCapture(e.pointerId);y0=e.clientY;h0=S[sel].h});L.addEventListener('pointermove',e=>{if(!L.hasPointerCapture(e.pointerId))return;const q=S[sel],a=E.screen(V3(q.x,1,q.z)),b=E.screen(V3(q.x,2,q.z)),k=Math.max(40,a.y-b.y);q.h=clamp(h0-(e.clientY-y0)/k,...lim());card();go()});
  const lim=()=>sel==='cam'?[.55,2.35]:[.95,2.55];const nud=(e)=>{const q=S[sel],d=e.shiftKey?.25:.08,m={ArrowUp:[0,-d],ArrowDown:[0,d],ArrowLeft:[-d,0],ArrowRight:[d,0]}[e.key];return m};
  L.addEventListener('keydown',e=>{const m=nud(e);if(!m)return;e.preventDefault();S[sel].h=clamp(S[sel].h-m[1]*.6+m[0]*.6,...lim());card();go()});
  const T=$('#tag');let g;T.addEventListener('pointerdown',e=>{if(sel==='subject')return;T.setPointerCapture(e.pointerId);const p=at(e),s=E.screen(V3(S[sel].x,0,S[sel].z));g=[p[0]-s.x,p[1]-s.y]});T.addEventListener('pointermove',e=>{if(!T.hasPointerCapture(e.pointerId))return;const p=at(e),f=E.floor(p[0]-g[0],Math.max(p[1]-g[1],horizon()),0);if(f){put(sel,f.x,f.z);go()}});
  T.addEventListener('keydown',e=>{const m=nud(e);if(!m)return;e.preventDefault();if(sel==='subject')S.turn=((S.turn+m[0]*60+540)%360)-180;else put(sel,S[sel].x+m[0],S[sel].z+m[1]);go()});
}
addEventListener('keydown',e=>{if(e.target.matches('input')||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='1')view('room');if(e.key==='2')view('above');if(e.key==='3')view('shot');if(e.key==='Escape'){sel=null;chips();card();over()}
  if(e.target===C){const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(m){e.preventDefault();hush();if(mode==='shot')around(m[0]*4,m[1]*.05);else{E.orbit.yaw+=m[0]*6;E.orbit.pitch=clamp(E.orbit.pitch+m[1]*4,2,88);E.touch();over();run()}}if(e.key==='+'||e.key==='=')zoom(.9);if(e.key==='-')zoom(1.1);if(e.key===' '||e.key==='Enter'){e.preventDefault();$('#shoot').click()}}});

/* ---------- the picture ---------- */
let ac;function click(){try{ac??=new (window.AudioContext||webkitAudioContext)();const t=ac.currentTime;for(const [d,f,g] of [[0,2600,.16],[.075,1500,.22]]){const n=ac.createBufferSource(),b=ac.createBuffer(1,1600,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<1600;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/170);n.buffer=b;const q=ac.createBiquadFilter();q.type='bandpass';q.frequency.value=f;q.Q.value=.8;const v=ac.createGain();v.gain.value=g;n.connect(q).connect(v).connect(ac.destination);n.start(t+d)}}catch{}}
const flash=document.createElement('div');flash.id='flash';body.append(flash);let cur=null;
$('#shoot').onclick=async()=>{const b=$('#shoot');if(b.classList.contains('busy')||!E?.S)return;hush();halt();tween=null;click();if(!calm)flash.animate([{opacity:.55},{opacity:0}],{duration:260,easing:'ease-out'});b.classList.add('busy');b.setAttribute('aria-busy',true);cancelAnimationFrame(raf);raf=-1;
  try{E.apply(S);const c=await E.shoot(phone()?1350:1800,undefined,q=>b.style.setProperty('--q',q));const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.93));const s={url:URL.createObjectURL(blob),state:copy(S),w:c.width,h:c.height,cap:`${hhmm(S.min)}, ${new Date(S.date+'T12:00').toLocaleDateString('en-US',{month:'long',day:'numeric'})}`};shots.unshift(s);if(shots.length>8)URL.revokeObjectURL(shots.pop().url);strip();show(s,true)}
  finally{b.classList.remove('busy');b.removeAttribute('aria-busy');raf=0;run()}};
function strip(){$('#strip').innerHTML=shots.map((s,i)=>`<button data-i="${i}" style="--r:${[-2,1.5,-1,2][i%4]}deg" aria-label="Picture, ${s.cap}"><img src="${s.url}" alt=""></button>`).join('')}
$('#strip').onclick=e=>{const b=e.target.closest('button');if(b)show(shots[b.dataset.i])};
function show(s,fresh){cur=s;const i=$('#shotimg');i.className='';i.src=s.url;i.width=s.w;i.height=s.h;i.style.width='auto';i.style.height='auto';if(fresh&&!calm){void i.offsetWidth;i.className='dev'}$('#cap').textContent=s.cap;$('#save').href=s.url;$('#link').textContent='Copy link';$('#use').hidden=!!fresh;$('#print').showModal()}
$('#shut').onclick=()=>$('#print').close();$('#print').onclick=e=>{if(e.target===$('#print'))$('#print').close()};$('#use').onclick=()=>{$('#print').close();glide(copy(cur.state))};
$('#link').onclick=async()=>{const u=link(cur.state);try{await navigator.clipboard.writeText(u);$('#link').textContent='Copied'}catch{prompt('Copy this link',u)}};
$('#cred').onclick=async()=>{const t=$('#credtext');if(!t.innerHTML)t.innerHTML=await(await fetch('credits.html')).text();$('#credits').showModal()};

/* ---------- start ---------- */
function fail(){const l=$('#load');l.querySelector('i').remove();$('#lmsg').innerHTML='This browser can’t open the 3D room.<br><br><a href="/sun.html?legacy=1">Sun planner</a> and <a href="/room-light.html?legacy=1">Room light guide</a> cover the same ideas.'}
(async()=>{
  if(!document.createElement('canvas').getContext('webgl2'))return fail();
  const h=location.hash.slice(1).split('.'),s=h[0]&&dec(h[0]);if(s){if(h[1]==='P')s.subject='product';Object.assign(S,s)}
  else if(tool==='golden'){const q=new URLSearchParams(location.search),d=q.get('date'),m=q.get('minute');if(validDate(d))S.date=d;if(m!==null&&Number.isFinite(+m))S.min=clamp(Math.round(+m),0,1439);if(PLACES[q.get('place')])S.place=q.get('place');S.view=outsideView(S)}

  E=new Engine(C,q=>{$('#bar').style.transform=`scaleX(${q})`;if(q>.75)$('#lmsg').textContent='Setting up the lights'});window.LOFT={E,S,view,go,pick,glide,LOOKS,realDay,phaseMid,phases,link,dec,tab,setTool,setControls,showIntro};
  try{await E.init()}catch(x){console.error(x);return fail()}
  E.wake=run;C.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#load').classList.remove('off');$('#lmsg').innerHTML='The room fell asleep. <a href="">Open it again</a>'});
  const home=()=>{const ph=phone();$('#plan-location').options[0].text=ph?'Shelby Twp, MI':'Shelby Township, MI';
    if(ph){$('.face-visual').after($('#face-main'));$('.day-plan-fields').after($('#dates'));$('.day-stack').insertBefore($('#timeline-dock'),$('#window-light-status'));}
    else{$('.window-strip').insertBefore($('#face-main'),$('#face-detail'));$('.when').insertBefore($('#dates'),$('.sky-caption'));body.insertBefore($('#timeline-dock'),$('#tray'));}};
  const ro=()=>{home();chips();card();syncDock();sky();layout()};
  setControls(false);E.apply(S);setTool(tool,{initial:true,prompt:false});view(s?'shot':tool==='room'?'above':'room');ro();go();let rt;new ResizeObserver(()=>{clearTimeout(rt);rt=setTimeout(ro,80)}).observe($('#stage'));addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(ro,80)});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{$('#load').classList.add('off');window.LOFT.ready=1;showIntro();}));
})();
