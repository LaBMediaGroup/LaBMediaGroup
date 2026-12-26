import {openBoard, tally} from './board.js?v=5';
/* The den's buttons and paper tags. The 3D room is room.js, fetched only when motion is on and the device can draw it.
   Without it (reduced motion, no WebGL, or it failed) the still picture stays up and every object still opens its tool. */
const V = '5', HERE = '/a/playground/den/';
const ARR = '<svg viewBox="0 0 12 12" width="13" height="13" aria-hidden="true"><path d="M2 10 10 2M3.6 2H10v6.4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
export const TOOLS = {
  golden: {n: 'Golden Hour', at: 'the round window', say: 'Plan a shoot around sunrise, sunset and the good light in between.', href: '/sun.html', go: 'Open Golden Hour', did: r => ({day: 'Back to daytime in here.', golden: 'It\u2019s golden hour in here now.', night: 'Night. The string lights take over.'})[r.sky]},
  weather: {n: 'Drone Weather', at: 'the wind dial', say: 'Can you fly right now? Check live wind, gusts, 260 ft flow and the next 12 hours before you launch.', href: '/droneweather.html', go: 'Open Drone Weather', did: r => r.mph == null ? 'Checking the wind\u2026' : `${r.mph} mph in Shelby Township right now.`},
  loft: {n: 'The Light Loft', at: 'the little brick loft', say: 'Experiment with window sunlight, studio lamps and the camera in one room.', href: '/light-loft/', go: 'Open the Light Loft', did: r => r.on ? 'Lights on in the loft.' : 'Lights off in the loft.'},
  story: {n: 'Story Generator', at: 'the typewriter', say: 'Roll, pin and edit story ideas, then save or export a draft.', href: '/story-generator/', go: 'Open Story Generator', did: r => r.premise ? `\u201c${r.premise}\u201d` : ''},
  room: {n: 'Room Light', at: 'the film lamp', say: 'Place a lamp in a room and see what the light does.', href: '/room-light.html', go: 'Open Room Light', did: r => r.on ? 'Lamp on.' : 'Lamp off.'},
  slate: {n: 'Slate', at: 'the clapperboard', say: 'A film slate for your phone. Tap to clap, mark the good ones, and save the take sheet.', href: '/slate/', go: 'Open the Slate', did: r => r.take ? `Scene 12, take ${r.take}.` : ''},
  guide: {n: 'Drone Guide', at: 'the drone on its chart', say: 'Pre-flight checks and FAA rules checked against faa.gov, plus sims, gear and the Part 107 path.', href: '/skybound.html', go: 'Open Drone Guide', did: () => ''},
  notebook: {n: 'The Notebook', at: 'the notepad', say: 'Channels, software, gear and people worth knowing.', href: '/resources.html', go: 'Open The Notebook', did: () => ''},
  board: {n: 'Checkers & chess', at: 'his game board', say: 'Checkers is your acorns against his bottle caps. He\u2019s still learning chess.', play: [['checkers', 'Play checkers'], ['chess', 'Play chess']], did: () => tally()},
  door: {n: 'Out to the pond', at: 'the round door', say: 'His pond is right outside. To come back in, use the round door in the oak.', href: '/explore.html?from=den', go: 'Go out to the pond', did: () => 'He\u2019s heading out. Hang on, or go on ahead.'},
};
const ORDER = ['golden', 'weather', 'loft', 'story', 'room', 'guide', 'slate', 'notebook', 'board', 'door'];

