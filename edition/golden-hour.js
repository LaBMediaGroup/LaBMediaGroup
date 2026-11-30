(() => {
  const finder = document.querySelector('#goldFinder');
  if (!finder || !window.LaBSun) return;
  const date = finder.querySelector('#goldDate');
  const range = finder.querySelector('#goldTime');
  const open = document.querySelector('.gold-open');
  const {latitude,longitude,timeZone} = LaBSun.detroit;
  const clock = new Intl.DateTimeFormat('en-US',{timeZone,hour:'numeric',minute:'2-digit'});
  const military = new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const phaseNames = {'golden-evening':'Evening gold','blue-dusk':'Blue hour',night:'After dark',daylight:'Daylight'};
  const stamp = new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
  const today = Object.fromEntries(stamp.formatToParts(new Date()).map(p=>[p.type,p.value]));
  let day;
  function readTime() {
    const offset = Number(range.value);
    const moment = new Date(Math.round(day.sunset.getTime()/60000)*60000+offset*60000);
    const sun = LaBSun.position(moment,latitude,longitude);
    const phase = LaBSun.phaseAt(moment,day);
    const bearing = Math.round(sun.azimuth)%360+'° '+LaBSun.direction(sun.azimuth);
    const remaining = offset===0 ? 'At sunset' : Math.abs(offset)+' min '+(offset<0?'to sunset':'after sunset');
    finder.querySelector('#goldClock').textContent=clock.format(moment);
    finder.querySelector('#goldPhase').textContent=phaseNames[phase];
    finder.querySelector('#goldBearing').textContent='Sun bearing · '+bearing;
    finder.querySelector('#goldLeft').textContent=remaining;
    range.setAttribute('aria-valuetext',clock.format(moment)+', '+remaining+', sun '+bearing);
    finder.style.setProperty('--bearing',sun.azimuth+'deg');
    finder.style.setProperty('--dusk',Math.min(.88,Math.max(0,(7-sun.elevation)/15)));
    finder.style.setProperty('--scrub',(offset-Number(range.min))/(Number(range.max)-Number(range.min))*100+'%');
    const [h,m]=military.format(moment).split(':').map(Number);
    const query=new URLSearchParams({place:'detroit',date:date.value,minute:h*60+m,light:'golden'});
    open.href='/sun.html?'+query+'#shoot-planner';
  }
  function readDate() {
    if (!date.value || !date.validity.valid) date.value=day?.date || [today.year,today.month,today.day].join('-');
    day=LaBSun.getDay(date.value,latitude,longitude);
    range.value=Math.round((day.eveningGoldenStart-day.sunset)/120000);
    finder.querySelector('#goldSunset').textContent='Sunset · '+clock.format(day.sunset);
    readTime();
  }
  date.value=[today.year,today.month,today.day].join('-');
  date.addEventListener('change',readDate);
  range.addEventListener('input',readTime);
  readDate();
  finder.hidden=false;
})();
