(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const date = $('sunDate'), time = $('timeSlider'), plot = $('plot');
  const presets = {
    detroit: {...LaBSun.detroit, name:'Detroit, MI'},
    shelby: {latitude:42.67, longitude:-83.03, timeZone:'America/Detroit', name:'Shelby Township, MI'}
  };
  const windows = [
    ['dawnBlue','blue-dawn','civilDawn','sunrise','Dawn blue'],
    ['morningGold','golden-morning','sunrise','morningGoldenEnd','Morning gold'],
    ['eveningGold','golden-evening','eveningGoldenStart','sunset','Evening gold'],
    ['duskBlue','blue-dusk','sunset','civilDusk','Dusk blue']
  ];
  const directions = ['N','NE','E','SE','S','SW','W','NW'];
  const wrap = degrees => (degrees % 360 + 360) % 360;
  const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
  let place = params.get('place') === 'detroit' ? 'detroit' : 'shelby';
  let currentBearing=0;
  const aims=[...document.querySelectorAll("[data-aim]")];
  let site = presets[place], day, weather, requestId=0, locationId=0;
  const initialHeading=Number(params.get('camera') ?? 180);
  let heading=Number.isFinite(initialHeading)?wrap(Math.round(initialHeading)):180;
  let clock, parts, calendar;
  const svgNS='http://www.w3.org/2000/svg';
  for(let i=0;i<72;i++){
    const mark=document.createElementNS(svgNS,'path');
    mark.setAttribute('d',i%6===0?'M0-90v-7':'M0-90v-3');
    mark.setAttribute('transform','rotate('+i*5+')');
    $('tickMarks').append(mark);
  }

  function formatters(){
    const tz={timeZone:site.timeZone};
    clock=new Intl.DateTimeFormat('en-US',{...tz,hour:'numeric',minute:'2-digit'});
    calendar=new Intl.DateTimeFormat('en-CA',{...tz,year:'numeric',month:'2-digit',day:'2-digit'});
    parts=new Intl.DateTimeFormat('en-GB',{...tz,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'});
  }
  function wall(instant){
    return Object.fromEntries(parts.formatToParts(instant).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
  }
  function minuteOf(instant){const p=wall(instant);return p.hour*60+p.minute}
  function momentAt(value){
    const [y,m,d]=date.value.split('-').map(Number);
    const target=Date.UTC(y,m-1,d,0,value);
    let instant=target;
    for(let i=0;i<2;i++){
      const p=wall(instant);
      instant+=target-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute);
    }
    return new Date(instant);
  }
  function windowTime(row){return clock.format(day[row[2]])+' – '+clock.format(day[row[3]])}
  function midpoint(row){return minuteOf(new Date((day[row[2]].getTime()+day[row[3]].getTime())/2))}
  function save(){
    const url=new URL(location.href);
    url.searchParams.set('date',date.value);
    url.searchParams.set('camera',heading);
    if(place==='local'){url.searchParams.delete('place');url.searchParams.delete('minute')}
    else {url.searchParams.set('place',place);url.searchParams.set('minute',time.value)}
    history.replaceState(null,'',url);
  }
  function planDay(value){
    if(!date.value)date.value=calendar.format(new Date());
    day=LaBSun.getDay(date.value,site.latitude,site.longitude);
    const supported=!!day && windows.every(row=>day[row[2]] && day[row[3]]);
    $('sunStage').hidden=$('schedule').hidden=!supported;
    $('manualPlan').hidden=true;
    $('zone').textContent=site.timeZone.replaceAll('_',' ');
    if(!supported){day=null;$('plannerStatus').textContent='A complete set of twilight windows is unavailable here on this date. Try another day or location.';return}
    $('plannerStatus').textContent='';
    for(const row of windows){
      const button=$(row[0]);
      button.querySelector('strong').textContent=windowTime(row);
      button.querySelector('small').textContent=Math.round((day[row[3]]-day[row[2]])/60000)+' min';
    }
    const boundaries=['civilDawn','sunrise','morningGoldenEnd','eveningGoldenStart','sunset','civilDusk'];
    const colors=['#384b62','#91aaca','#f3ae5e','#e6d9a9','#f3ae5e','#91aaca','#384b62'];
    const stops=boundaries.flatMap((key,i)=>{
      const at=(minuteOf(day[key])/1439*100).toFixed(2)+'%';
      return [colors[i]+' '+at,colors[i+1]+' '+at];
    });
    time.style.setProperty('--track','linear-gradient(to right,'+stops.join(',')+')');
    time.value=value ?? midpoint(windows[2]);
    draw();save();
  }
  function reading(label,value){
    const group=document.createElement('div'),term=document.createElement('dt'),description=document.createElement('dd');
    term.textContent=label;description.textContent=value;group.append(term,description);return group;
  }
  let pinned=null, other=null, showingA=false;
  function draw(){
    if(!day)return;
    const value=Number(time.value),moment=momentAt(value);
    if(pinned&&(pinned.date!==date.value||pinned.site!==site))pinned=other=null,showingA=false;
    if(showingA&&pinned&&(value!==pinned.minute||heading!==pinned.heading))showingA=false;
    updateShotLabel();

    const sun=LaBSun.position(moment,site.latitude,site.longitude),phase=LaBSun.phaseAt(moment,day);
    const row=windows.find(row=>row[1]===phase);
    const label=row?row[4]:phase==='night'?'Night':'Daylight';
    const above=sun.elevation>0;
    const bearing=wrap(Math.round(sun.azimuth))+'° '+LaBSun.direction(sun.azimuth);
    currentBearing=sun.azimuth;
    const cameraDir=LaBSun.direction(heading);
    const separation=Math.abs(wrap(heading-sun.azimuth+180)-180);
    const lighting=separation<45?'Front light':separation>135?'Backlight':'Side light';
    const description={ 'Front light':'The sun is behind the camera, lighting the front of your subject.',Backlight:'The sun is behind your subject. Look for a bright edge or a silhouette.','Side light':'The sun crosses the frame, bringing out texture and shape.'};
    $('sunStage').dataset.phase=phase;
    $('phaseVal').textContent=label;
    $('skyTime').textContent=clock.format(moment);
    const delta=Math.round((day.sunset-moment)/60000);
    const duration=Math.abs(delta),hours=Math.floor(duration/60),mins=duration%60;
    $('selectedMoment').textContent=delta===0?'At sunset':(hours?hours+'h ':'')+mins+'m '+(delta>0?'until sunset':'after sunset');
    $('angle').textContent=above?lighting:phase==='night'?'After dark':'Twilight';
    const overcast=weather && weather.cloud_cover>=85 && date.value===calendar.format(new Date());
    const frame=above?({'Front light':'front','Side light':'side',Backlight:'back'}[lighting]):'blue';
    $('sunStage').dataset.frame=frame;
    $('sunStage').dataset.flip=String(frame==='side' && wrap(sun.azimuth-heading)>180);
    $('mapBearing').textContent=above?'Sun '+bearing:'Sun below horizon';
    for(const button of aims){
      button.disabled=!above;
      button.setAttribute('aria-pressed',String(button.dataset.aim===frame));
    }
    $('angleNote').textContent=above?(overcast?'Overcast now. The sun lies at '+bearing+', but cloud may soften the shadows.':description[lighting]):'The sun is below the horizon. Plan for skylight and practical lights.';
    $('lightRay').style.display=$('shade').style.display=$('sunBearing').style.display=above?'':'none';
    $('lightRay').setAttribute('transform','rotate('+sun.azimuth+')');
    $('sunBearing').setAttribute('transform','rotate('+sun.azimuth+')');
    $('shade').setAttribute('transform','rotate('+sun.azimuth+')');
    const length=above?1/Math.tan(sun.elevation*Math.PI/180):0;
    const tip=clamp(length*13,0,88).toFixed(1);
    $('castShadow').setAttribute('d','M-4 0H4L3 '+tip+'H-3Z');
    $('camera').setAttribute('transform','rotate('+heading+')');
    $('cameraVal').textContent=cameraDir;
    $('cameraVal').setAttribute('aria-label',heading+' degrees, '+cameraDir);
    $('plotDesc').textContent='North is up. Camera '+heading+'° '+cameraDir+'. Sun '+bearing+', '+sun.elevation.toFixed(1)+'° elevation. '+$('angle').textContent+'.';
    $('earlier').disabled=value===0;$('later').disabled=value===1439;
    time.setAttribute('aria-valuetext',$('skyTime').textContent+', '+label+', '+$('angle').textContent);
    for(const entry of windows)$(entry[0]).setAttribute('aria-pressed',String(entry===row));
    const next = row || windows.find(entry => day[entry[2]] > moment);
    $('windowTitle').textContent = row ? 'Current light window' : 'Next light window';
    $('windowName').textContent = next ? next[4] : 'No more today';
    $('windowTime').textContent = next ? windowTime(next) : 'Choose the next shoot date';
    $('quickElev').textContent = sun.elevation.toFixed(1)+'°';
    $('quickAzim').textContent = bearing;
    $('quickRise').textContent = clock.format(day.sunrise);
    $('quickSet').textContent = clock.format(day.sunset);
    const moon=LaBSun.moonPhase(moment);
    const kelvin=phase==='night'?null:phase.startsWith('blue')?9000+Math.abs(sun.elevation)*280:
      phase.startsWith('golden')?2850+Math.max(0,sun.elevation)*210:clamp(5000+sun.elevation*20,5200,5800);
    $('readings').replaceChildren(reading('Sun bearing',bearing),reading('Sun height',sun.elevation.toFixed(1)+'°'),
      reading('Shadow of a 1 m subject',above?length.toFixed(1)+' m':'No direct shadow'),
      reading('Clear-sky color estimate',kelvin?Math.round(kelvin/100)*100+' K':'After dark'),
      reading('Sunrise',clock.format(day.sunrise)),reading('Sunset',clock.format(day.sunset)),
      reading('Solar noon',clock.format(day.solarNoon)),reading('Moon',moon.label+' · '+Math.round(moon.illumination*100)+'%'));
  }
  async function conditions(){
    const id=++requestId;weather=null;$('weather').textContent='Checking current conditions…';
    const query=new URLSearchParams({latitude:site.latitude,longitude:site.longitude,current:'wind_speed_10m,wind_gusts_10m,cloud_cover',wind_speed_unit:'mph'});
    try{
      const response=await fetch('https://api.open-meteo.com/v1/forecast?'+query);
      if(!response.ok)throw Error();
      const {current}=await response.json();
      if(id!==requestId)return;
      if(!current || ![current.wind_speed_10m,current.wind_gusts_10m,current.cloud_cover].every(Number.isFinite))throw Error();
      weather=current;
      $('weather').textContent='Current conditions · Wind '+Math.round(current.wind_speed_10m)+' mph, gusts '+Math.round(current.wind_gusts_10m)+' mph, cloud cover '+current.cloud_cover+'%.';
      draw();
    }catch{if(id===requestId)$('weather').textContent='Current weather unavailable. Solar times are calculated locally.'}
  }
  function selectPlace(key,location){
    place=key;site=location;$('place').value=key;formatters();weather=null;
    planDay(Number(time.value));conditions();
  }
  $('place').onchange=()=>{
    const key=$('place').value,id=++locationId;
    if(key!=='local'){selectPlace(key,presets[key]);return}
    const denied=()=>{if(id===locationId){$('place').value=place;$('plannerStatus').textContent='Couldn’t get your location. Currently using '+site.name+'.'}};
    if(!navigator.geolocation){denied();return}
    $('plannerStatus').textContent='Locating your shoot…';
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(id===locationId)selectPlace('local',{name:'My location',latitude:coords.latitude,longitude:coords.longitude,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone});
    },denied,{timeout:10000});
  };
  function setMinute(value){time.value=clamp(value,0,1439);draw();save()}
  function setHeading(value,persist=true){const next=wrap(Math.round(value));if(next===heading)return;heading=next;draw();if(persist)save()}
  const takeShot=()=>({minute:Number(time.value),heading,date:date.value,site});
  function updateShotLabel(){
    const toggle=$('shotToggle');
    toggle.textContent=!pinned?'Pin shot A':showingA?'Back to shot B':'View shot A';
    toggle.title=!pinned?'Pin this time and camera angle':showingA?'Restore the shot you were just editing':'Compare against your pinned time and camera angle';
    toggle.setAttribute('aria-pressed',String(showingA));
    $('shotForget').hidden=!pinned;
    $('shotStatus').textContent=pinned?(showingA?'Viewing A':'A pinned')+' · '+clock.format(momentAt(pinned.minute))+' · '+pinned.heading+'°':'';
  }
  function restoreShot(shot){
    heading=shot.heading;
    time.value=shot.minute;
    draw();save();
  }
  $('shotToggle').onclick=()=>{
    if(!day)return;
    if(!pinned){pinned=takeShot();updateShotLabel();return}
    if(showingA&&other){showingA=false;restoreShot(other);return}
    other=takeShot();showingA=true;restoreShot(pinned);
  };
  $('shotForget').onclick=()=>{pinned=other=null;showingA=false;updateShotLabel();$('shotToggle').focus()};
  $('timeNow').onclick=()=>{
    const now=new Date();
    date.value=calendar.format(now);
    planDay(minuteOf(now));
  };
  $('earlier').onclick=()=>setMinute(Number(time.value)-15);
  $('later').onclick=()=>setMinute(Number(time.value)+15);
  $('ccw').onclick=()=>setHeading(Math.round(heading/45)*45-45);
  $('cw').onclick=()=>setHeading(Math.round(heading/45)*45+45);
  function pointCamera(event){
    const matrix=plot.getScreenCTM();
    if(!matrix)return;
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const distance=Math.hypot(point.x,point.y);
    if(distance>12 && distance<124)setHeading(Math.atan2(point.x,-point.y)*180/Math.PI,false);
  }
  for(const button of aims)button.onclick=()=>{
    const offset={front:0,side:-90,back:180}[button.dataset.aim];
    setHeading(currentBearing+offset);
  };
  // A vertical swipe on the diagram still scrolls the page on a phone.
  let gesture=null;
  plot.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,moving:false};
    plot.setPointerCapture(event.pointerId);
  });
  plot.addEventListener('pointermove',event=>{
    if(!gesture || event.pointerId!==gesture.id)return;
    if(!gesture.moving){
      const dx=Math.abs(event.clientX-gesture.x),dy=Math.abs(event.clientY-gesture.y);
      if(Math.max(dx,dy)<5)return;
      if(event.pointerType==='touch' && dy>dx){gesture=null;return}
      gesture.moving=true;
    }
    pointCamera(event);
  });
  plot.addEventListener('pointerup',event=>{
    if(gesture && event.pointerId===gesture.id){pointCamera(event);save()}
    gesture=null;
  });
  plot.addEventListener('lostpointercapture',()=>{if(gesture?.moving)save();gesture=null});
  time.oninput=draw;time.onchange=save;date.onchange=()=>planDay();
  for(const row of windows)$(row[0]).onclick=()=>{
    if(!day)return;
    setMinute(midpoint(row));
    // The window buttons are part of the same panel; keep focus and scroll in place.
  };
  $('copyPlan').onclick=async()=>{
    if(!day)return;
    const text=['Golden Hour · '+site.name+' · '+date.value,site.timeZone,$('skyTime').textContent+' · '+$('phaseVal').textContent,
      $('angle').textContent+' · Camera '+heading+'° '+LaBSun.direction(heading)+' of subject',...windows.map(row=>row[4]+' · '+windowTime(row))].join('\n');
    try{await navigator.clipboard.writeText(text);$('copyPlan').textContent='Copied ✓';setTimeout(()=>{$('copyPlan').innerHTML='Copy day plan<svg class="arr-out" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10 10 2M3.6 2H10v6.4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'},1700)}
    catch{$('manualPlan').hidden=false;$('planText').value=text;$('planText').focus();$('planText').select()}
  };
  formatters();$('place').value=place;date.value=params.get('date')||'';
  const minute=params.get('minute');
  planDay(/^\d{1,4}$/.test(minute) && Number(minute)<1440 ? Number(minute):undefined);
  conditions();
})();