export function startDen(den, {reduce, meet}) {
  const hots = den.querySelector('.den-hots'), tag = den.querySelector('.den-tag'), canvas = den.querySelector('canvas'), narrow = matchMedia('(max-width:699px)');
  let room = null, J = null, gone = false, open = null, hung = false, from = 0, seq = 0, timer = 0, boxes = {}; const btn = {};
  for (const k of [...ORDER, 'labcoon']) {
    const b = document.createElement('button'), t = TOOLS[k]; b.type = 'button'; b.className = 'den-hot'; b.dataset.den = k; b.style.setProperty('--i', ORDER.indexOf(k)); if (k === 'board' || k === 'notebook') b.classList.add('side'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'den-tag');
    b.innerHTML = `<span>${t ? t.n : 'LaBcoon'}</span>`; b.setAttribute('aria-label', t ? `${t.n}, ${t.at}` : 'LaBcoon, say hello'); if (!t) b.hidden = true; hots.append(b); btn[k] = b;
  }
  // where a point in the room lands on screen (same camera as room.js, so the still picture lines up too)
  const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function measure() {
    if (!J) return; const w = den.clientWidth, h = den.clientHeight; if (!w || !h) return; const f = sub(J.cam.target, J.cam.pos).map(x => x / J.cam.dist), r = [-f[2], 0, f[0]], rl = Math.hypot(...r), rt = r.map(x => x / rl), up = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]], tall = Math.max(J.region[1], J.region[0] / (w / h));
    for (const k in J.tools) { let a = 9, b = 9, c = -9, d = -9; for (const p of J.tools[k]) { const q = sub(p, J.cam.pos), z = dot(q, f) / J.cam.dist, x = .5 + dot(q, rt) / z / tall / (w / h), y = .5 - dot(q, up) / z / tall; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } boxes[k] = {left: a, right: c, top: b, bottom: d}; put(btn[k], boxes[k], w, h); }
    if (open) hang();
  }
  function put(b, q, w, h) { const pad = 9, bw = Math.max(72, (q.right - q.left) * w + pad * 2), bh = Math.max(64, (q.bottom - q.top) * h + pad * 2), x = (q.left + q.right) / 2 * w - bw / 2, y = (q.top + q.bottom) / 2 * h - bh / 2, l = Math.max(2, x), t = Math.max(2, y); b.style.cssText = `--i:${ORDER.indexOf(b.dataset.den)};left:${l}px;top:${t}px;width:${Math.min(w - 2, x + bw) - l}px;height:${Math.min(h - 2, y + bh) - t}px;z-index:${b.dataset.den === 'board' ? 48 : Math.round(4 + 40 * (1 - bw * bh / w / h))}`; b.classList.toggle('low', y < 40); }
  function hang() { // the tag sits beside what you touched, never on top of it
    const q = open === 'labcoon' ? room?.coonBox() : boxes[open]; if (!q) return; const w = den.clientWidth, h = den.clientHeight, tw = tag.offsetWidth, th = tag.offsetHeight, m = 12; let x = 0, y = 0;
    if (narrow.matches) { // on a phone it docks at the bottom of the screen; if that would hide the thing you touched, the page slides up a little
      tag.style.cssText = ''; const over = den.getBoundingClientRect().top + q.bottom * h + 14 - tag.getBoundingClientRect().top, sc = den.closest('.proj'); if (!hung) { from = (sc?.scrollTop || 0) + Math.max(0, over); if (over > 0) sc?.scrollBy({top: over, behavior: reduce ? 'instant' : 'smooth'}); } hung = true; return;
    }
    // elsewhere it takes the clearest spot on screen: never over what you touched, and off the other things and LaBcoon if it can be
    const r = den.getBoundingClientRect(), view = visualViewport?.height || innerHeight; let top = Math.max(m, m - r.top), bot = Math.min(h, view - r.top) - m;
    if ((bot - top < th || q.top * h < top - m || q.bottom * h > bot + m) && !hung) { const by = r.top + h / 2 - view / 2; den.closest('.proj')?.scrollBy({top: h <= view ? by : r.top + (q.top + q.bottom) / 2 * h - view / 2, behavior: 'instant'}); hung = true; return hang(); }
    if (bot - top < th) { top = m; bot = h - m; }
    const px = b => ({l: b.left * w, r: b.right * w, t: b.top * h, b: b.bottom * h}), own = px(q), others = [...Object.keys(boxes).filter(k => k !== open).map(k => px(boxes[k])), ...(open !== 'labcoon' && room?.coonBox() ? [px(room.coonBox())] : [])];
    const pills = [...document.querySelectorAll('#backTop,#fxToggle,#cta')].map(e => e.getBoundingClientRect()).filter(b => b.width).map(b => ({l: b.left - r.left, r: b.right - r.left, t: b.top - r.top, b: b.bottom - r.top}));
    const over = (b, g = 0) => Math.max(0, Math.min(b.r + g, x + tw) - Math.max(b.l - g, x)) * Math.max(0, Math.min(b.b + g, y + th) - Math.max(b.t - g, y)); let best = 1e12, bx = m, by = top;
    for (let i = 0; i <= 24; i++) for (let j = 0; j <= 14; j++) {
      x = m + (w - tw - 2 * m) * i / 24; y = top + Math.max(0, bot - top - th) * j / 14;
      const far = Math.hypot(Math.max(own.l - x - tw, x - own.r, 0), Math.max(own.t - y - th, y - own.b, 0)), cost = over(own, 10) * 30 + others.reduce((n, b) => n + over(b) / Math.max(1, (b.r - b.l) * (b.b - b.t)), 0) * 14000 + pills.reduce((n, b) => n + over(b, 8), 0) * 30 + far * 20 + Math.abs(y + th / 2 - (own.t + own.b) / 2) * 2;
      if (cost < best) { best = cost; bx = x; by = y; }
    }
    tag.style.left = bx + 'px'; tag.style.top = by + 'px';
  }
  function show(k, r = {}) {
    const t = TOOLS[k]; if (open && open !== k) btn[open].setAttribute('aria-expanded', 'false'); open = k; const n = ++seq;
    tag.innerHTML = t ? `<h3>${t.n}</h3><p class="den-did"></p><p>${t.say}</p>${t.play ? t.play.map(([g, l]) => `<button type="button" class="den-go" data-game="${g}" aria-haspopup="dialog">${l}</button>`).join('') : `<a class="den-go" href="${t.href}">${t.go}${ARR}</a>`}` : '<h3>LaBcoon</h3><p>Little resident of the LaB. This is his place.</p><button type="button" class="den-go" aria-haspopup="dialog">Meet LaBcoon' + ARR + '</button>';
    if (t) { const d = tag.querySelector('.den-did'), s = room || t.play ? t.did(r) : ''; d.textContent = s; d.hidden = !s; } else tag.querySelector('.den-go').addEventListener('click', () => meet());
    if (k === 'door') room?.leave().then(ok => { if (!ok || gone || open !== 'door' || n !== seq) return; den.classList.add('leaving'); setTimeout(() => { if (!gone && open === 'door' && n === seq) location.assign(t.href); else den.classList.remove('leaving'); }, 420); });
    den.scrollLeft = den.scrollTop = 0; if (narrow.matches) den.after(tag); else btn[k].after(tag); hung = false; btn[k].setAttribute('aria-expanded', 'true'); tag.hidden = false; hang(); tag.classList.remove('up'); requestAnimationFrame(() => n === seq && tag.classList.add('up')); den.classList.add('used');
    if (!btn[k].contains(document.activeElement)) btn[k].focus({preventScroll: true}); // Safari doesn't focus a clicked button, and Escape should close the tag, not the page
  }
  let game = null, opening = false;
  tag.addEventListener('click', async e => {
    const b = e.target.closest('[data-game]'); if (!b || opening) return; opening = true; b.setAttribute('aria-busy', 'true');
    try { room?.game('start'); const g = await openBoard(b.dataset.game, {host: den.parentElement, version: V, onResult: r => room?.game(r.result), onClose: () => { game = null; if (open === 'board') { const d = tag.querySelector('.den-did'), s = tally(); d.textContent = s; d.hidden = !s; hang(); b.focus({preventScroll: true}); } room?.game('end'); }}); if (gone) g?.close(); else game = g; }
    catch (x) { const d = tag.querySelector('.den-did'); d.textContent = 'The board didn\u2019t load. Try once more.'; d.hidden = false; hang(); room?.game('end'); }
    finally { opening = false; b.removeAttribute('aria-busy'); }
  });
  function hide(focus) { if (!open) return; if (open === 'door') { room?.stay(); den.classList.remove('leaving'); } const b = btn[open]; b.setAttribute('aria-expanded', 'false'); open = null; seq++; tag.hidden = true; if (focus) b.focus({preventScroll: true}); }
  hots.addEventListener('click', e => { const b = e.target.closest('.den-hot'); if (!b) return; const k = b.dataset.den; show(k, room?.tap(k) || {}); if (!e.detail && narrow.matches) tag.querySelector('.den-go').focus({preventScroll: true}); });
  hots.addEventListener('focusin', e => { const b = e.target.closest('.den-hot'); if (b && b.matches(':focus-visible')) room?.look(b.dataset.den); });
  for (const el of [den, tag]) el.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.stopPropagation(); e.preventDefault(); hide(true); } });
  den.addEventListener('click', e => { if (open && !e.target.closest('.den-hot,.den-tag')) hide(); });
  // a small light runs across the things you can touch, so nothing has to cover them. Without a mouse it comes round again until you've touched something.
  let io = null, hint = 0; const names = () => { if (io) return; let n = 0; const run = () => { if (gone || open || den.classList.contains('used')) return; den.classList.remove('names'); void den.offsetWidth; den.classList.add('names'); if (++n < 5 && matchMedia('(hover:none)').matches) hint = setTimeout(run, 9000); }; io = new IntersectionObserver(es => { if (!es.at(-1).isIntersecting) return; io.disconnect(); run(); }, {threshold: .4}); io.observe(den); };
  // the quick link under the room opens his board
  let want = null; const quick = den.parentElement.querySelector('.den-play'), toBoard = () => { if (hots.hidden) { want = 'board'; return; } want = null; den.scrollIntoView({block: narrow.matches ? 'end' : 'nearest', behavior: 'instant'}); show('board', room?.tap('board') || {}); tag.querySelector('.den-go').focus({preventScroll: true}); }; quick?.addEventListener('click', toBoard);
  // on a phone the tag is docked to the screen, so it tucks away once you scroll past the room
  const roll = den.closest('.proj'), past = () => { if (open && narrow.matches && !game && roll.scrollTop > from + 110 && den.getBoundingClientRect().bottom < tag.getBoundingClientRect().top - 40) hide(); }; roll?.addEventListener('scroll', past, {passive: true});
  // back from the pond with the Back button: the room is as it was, so he comes in again
  const again = e => { if (e.persisted) { den.classList.remove('leaving'); hide(); } }; addEventListener('pageshow', again);
  let fromPond = false; try { fromPond = !!sessionStorage.getItem('den-door'); sessionStorage.removeItem('den-door'); } catch {}
  const ro = new ResizeObserver(measure); ro.observe(den);
  // everything the room needs starts downloading at once, instead of one thing waiting for another
  function early(layout) {
    const small = matchMedia('(max-width: 760px), (pointer: coarse)').matches, him = '/pond/labcoon/v3/';
    for (const [u, as] of [['/pond/vendor/three/three.module.js', 'mod'], ['/pond/vendor/three/three.core.js', 'mod'], [him + 'body.js?v=1', 'mod'], [him + 'life.js?v=1', 'mod'], [`${HERE}${layout}.bin?v=${V}`, 'fetch'], ...['day', 'sun', 'lamp', 'bulbs', 'loft'].map(l => [`${HERE}${layout}-${l}.webp?v=${V}`, 'image']), ...['day', 'golden', 'night'].flatMap(l => [[`${HERE}pond-${l}.webp?v=${V}`, 'image'], [`${HERE}step-${l}.webp?v=${V}`, 'image']]), [him + 'labcoon-v3.glb?v=1', 'fetch'], [him + (small ? 'fur-phone.bin' : 'fur.bin'), 'fetch']]) { if (document.querySelector(`link[data-den="${u}"]`)) continue; const l = document.createElement('link'); if (as === 'mod') l.rel = 'modulepreload'; else { l.rel = 'preload'; l.as = as; if (as === 'fetch') l.crossOrigin = 'anonymous'; } if (u.startsWith(him) && as === 'fetch') l.fetchPriority = 'low'; l.href = u; l.dataset.den = u; document.head.append(l); }
  }
  let run = 0;
  async function build() {
    const me = ++run, layout = narrow.matches ? 'tall' : 'wide'; hide(); room?.dispose(); room = null; den.classList.remove('live'); hots.hidden = true; btn.labcoon.hidden = true; clearInterval(timer);
    const mod = reduce ? null : import(`./room.js?v=6`); mod?.catch(() => {}); if (mod) early(layout);
    const r = await fetch(`${HERE}${layout}.json?v=${V}`); if (!r.ok) throw new Error('den layout'); const j = await r.json(); if (gone || me !== run) return; J = j; if (reduce) return picture();
    const fresh = canvas.cloneNode(); den.querySelector('canvas').replaceWith(fresh); fresh.hidden = false;
    const m = await mod, made = await m.startRoom({canvas: fresh, stage: den, layout, version: V, fromPond, onTap: (what, d) => { if (what === 'wind' && open === 'weather') { const el = tag.querySelector('.den-did'); el.textContent = TOOLS.weather.did(d); hang(); } }});
    if (gone || me !== run) return made.dispose(); room = made; fromPond = false;
    await Promise.race([made.awake, new Promise(r => setTimeout(r, 450))]); if (gone || me !== run || room !== made) return; made.lit(); // usually he's home when the lights come up. On a slow connection the room comes first and he walks in
    hots.hidden = false; measure(); den.classList.add('live'); names(); if (want) toBoard();
    fresh.addEventListener('webglcontextlost', e => { e.preventDefault(); if (gone || room !== made) return; room.dispose(); room = null; den.classList.remove('live'); fresh.hidden = true; btn.labcoon.hidden = true; picture(); }, {once: true});
    timer = setInterval(() => { const q = room?.coonBox(); if (!q) return; btn.labcoon.hidden = room.C.away; if (room.C.away) return; put(btn.labcoon, q, den.clientWidth, den.clientHeight); btn.labcoon.style.zIndex = 46; }, 160); den.room = room;
  }
  const picture = () => { den.classList.add('pic'); if (J) { hots.hidden = false; measure(); names(); if (want) toBoard(); } }; // no 3D: a still of the room, and every object still opens
  const attempt = () => build().catch(e => { if (!gone) { console.warn('The den stays a picture:', e?.message || e); den.querySelector('canvas').hidden = true; picture(); } });
  narrow.addEventListener('change', attempt); attempt();
  return () => { gone = true; run++; clearTimeout(hint); removeEventListener('pageshow', again); roll?.removeEventListener('scroll', past); quick?.removeEventListener('click', toBoard); game?.close(); clearInterval(timer); io?.disconnect(); ro.disconnect(); narrow.removeEventListener('change', attempt); room?.dispose(); room = null; };
}
