(() => {
  const byId = id => document.getElementById('throw-' + id);
  const fixture = byId('fixture'), config = byId('config'), path = byId('path');
  const distance = byId('distance'), angle = byId('angle'), log = byId('log');
  const metres = [0.30, 0.61, 0.91, 1.22, 1.52, 1.83, 2.13, 2.44];
  // Metric rows transcribed from the S2 LiteMat 4 data sheet, in horizontal orientation.
  const liteMat = {
    2600: [27398,6850,3044,1712,1096,761,559,428],
    4300: [59514,14879,6613,3720,2381,1653,1215,930],
    6000: [36227,9057,4025,2264,1449,1006,739,566]
  };
  const widths = [.97,1.96,2.92,3.91,4.88,5.84,6.83,7.80];
  const heights = [.79,1.57,2.36,3.15,3.94,4.72,5.51,6.30];
  const profiles = {
    litemat: {distances:metres, options:[['2600','2600 K'],['4300','4300 K'],['6000','6000 K']], initial:'4300',
      source:['LiteGear · S2 LiteMat 4 data sheet ↗','https://www.litegear.com/wp-content/uploads/2019/06/S2-LiteMat-4-Data-Sheet-1.pdf']},
    smallrig: {distances:[1,1.5,2,2.5,3], options:[['bare','Bare head'],['reflector','Supplied reflector']], initial:'bare',
      source:['SmallRig · RC 60B specifications ↗','https://www.smallrig.com/RC60B-COB-LED-Video-Light-Lite-Edition.html']},
    gvm: {distances:[.5,1,1.5,2,2.5,3], source:['GVM · look up the model label ↗','https://gvmled.com/product-manuals/']},
    tube: {distances:[.5,1,1.5,2,2.5,3]}
  };
  const storageKey = 'lab-room-light-readings-v1';
  let readings = {};
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved==='object' && !Array.isArray(saved)) readings=saved;
  } catch {}
  const profile = () => profiles[fixture.value];
  const length = () => profile().distances[Number(distance.value)];
  const key = () => [fixture.value,config.value,path.value,length(),angle.value].join('/');
  const format = n => Math.round(n).toLocaleString('en-US');

  function draw(d, width, measured) {
    const bounce = path.value === 'bounce';
    const a = Number(angle.value)*Math.PI/180, dx=Math.sin(a), dy=Math.cos(a);
    const cx=240, cy=150, scale=40;
    // The adjustable leg ends at the face. In bounce mode this is the board-to-face leg.
    const x=cx+dx*d*scale, y=cy+dy*d*scale;
    const acrossX=dy, acrossY=-dx;
    const half=(width||0)*scale/2;
    const p1=[cx+acrossX*half,cy+acrossY*half], p2=[cx-acrossX*half,cy-acrossY*half];
    const to=(x1,y1,x2,y2,color,dash='') => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="2.5" stroke-dasharray="'+dash+'"/>';
    const sourceHalf=fixture.value==='litemat' ? 1.016*scale/2 : 0;
    const left=[x+acrossX*sourceHalf,y+acrossY*sourceHalf];
    const right=[x-acrossX*sourceHalf,y-acrossY*sourceHalf];
    const beam=width ? '<polygon points="'+left.join(',')+' '+p1.join(',')+' '+p2.join(',')+' '+right.join(',')+'" fill="#df973e" opacity=".29"/>'+to(...p1,...p2,'#9b5124') : '';
    let sx=x, sy=y, geometry=beam+to(x,y,cx,cy,bounce?'#277066':'#9b5124','5 4');
    if (bounce) {
      const side=dx>0?-1:1;
      sx=x+acrossX*side*31-dx*16;sy=y+acrossY*side*31-dy*16;
      geometry+=to(sx,sy,x,y,'#9b5124','5 4')+to(x-13*acrossX,y-13*acrossY,x+13*acrossX,y+13*acrossY,'#277066');
    }
    geometry+='<rect x="'+(sx-6)+'" y="'+(sy-5)+'" width="12" height="10" rx="2" fill="#a04728" stroke="#fff"/>';
    byId('geometry').innerHTML=geometry;
    byId('extent-key').hidden=!width;
    byId('extent-key').textContent=measured?'━ Your half-center width':'━ Published beam width';
    byId('board-key').hidden=!bounce;
    byId('map-desc').textContent=angle.selectedOptions[0].text+', '+(bounce?'fixture aimed into a white board '+d+' m from the speaker.':'fixture aimed directly at the speaker from '+d+' m.')+(width?' Beam width shown at this distance is '+width+' m.':'');
  }

  function render() {
    const f=fixture.value, d=length(), i=Number(distance.value), bounce=path.value==='bounce';
    let kind, result, size='', note, width=0;
    if (bounce) {
      kind='Reflected light';result='Meter at the face';
      note='Aim the fixture into a neutral white board, then turn the board toward the face. The lit patch becomes the source. Its size, reflectance and both travel distances affect the result. The dashed lines show the route.';
    } else if (f==='litemat') {
      width=widths[i];kind='Manufacturer table · '+config.value+' K';result=format(liteMat[config.value][i])+' lux';
      size=width.toFixed(2)+' m wide × '+heights[i].toFixed(2)+' m high';
      note='LiteGear’s horizontal panel test. The line shows the published spread across a plane facing the light. Light tapers across it. Diffusion, a grid, dimming and room bounce change your reading.';
    } else if (f==='smallrig') {
      const measured=d===1;
      kind=measured?'Manufacturer specification · 1 m':'Distance estimate · inverse square';
      result=(measured?'':'≈ ')+format((config.value==='bare'?2670:11200)/(d*d))+' lux';
      note='Use this profile if the label says RC 60B. At full output and 5600 K the supplied reflector concentrates more light on axis. '+(measured?'':'The estimate assumes a compact source in free space. ')+'The dashed line shows aim only.';
    } else {
      kind='Unmeasured fixture';result='Aim & measure';
      note=(f==='gvm'?'The red GVM photo shows CCT mode at 3700 K. Its model number is still unknown.':'A tube’s length, optics and orientation affect its spread. Its model is still unknown.')+' Use the dashed line to aim, then record what reaches the speaker with your modifier fitted.';
    }
    byId('kind').textContent=kind;byId('lux').textContent=result;byId('size').textContent=size;
    byId('explain').textContent=note;
    const link=byId('source');link.hidden=!profile().source;
    if(profile().source) [link.textContent,link.href]=profile().source;
    byId('distance-name').textContent=bounce?'Board to face':'Light to face';
    byId('distance-value').textContent=d.toFixed(2)+' m';
    distance.setAttribute('aria-valuetext',d.toFixed(2)+' metres');
    const saved=readings[key()];
    const measured=!bounce && Number.isFinite(saved?.width) && saved.width>0;
    draw(d,measured?saved.width:width,measured);
    if(measured) byId('size').textContent += (size?' · ':'')+'Your half-center width: '+saved.width+' m';
    byId('width-field').hidden=bounce;
    log.elements.width.disabled=bounce;
    log.elements.width.value=measured?saved.width:'';
    const valid=saved && Number.isFinite(saved.lux);
    log.elements.lux.value=valid?saved.lux:'';
    log.elements.note.value=valid?saved.note:'';
    byId('saved').textContent=valid?'Your reading for this position: '+saved.lux.toLocaleString()+' lux'+(saved.note?' · '+saved.note:''):'';
  }
  function changeFixture() {
    const p=profile();
    config.replaceChildren(...(p.options||[]).map(([v,label])=>new Option(label,v)));
    if(p.initial)config.value=p.initial;
    byId('config-field').hidden=!p.options;
    byId('config-name').textContent=fixture.value==='smallrig'?'Optic at 5600 K':'Color temperature';
    distance.max=p.distances.length-1;
    distance.value=fixture.value==='litemat'?2:p.distances.indexOf(1);
    render();
  }
  fixture.addEventListener('change',changeFixture);
  for(const control of [config,path,angle])control.addEventListener('change',render);
  distance.addEventListener('input',render);
  log.addEventListener('submit',event=>{
    event.preventDefault();
    if(!log.reportValidity())return;
    readings[key()]={lux:log.elements.lux.valueAsNumber,note:log.elements.note.value.trim(),width:log.elements.width.disabled || !log.elements.width.value ? null : log.elements.width.valueAsNumber};
    let persistent=true;
    try{localStorage.setItem(storageKey,JSON.stringify(readings));}catch{persistent=false;}
    render();
    byId('saved').textContent+=' · '+(persistent?'Saved on this device.':'Saved for this tab.');
  });
  changeFixture();
})();
