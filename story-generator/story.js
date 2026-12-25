(() => {
'use strict';
const $=id=>document.getElementById(id),data=window.ideasData,engine=window.rollIdea;
const fields=[['concept','Concept','concepts'],['place','Place','places'],['character','Character','characters'],['object','Object','objects'],['constraint','Constraint','constraints'],['twist','Twist','twists'],['genre','Genre','genres'],['visualStyle','Visual style','visualStyles'],['emotion','Emotion','emotions'],['bonus','Bonus challenge','bonuses']];
const draftFields=['title','logline','opening','turn','ending','notes'];
const keys={work:'lab-story-workbench-v1',save:'lab-story-saved-v1',legacy:'lab-ideas-saved'};
let state={pieces:{},pins:{},options:{tone:'',local:false,light:false},draft:null,settingOverride:false,rolledOptions:{tone:'',local:false,light:false}};
let saved=[],legacy=[],storeUsable=true;
function status(message,error=false){const s=$('status');s.textContent=message;s.classList.toggle('error',error);}
function copy(x){return JSON.parse(JSON.stringify(x));}
function storageRead(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch(e){return null}}
function storageWrite(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(e){storeUsable=false;return false}}
function cleanPiece(p){const out={};for(const [k] of fields){if(typeof p?.[k]==='string')out[k]=p[k].slice(0,1500);}return out}
function cleanDraft(d){if(!d||typeof d!=='object')return null;const o={source:cleanPiece(d.source)};for(const k of draftFields)o[k]=typeof d[k]==='string'?d[k].slice(0,100000):'';return o}
function cleanOptions(o){return {tone:typeof o?.tone==='string'?o.tone:'',local:!!o?.local,light:!!o?.light}}
function cleanState(s){if(!s||typeof s!=='object')return null;const p=cleanPiece(s.pieces);if(!p.concept)return null;return {pieces:p,pins:Object.fromEntries(fields.filter(([k])=>s.pins?.[k]===true).map(([k])=>[k,true])),options:cleanOptions(s.options),draft:cleanDraft(s.draft),settingOverride:!!s.settingOverride,rolledOptions:cleanOptions(s.rolledOptions||s.options)}}
function commit(){const ok=storageWrite(keys.work,state);$('draft-indicator').textContent=ok?'Saved on this device':'Not saved — export to keep';return ok}
const remembered=cleanState(storageRead(keys.work));if(remembered)state=remembered;
const ss=storageRead(keys.save);if(Array.isArray(ss))saved=ss.filter(x=>x&&typeof x.id==='string'&&cleanState(x.state)).map(x=>({id:x.id,created:typeof x.created==='string'?x.created:'',label:typeof x.label==='string'?x.label.slice(0,200):'',state:cleanState(x.state)}));
const ls=storageRead(keys.legacy);if(Array.isArray(ls))legacy=ls.map(cleanPiece).filter(p=>p.concept);
$('count').textContent=data?fields.reduce((n,[,,pool])=>n+(data[pool]?.length||0),0).toLocaleString()+' curated fragments':'Prompt library unavailable';
if(!data||!engine){$('roll').disabled=true;status('The curated prompt library did not load. Reload this private preview.',true);return}
let tab='work';
function setTab(name,focus=true){tab=name;for(const k of ['work','draft','saves']){$(k).hidden=k!==name;$('tab-'+k).setAttribute('aria-selected',String(k===name));$('tab-'+k).tabIndex=k===name?0:-1;}
 if(name==='draft')renderDraft();if(name==='saves')renderSaved();if(focus)$('tab-'+name).focus();window.scrollTo({top:0,behavior:'instant'});}
const tabOrder=['work','draft','saves'];for(const k of tabOrder){const b=$('tab-'+k);b.onclick=()=>{if(k==='draft'&&!state.draft)startDraft(false);setTab(k)};b.onkeydown=e=>{const i=tabOrder.indexOf(k);let next;if(e.key==='ArrowRight')next=tabOrder[(i+1)%3];else if(e.key==='ArrowLeft')next=tabOrder[(i+2)%3];else if(e.key==='Home')next='work';else if(e.key==='End')next='saves';if(next){e.preventDefault();$('tab-'+next).click()}};}
function entryText(x){return typeof x==='string'?x:String(x?.text||'')}
function conceptSetting(text){return data.concepts.find(x=>entryText(x)===text)?.setting||''}
function options(){return {tone:state.options.tone||null,localMode:state.options.local,maxIntensity:state.options.light?2:null}}
// A view of the existing library, not a data migration. Exact strings fail closed
// when a future library revision changes them. Based on Gemini's #1227 review,
// narrowed further to avoid controlled facilities, after-hours access and hazards.
const localPlaces=new Set(["Parking garage stairwell", "Bus stop in the rain", "Hotel hallway", "Public library study room", "Park bench near a fountain", "Office break room", "Apartment building lobby", "Motel room", "Coin-operated laundry", "Storage unit", "Community center hallway", "Car parked in a driveway", "Used bookstore back aisle", "Coffee shop patio", "Stairwell landing", "Basement storage room", "Backyard patio at dusk", "Garage with door half-open", "Kitchen table set for one", "Porch swing", "Public library book return area", "Basement laundry room", "Empty dog park", "Apartment mailroom", "Office parking lot after everyone leaves", "Basement laundry room in an apartment building", "Community bulletin board wall (library/grocery)", "Dog park at dawn", "Side street with holiday lights still up", "The good room nobody sits in", "A kitchen mid-move, everything in boxes", "Church basement, folding chairs in a circle", "A driveway with one car too many", "The parents’ house, first visit back", "A motel room already lived in", "The apartment above the one you meant to visit", "Public library, the aisle nobody browses", "A porch light left on", "The passenger seat of a car that isn’t going anywhere", "A kitchen table at 2am", "A hallway outside a room you can’t go into yet", "Somebody else’s childhood bedroom, untouched", "A stairwell where the motion lights are slow", "The far end of a parking structure, level 4", "An unfinished basement with the lights on a timer", "Break room with a passive-aggressive sign", "A car wash, both people silent"]);
const localSettings=new Set(["The coffee shop, your usual seat", "A parked car outside the door", "A bus stop, no bus coming", "A table set for two", "An empty conference room", "An apartment doorway, flowers in hand", "A parked car outside a lit house", "A quiet table for two", "An apartment already emptied", "A stairwell after the alarm stops", "An apartment hallway, locked out", "A back step, key in hand", "Someone else’s kitchen, house-sitting"]);
const localPlaceOK=text=>localPlaces.has(text)||localSettings.has(text);
function localEntryOK(x){const t=x?.tags||{};return !t.cast?.includes('ensemble')&&(!t.budget?.length||t.budget.includes('micro'))&&t.accessible!==false}
function localLibrary(){const v={...data};for(const [,,pool] of fields){if(!['genres','visualStyles','emotions'].includes(pool))v[pool]=(data[pool]||[]).filter(localEntryOK)}
 v.places=v.places.filter(x=>localPlaces.has(entryText(x)));v.concepts=v.concepts.filter(x=>!x.setting||localSettings.has(x.setting));return v}
const filmable=localLibrary();
function fresh(){return engine(state.options.local?filmable:data,options()).text}
function useSetting(setting){return !!setting&&(!state.options.local||localPlaceOK(setting))}
function filtersPending(){return JSON.stringify(state.options)!==JSON.stringify(state.rolledOptions)}
function renderFilters(){const pending=filtersPending();$('filter-pending').hidden=!pending;$('roll').classList.toggle('pending-roll',pending);$('roll-label').textContent=pending?'Roll with new filters':'Roll idea';
 const blocked=state.options.local&&state.pieces.place&&!localPlaceOK(state.pieces.place);
 $('local-note').hidden=!blocked;$('local-note').textContent=state.pins.place?'Your pinned place is outside the Local shoot pool. Unpin it to choose an easier location.':'Current place is outside the Local shoot pool. Roll again for a more accessible location.'}
function filtersChanged(){state.options=cleanOptions({tone:$('tone').value,local:$('local').checked,light:$('light').checked});renderFilters();commit();status(filtersPending()?'Filters changed. Roll again to apply; pins will stay.':'Filters match your last full roll.')}
function flash(keys){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(const k of keys){const el=$('piece-'+k);el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}}
function rollAll(initial=false){const next=fresh(),old=state.pieces,changed=[];
 for(const [k] of fields){if(!state.pins[k]||!old[k]){if(next[k]!==old[k])changed.push(k);old[k]=next[k]||old[k]||'';}}
 const setting=conceptSetting(old.concept);
 if(!state.pins.place&&useSetting(setting)){old.place=setting;if(!changed.includes('place'))changed.push('place');state.settingOverride=false;}
 else state.settingOverride=!!(setting&&old.place&&setting!==old.place);
 state.rolledOptions=copy(state.options);renderPieces();commit();if(!initial){if(changed.length)flash(changed);status(changed.length?'New pieces rolled. Pinned pieces retained.':'All selected pieces are pinned, or the roll matched them.');}}
function rollOne(key){if(state.pins[key])return;
 let value='';for(let i=0;i<12;i++){const x=key==='place'&&state.options.local?engine({...filmable,concepts:[]},options()).text.place:fresh()[key];if(x&&x!==state.pieces[key]){value=x;break}if(x)value=x}
 if(value)state.pieces[key]=value;
 if(key==='concept'&&!state.pins.place){const setting=conceptSetting(state.pieces.concept);if(useSetting(setting))state.pieces.place=setting;else if(state.options.local&&!localPlaceOK(state.pieces.place))state.pieces.place=fresh().place;}
 const setting=conceptSetting(state.pieces.concept);state.settingOverride=!!(setting&&state.pieces.place&&setting!==state.pieces.place);
 renderPieces();commit();flash(key==='concept'?['concept','place']:[key]);status('Rolled '+fields.find(([k])=>k===key)[1].toLowerCase()+'. Other pieces retained.')}
function togglePin(key){if(state.pins[key])delete state.pins[key];else state.pins[key]=true;renderPieces();commit();status((state.pins[key]?'Pinned ':'Unpinned ')+fields.find(([k])=>k===key)[1].toLowerCase()+'.')}
function pinIcon(){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d','m15 3 6 6-4 2-2 5-2 2-2-4-7 7m0-9 2-2 5-2 2-4 2-1');p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.8');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');s.append(p);return s}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function button(text,cls,fn){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
const groups=[['Cast & setting','place','character','object'],['Conflict & genre','constraint','twist','genre'],['Visual & emotional direction','visualStyle','emotion','bonus']];const targets={};for(const [title,...members] of groups){const group=el('section','piece-group');group.append(el('h3','group-heading',title));for(const key of members)targets[key]=group;$('pieces').append(group)}
for(const [key,label] of fields.slice(1)){const part=el('article','piece'),head=el('div','piece-head'),h=el('h4','',label);part.id='card-'+key;const actions=el('div','piece-actions'),pin=button('','pin',()=>togglePin(key));pin.id='pin-'+key;pin.setAttribute('aria-label','Pin '+label.toLowerCase());pin.append(pinIcon(),el('span','','Pin'));const reroll=button('↻','piece-roll',()=>rollOne(key));reroll.id='roll-'+key;reroll.setAttribute('aria-label','Roll '+label.toLowerCase()+' again');actions.append(pin,reroll);head.append(h,actions);const val=el('p','value');val.id='piece-'+key;part.append(head,val);targets[key].append(part)}
$('pin-concept').onclick=()=>togglePin('concept');$('roll-concept').onclick=()=>rollOne('concept');
function renderPieces(){for(const [key,label] of fields){const pin=$('pin-'+key);$('piece-'+key).textContent=state.pieces[key]||'Not chosen yet';pin.setAttribute('aria-pressed',String(!!state.pins[key]));pin.setAttribute('aria-label',(state.pins[key]?'Unpin ':'Pin ')+label.toLowerCase());pin.querySelector('span').textContent=state.pins[key]?'Pinned':'Pin';$('roll-'+key).disabled=!!state.pins[key];$('card-'+key)?.classList.toggle('is-pinned',!!state.pins[key]);}
 const n=fields.filter(([key])=>state.pins[key]).length;$('pin-total').textContent=n?n+' of '+fields.length+' pieces pinned':'Nothing pinned yet.';
 const setting=conceptSetting(state.pieces.concept),note=$('setting-note');note.hidden=!(setting&&state.pieces.place!==setting);note.textContent='The concept originally names a different setting: '+setting+'. Your chosen place is retained; decide if the change fits when writing.';
 $('tone').value=state.options.tone;$('local').checked=state.options.local;$('light').checked=state.options.light;$('draft-dot').hidden=!state.draft;renderFilters();}
$('tone').onchange=$('local').onchange=$('light').onchange=filtersChanged;$('roll').onclick=()=>rollAll();
function draftFromBrief(){return {source:copy(state.pieces),title:'',logline:state.pieces.concept,opening:'',turn:'',ending:'',notes:''}}
function startDraft(open=true){if(!state.draft){state.draft=draftFromBrief();commit();$('draft-dot').hidden=false}if(open)setTab('draft')}
function unsavedWrittenDraft(){return state.draft&&draftFields.some(k=>k==='logline'?state.draft[k]!==state.draft.source.concept:!!state.draft[k]?.trim())&&!saved.some(x=>JSON.stringify(x.state.draft)===JSON.stringify(state.draft))}
$('new-draft').onclick=()=>{if(unsavedWrittenDraft()&&!confirm('Start a new draft? Your unsaved writing will be replaced. Save a snapshot first if you want to keep it.'))return;state.draft=draftFromBrief();commit();renderDraft();$('title').focus();status('New draft created from the current brief. Saved snapshots stay unchanged.')};
$('start-draft').onclick=()=>startDraft();
function renderDraft(){if(!state.draft)startDraft(false);for(const k of draftFields)$(k).value=state.draft[k]||'';
 const dl=$('reference');dl.replaceChildren();for(const [key,label] of fields){if(state.draft.source?.[key])dl.append(el('dt','',label),el('dd','',state.draft.source[key]))}
 $('draft-indicator').textContent=storeUsable?'Private browser draft':'Export to keep your draft'}
for(const k of draftFields)$(k).addEventListener('input',()=>{if(!state.draft)return;state.draft[k]=$(k).value;if(!commit())status('Draft is in this session only; export it to keep a copy.',true)});
$('use-current').onclick=()=>{if(!state.draft)return;state.draft.source=copy(state.pieces);commit();renderDraft();status('Brief reference updated. Your written story stays unchanged.')};
const signature=s=>JSON.stringify(cleanState(s));
function snapshot(preferDraft){let payload=copy(state);if(!preferDraft)payload.draft=null;const label=(preferDraft?payload.draft?.title?.trim():'')||payload.pieces?.concept||'Untitled';
 const item={id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2),created:new Date().toISOString(),label:label.slice(0,160),state:payload};
 const duplicate=saved.find(x=>signature(x.state)===signature(payload));if(duplicate){status('That snapshot is already in Saved.');return}
 const next=[item,...saved];if(storageWrite(keys.save,next)){saved=next;renderSaved();status(preferDraft?'Draft snapshot saved on this device.':'Idea saved on this device.')}else status('Could not save in this browser. Export a file instead.',true);}
$('save-brief').onclick=()=>snapshot(false);$('save-draft').onclick=()=>snapshot(true);
function displayDate(s){const d=new Date(s);return Number.isNaN(+d)?'':d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}
function loadSnapshot(s,replacementApproved=false){const clean=cleanState(s);if(!clean)return;if(!replacementApproved&&unsavedWrittenDraft()&&JSON.stringify(state.draft)!==JSON.stringify(clean.draft)&&!confirm('Open this working copy and replace your unsaved writing? Save a snapshot first to keep it.'))return;state=copy(clean);renderPieces();commit();setTab(state.draft?'draft':'work');status('Opened a working copy. The saved snapshot is unchanged.')}
function deleteSaved(id){if(!confirm('Remove this saved snapshot? Your current working copy stays unchanged.'))return;const next=saved.filter(x=>x.id!==id);if(storageWrite(keys.save,next)){saved=next;renderSaved();$('tab-saves').focus();status('Removed the saved snapshot.')}else status('Could not remove the snapshot.',true)}
function makeSavedRow(name,meta,open,del){const row=el('article','saved-row'),info=el('div'),acts=el('div','saved-acts');info.append(el('h3','',name),el('p','',meta));acts.append(button('Open','secondary',open));if(del)acts.append(button('Remove','secondary',del));row.append(info,acts);return row}
function renderSaved(){const list=$('saved-list');list.replaceChildren();if(!saved.length)list.append(el('p','saved-empty','No saved ideas yet. Create a brief or draft and save a snapshot.'));
 for(const x of saved){const g=x.state.pieces.genre||'Any genre',meta=(x.state.draft?'Draft snapshot':'Idea snapshot')+' · '+g+(x.created?' · '+displayDate(x.created):'');list.append(makeSavedRow(x.label,meta,()=>loadSnapshot(x.state),()=>deleteSaved(x.id)))}
 $('save-count').textContent=String(saved.length+legacy.length);$('legacy-panel').hidden=!legacy.length;const l=$('legacy-list');l.replaceChildren();for(const p of legacy)l.append(makeSavedRow(p.concept,'Legacy idea · '+(p.genre||'Any genre'),()=>loadSnapshot({pieces:p,pins:{},options:{},draft:null}),null))}
function asBrief(p){return '# Story brief\n\n'+fields.filter(([k])=>p[k]).map(([k,label])=>'## '+label+'\n\n'+p[k]).join('\n\n')+'\n\n---\nLaB Media curated Story Generator\n'}
function asDraft(d){return '# '+(d.title.trim()||'Untitled story')+'\n\n## Logline\n\n'+d.logline+'\n\n## Opening\n\n'+d.opening+'\n\n## Turning point\n\n'+d.turn+'\n\n## Ending\n\n'+d.ending+'\n\n## Scenes, dialogue or shot notes\n\n'+d.notes+'\n\n---\n\n'+asBrief(d.source)}
function plainBrief(p){return fields.filter(([k])=>p[k]).map(([k,label])=>label+': '+p[k]).join('\n\n')+'\n\nRolled at labmedia.work/story-generator/'}
const linkLimit=18000;
function shareURL(){const normalized=cleanState(state);const payload={pieces:normalized.pieces,pins:normalized.pins,options:normalized.options,rolledOptions:normalized.rolledOptions};
 const bytes=new TextEncoder().encode(JSON.stringify(payload));const encoded=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 if(encoded.length>linkLimit)throw new Error('This brief is too long for a link. Copy it as text instead.');
 const url=new URL(location.pathname,location.origin);url.hash='story1='+encoded;return url.href}
function readShared(hash){const encoded=hash.slice(8);if(!encoded||encoded.length>linkLimit||!/^[A-Za-z0-9_-]+$/.test(encoded))throw new Error('Invalid share link.');
 const binary=atob(encoded.replace(/-/g,'+').replace(/_/g,'/'));const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,b=>b.charCodeAt(0))));
 if(!x||!x.pieces||!fields.every(([k])=>x.pieces[k]===undefined||typeof x.pieces[k]==='string'&&x.pieces[k].length<=1500))throw new Error('Invalid share link.');
 const clean=cleanState({pieces:x.pieces,pins:x.pins,options:x.options,rolledOptions:x.rolledOptions,draft:null});if(!clean)throw new Error('Invalid share link.');return clean}
