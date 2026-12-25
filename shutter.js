/* The reload beaker, for every page on labmedia.work.
   Each page has one line after its <title> that loads this file only when the page is being reloaded, so ordinary visits never fetch it.
   It is the beaker from the first-visit opening, whole from the first frame: a small knock, the liquid swings, and you go through the glass into the page.
   Long wait: the liquid settles, and only moves again when more of the page has really arrived. Nothing here loops.
   Reduce Motion: the beaker holds still and fades. A tap or a key opens it early. */
(() => {
  'use strict';
  const me = document.currentScript, root = document.documentElement;
  if (window.top !== window || !Element.prototype.animate || !root.attachShadow) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hold = me.hasAttribute('data-hold');           // the home page says when it is ready
  const SLOSH = calm ? 480 : 500, DIVE = calm ? 260 : 330;

  // The logo's own drawing, in its 1165 x 498 space. The liquid is the same as in beaker-water.js, which is a module and would arrive too late here.
  const GLASS = 'M567.5 81V173L428 402C406 446 420 471 463 471H777C825 471 840 445 814 401L675.5 173V81';
  const RIM = 'M548 24H693C733 24 733 80.5 693 80.5H548C506 80.5 506 24 548 24Z', TICKS = 'M568 109H601M568 137H593M568 165H605';
  const water = { surge: 0, velocity: 0, front: 0, wall: 0 };
  function step(time) {
    for (let left = time; left > 0; left -= 1 / 120) {
      const dt = Math.min(left, 1 / 120);
      water.velocity += (-72 * water.surge - 7.8 * water.velocity) * dt;
      water.surge += water.velocity * dt;
      water.front += (water.surge - water.front) * (1 - Math.exp(-dt / .078));
      water.wall += (water.front - water.wall) * (1 - Math.exp(-dt / .102));
    }
  }
  function surface() {
    const body = Math.tanh(water.surge), wall = Math.tanh(water.wall), lead = Math.tanh(2.4 * (water.surge - water.front)), trail = Math.tanh(3.2 * (water.front - water.wall));
    const push = Math.max(0, body), up = Math.max(0, wall), back = Math.max(0, -body);
    const ld = 25 * push - 29 * back, rd = -35 * up + 21 * Math.max(0, -wall), rx = 691 + rd * 87 / 144;
    const sx = 569 + 39 * push - 9 * back, sy = 307 + 19 * push - 40 * back - 13 * lead, cx = 546 + 11 * push + 3 * back, cy = 310 + ld - 19 * back;
    const ty = 36 * (sy - cy) / (sx - cx), hx = 638 + 14 * push - 24 * back, hy = 231 - 28 * up + 51 * back;
    const q1x = (sx + 36 + hx) / 2, q1y = (sy + ty + hy) / 2, q2x = (hx + rx) / 2, q2y = (hy + 260 + rd) / 2, dx = 19 * trail, dy = -23 * trail;
    const ax = (sx + 18 + q1x) / 2 + dx, ay = (sy + ty / 2 + q1y) / 2 + dy, bx = (q1x + q2x) / 2 + dx, by = (q1y + q2y) / 2 + dy;
    return `M590 439H472Q438 439 460 403L${524 - ld * 64 / 105} ${298 + ld}Q${cx} ${cy} ${sx} ${sy}C${sx + 18} ${sy + ty / 2} ${ax} ${ay} ${(ax + bx) / 2} ${(ay + by) / 2}C${bx} ${by} ${q2x} ${q2y} ${rx} ${260 + rd}L778 404Q798 440 766 440L646 439H590`;
  }

  const host = document.createElement('lab-shutter');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483646;display:block;overflow:hidden;touch-action:none;cursor:default';
  host.attachShadow({ mode: 'open' }).innerHTML = `<style>
@media print{:host{display:none!important}}
.dive,.dark,.plug,.beaker,.beaker svg,.cell,canvas{position:absolute}
.dive{inset:0;will-change:transform}
.dark{left:0;top:0;fill:#101311}
.plug{background:#101311;will-change:opacity}
.beaker{will-change:transform,opacity}
.beaker svg{inset:0;width:100%;height:100%;overflow:visible;fill:none;stroke:#fff;stroke-linecap:round;stroke-linejoin:round}
.cell{overflow:hidden}
canvas{left:0;top:0;transform-origin:0 0;will-change:transform}
</style><div class="dive"><svg class="dark"><path fill-rule="evenodd"/></svg><div class="plug"></div><div class="beaker"><svg viewBox="407 4 430 480"><path stroke-width="20.5" d="${GLASS}${RIM}"/><path stroke-width="14" d="${TICKS}"/></svg><div class="cell"><canvas></canvas></div></div></div>`;
  const $ = s => host.shadowRoot.querySelector(s);
  const dive = $('.dive'), beaker = $('.beaker'), cell = $('.cell'), strip = $('canvas');
  root.append(host);

  // The beaker sits in the middle. PX,PY is the point in the body of the glass that you go through.
  const CX = 622, CY = 244, PX = 622, PY = 350, CELL = [422, 168, 384, 290];
  let W, H, s;
  const box = (e, x, y, w, h) => { e.style.cssText += `;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; };
  function place() {
    W = innerWidth; H = innerHeight; s = Math.min(W * .58 / 430, H * .42 / 468, .8);
    const X = x => W / 2 + (x - CX) * s, Y = y => H / 2 + (y - CY) * s, drop = (PY - CY) * s;
    const dark = $('.dark');
    box(dark, 0, 0, W, H + drop + 2);
    dark.firstChild.setAttribute('d', `M${(CX - W / 2 / s) - 9} ${(CY - H / 2 / s) - 9}h${W / s + 18}v${(H + drop) / s + 22}h${-W / s - 18}z${GLASS}Z`);
    dark.firstChild.setAttribute('transform', `translate(${X(0)} ${Y(0)}) scale(${s})`);
    box($('.plug'), X(405), Y(70), 432 * s, 412 * s);
    box(beaker, X(407), Y(4), 430 * s, 480 * s);
    beaker.style.transformOrigin = '50% 97%';
    box(cell, (CELL[0] - 407) * s, (CELL[1] - 4) * s, CELL[2] * s, CELL[3] * s);
    dive.style.transformOrigin = `${X(PX)}px ${Y(PY)}px`;
  }
  place();

  // The first swing is drawn ahead as a strip of frames and played by the compositor, so it keeps moving while a 3D page is busy starting up.
  const ratio = Math.min(2, 1.15 / s), N = calm ? 1 : 36, COLS = 6;
  const cw = Math.ceil(CELL[2] * s * ratio), ch = Math.ceil(CELL[3] * s * ratio), ink = strip.getContext('2d');
  function draw(col, row) {
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.clearRect(col * cw, row * ch, cw, ch);
    ink.setTransform(s * ratio, 0, 0, s * ratio, col * cw - CELL[0] * s * ratio, row * ch - CELL[1] * s * ratio);
    ink.lineWidth = 20; ink.lineCap = ink.lineJoin = 'round'; ink.strokeStyle = '#fff';
    ink.stroke(new Path2D(surface()));
  }
  strip.width = cw * Math.min(N, COLS); strip.height = ch * Math.ceil(N / COLS);
  strip.style.width = strip.width / ratio + 'px';
  const frames = [];
  for (let i = 0; i < N; i++) {
    if (i === 1) water.velocity = 16;
    if (i) step(1 / 60);
    draw(i % COLS, i / COLS | 0);
    const transform = `translate(${-(i % COLS) * cw / ratio}px,${-(i / COLS | 0) * ch / ratio}px)`;
    frames.push({ transform, offset: i / N }, { transform, offset: (i + 1) / N });
  }
  const clock = calm ? null : strip.animate(frames, { duration: N * 1000 / 60, fill: 'both' });
  if (!calm) beaker.animate(
    [0, -7, -4.2, 2.6, 1.4, -.7, 0].map(a => ({ transform: `rotate(${a}deg)`, easing: 'ease-in-out' })), { duration: SLOSH - 20, fill: 'both' });

  let opening = null, opensAt = 0, ready = false, t0 = 0;
  const began = performance.now();
  const gone = () => { removeEventListener('keydown', skip, true); removeEventListener('resize', place); host.remove(); };

  // A real wait: carry the same water on from its last drawn frame, and nudge it when something arrives.
  let live = 0, amount = 0, nudged = 0, progress = 0, told = 0;
  const wait = calm ? 0 : setTimeout(() => {
    if (opening) return;
    clock.cancel(); draw(0, 0); live = nudged = performance.now();
    const flow = now => {
      if (opening && now > opensAt) return;
      const n = document.getElementsByTagName('*').length;
      if (now - nudged > 520 && (n > amount + 12 || progress > told + .03)) { water.velocity += 6; nudged = now; amount = n; told = progress; }
      step(Math.min(.05, Math.max(0, (now - live) / 1000))); live = now;
      draw(0, 0);
      requestAnimationFrame(flow);
    };
    requestAnimationFrame(flow);
  }, N * 1000 / 60);

  // The way through is booked ahead with a delay, so the browser runs it on time even while the page is busy.
  function open(delay) {
    if (opening) opening.forEach(a => a.cancel());
    const o = { duration: DIVE, delay, fill: 'both' };
    if (calm) opening = [host.animate([{ opacity: 1 }, { opacity: 0 }], o)];
    else {
      // How far in until the glass is wider than the window.
      const zoom = 1.06 * Math.max((W / 2 + .609 * H / 2) / (161.8 - 10), H / 2 / (461 - PY)) / s, rise = -(PY - CY) * s;
      const way = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12, e = t * t * (2.2 - 1.2 * t);
        return { transform: `translate(0,${rise * Math.min(1, t * 1.6)}px) scale(${Math.pow(zoom, e)})` };
      });
      opening = [
        dive.animate(way, o),
        $('.plug').animate([{ opacity: 1 }, { opacity: 0, offset: .34 }, { opacity: 0 }], o),
        beaker.animate([{ opacity: 1 }, { opacity: 1, offset: .42 }, { opacity: 0, offset: .82 }, { opacity: 0 }], o)];
    }
    opensAt = performance.now() + delay;
    const mine = opening;
    opening[0].finished.then(gone, () => {});
    setTimeout(() => {
      if (mine !== opening) return;
      host.style.pointerEvents = 'none';
      try { api.onopen && api.onopen(); } catch {}
    }, delay);
    setTimeout(() => { if (mine === opening) gone(); }, delay + DIVE + 460);
  }
  function skip() { if (!opening || performance.now() < opensAt) open(0); }
  const api = window.labShutter = {
    onopen: null,
    progress(v) { progress = Math.max(progress, Math.min(1, v)); },
    ready() {
      if (ready) return;
      ready = true;
      if (!opening) open(Math.max(0, SLOSH - (clock ? clock.currentTime || (live ? SLOSH : 0) : performance.now() - began)));
    },
  };
  host.addEventListener('pointerdown', skip);
  addEventListener('keydown', skip, true);
  addEventListener('resize', place);

  const watch = now => {
    if (opening) return;
    t0 ||= now;
    const body = document.body, loading = document.readyState === 'loading';
    if (!hold && (!loading || (now - t0 > 1200 && body && body.scrollHeight > innerHeight / 2) || now - t0 > 4000)) { api.ready(); return; }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
  // Whatever goes wrong, the page is given back.
  addEventListener('load', () => setTimeout(() => api.ready(), hold ? 600 : 0), { once: true });
  setTimeout(() => api.ready(), hold ? 15000 : 6000);
})();
