(() => {
  const get = name => document.getElementById('scout-' + name);
  const file = get('file'), canvas = get('canvas'), grid = get('grid');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const names = ['upper left','upper middle','upper right','middle left','center','middle right','lower left','lower middle','lower right'];
  let generation = 0, analysis = null;
  const fixes={
    ceiling:'Compare a ceiling-off take under the LiteMat. Watch whether the brow shadow opens up. If the background goes too dark, try a separate ceiling bank behind the speaker.',
    window:'Turn the face toward the window or bring a white board to the far side. If the window dominates, change your camera angle and compare again.',
    sun:'Turn the sun behind one shoulder. Tilt a white bounce from near camera until the eyes read. Move into open shade if direct sun still cuts across the nose.',
    shade:'Face the subject toward open sky. Try white bounce for dark eyes. If both cheeks look equally bright, bring black fabric near the cheek you want darker.'
  };
  function choose(i) {
    if (!analysis) return;
    Array.from(grid.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    const gap = analysis.peak - analysis.means[i];
    let advice;
    if (gap > 42) advice = 'This part of the photo is darker than the brightest area. If the eyes are difficult to read, try a white bounce at the face or reduce the bright background. Compare another frame with exposure locked.';
    else if (analysis.means[i] < 45) advice = 'This area and much of the frame are dark. Check the eyes in playback before adding light. Try moving the key closer for a comparison.';
    else advice = 'This area is fairly close to the brightest broad area. Zoom in on the face to judge the eyes and cheek shadows. A small highlight can be lost in this area average.';
    get('target').textContent = 'Face or chair · ' + names[i] + '. ' + advice + ' ' + fixes[get('scene').value];
  }
  for (const [i,name] of names.entries()) {
    const btn=document.createElement('button');
    btn.type='button';btn.setAttribute('aria-label','Face or chair in '+name);btn.setAttribute('aria-pressed','false');
    btn.addEventListener('click',()=>choose(i));grid.append(btn);
  }
  get('scene').addEventListener('change',()=>{
    const i=Array.from(grid.children).findIndex(btn=>btn.getAttribute('aria-pressed')==='true');
    if(i>=0)choose(i);
  });
  function readFrame() {
    const {width:w,height:h}=canvas;
    const data=ctx.getImageData(0,0,w,h).data;
    const sums=Array(9).fill(0), counts=Array(9).fill(0);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const k=4*(y*w+x), i=Math.floor(3*y/h)*3+Math.floor(3*x/w);
      sums[i]+=.2126*data[k]+.7152*data[k+1]+.0722*data[k+2];counts[i]++;
    }
    const means=sums.map((value,i)=>value/counts[i]);
    const peak=Math.max(...means), brightest=means.indexOf(peak);
    const distinct=peak-Math.min(...means)>24;
    analysis={means,peak};
    Array.from(grid.children).forEach((btn,i)=>{
      btn.classList.toggle('bright-area',distinct && i===brightest);
      btn.setAttribute('aria-pressed','false');
    });
    get('result').textContent=distinct ? 'The '+names[brightest]+' has the highest average brightness of the nine areas. Check what is drawing attention there before you set exposure for the face.' :
      'The nine areas have similar average brightness. Look closer at the eyes and nose shadow to judge the direction of the light.';
    get('target').textContent='';
  }
  function clear() {
    generation++;analysis=null;file.value='';canvas.width=canvas.height=1;
    get('review').hidden=true;get('status').textContent='';get('target').textContent='';get('result').textContent='';
  }
  get('rotate').addEventListener('click',()=>{
    if (!analysis) return;
    const previous=document.createElement('canvas');
    previous.width=canvas.width;previous.height=canvas.height;
    previous.getContext('2d').drawImage(canvas,0,0);
    canvas.width=previous.height;canvas.height=previous.width;
    ctx.save();ctx.translate(0,canvas.height);ctx.rotate(-Math.PI/2);
    ctx.drawImage(previous,0,0);ctx.restore();
    readFrame();get('status').textContent='Photo rotated. Choose the face or chair area again.';
  });
  get('clear').addEventListener('click',()=>{clear();file.focus();});
  file.addEventListener('change',async()=>{
    const photo=file.files[0];if(!photo)return;
    const ticket=++generation;
    get('review').hidden=true;analysis=null;
    get('status').textContent='Reading your photo…';
    const url=URL.createObjectURL(photo), image=new Image();
    try {
      image.src=url;await image.decode();
      if(ticket!==generation)return;
      const scale=Math.min(1,900/Math.max(image.naturalWidth,image.naturalHeight));
      canvas.width=Math.max(3,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(3,Math.round(image.naturalHeight*scale));
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      readFrame();get('review').hidden=false;get('status').textContent='Photo ready.';
    } catch {
      if(ticket!==generation)return;
      clear();get('status').textContent='This browser could not open that photo. Try a JPEG, PNG or screenshot.';
    } finally {URL.revokeObjectURL(url);}
  });
  function openOutdoorNotes(){
    if(location.hash==='#outdoors')document.getElementById('outdoors').open=true;
  }
  openOutdoorNotes();window.addEventListener('hashchange',openOutdoorNotes);
})();
