import { BeakerWater } from '/beaker-water.js?v=2';
(() => {
  const root = document.documentElement;
  const overlay = document.querySelector('#lab-brand-entry');
  const gate = window.labBrandEntry;
  if (!gate?.active || !overlay) return;
  const image = new Image();
  const canvas = overlay.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context) { gate.finish(); return; }
  const clamp = value => Math.max(0, Math.min(1, value));
  function smooth(value) {
    const t = clamp(value);
    return t*t*(3-2*t);
  }
  const mix = (a,b,t) => a+(b-a)*t;
  const scaleBetween = (a,b,t) => a*Math.pow(b/a,t);
  const beat = (p, from, to) => smooth((p-from)/(to-from));

  // Traced in the production wordmark's 1165 × 498 coordinate system.
  // Sample the same cubic contour for the camera rail and the visible ink.
  const approach = 'M567.5 81 V173 L428 402 C406 446 420 471 463 471 H590';
  const outline = approach + ' H777 C825 471 840 445 814 401 L675.5 173 V81';
  const rim = new Path2D('M548 24 H693 C733 24 733 80.5 693 80.5 H548 C506 80.5 506 24 548 24 Z');
  const ticks = new Path2D('M568 109 H601 M568 137 H593 M568 165 H605');
  function measuredPath(data) {
    const guide = document.createElementNS('http://www.w3.org/2000/svg','path');
    guide.setAttribute('d',data);
    return guide;
  }
  const rail = measuredPath(approach);
  const railLength = rail.getTotalLength();
  const vessel = new Path2D(outline);
  // Turn directly from the foot into the inner stroke. Both pieces share
  // the point (590,439); the inner loop returns to it before the handoff.
  const turnIn = 'M590 471 C613 471 613 439 590 439';
  const bridge = new Path2D(turnIn);
  const bridgeLength = measuredPath(turnIn).getTotalLength();
  const water = new BeakerWater();
  const restingSegments = water.segments;
  const ink = restingSegments.map(data => ({
    path: new Path2D(data),
    length: measuredPath(data).getTotalLength()
  }));
  const innerRail = measuredPath([turnIn,...restingSegments].join(' '));
  const penLength = innerRail.getTotalLength();

  function drawRestingLiquid(remaining) {
    for (const segment of ink) {
      if (remaining <= 0) break;
      if (remaining < segment.length) {
        context.setLineDash([remaining,penLength+2]);
        context.stroke(segment.path);
        context.setLineDash([]);
        break;
      }
      context.stroke(segment.path);
      remaining -= segment.length;
    }
  }


  let start=0, previousTime=0, previousDrive=.465, previousP=0, ticket=0;
  const duration=1850;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function render(now) {
    if (!gate.active || reduce.matches) { gate.finish(); return; }
    if (!start) { start=now; previousTime=now; }
    const width=document.documentElement.clientWidth, height=innerHeight;
    const mobile=width<=720, sloshEnd=mobile?.716:.67;
    const t=clamp((now-start)/duration);
    // Camera rail is the same scroll-normalized progress as the directory.
    // Slightly accelerate the close pass then spend time on the recognizable logo.
    const p=t<.86 ? t/.86*.97 : .97 + (t-.86)/.14*.03;
    const dt=Math.min(.05, Math.max(0,(now-previousTime)/1000));
    previousTime=now;
    const dockStart=mobile?.810:.782;
    const dock=beat(p,dockStart,.97);
    const dockDelta=dock-beat(previousP,dockStart,.97);
    const roll=beat(p,sloshEnd+.014,dockStart);
    const rollDelta=roll-beat(previousP,sloshEnd+.014,dockStart);
    const drive=Math.max(.465,Math.min(sloshEnd,p));
    const delta=drive-previousDrive;
    previousDrive=drive;
    if(p<.465) water.rest();
    else water.step(dt,92*delta+rollDelta*4.8+dockDelta*6.5*(1-2*dock));
    previousP=p;
    const moving=water.energy>0;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const pixels = Math.round(width*ratio), rows = Math.round(height*ratio);
    if (canvas.width !== pixels || canvas.height !== rows) {
      canvas.width = pixels;
      canvas.height = rows;
    }
    context.setTransform(ratio,0,0,ratio,0,0);
    context.clearRect(0,0,width,height);

    const endWidth = Math.min(width*.72, 460, height*.46*1165/498);
    const target = {width:endWidth,left:(width-endWidth)/2,top:(height-endWidth*498/1165)/2};
    const endScale = target.width/1165;
    const portraitScale = Math.min(width*(mobile ? .68 : .48)/430,height*.6/468);
    const closeScale = Math.min(width*.25/20,height*.23/20);
    const turn = beat(p,0,.207);
    const transfer = beat(p,.178,.266);
    const draw = beat(p,.197,.465);
    const crestFrame = beat(p,.331,.439);
    const pull = beat(p,sloshEnd+.014,mobile ? .819 : .79);

    // Track the pen into the surface, then lock both camera axes and the
    // lens while the walls and waterline show the full outward and return flow.
    const outer = rail.getPointAtLength(mix(mobile ? 278 : 309,railLength,turn));
    const tip = innerRail.getPointAtLength(penLength*draw);
    const focusX = mix(mix(outer.x,tip.x,transfer),608,crestFrame);
    const focusY = mix(mix(outer.y,tip.y,transfer),281,crestFrame);
    const pivotX = mix(focusX,622,pull), pivotY = mix(focusY,247,pull);
    const trackingScale = mobile
      ? scaleBetween(closeScale,portraitScale*3.6,beat(p,.166,.30))
      : scaleBetween(closeScale*.74,portraitScale*2.55,beat(p,.025,.30));
    const crestScale = Math.min(width*.78/175,height*.82/165);
    const lens = scaleBetween(trackingScale,crestScale,crestFrame);
    const scale = scaleBetween(scaleBetween(lens,portraitScale,pull),endScale,dock);
    const bank = mix(mix(-.12,.27,turn),-.08,transfer)*(1-crestFrame)*(mobile ? 1 : .28);
    const framedX = width*mix(mix(.52,.44,turn),.5,crestFrame);
    const framedY = height*mix(mix(.48,.58,turn),.48,crestFrame);
    const x = mix(framedX,target.left+622*endScale,dock);
    const y = mix(framedY,target.top+247*endScale,dock);
    context.translate(x,y);
    context.rotate(bank);
    context.scale(scale,scale);
    context.translate(-pivotX,-pivotY);

    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#fff';
    context.lineWidth = 20.5;
    context.stroke(vessel);
    context.stroke(rim);
    context.lineWidth = 14;
    context.stroke(ticks);
    if (draw > 0) {
      context.lineWidth = 20;
      const length = penLength*draw;
      if (p < .443) {
        context.globalAlpha = 1-beat(p,.36,.443);
        if (length < bridgeLength) context.setLineDash([length,penLength+2]);
        context.stroke(bridge);
        context.globalAlpha = 1;
        context.setLineDash([]);
      }
      if (draw === 1) {
        water.stroke(context);
      } else {
        drawRestingLiquid(draw === 1 ? Infinity : length-bridgeLength);
      }
    }

    // The print takes over at display size. Reveal the letters from the A outward.
    const letters = beat(p,.875,.97);
    if (letters > 0) {
      const left = 390*(1-letters);
      const right = 315*letters;
      context.drawImage(image,left,0,390-left,498,left,0,390-left,498);
      context.drawImage(image,850,0,right,498,850,0,right,498);
    }

    // Deep-black plate dissolves as the final printed mark hands off to the existing viewfinder.
    overlay.style.opacity=String(1-beat(t,.85,1));
    overlay.dataset.progress=t.toFixed(3);
    if(t>=1) gate.finish();
    else ticket=requestAnimationFrame(render);
  }
  document.addEventListener('lab-brand-finish',()=>cancelAnimationFrame(ticket),{once:true});
  image.onload=()=>{ if(gate.active) ticket=requestAnimationFrame(render); };
  image.onerror=()=>gate.finish();
  image.src='/images/TheLaB-directory.png';
})();