function showCopyFallback(value,label){$('copy-fallback').hidden=false;$('copy-label').textContent=label;$('copy-value').value=value;$('copy-value').focus();$('copy-value').select();status('Clipboard unavailable. The text is selected; copy it manually.',true)}
async function copyValue(value,label){$('copy-fallback').hidden=true;try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(value);status(label+' copied.');}catch(e){showCopyFallback(value,label)}}
$('copy-text').onclick=()=>copyValue(plainBrief(state.pieces),'Brief');
$('copy-link').onclick=()=>{try{copyValue(shareURL(),'Share link')}catch(e){status(e.message,true)}};
$('copy-close').onclick=()=>{$('copy-fallback').hidden=true;$('copy-link').focus()};
function download(filename,body,type='text/markdown'){const url=URL.createObjectURL(new Blob([body],{type})),a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status('Export created. Check Downloads or your browser’s save sheet.')}
function fileBase(title){return (title||'lab-story').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64)||'lab-story'}
$('export-brief').onclick=()=>download('story-brief.md',asBrief(state.pieces));$('export-draft').onclick=()=>{if(state.draft)download(fileBase(state.draft.title)+'.md',asDraft(state.draft))};$('export-json').onclick=()=>download(fileBase(state.draft?.title)+'.json',JSON.stringify({format:'lab-story-project-v1',state},null,2),'application/json');
$('import-file').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>2000000)throw Error('File is too large.');const x=JSON.parse(await file.text());if(x.format!=='lab-story-project-v1'||!cleanState(x.state))throw Error('Not a valid Story Generator project.');if(!confirm('Open this project as the working copy? Save your current work first if you need it.'))return;loadSnapshot(x.state,true);status('Imported editable working copy.')}catch(err){status('Could not import: '+err.message,true)}finally{e.target.value=''}};
// Restore links without replacing existing private writing or saved snapshots.
function openShared(){if(location.hash.startsWith('#story1=')){try{const incoming=readShared(location.hash);state={...incoming,draft:state.draft};renderPieces();commit();setTab('work',false);status('Opened the shared brief. Your private draft and saved ideas are unchanged.');return true}catch(e){status('This story link could not be opened. Your work is unchanged.',true);return false}}return false}
window.addEventListener('hashchange',()=>{if(openShared()||openLegacy())clearShareHash()});
function clearShareHash(){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}

