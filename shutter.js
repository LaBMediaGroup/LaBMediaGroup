/* A reload plays the first-visit opening, on every page of labmedia.work.
   Each page has one line after its <title> that loads this file only when the page is being reloaded, so ordinary visits never fetch it.
   The film below is home-logo-entry.js drawn the same way, beat for beat. If one changes, change the other.
   It runs in a worker with its own canvas, so it keeps moving while a heavy 3D page is starting up.
   The one addition: if the page isn't there yet, the finished logo waits for it, and the liquid only moves when more of the page arrives.
   Skip, a tap or a key ends it at once. Reduce Motion: it doesn't play, the same as on a first visit. */
(() => {
  'use strict';
  const me = document.currentScript, root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (window.top !== window || !root.attachShadow || !root.animate || reduced.matches) return;
  const hold = me.hasAttribute('data-hold');           // the home page says when it is ready
  const LIMIT = hold ? 15000 : 6000;

  const APPROACH = 'M567.5 81 V173 L428 402 C406 446 420 471 463 471 H590';
  const TURN = 'M590 471 C613 471 613 439 590 439';

  // Everything in here runs in the worker, so it can only use what it is given.
  function film(canvas, plan, post, frame) {
    const context = canvas.getContext('2d');
    const clamp = value => Math.max(0, Math.min(1, value));
    const smooth = value => { const t = clamp(value); return t*t*(3-2*t); };
    const mix = (a,b,t) => a+(b-a)*t;
    const scaleBetween = (a,b,t) => a*Math.pow(b/a,t);
    const beat = (p, from, to) => smooth((p-from)/(to-from));
    const along = (rail, length) => {
      const n = rail.points.length/2-1, at = clamp(length/rail.length)*n, i = Math.min(n-1,Math.floor(at)), f = at-i, q = rail.points;
      return { x: mix(q[i*2],q[i*2+2],f), y: mix(q[i*2+1],q[i*2+3],f) };
    };

    // The liquid from beaker-water.js.
    const water = { surge: 0, velocity: 0, front: 0, wall: 0 };
    const energy = () => Math.abs(water.surge)+Math.abs(water.front)+Math.abs(water.wall)+Math.abs(water.velocity)/9;
    const rest = () => { water.surge = water.velocity = water.front = water.wall = 0; };
    function step(elapsed, impulse) {
      water.velocity = Math.max(-15,Math.min(15,water.velocity+impulse));
      for (let left = Math.min(elapsed,2); left > 0; left -= 1/120) {
        const dt = Math.min(left,1/120);
        water.velocity += (-72*water.surge - 7.8*water.velocity)*dt;
        water.surge += water.velocity*dt;
        water.front += (water.surge-water.front)*(1-Math.exp(-dt/.078));
        water.wall += (water.front-water.wall)*(1-Math.exp(-dt/.102));
      }
      if (impulse === 0 && energy() < .006) rest();
    }
    function strokeWater() {
      const body = Math.tanh(water.surge), wall = Math.tanh(water.wall), leading = Math.tanh(2.4*(water.surge-water.front)), trailing = Math.tanh(3.2*(water.front-water.wall));
      const push = Math.max(0,body), runUp = Math.max(0,wall), backwash = Math.max(0,-body);
      const leftDrop = 25*push - 29*backwash, rightDrop = -35*runUp + 21*Math.max(0,-wall);
      const leftX = 524 - leftDrop*64/105, rightX = 691 + rightDrop*87/144;
      const shoulderX = 569 + 39*push - 9*backwash, shoulderY = 307 + 19*push - 40*backwash - 13*leading;
      const controlX = 546+11*push+3*backwash, controlY = 310+leftDrop-19*backwash;
      const tangentY = 36*(shoulderY-controlY)/(shoulderX-controlX);
      const left = leftX+' '+(298+leftDrop), shoulder = shoulderX+' '+shoulderY, right = rightX+' '+(260+rightDrop);
      const handleX = 638+14*push-24*backwash, handleY = 231-28*runUp+51*backwash;
      const q0x = shoulderX+18, q0y = shoulderY+tangentY/2;
      const q1x = (shoulderX+36+handleX)/2, q1y = (shoulderY+tangentY+handleY)/2;
      const q2x = (handleX+rightX)/2, q2y = (handleY+260+rightDrop)/2;
      const drift = 19*trailing, lift = -23*trailing;
      const inX = (q0x+q1x)/2+drift, inY = (q0y+q1y)/2+lift, outX = (q1x+q2x)/2+drift, outY = (q1y+q2y)/2+lift;
      const mid = (inX+outX)/2+' '+(inY+outY)/2;
      for (const d of [`M590 439 H472 Q438 439 460 403 L${left}`, `M${left} Q${controlX} ${controlY} ${shoulder}`, `M${shoulder} C${q0x} ${q0y} ${inX} ${inY} ${mid}`,
        `M${mid} C${outX} ${outY} ${q2x} ${q2y} ${right}`, `M${right} L778 404 Q798 440 766 440 L646 439 H590`]) context.stroke(new Path2D(d));
    }

    const vessel = new Path2D(plan.approach+' H777 C825 471 840 445 814 401 L675.5 173 V81');
    const rim = new Path2D('M548 24 H693 C733 24 733 80.5 693 80.5 H548 C506 80.5 506 24 548 24 Z');
    const ticks = new Path2D('M568 109 H601 M568 137 H593 M568 165 H605');
    const bridge = new Path2D(plan.turn);
    const ink = plan.ink.map(({ d, length }) => ({ path: new Path2D(d), length }));
    const penLength = plan.inner.length, railLength = plan.rail.length;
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

    const duration = 1850;
    let { width, height, ratio } = plan, elapsed = 0, previousTime = 0, previousDrive = .465, previousP = 0;
    let image = null, ready = false, over = false, held = 0, bare = false;

    function draw(t, dt) {
      const mobile = width<=720, sloshEnd = mobile?.716:.67;
      const p = t<.86 ? t/.86*.97 : .97 + (t-.86)/.14*.03;
      const dockStart = mobile?.810:.782;
      const dock = beat(p,dockStart,.97);
      const dockDelta = dock-beat(previousP,dockStart,.97);
      const roll = beat(p,sloshEnd+.014,dockStart);
      const rollDelta = roll-beat(previousP,sloshEnd+.014,dockStart);
      const drive = Math.max(.465,Math.min(sloshEnd,p));
      const delta = drive-previousDrive;
      previousDrive = drive;
      if (p<.465) rest();
      else step(dt,92*delta+rollDelta*4.8+dockDelta*6.5*(1-2*dock));
      previousP = p;
      const pixels = Math.round(width*ratio), rows = Math.round(height*ratio);
      if (canvas.width !== pixels || canvas.height !== rows) { canvas.width = pixels; canvas.height = rows; }
      context.setTransform(ratio,0,0,ratio,0,0);
      context.fillStyle = '#101311';
      context.fillRect(0,0,width+1,height+1);

      const endWidth = Math.min(width*.72, 460, height*.46*1165/498);
      const target = {width:endWidth,left:(width-endWidth)/2,top:(height-endWidth*498/1165)/2};
      const endScale = target.width/1165;
      const portraitScale = Math.min(width*(mobile ? .68 : .48)/430,height*.6/468);
      const closeScale = Math.min(width*.25/20,height*.23/20);
      const turn = beat(p,0,.207);
      const transfer = beat(p,.178,.266);
      const pen = beat(p,.197,.465);
      const crestFrame = beat(p,.331,.439);
      const pull = beat(p,sloshEnd+.014,mobile ? .819 : .79);

      const outer = along(plan.rail,mix(mobile ? 278 : 309,railLength,turn));
      const tip = along(plan.inner,penLength*pen);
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
      context.translate(mix(framedX,target.left+622*endScale,dock),mix(framedY,target.top+247*endScale,dock));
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
      if (pen > 0) {
        context.lineWidth = 20;
        const length = penLength*pen;
        if (p < .443) {
          context.globalAlpha = 1-beat(p,.36,.443);
          if (length < plan.bridgeLength) context.setLineDash([length,penLength+2]);
          context.stroke(bridge);
          context.globalAlpha = 1;
          context.setLineDash([]);
        }
        if (pen === 1) strokeWater();
        else drawRestingLiquid(length-plan.bridgeLength);
      }
      const letters = beat(p,.875,.97);
      if (letters > 0 && image) {
        const left = 390*(1-letters), right = 315*letters;
        context.drawImage(image,left,0,390-left,498,left,0,390-left,498);
        context.drawImage(image,850,0,right,498,850,0,right,498);
      }
      // The first visit fades the whole plate. Here the plate is in the picture, so fade the picture.
      const shown = 1-beat(t,.85,1);
      if (shown < 1) {
        context.setTransform(1,0,0,1,0,0);
        context.globalCompositeOperation = 'destination-in';
        context.fillStyle = `rgba(0,0,0,${shown})`;
        context.fillRect(0,0,pixels,rows);
        context.globalCompositeOperation = 'source-over';
      }
    }
    function end() { if (!over) { over = true; post('end'); } }
    function render(now) {
      if (over) return;
      const first = !previousTime, gone = first ? 0 : Math.max(0,now-previousTime);
      previousTime = now;
      // Wait for the wordmark before its letters, and for the page before the fade.
      if (!image && ready && held > 600) bare = true;   // a ready page never waits long for the letters: the beaker finishes without them
      const stop = !image && !bare ? .775 : !ready ? .85 : 1;
      const next = Math.min(elapsed+gone,Math.max(elapsed,stop*duration));
      held = next === elapsed ? held+gone : 0;
      elapsed = next;
      if (held > plan.limit) { ready = true; if (!image) { end(); return; } }
      const t = elapsed/duration;
      draw(t,Math.min(.05,gone/1000));
      if (first) post('first');
      if (t >= 1) end();
      else frame(render);
    }
    fetch(plan.logo).then(r => r.ok ? r.blob() : Promise.reject()).then(b => createImageBitmap(b)).then(b => { image = b; }).catch(end);
    if (!plan.still) frame(render);
    return {
      draw,
      set logo(value) { image = value; },
      tell(message) {
        if (message.size) ({ width, height } = message.size);
        if (message.ready) ready = true;
        if (message.more && held) water.velocity = Math.min(15,water.velocity+4.7);
        if (message.stop) over = true;
      },
    };
  }

  const guide = data => { const path = document.createElementNS('http://www.w3.org/2000/svg','path'); path.setAttribute('d',data); return path; };
  function rail(data, count) {
    const path = guide(data), length = path.getTotalLength(), points = new Float32Array(count*2+2);
    for (let i = 0; i <= count; i++) { const q = path.getPointAtLength(length*i/count); points[i*2] = q.x; points[i*2+1] = q.y; }
    return { length, points };
  }
  const still = ['M590 439 H472 Q438 439 460 403 L524 298',
    'M524 298 Q546 310 569 307',
    'M569 307 C587 304.6521739130435 604.25 285.6521739130435 623.625 270.8641304347826',
    'M623.625 270.8641304347826 C643 256.07608695652175 664.5 245.5 691 260',
    'M691 260 L778 404 Q798 440 766 440 L646 439 H590'];
  const size = () => ({ width: root.clientWidth || innerWidth, height: innerHeight });
  const plan = {
    ...size(), ratio: Math.min(devicePixelRatio || 1, 2), approach: APPROACH, turn: TURN, limit: LIMIT,
    logo: new URL('/images/TheLaB-directory.png', location.href).href,
    rail: rail(APPROACH,200), inner: rail([TURN,...still].join(' '),260), bridgeLength: guide(TURN).getTotalLength(),
    ink: still.map(d => ({ d, length: guide(d).getTotalLength() })),
  };

  const host = document.createElement('lab-shutter');
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483646;display:block;overflow:hidden;touch-action:manipulation;overscroll-behavior:none;cursor:pointer;-webkit-tap-highlight-color:transparent';
  host.attachShadow({ mode: 'open' }).innerHTML = `<style>
@media print{:host{display:none!important}}
.plate,canvas{position:absolute;inset:0;width:100%;height:100%}
.plate{background:#101311}
button{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));min-width:70px;min-height:44px;padding:0 12px;margin:0;border:1px solid #777b70;border-radius:3px;background:#101311;color:#f1f3eb;font:12px/1 ui-monospace,monospace;letter-spacing:.06em;touch-action:manipulation}
button:focus-visible{outline:2px solid #ffd23a;outline-offset:3px}
</style><div role="region" aria-label="LaB Media introduction"><div class="plate"></div><canvas aria-hidden="true"></canvas><button type="button" aria-label="Skip introduction">Skip ↵</button></div>`;
  const plate = host.shadowRoot.querySelector('.plate'), skipper = host.shadowRoot.querySelector('button');
  root.append(host);

  let over = false, talk = () => {}, worker = null, url = '';
  const listener = new AbortController();
  function finish(skipped) {
    if (over) return;
    over = true;
    talk({ stop: true });
    worker?.terminate();
    if (url) URL.revokeObjectURL(url);
    listener.abort();
    host.remove();
    try { api.onopen && api.onopen(!!skipped); } catch {}
  }
  const api = window.labShutter = {
    get over() { return over; },
    onopen: null,                                       // called once it is over; true when somebody skipped it
    progress(v) { if (v > told + .03) { told = v; talk({ more: true }); } },
    ready() { if (!ready) { ready = true; talk({ ready: true }); } },
  };
  let ready = false, told = 0;

  // The plate covers the page until the film's first frame is up. It is also booked to leave by itself, in case the page is too busy to hear about it.
  plate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 1200, fill: 'both' });
  const hear = message => { if (message === 'first') plate.remove(); else if (message === 'end') finish(false); };
  function here() {
    let canvas = host.shadowRoot.querySelector('canvas');
    if (worker) { worker.terminate(); worker = null; const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = fresh; }
    const show = film(canvas, plan, hear, f => requestAnimationFrame(f));
    talk = message => show.tell(message);
    if (ready) talk({ ready: true });
  }
  try {
    const canvas = host.shadowRoot.querySelector('canvas');
    if (!canvas.transferControlToOffscreen || !window.Worker) throw 0;
    url = URL.createObjectURL(new Blob([`const film=${film};let show;const frame=self.requestAnimationFrame?f=>requestAnimationFrame(f):f=>setTimeout(()=>f(performance.now()),16);
onmessage=e=>{if(e.data.canvas)show=film(e.data.canvas,e.data.plan,m=>postMessage(m),frame);else show.tell(e.data)}`], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = e => hear(e.data);
    worker.onerror = () => { if (!over && plate.isConnected) here(); else finish(false); };
    const off = canvas.transferControlToOffscreen();
    worker.postMessage({ canvas: off, plan }, [off]);
    talk = message => worker.postMessage(message);
  } catch { here(); }
  if (me.hasAttribute('data-test')) api.film = film, api.plan = plan;

  // The same ways out as on a first visit. Browser shortcuts still work.
  const options = { capture: true, signal: listener.signal };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Shift') return; finish(true); e.stopImmediatePropagation(); if (e.key !== 'Tab') e.preventDefault(); }, options);
  addEventListener('pointerdown', e => { if (e.target === host) e.stopImmediatePropagation(); }, options);
  host.addEventListener('click', e => { finish(true); e.stopImmediatePropagation(); e.preventDefault(); });   // on the element itself, and with a pointer cursor: iPhones only click what looks clickable
  addEventListener('pagehide', () => finish(true), options);
  addEventListener('resize', () => talk({ size: size() }), options);
  reduced.addEventListener('change', () => finish(true), { signal: listener.signal });

  let t0 = 0, amount = 0, looked = 0;
  const watch = now => {
    if (over) return;
    t0 ||= now;
    if (now - looked > 520) { const n = document.getElementsByTagName('*').length; if (n > amount + 12) { amount = n; talk({ more: true }); } looked = now; }
    const body = document.body, loading = document.readyState === 'loading';
    if (!hold && (!loading || (now - t0 > 1200 && body && body.scrollHeight > innerHeight / 2) || now - t0 > 4000)) api.ready();
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
  // Whatever goes wrong, the page is given back.
  addEventListener('load', () => setTimeout(() => api.ready(), hold ? 600 : 0), { once: true });
  setTimeout(() => { api.ready(); setTimeout(() => finish(false), 1200); }, LIMIT);
})();
