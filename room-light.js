const select = id => document.getElementById(id);
const frame = select('portrait');
const stateButtons = [...document.querySelectorAll('[data-fill]')];
const inputs = [...document.querySelectorAll('[data-take]')];
const original = {
  alt: frame.alt, look: select('look').textContent, placement: select('placement').textContent,
  desc: select('layout-desc').textContent
};
const interview = lightLessons.interview;
interview.views = [original.look,'Look at the far eye and cheek. More shadow detail is visible while the key-side exposure stays steady.'];
interview.placement = [original.placement,'Keep the LiteMat and camera exposure fixed. Aim the GVM into a white surface on camera-right. In CCT mode, match the key color, then bring the left BRG dial up from low until the eye reads.'];
const photos = new Map();
let active = 'interview', state = 0, personal = false;
function pair() {
  if (!photos.has(active)) photos.set(active, [null, null]);
  return photos.get(active);
}
function plate(id, i) {
  const file = id === 'interview' ? ['interview-key','interview-fill'][i] : id + (i ? '-change' : '-base');
  return '/edition/light-study/' + file + '.webp';
}
function showFrame() {
  const data = lightLessons[active];
  frame.src = personal ? pair()[state] : plate(active,state);
  frame.alt = personal ? 'Your test frame: ' + data.states[state] : data.views[state];
  document.querySelector('figcaption').textContent = personal ? 'Your camera view' : active === 'interview' ? 'Illustrative interview frame' : '3D study · Locked exposure';
  select('example').hidden = !personal;
  select('look').textContent = (personal ? 'Reference to compare with your take: ' : '') + data.views[state];
}
function showTakes() {
  inputs.forEach((input,i) => {
    const label = lightLessons[active].states[i];
    input.parentElement.querySelector('strong').textContent = label;
    input.setAttribute('aria-label','Choose photo for ' + label);
    const preview = input.parentElement.querySelector('img');
    preview.hidden = !pair()[i];
    preview.alt = 'Your take: ' + label;
    if (pair()[i]) preview.src = pair()[i];
    else preview.removeAttribute('src');
  });
  select('compare').hidden = !pair().every(Boolean);
}
function drawPlan() {
  const data = lightLessons[active];
  const isInterview = active === 'interview';
  select('interview-plan').hidden = !isInterview;
  select('study-plan').hidden = isInterview;
  select('bounce').toggleAttribute('hidden',!state);
  select('layout-desc').textContent = state ? 'LiteMat to camera-left. The GVM on camera-right bounces off a white surface toward the face.' : original.desc;
  select('placement').textContent = data.placement[state];
  if (isInterview) return;
  const marks = data.plot[state];
  // Positions use the same camera-left/right convention and source centres as the renders.
  const project = ([x,y]) => [190+x*115,105-y*86];
  const marked = marks.map((m,i) => {
    const [x,y] = project(m);
    const [tx,ty] = m[3] === 'bounce' ? project(marks[1]) : [190,105];
    const color = m[3] === 'flag' ? '#25332d' : i ? '#246764' : '#97452c';
    const path = ['flag','ceiling'].includes(m[3]) ? '' : '<path d="M'+x+' '+y+'L'+tx+' '+ty+'" stroke="'+color+'" stroke-width="2" stroke-dasharray="4 4" marker-end="url(#aim-arrow)"/>';
    const offset = m[3] === 'ceiling' ? 24 : 0;
    return path+'<g transform="translate('+ (x+offset)+' '+(y-offset)+')"><circle r="11" fill="'+color+'"/><text y="4" text-anchor="middle" class="plot-number">'+(i+1)+'</text></g>';
  });
  select('plot-marks').innerHTML = marked.join('');
  select('plot-list').replaceChildren(...marks.map(m => {
    const li=document.createElement('li');li.textContent=m[2];return li;
  }));
  select('study-desc').textContent = data.placement[state];
}
function setState(i) {
  state=i;
  stateButtons.forEach((b,n) => {
    b.textContent = lightLessons[active].states[n];
    b.setAttribute('aria-pressed',String(i === n));
  });
  showFrame();
  drawPlan();
}
function fillLesson(id, remember=true) {
  active=id;personal=false;
  const data=lightLessons[id];
  document.querySelectorAll('[data-lesson]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lesson===id)));
  select('lesson-title').textContent=data.title;
  select('kit').textContent=data.kit;
  select('steps').replaceChildren(...data.steps.map(step => {const li=document.createElement('li');li.textContent=step;return li;}));
  for (const field of ['why','fix','sub']) select(field).textContent=data[field];
  select('references').replaceChildren(...data.sources.map(key => {
    const [title,url]=lightSources[key]; const a=document.createElement('a');a.href=url;a.textContent=title;return a;
  }));
  for (const el of document.querySelectorAll('[data-interview-only]')) el.hidden = id!=='interview';
  inputs.forEach(el=>{el.value='';});
  select('photo-status').textContent='';
  showTakes();
  setState(0);
  if (remember) history.replaceState(null,'','#'+id);
}
for (const [id,lesson] of Object.entries(lightLessons)) {
  const btn=document.createElement('button');btn.type='button';btn.dataset.lesson=id;
  const img=new Image();img.src=plate(id,1);img.alt='';img.width=160;img.height=100;
  const label=document.createElement('span');label.textContent=lesson.title;
  btn.append(img,label);
  btn.addEventListener('click',()=>fillLesson(id));
  select('looks').append(btn);
}
select('available').addEventListener('change',e=>{
  const filter=e.target.value;
  const matches=Object.keys(lightLessons).filter(id=>!filter || lightLessons[id].tags.includes(filter));
  for (const btn of document.querySelectorAll('[data-lesson]')) btn.hidden=!matches.includes(btn.dataset.lesson);
  if (!matches.includes(active)) fillLesson(matches[0]);
  select('found').textContent=matches.length+' '+(matches.length===1?'look':'looks');
  select('looks').scrollLeft=0;
});
stateButtons.forEach((btn,i)=>btn.addEventListener('click',()=>setState(i)));
select('compare').addEventListener('click',()=>{
  personal=true;showFrame();stateButtons[state].focus({preventScroll:true});frame.scrollIntoView({block:'start'});
});
select('example').addEventListener('click',()=>{personal=false;showFrame();stateButtons[state].focus();});
inputs.forEach((input,i)=>{
  let generation=0;
  input.addEventListener('change',async()=>{
    const file=input.files[0];if(!file)return;
    const ticket=++generation, id=active, slots=pair();
    const url=URL.createObjectURL(file), candidate=new Image();candidate.src=url;
    try {await candidate.decode();}
    catch {
      URL.revokeObjectURL(url);
      if (ticket===generation && id===active) {
        input.value=''; select('photo-status').textContent='This browser could not open that photo. Try a JPEG, PNG or screenshot.';
      }
      return;
    }
    if(ticket!==generation){URL.revokeObjectURL(url);return;}
    if(slots[i])URL.revokeObjectURL(slots[i]);
    slots[i]=url;
    if(id===active){
      select('photo-status').textContent='';showTakes();if(personal)showFrame();
    }
  });
});
const initial=location.hash.slice(1);
fillLesson(Object.hasOwn(lightLessons,initial)?initial:'interview',false);

const selectedLook = document.querySelector('[data-lesson][aria-pressed="true"]');
select('looks').scrollLeft = selectedLook.getBoundingClientRect().left - select('looks').getBoundingClientRect().left;
