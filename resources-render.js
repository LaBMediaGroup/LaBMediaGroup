/* The Notebook. Draws every page from resources-data.js, which stays the only
   place an entry is written down. Page 1 is the LaB Picks; after that, one page
   per category. Links that must keep working: #<category>, #<band-id>,
   #<entry key>, #inlab and ?q=. */
(function(){
'use strict';
var ALL=(typeof resources!=='undefined'?resources:[]);
var $=function(id){return document.getElementById(id)};
var stage=$('stage'),tabs=$('tabs'),bar=$('bar'),q=$('q'),freeBtn=$('freeOnly'),clear=$('clear'),say=$('say'),card=$('card'),contents=$('contents');
if(!stage||!ALL.length)return;

var OUT='<svg class="ar" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10 10 2M3.6 2H10v6.4"/></svg>';
var LEFT='<svg class="ar" viewBox="0 0 12 12" aria-hidden="true"><path d="M11 6H1.4M5.4 1.8 1.2 6l4.2 4.2"/></svg>';
var RIGHT='<svg class="ar" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 6h9.6M6.6 1.8 10.8 6l-4.2 4.2"/></svg>';
var CROSS='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2 2 8 8M10 2l-8 8"/></svg>';

/* ---------- what is on which page ---------- */
var BANDS=[
 {id:'band-learn',c:'learn',t:'Watch & Learn',groups:['ref-filming','ref-editing','ref-art','ref-craft','references']},
 {id:'band-make',c:'make',t:'Software & Assets',groups:['ai','music','stock','fonts','3d','software']},
 {id:'band-gear',c:'gear',t:'Gear & Flight',groups:['equipment','drone']},
 {id:'band-who',c:'who',t:'People & Community',groups:['collaborators','film-festivals','community']}
];
/* Order matters: an entry goes to the first group that wants it. */
var GROUPS=[
 {id:'collaborators',cats:['collaborators'],s:'Worked with',t:'People I’ve <em>Worked With</em>',b:'Artists, musicians, and studios I’ve actually shot with. If you need any of these skills on a Michigan project, start here: I can vouch for every one.',d:'<circle cx="23" cy="20" r="8"/><path d="M8 50c1-13 7-18 15-18s14 5 15 18"/><path d="M41 13c8-2 13 9 5 14M45 33c7 2 11 7 11 16"/>'},
 {id:'ref-filming',cats:['references'],refTypes:['filming'],s:'Shooting',t:'Shooting & <em>Camera</em>',b:'Blocking, lensing and lighting, from people who show you the frame and then explain why it is that frame.',d:'<rect x="7" y="24" width="34" height="25" rx="3"/><path d="m41 33 15-8v23l-15-8"/><circle cx="16" cy="15" r="7"/><circle cx="33" cy="14" r="8"/>'},
 {id:'ref-editing',cats:['references'],refTypes:['editing'],s:'Editing',t:'Editing & <em>Post</em>',b:'Pacing, structure and the cut itself. Editing theory is the hardest thing to find taught well, and these teach it well.',d:'<circle cx="15" cy="17" r="8"/><circle cx="15" cy="46" r="8"/><path d="M22 21 56 45M22 42 56 18"/>'},
 {id:'ref-art',cats:['references'],refTypes:['art'],s:'Art & Animation',t:'Art & <em>Animation</em>',b:'Drawing, design and animation channels. Not filmmaking, and better for it: composition and colour arrive through the side door.',d:'<path d="M12 52 16 38 43 10l10 10-28 28z"/><path d="m38 15 10 10M16 38l9 10"/><path d="M34 54c7-5 11 3 20-2"/>'},
 {id:'ref-craft',cats:['references'],refTypes:['comedy','music'],s:'Comedy & Music',t:'Comedy & <em>Music</em>',b:'Timing, in both senses. Comedy is editing you can hear, and scoring is editing you can feel.',d:'<path d="M9 14c9 5 21 5 30 0 2 22-4 34-15 36C13 48 7 36 9 14z"/><path d="M16 25c2-2 5-2 7 0M28 25c2-2 5-2 6 0M16 35c4 6 13 6 17 0"/><path d="M46 44V20l11-3v22"/><circle cx="43" cy="45" r="4"/><circle cx="54" cy="40" r="4"/>'},
 {id:'references',cats:['references'],s:'Everything else',t:'Everything <em>Else</em>',b:'The channels and sites I go back to that do not sit neatly in one craft: the ones that explain <em>why</em> instead of just walking you through settings.',d:'<rect x="7" y="16" width="50" height="33" rx="5"/><path d="m27 25 14 8-14 8z"/><path d="m22 6 10 10L43 6"/>'},
 {id:'ai',cats:['ai'],s:'AI Tools',t:'AI <em>Tools</em>',b:'The handful that earn a place in a real workflow. Most AI video tools are still demos; these are the ones I’ve gotten usable output from.',d:'<rect x="13" y="20" width="38" height="30" rx="6"/><path d="M32 20V9"/><circle cx="32" cy="7" r="3"/><circle cx="24" cy="33" r="3"/><circle cx="40" cy="33" r="3"/><path d="M25 42h14M7 30v10M57 30v10"/>'},
 {id:'music',cats:['music','soundfx'],s:'Music & Sound',t:'Music & <em>Sound</em>',b:'Score, licensing, and effects libraries that won’t get your upload muted three days later. Read the license terms: “free” and “free for YouTube” are not the same thing.',d:'<path d="M10 40V30C10 5 54 5 54 30v10"/><rect x="6" y="35" width="11" height="18" rx="4"/><rect x="47" y="35" width="11" height="18" rx="4"/>'},
 {id:'stock',cats:['stock'],s:'Stock Footage',t:'Stock <em>Footage</em>',b:'For the plate you couldn’t get, the establishing shot you didn’t have time for, and the b-roll that saves an edit.',d:'<rect x="7" y="13" width="50" height="38" rx="2"/><path d="M17 13v38M47 13v38M7 23h10M7 32h10M7 42h10M47 23h10M47 32h10M47 42h10"/>'},
 {id:'fonts',cats:['fonts'],s:'Type',t:'<em>Type</em>',b:'Title cards and lower thirds live or die on typeface choice. These are free or fairly licensed, and none of them are Papyrus.',d:'<path d="M6 51 22 11l16 40M12 38h20M2 51h9M32 51h11"/><circle cx="50" cy="42" r="8"/><path d="M58 33v18"/>'},
 {id:'3d',cats:['3d'],s:'3D & Motion',t:'<em>3D</em> & Motion',b:'Assets and software for when a shot needs something that doesn’t exist yet.',d:'<path d="m32 6 23 12v27L32 58 9 45V18z"/><path d="m9 18 23 13 23-13M32 31v27"/>'},
 {id:'equipment',cats:['equipment'],s:'Gear',t:'<em>Gear</em>',b:'Where to buy, rent, and research. Gear matters far less than people think, right up until the moment it matters enormously.',d:'<rect x="6" y="19" width="52" height="34" rx="4"/><path d="m20 19 4-9h16l4 9"/><circle cx="32" cy="36" r="11"/><circle cx="32" cy="36" r="5"/><path d="M48 26h4"/>'},
 {id:'software',cats:['software','coding','tools'],s:'Software & Code',t:'Software & <em>Code</em>',b:'Production planning, call sheets, and the coding tools I used to build this site.',d:'<rect x="6" y="11" width="52" height="36" rx="3"/><path d="M22 56h20M32 47v9M24 21l-8 8 8 8M40 21l8 8-8 8M35 19l-6 20"/>'},
 {id:'film-festivals',cats:['film-festivals'],s:'Film Fests',t:'Film <em>Fests</em>',b:'Michigan first, then the national ones worth an entry fee. If you’ve never submitted anything, the timed competitions are the friendliest door.',d:'<path d="M5 22c8 0 8 9 0 9v14h54V31c-8 0-8-9 0-9V12H5z"/><path d="M42 12v6M42 23v6M42 34v6"/><path d="m24 19 3 7 7 1-5 4 2 7-7-4-6 4 1-7-5-4 7-1z"/>'},
 {id:'community',cats:['community'],s:'Community',t:'Community & <em>Groups</em>',b:'Where Michigan filmmakers actually talk to each other. Crew calls, casting, meetups, and orgs.',d:'<path d="M6 10h34v23H22l-9 9v-9H6z"/><path d="M46 21h12v22h-7v8l-9-8H27v-5"/><path d="M15 19h16M15 25h10"/>'},
 {id:'drone',cats:['drone'],s:'Drone & FPV',t:'Drone & <em>FPV</em>',b:'Sims, gear, shops, and training. This one got big enough that it became <a href="skybound.html">its own step-by-step page</a>: start there if you’re new.',d:'<rect x="24" y="26" width="16" height="13" rx="4"/><path d="m24 29-11-9M40 29l11-9M24 37l-11 9M40 37l11 9"/><path d="M4 19h18M42 19h18M4 46h18M42 46h18"/>'}
];
var STAR='<path d="m32 6 8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2z"/>';

function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function amp(s){return s.replace(/&(?!\w+;)/g,'&amp;')}
function keyOf(r){return String(r.id||r.name||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')}
function catsOf(r){return String(r.category||'').split(',').map(function(s){return s.trim()}).filter(Boolean)}
function byName(a,b){return (b.labPick?1:0)-(a.labPick?1:0)||a.name.localeCompare(b.name)}

var byKey={},groupOf={},G={};
GROUPS.forEach(function(g){g.items=[];G[g.id]=g});
var ordered=[];BANDS.forEach(function(b){b.groups.forEach(function(id){G[id].band=b;ordered.push(G[id])})});
ALL.forEach(function(r){byKey[keyOf(r)]=r});
/* Claimed in page order, exactly as the old page did, so no entry moves house. */
ordered.forEach(function(g){
  g.items=ALL.filter(function(r){
    if(groupOf[keyOf(r)])return false;
    if(g.refTypes&&g.refTypes.indexOf(r.refType||'')<0)return false;
    return catsOf(r).some(function(c){return g.cats.indexOf(c)>-1});
  }).sort(byName);
  g.items.forEach(function(r){groupOf[keyOf(r)]=g.id});
});
/* A brand new category still shows up somewhere rather than vanishing. */
ALL.forEach(function(r){if(!groupOf[keyOf(r)]){groupOf[keyOf(r)]='references';G.references.items.push(r)}});
var picks=ALL.filter(function(r){return r.labPick}).sort(byName);
var inlab=ALL.filter(function(r){return r.inLab});
var PAGES=[{id:'picks',s:'LaB Picks',c:'picks',items:picks}].concat(ordered.filter(function(g){return g.items.length}).map(function(g){g.c=g.band.c;return g}));
function at(id){for(var i=0;i<PAGES.length;i++)if(PAGES[i].id===id)return i;return 0}

/* ---------- state ---------- */
var page='picks',free=false,shown='',busy=null;
var wide=matchMedia('(min-width:1060px)'),calm=matchMedia('(prefers-reduced-motion:reduce)');
function term(){return q.value.trim().toLowerCase()}
/* Collaborators carry no price at all, so Free only leaves people in. */
function keep(r){return !free||!r.paid}
function count(p){return p.items.filter(keep).length}

/* ---------- entries ---------- */
function isPerson(r){return catsOf(r).indexOf('collaborators')>-1}
/* A paid thing with a free tier shows its first real price, not "$0". */
function price(r){
  if(!r.pricing||!r.pricing.length)return '';
  if(!r.paid)return r.pricing[0].price||'';
  for(var i=0;i<r.pricing.length;i++)if(!/^\s*(?:\$?0\b|free\b)/i.test(r.pricing[i].price||''))return r.pricing[i].price||'';
  return '';
}
function isNew(r){var p=String(r.added||'').split('-');return p.length===3&&(Date.now()-new Date(+p[0],p[1]-1,+p[2]))/864e5<=60}
function meta(r,full){
  var m='',w=r.locationBadge||r.location,p=price(r);
  if(isNew(r))m+='<span class="hl">New</span>';
  if(r.labPick)m+=full?'<span class="hl">LaB Pick</span>':'<span>LaB Pick</span>';
  if(r.inLab)m+='<span>In the LaB</span>';
  if(!isPerson(r))m+=(r.paid?'<span>Paid':'<span class="is-free">Free')+(p&&!/^(free|\$0)$/i.test(p)?' · '+esc(p):'')+'</span>';
  if(w)m+='<span class="where">'+esc(w)+'</span>';
  return m;
}
function row(r,tag){
  var k=keyOf(r),m=meta(r);
  if(tag==='picks')m=m.replace('<span>LaB Pick</span>','');
  if(tag===true)m+='<span class="where">'+amp(G[groupOf[k]].s)+'</span>';
  return '<li class="e"><div><h3><button type="button" data-card="'+k+'" aria-haspopup="dialog"><span'+(r.labPick?' class="hl"':'')+'>'+esc(r.name)+'</span></button></h3><p>'+esc(r.desc)+'</p>'+(m?'<div class="meta">'+m+'</div>':'')+'</div>'
    +(r.url?'<a class="go" href="'+esc(r.url)+'" target="_blank" rel="noopener" aria-label="Visit '+esc(r.name)+' (opens a new tab)">'+OUT+'</a>':'')+'</li>';
}
function list(items,tag){return items.length?'<ul class="list">'+items.map(function(r){return row(r,tag)}).join('')+'</ul>':''}
function doodle(d){return '<svg class="doodle" viewBox="0 0 64 64" aria-hidden="true">'+d.replace(/<(path|circle|rect)/g,'<$1 pathLength="1"')+'</svg>'}
function turns(i){
  var p=PAGES[i-1],n=PAGES[i+1];
  return '<div class="turns">'+(p?'<a href="'+href(p.id)+'" data-page="'+p.id+'">'+LEFT+'<span>'+amp(p.s)+'</span></a>':'')+(n?'<a href="'+href(n.id)+'" data-page="'+n.id+'"><span>'+amp(n.s)+'</span>'+RIGHT+'</a>':'')+'</div>';
}
function hidden(all,kept){var n=all.length-kept.length;return n?'<p class="hid">'+n+' paid '+(n===1?'one is':'ones are')+' hidden. <button class="linky" type="button" data-all>Show '+(n===1?'it':'them')+'</button></p>':''}
function href(id){return id==='picks'?'resources.html':'#'+id}

/* ---------- pages ---------- */
function sheet(l,r){return '<div class="spread">'+(wide.matches?'<div class="page l">'+l+'</div><div class="page r">'+r+'</div>':'<div class="page">'+l+r+'</div>')+'</div>'}
function split(items,headRows){ /* share the lines between two facing pages */
  if(!wide.matches)return [items,[]];
  var n=Math.max(1,Math.ceil((items.length-headRows)/2));
  return [items.slice(0,n),items.slice(n)];
}
function picksPage(){
  var ps=picks.filter(keep),ls=inlab.filter(keep);
  var head='<div class="head first"><h2 tabindex="-1">Good things. <em>Kept.</em></h2>'+doodle(STAR)+'<p class="blurb">Filmmaking references, tools, and people.</p></div>';
  var P='<h3 class="sub">LaB Picks <small>Start here</small></h3>'+(list(ps,'picks')||'<p class="none">Every pick on this page costs something.</p>')+hidden(picks,ps);
  var L='<section class="inlab" id="inlab"><h3 class="sub">In the LaB <small>The ones money actually went on</small></h3>'+(list(ls)||'')+hidden(inlab,ls)+'</section>';
  return wide.matches?sheet(head+L,P+turns(0)):sheet(head+P+L+turns(0),'');
}
function groupPage(g){
  var ks=g.items.filter(keep),s=split(ks,2);
  var head='<div class="head" style="--c:var(--'+g.c+')"><span class="band">'+amp(g.band.t)+'</span><h2 tabindex="-1">'+amp(g.t)+'</h2>'+doodle(g.d)+'<p class="blurb">'+g.b+'</p></div>';
  var end=hidden(g.items,ks)+turns(at(g.id));
  if(wide.matches&&g.items.length<=8)return sheet('<div class="cover-page">'+head+'</div>',(list(ks)||'<p class="none">Nothing free on this page.</p>')+end);
  if(!ks.length)return sheet(head+'<p class="none">Nothing free on this page.</p>',end);
  return sheet(head+list(s[0]),list(s[1])+end);
}
function score(r,v){
  var n=r.name.toLowerCase(),g=G[groupOf[keyOf(r)]];
  if(n.indexOf(v)===0)return 5;if(n.indexOf(v)>-1)return 4;
  var near=((r.desc||'')+' '+(r.features||[]).join(' ')).toLowerCase();
  if(near.indexOf(v)>-1)return 3;
  var far=((r.fullDesc||'')+' '+(r.category||'')+' '+g.s+' '+(r.locationBadge||'')+' '+(r.keyInfo||[]).map(function(k){return k.value}).join(' ')).toLowerCase();
  if(far.indexOf(v)>-1)return 2;
  var w=v.split(/\s+/);
  return w.length>1&&w.every(function(x){return (n+' '+near+' '+far).indexOf(x)>-1})?1:0;
}
function find(v){return ALL.map(function(r){return {r:r,s:score(r,v)}}).filter(function(x){return x.s}).sort(function(a,b){return b.s-a.s||byName(a.r,b.r)}).map(function(x){return x.r})}
function foundPage(v){
  var all=find(v),ks=all.filter(keep),s=split(ks,2),raw=esc(q.value.trim());
  var pages=PAGES.slice(1).filter(function(p){return (p.s+' '+p.band.t).toLowerCase().indexOf(v)>-1});
  var head='<div class="head"><h2 tabindex="-1">'+(ks.length?ks.length+' for <em>“'+raw+'”</em>':'Nothing for <em>“'+raw+'”</em>')+'</h2></div>'
    +(pages.length?'<div class="jumps">'+pages.map(function(p){return '<a href="#'+p.id+'" data-page="'+p.id+'" style="--c:var(--'+p.c+')">'+amp(p.s)+' page '+RIGHT+'</a>'}).join('')+'</div>':'');
  if(!ks.length)head+='<p class="none">Try a shorter word, or turn to a category in Contents. <button class="linky" type="button" data-clear>Clear the search</button></p>';
  return sheet(head+list(s[0],true),list(s[1],true)+hidden(all,ks));
}
function html(){var v=term();return v?foundPage(v):page==='picks'?picksPage():groupPage(G[page])}
function viewKey(){return [term()||page,free,wide.matches].join('|')}

/* ---------- drawing and turning ---------- */
function chrome(){
  var v=term(),i=at(page);
  clear.hidden=!q.value;
  document.querySelectorAll('[data-tab]').forEach(function(a){
    var p=PAGES[at(a.dataset.tab)];
    a.querySelector('span').textContent=count(p);
    if(!v&&p.id===page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  $('prev').disabled=!v&&i===0;$('next').disabled=!v&&i===PAGES.length-1;
  $('prev').setAttribute('aria-label',v?'Close the search':i?'Previous page: '+PAGES[i-1].s:'Previous page');
  $('next').setAttribute('aria-label',!v&&PAGES[i+1]?'Next page: '+PAGES[i+1].s:'Next page');
  if(v)$('next').disabled=true;
}
function announce(){
  var v=term();
  say.textContent=v?stage.querySelector('h2').textContent:PAGES[at(page)].s+', page '+(at(page)+1)+' of '+PAGES.length;
}
function top(){ /* where the pad starts, just under whatever is stuck to the top */
  var stuck=wide.matches?document.querySelector('.desk-top'):$('find');
  var h=getComputedStyle(stuck).position==='sticky'||wide.matches?stuck.offsetHeight:0;
  return Math.max(0,stage.getBoundingClientRect().top+scrollY-h-6);
}
function settle(){if(busy){clearTimeout(busy.t);busy.el.remove();busy=null}}
function draw(dir,far){
  settle();
  var cover=document.querySelector('.cover');if(cover)cover.remove();
  var old=stage.firstElementChild,from=scrollY,go=top();
  shown=viewKey();
  if(!dir||calm.matches||!old){
    stage.innerHTML=html();
    if(scrollY>go)scrollTo(0,go);
    chrome();announce();return;
  }
  var olds=old.querySelectorAll('.page'),r0=stage.getBoundingClientRect();
  var box=[].map.call(olds,function(p){var r=p.getBoundingClientRect();return {l:r.left-r0.left,t:r.top-r0.top,w:r.width,h:r.height}});
  stage.innerHTML=html();
  if(scrollY>go)scrollTo(0,go);
  var slip=Math.max(0,from-scrollY);
  var news=stage.querySelectorAll('.page'),tall=innerHeight+40;
  box.forEach(function(b,i){b.h=news[i]?news[i].offsetHeight:b.h});
  var fly=document.createElement('div');fly.className='fly';fly.setAttribute('aria-hidden','true');fly.inert=true;
  var two=wide.matches,T=two?620:500;
  function copy(p,shift){var c=p.cloneNode(true);c.style.top=-(shift||0)+'px';c.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')});return c}
  function place(el,b){el.style.cssText+=';left:'+b.l+'px;top:'+b.t+'px;width:'+b.w+'px;height:'+Math.min(tall,Math.max(b.h-(b.slip||0),200))+'px';return el}
  function still(p,b,shift){var s=document.createElement('div');s.className='still';s.appendChild(copy(p,shift));fly.appendChild(place(s,b))}
  /* No backface or preserve-3d: Safari mirrors the text. A leaf is two flat
     halves instead. The front lifts to edge-on, then the back lands. */
  function half(p,b,name,from,dur,delay,z,shift){
    var l=document.createElement('div');l.className='leaf '+name;if(p)l.appendChild(copy(p,shift));
    place(l,b);l.style.zIndex=z;l.style.transformOrigin=from+' '+Math.round(innerHeight*.42)+'px';
    l.style.setProperty('--t',dur+'ms');l.style.setProperty('--d',delay+'ms');
    fly.appendChild(l);
  }
  var extra=Math.min(2,Math.max(0,(far||1)-1)),gap=75,n,H=T/2;
  if(two){
    /* the page about to be covered stays put until the leaf lands on it */
    var f=dir>0,A=f?1:0,B=f?0:1;
    still(olds[B],box[B],slip);
    for(n=0;n<=extra;n++){
      half(n?null:olds[A],box[A],f?'lift-l':'lift-r',f?'0':'100%',H,n*gap,9-n,slip);
      half(n===extra?news[B]:null,box[B],f?'land-r':'land-l',f?'100%':'0',H,H+n*gap,10+n,0);
    }
  }else if(dir>0){
    for(n=0;n<=extra;n++)half(n?null:olds[0],box[0],'lift-l','0',T*.8,n*gap,9-n,slip);
  }else{
    still(olds[0],box[0],slip);
    for(n=0;n<=extra;n++)half(n===extra?news[0]:null,box[0],'land-l','0',T*.8,n*gap,2+n,0);
  }
  stage.appendChild(fly);
  stage.firstElementChild.classList.add('draw');
  busy={el:fly,t:setTimeout(settle,T+extra*gap+40)};
  chrome();announce();
}
function redraw(){if(viewKey()!==shown)draw(0)}

/* Safari refuses more than 100 address changes in ten seconds. */
function mark(push,state,url){try{history[push?'pushState':'replaceState'](state,'',url)}catch(e){}}
/* Turn to a page. push: leave a step for the Back button. */
function open(id,push,focus){
  var a=at(page),b=at(id),had=!!term();
  if(had){q.value=''}
  page=PAGES[b].id;
  var url=location.pathname+(page==='picks'?'':'#'+page);
  mark(push,{},url);
  if(a!==b||had)draw(a===b?1:b>a?1:-1,Math.abs(b-a));
  else{var y=top();if(scrollY>y)scrollTo(0,y)}
  if(focus){var h=stage.querySelector('h2');if(h)h.focus({preventScroll:true})}
}
function step(d){
  if(term()){if(d<0)wipe();return}
  var p=PAGES[at(page)+d];if(p)open(p.id,false);
}

/* ---------- the index card for one entry ---------- */
function ext(u,label){return '<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(label)+' '+OUT+'</a>'}
function part(title,body){return '<section><h3>'+title+'</h3>'+body+'</section>'}
function pairs(cls,a){return '<dl class="'+cls+'">'+a.map(function(x){return '<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd></div>'}).join('')+'</dl>'}
function cardHTML(r){
  var g=G[groupOf[keyOf(r)]],h='<div class="dlg-top"><span>'+amp(g.s)+'</span><button class="x" type="button" data-close aria-label="Close '+esc(r.name)+'">'+CROSS+'</button></div>';
  h+='<h2 id="cardTitle" tabindex="-1" autofocus>'+esc(r.name)+'</h2><p class="lead">'+esc(r.desc)+'</p>';
  var m=meta(r,true);if(m)h+='<div class="meta">'+m+'</div>';
  h+=r.url?'<a class="visit" href="'+esc(r.url)+'" target="_blank" rel="noopener">Visit site '+OUT+'</a>':'<p class="visit off">No site listed</p>';
  var so=[['instagramUrl','Instagram'],['youtubeUrl','YouTube'],['spotifyUrl','Spotify'],['facebookUrl','Facebook'],['filmFreewayUrl','FilmFreeway']].filter(function(s){return r[s[0]]}).map(function(s){return ext(r[s[0]],s[1])}).concat((r.extraLinks||[]).map(function(l){return ext(l.url,l.label)}));
  if(so.length)h+='<div class="also">'+so.join('')+'</div>';
  if(r.inLab)h+='<section class="why"><h3>In the LaB</h3><p>'+esc(r.inLab)+'</p></section>';
  if(r.fullDesc&&r.fullDesc!==r.desc)h+=part('Quick read','<p>'+esc(r.fullDesc)+'</p>');
  var d=r.detailMedia;
  if(d&&d.src){
    var im='<img loading="lazy" decoding="async" src="'+esc(d.src)+'" alt="'+esc(d.alt||'')+'">',o=/^https?:/i.test(d.url||'');
    h+='<section><figure class="shot">'+(d.url?'<a href="'+esc(d.url)+'"'+(o?' target="_blank" rel="noopener"':'')+'>'+im+'</a>':im)+(d.caption?'<figcaption>'+esc(d.caption)+'</figcaption>':'')+'</figure></section>';
  }
  if(r.keyInfo&&r.keyInfo.length)h+=part('Facts',pairs('facts',r.keyInfo.map(function(k){return [k.label,k.value]})));
  var vs=[r.featuredVideo].concat(r.additionalVideos||[]).filter(Boolean);
  if(vs.length)h+=part('Watch','<div class="vids">'+vs.map(function(v,i){
    return '<div class="rv"><button type="button" data-video="'+esc(v)+'" aria-label="Play '+esc(r.name)+(vs.length>1?', video '+(i+1):'')+'"><img loading="lazy" decoding="async" alt="" src="https://i.ytimg.com/vi/'+esc(v)+'/hqdefault.jpg"><i aria-hidden="true"><svg viewBox="0 0 12 14"><path d="M0 0l12 7-12 7z"/></svg></i></button></div>'}).join('')+'</div>');
  if(r.pricing&&r.pricing.length)h+=part('Pricing',pairs('price',r.pricing.map(function(p){return [p.plan,p.price]})));
  var ls=(r.additionalLinks||[]).filter(function(l){return !r.featuredVideo||String(l.url||'').indexOf(r.featuredVideo)<0});
  if(ls.length)h+=part('Also worth knowing','<ul class="more">'+ls.map(function(l){return '<li>'+ext(l.url,l.label)+(l.description?'<p>'+esc(l.description)+'</p>':'')+'</li>'}).join('')+'</ul>');
  if(r.features&&r.features.length)h+=part('Tags','<ul class="feat">'+r.features.map(function(f){return '<li>'+esc(f)+'</li>'}).join('')+'</ul>');
  return h;
}
function showCard(k){
  card.innerHTML=cardHTML(byKey[k]);card.dataset.k=k;
  if(!card.open)card.showModal();
  card.scrollTop=0;
  if(!calm.matches&&card.animate)card.animate(innerWidth<620?[{transform:'translateY(100%)'},{transform:'none'}]:[{transform:'translateY(26px) rotate(-1.2deg)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'});
}
function openCard(k){mark(true,{card:k},'#'+k);showCard(k)}
function closeCard(){
  if(history.state&&history.state.card)history.back();
  else{mark(false,{},location.pathname+(page==='picks'?'':'#'+page));dropCard()}
}
function dropCard(){
  var was=card.open?card.dataset.k:'';
  if(card.open)card.close();
  card.innerHTML='';
  /* Safari doesn't focus a tapped button, so it has nothing to go back to. */
  var b=was&&stage.querySelector('[data-card="'+was+'"]');
  if(b)b.focus({preventScroll:true});
}

/* ---------- addresses ---------- */
function route(first){
  var h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}
  if(h==='main')return;
  var to='picks',k='';
  BANDS.forEach(function(b){if(b.id===h)to=b.groups[0]});
  if(G[h]&&G[h].items.length)to=h;
  else if(byKey[h]){k=h;to=first||!history.state||!history.state.card?groupOf[h]:page}
  if(contents.open)contents.close();
  var a=at(page),b=at(to);page=to;
  if(first)draw(0);
  else if(a!==b&&!term())draw(b>a?1:-1,Math.abs(b-a));
  if(k)showCard(k);else dropCard();
  if(h==='inlab'){var s=$('inlab');if(s)s.scrollIntoView({block:'start'})}
}

/* ---------- search and filter ---------- */
var gone=0;
function typed(){
  clear.hidden=!q.value;
  clearTimeout(gone);gone=setTimeout(redraw,q.value?70:0);
}
function wipe(){q.value='';redraw();clear.hidden=true}
q.addEventListener('input',typed);
q.addEventListener('keydown',function(e){if(e.key==='Escape'&&q.value){e.preventDefault();wipe()}});
$('find').addEventListener('submit',function(e){e.preventDefault();clearTimeout(gone);redraw();q.blur()});
clear.addEventListener('click',function(){wipe();q.focus()});
function setFree(on){free=on;freeBtn.setAttribute('aria-pressed',String(on));redraw()}
freeBtn.addEventListener('click',function(){setFree(!free)});

/* ---------- tabs, contents, clicks, keys, swipes ---------- */
function tab(p,cls){return '<a href="'+href(p.id)+'" data-page="'+p.id+'" data-tab="'+p.id+'"'+(cls?' class="'+cls+'"':'')+' style="--c:var(--'+p.c+')">'+amp(p.s)+' <span></span></a>'}
tabs.innerHTML=PAGES.map(function(p,i){return tab(p,i&&p.c!==PAGES[i-1].c?'gap':'')}).join('');
contents.innerHTML='<div class="dlg-top"><h2 id="contentsTitle">Contents</h2><button class="x" type="button" data-close aria-label="Close contents">'+CROSS+'</button></div><ul><li class="wide">'+tab(PAGES[0])+'</li></ul>'
  +BANDS.map(function(b){return '<h3>'+amp(b.t)+'</h3><ul>'+b.groups.filter(function(id){return G[id].items.length}).map(function(id){return '<li>'+tab(G[id])+'</li>'}).join('')+'</ul>'}).join('');
bar.hidden=false;
$('totalCount').textContent=ALL.length+' entries';
$('prev').addEventListener('click',function(){step(-1)});
$('next').addEventListener('click',function(){step(1)});
$('openContents').addEventListener('click',function(){contents.showModal();contents.scrollTop=0});

document.addEventListener('click',function(e){
  var t=e.target,a=t.closest('[data-page]'),c;
  if(a){
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    var inTabs=tabs.contains(a);
    if(contents.open)contents.close();
    open(a.dataset.page,true,!inTabs);return;
  }
  if((c=t.closest('[data-card]'))){openCard(c.dataset.card);return}
  if((c=t.closest('[data-video]'))){
    var f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+c.dataset.video+'?autoplay=1&playsinline=1&rel=0';
    f.title=c.getAttribute('aria-label');f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;
    var box=c.parentNode;box.innerHTML='';box.appendChild(f);f.focus();return;
  }
  if(t.closest('[data-all]')){setFree(false);return}
  if(t.closest('[data-clear]')){wipe();q.focus();return}
  if(t.closest('[data-close]')||t===card||t===contents){ /* the dialog itself is only hit from its padding or the backdrop */
    var d=t.closest('dialog'),b=d.getBoundingClientRect();
    if(t===d&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)return;
    if(d===card)closeCard();else contents.close();
  }
});
card.addEventListener('cancel',function(e){e.preventDefault();closeCard()});
document.addEventListener('keydown',function(e){
  if(e.metaKey||e.ctrlKey||e.altKey||card.open||contents.open)return;
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable)return;
  if(e.key==='/'){e.preventDefault();q.focus();q.select()}
  else if(e.key==='ArrowRight')step(1);
  else if(e.key==='ArrowLeft')step(-1);
});
var tx=0,ty=0,tt=0;
stage.addEventListener('touchstart',function(e){var o=e.touches[0];tt=e.touches.length===1&&o.clientX>26&&o.clientX<innerWidth-26?Date.now():0;tx=o.clientX;ty=o.clientY},{passive:true});
stage.addEventListener('touchend',function(e){
  if(!tt||Date.now()-tt>700||term())return;
  var o=e.changedTouches[0],dx=o.clientX-tx,dy=o.clientY-ty;tt=0;
  if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*2)step(dx<0?1:-1);
},{passive:true});
addEventListener('popstate',function(){route(false)});
wide.addEventListener('change',redraw);

/* ---------- arrive ---------- */
var asked=/[?&]q=([^&]*)/.exec(location.search);
if(asked){try{q.value=decodeURIComponent(asked[1].replace(/\+/g,' '))}catch(e){}mark(false,{},location.pathname+location.hash)}
if('scrollRestoration' in history)history.scrollRestoration='auto';
route(true);
/* The cover opens once a visit, never over a link to somewhere specific. */
(function(){
  var seen=1;try{seen=sessionStorage.getItem('lab.notebook');sessionStorage.setItem('lab.notebook','1')}catch(e){}
  if(seen||calm.matches||location.hash||q.value||scrollY>10)return;
  var c=document.createElement('div');c.className='cover';c.setAttribute('aria-hidden','true');c.innerHTML='<p>The Notebook</p>';
  stage.appendChild(c);
  var off=function(){c.remove()};
  setTimeout(off,1400);['pointerdown','keydown','wheel','touchstart'].forEach(function(n){addEventListener(n,off,{once:true,passive:true})});
})();
})();