function hashText(text){let h=5381;for(let i=0;i<text.length;i++)h=((h<<5)+h+text.charCodeAt(i))>>>0;return h.toString(36)}
function openLegacy(){if(!location.hash.startsWith('#b='))return false;
 const parts=location.hash.slice(3).split('.'),found={};
 for(let i=0;i<fields.length;i++){const [k,,pool]=fields[i],arr=data[pool]||[],part=parts[i];
 if(!part)continue;const lines=arr.map(entryText);if(k==='place'&&found.concept){const setting=conceptSetting(found.concept);if(setting)lines.push(setting)}
 let match=lines.find(x=>hashText(x)===part)||(typeof rewordedIdeas!=='undefined'&&lines.includes(rewordedIdeas[part])?rewordedIdeas[part]:undefined);
 if(!match&&part.startsWith('~')&&part.length<=2400){const words=new Map();for(const line of lines)for(const word of line.split(/\s+/))words.set(hashText(word),word);const tokens=part.slice(1).split('-').map(x=>words.get(x));if(tokens.every(Boolean))match=tokens.join(' ')}
 if(match)found[k]=match}
 if(!found.concept){status('This legacy link could not be opened. Your work is unchanged.',true);return false}
 state.pieces=found;state.pins={};state.rolledOptions=copy(state.options);renderPieces();commit();setTab('work',false);status('Opened a legacy brief link. Some entries may no longer resolve; roll to fill gaps.');return true}
if(openShared()||openLegacy())clearShareHash();else if(!state.pieces.concept)rollAll(true);else renderPieces();renderSaved();
})();
