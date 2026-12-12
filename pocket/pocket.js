/* LaB Media, compact version. One short page: a looping reel, a tight work grid, a film reel
   you swipe (the "mood ring" glow follows it), one-at-a-time lists and a short ask.
   Content comes from window.LAB (ui/data.js). */
(() => {
  const L = window.LAB;
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l15 8-15 8z"/></svg>';

  // Each project's mood: three colours the glow drifts between.
  const MOOD = {
    studio: ['#3a3a3a', '#1a1a1a', '#2a2a2a'],
    moz: ['#b2552e', '#e9dccb', '#5b4a33'], brass: ['#f1cf2a', '#c2380f', '#2e7d4a'],
    lejuice: ['#d07a8e', '#8fc3a0', '#e8d9c8'], pandys: ['#ff5fd2', '#6a35ff', '#2a0f3a'],
    sweetbabe: ['#ded63d', '#6b5a12', '#2a2408'], sideways: ['#3c58cf', '#f5efe2', '#e6b94a'],
    splitbone: ['#e0703f', '#7a4a28', '#2b1b10'], ballcap: ['#ff5a47', '#2b3a55', '#0e1013'],
  };
  const rgb = (h) => h.match(/\w\w/g).map((x) => parseInt(x, 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  function mood(a, b = a, t = 0) {
    const A = MOOD[a] || MOOD.studio, B = MOOD[b] || MOOD.studio;
    ['--m1', '--m2', '--m3'].forEach((k, i) => root.style.setProperty(k, mix(A[i], B[i], t)));
  }

  /* ── Motion: the corner switch, remembered; reduced-motion starts it off ── */
  let still = reduce.matches;
  try { const s = localStorage.getItem('lab-motion'); if (s) still = s === 'off'; } catch {}
  const motionBtn = $('.motion');
  function setMotion(off, save) {
    still = off; root.classList.toggle('still', off);
    motionBtn.textContent = off ? 'Motion off' : 'Motion on';
    motionBtn.setAttribute('aria-pressed', String(off));
    $$('video[data-loop]').forEach((v) => { if (off) v.pause(); else if (v.dataset.active !== 'false') v.play().catch(() => {}); });
    if (save) { try { localStorage.setItem('lab-motion', off ? 'off' : 'on'); } catch {} }
  }
  motionBtn.addEventListener('click', () => setMotion(!still, true));
  function loop(src, poster) {
    const v = el('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true'); v.dataset.loop = '';
    if (poster) v.poster = poster; v.src = src;
    if (!still) v.play().catch(() => {});
    return v;
  }

  /* ── Loader: a quick count, once a session ── */
  const loader = $('.loader');
  let seen = false; try { seen = sessionStorage.getItem('lab-seen') === '1'; sessionStorage.setItem('lab-seen', '1'); } catch {}
  if (seen || still) loader.remove();
  else {
    const n = $('.loader-n'), t0 = performance.now(), dur = 700;
    const tick = (t) => { const p = Math.min(1, (t - t0) / dur); n.textContent = Math.round(p * p * (3 - 2 * p) * 100) + '%'; if (p < 1) requestAnimationFrame(tick); else { loader.classList.add('done'); setTimeout(() => loader.remove(), 500); } };
    requestAnimationFrame(tick);
  }

  /* ── Clock: the time in Shelby Township ── */
  const clock = $('.clock');
  const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Detroit' });
  const tickClock = () => { clock.textContent = 'Shelby Twp ' + fmt.format(new Date()); };
  tickClock(); setInterval(tickClock, 30000);

  /* ── Menu ── */
  const menu = $('#menu'), menuBtn = $('.menu-btn');
  function openMenu(on) {
    menu.hidden = !on; menuBtn.setAttribute('aria-expanded', String(on)); menuBtn.firstChild.textContent = on ? 'Close' : 'Menu';
    document.body.style.overflow = on ? 'hidden' : '';
    if (on) menu.querySelector('a').focus(); else menuBtn.focus();
  }
  menuBtn.addEventListener('click', () => openMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) openMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) openMenu(false); });

  /* ── Player ── */
  const player = $('#player');
  player.querySelector('[data-close]').addEventListener('click', () => player.close());
  player.addEventListener('close', () => player.querySelector('.player-screen').replaceChildren());
  function play(f) {
    $('#player-title').textContent = f.title + ' — ' + f.type + (f.runtime ? ' · ' + f.runtime : '');
    const screen = player.querySelector('.player-screen');
    if (f.full) { const v = el('video'); v.controls = true; v.playsInline = true; v.poster = f.poster; v.src = f.full; screen.replaceChildren(v); player.showModal(); v.play().catch(() => {}); }
    else { const fr = el('iframe'); fr.title = f.title + ' on YouTube'; fr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; fr.allowFullscreen = true; fr.src = 'https://www.youtube-nocookie.com/embed/' + f.yt + '?autoplay=1&rel=0'; screen.replaceChildren(fr); player.showModal(); }
  }

  /* ── Sheet: one project, slid up from the bottom ── */
  const sheet = $('#sheet');
  sheet.addEventListener('close', () => { sheet.querySelector('.sheet-body').replaceChildren(); if (location.hash) history.replaceState(null, '', location.pathname); mood(lastMood); });
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  sheet.querySelector('[data-close]').addEventListener('click', () => sheet.close());
  function openSheet(id, write = true) {
    const p = L.byId[id]; if (!p) return;
    mood(id);
    const body = sheet.querySelector('.sheet-body');
    const inner = el('div', 'sheet-in');
    const media = el('div', 'sheet-media'); const img = el('img'); img.src = p.poster; img.alt = ''; media.append(img); if (p.clip) media.append(loop(p.clip, p.poster));
    const text = el('div');
    text.append(el('p', 'label', p.subject + ' · ' + p.who + ' · ' + p.year), el('h2', '', p.title), el('p', '', p.line));
    p.body.slice(0, 2).forEach((t) => text.append(el('p', '', t)));
    const dl = el('dl'); p.facts.forEach(([k, v]) => dl.append(el('dt', '', k), el('dd', '', v))); text.append(dl);
    const acts = el('div', 'acts');
    if (p.kind === 'film') { const b = el('button', 'pill solid'); b.type = 'button'; b.innerHTML = PLAY; b.append(' ' + (p.full ? 'Watch · ' + p.runtime : 'Watch on YouTube')); b.addEventListener('click', () => play(p)); acts.append(b); }
    else { const a = el('a', 'pill solid', p.hrefLabel + ' ↗'); a.href = p.href; acts.append(a); (p.more || []).forEach(([t, h]) => { const m = el('a', 'pill', t + ' ↗'); m.href = h; acts.append(m); }); }
    text.append(acts);
    inner.append(media, text);
    const nodes = [inner];
    if (p.gallery.length) { const strip = el('div', 'sheet-strip'); p.gallery.forEach((src) => { const g = el('img'); g.src = src; g.alt = ''; g.loading = 'lazy'; strip.append(g); }); nodes.push(strip); }
    body.replaceChildren(...nodes);
    sheet.setAttribute('aria-label', p.title);
    if (!sheet.open) sheet.showModal();
    if (write) history.replaceState(null, '', '#' + id);
  }

  /* ── Hero reel: four clips, one after another ── */
  const reelIds = ['moz', 'brass', 'sweetbabe', 'lejuice'];
  const hero = $('.hero');
  const reel = reelIds.map((id, i) => { const p = L.byId[id]; const v = loop(p.clip, p.poster); v.className = 'reel-v' + (i ? '' : ' on'); if (i) { v.dataset.active = 'false'; v.pause(); } hero.prepend(v); return v; });
  let ri = 0;
  const nowName = $('.now b'), nowOpen = $('.now button');
  const showNow = () => { const p = L.byId[reelIds[ri]]; nowName.textContent = p.title + ' — ' + p.type; };
  nowOpen.addEventListener('click', () => openSheet(reelIds[ri]));
  showNow();
  setInterval(() => {
    if (still || document.hidden || sheet.open) return;
    reel[ri].classList.remove('on'); reel[ri].dataset.active = 'false';
    const prev = reel[ri]; setTimeout(() => prev.pause(), 1200);
    ri = (ri + 1) % reel.length;
    reel[ri].dataset.active = 'true'; reel[ri].currentTime = 0; reel[ri].play().catch(() => {}); reel[ri].classList.add('on');
    showNow();
  }, 6000);

  /* ── Work grid ── */
  const grid = $('.grid');
  let lastMood = 'moz';
  L.subjects.forEach((id, i) => {
    const p = L.byId[id];
    const b = el('button', 'tile'); b.type = 'button'; b.dataset.cursor = 'Open';
    b.style.setProperty('--ring', L.themes[id].accent);
    b.setAttribute('aria-label', p.title + ', ' + p.type + ', ' + p.who + '. Open');
    const img = el('img'); img.src = p.still || p.poster; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    const cap = el('span', 'tile-cap'); cap.append(el('strong', '', p.title));
    const tags = el('span'); [p.kind === 'film' ? 'Film' : 'Website', p.who].forEach((t) => tags.append(el('em', '', t))); cap.append(tags);
    b.append(img, el('span', 'n', String(i + 1).padStart(2, '0')), cap);
    b.addEventListener('click', () => openSheet(id));
    b.addEventListener('pointerenter', () => {
      mood(id);
      if (!fine.matches || still || !p.clip) return;
      let v = b.querySelector('video'); if (!v) { v = loop(p.clip); b.insertBefore(v, b.children[1]); }
      v.play().then(() => b.classList.add('live')).catch(() => {});
    });
    b.addEventListener('pointerleave', () => { b.classList.remove('live'); b.querySelector('video')?.pause(); mood(lastMood); });
    grid.append(b);
  });

  /* ── The swipe reel: the mood ring follows where you are between two films ── */
  const films = L.films, track = $('.swipe-track');
  films.forEach((f) => {
    const s = el('article', 'slide'); s.dataset.cursor = 'Drag';
    const frame = el('div', 'slide-frame'); const img = el('img'); img.src = f.poster; img.alt = ''; img.draggable = false; frame.append(img);
    const b = el('button'); b.type = 'button'; b.dataset.cursor = 'Play'; b.innerHTML = PLAY; b.append(f.full ? 'Watch · ' + f.runtime : 'Watch on YouTube');
    b.addEventListener('click', () => play(f)); frame.append(b);
    const meta = el('div', 'slide-meta'); meta.append(el('strong', '', f.title + ' — ' + f.type), el('span', 'label', f.year));
    s.append(frame, meta, el('p', '', f.line));
    track.append(s);
  });
  const slides = $$('.slide', track), ringName = $('.ring b'), prevBtn = $('[data-swipe="-1"]'), nextBtn = $('[data-swipe="1"]');
  let hue = 0, lastX = track.scrollLeft, lastT = performance.now(), raf = 0;
  const step = () => slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : 1;
  function onSwipe() {
    const pos = track.scrollLeft / step();
    const i = Math.max(0, Math.min(films.length - 1, Math.floor(pos))), t = Math.max(0, Math.min(1, pos - i));
    const j = Math.min(films.length - 1, i + 1);
    lastMood = t < .5 ? films[i].id : films[j].id;
    mood(films[i].id, films[j].id, t);
    // Speed twists the hue a little, like a mood ring warming up in your hand.
    const now = performance.now(), v = (track.scrollLeft - lastX) / Math.max(1, now - lastT);
    lastX = track.scrollLeft; lastT = now;
    if (!still) hue = Math.max(-50, Math.min(50, hue + v * 18));
    root.style.setProperty('--hue', hue.toFixed(1) + 'deg');
    slides.forEach((s, n) => s.querySelector('.slide-frame').style.setProperty('--s', String(1 - Math.min(1, Math.abs(n - pos)) * .06)));
    ringName.textContent = films[Math.round(pos)]?.title || films[0].title;
    prevBtn.disabled = pos < .05; nextBtn.disabled = pos > films.length - 1.05;
    if (!raf) raf = requestAnimationFrame(settle);
  }
  function settle() { raf = 0; hue *= .9; root.style.setProperty('--hue', hue.toFixed(1) + 'deg'); if (Math.abs(hue) > .3) raf = requestAnimationFrame(settle); }
  track.addEventListener('scroll', onSwipe, { passive: true });
  const go = (d) => { const i = Math.round(track.scrollLeft / step()) + d; track.scrollTo({ left: Math.max(0, i) * step(), behavior: still ? 'auto' : 'smooth' }); };
  prevBtn.addEventListener('click', () => go(-1)); nextBtn.addEventListener('click', () => go(1));
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
  // Mouse drag, for desktops (touch swipes natively).
  let drag = null;
  track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.target.closest('button')) return; drag = { x: e.clientX, left: track.scrollLeft, moved: false }; track.classList.add('drag'); track.setPointerCapture(e.pointerId); });
  track.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 3) drag.moved = true; track.scrollLeft = drag.left - dx; });
  const drop = () => { if (!drag) return; drag = null; track.classList.remove('drag'); go(0); };
  track.addEventListener('pointerup', drop); track.addEventListener('pointercancel', drop);
  onSwipe();

  /* ── What I do: one open at a time ── */
  $$('.acc details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) $$('.acc details').forEach((o) => { if (o !== d) o.open = false; }); }));

  /* ── Start a project ── */
  const ask = $('#ask'), form = $('#ask-form'), status = $('#ask-status');
  $$('[data-ask]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); if (!menu.hidden) openMenu(false); ask.showModal(); form.querySelector('input').focus(); }));
  ask.querySelector('[data-close]').addEventListener('click', () => ask.close());
  ask.addEventListener('click', (e) => { if (e.target === ask) ask.close(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!form.reportValidity()) return;
    const fields = Object.fromEntries(new FormData(form)); status.textContent = 'Sending…';
    try {
      const r = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields) });
      const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw 0;
      form.reset(); status.textContent = 'Sent. I’ll write back soon.';
    } catch { status.textContent = 'That didn’t send. Use the email link instead, and I’ll write back.'; }
  });

  /* ── Cursor: a dot that says what a click will do ── */
  const cur = $('.cursor');
  if (fine.matches) {
    addEventListener('pointermove', (e) => {
      cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px'; cur.classList.add('on');
      const t = e.target.closest?.('[data-cursor]'); const label = t?.dataset.cursor || '';
      cur.classList.toggle('big', !!label); cur.textContent = label;
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  }

  setMotion(still, false);
  mood('moz');
  // #<project> opens its sheet; old links (/#films, /#work) just land on the section.
  const h = location.hash.slice(1);
  if (L.byId[h]) openSheet(h, false);
})();
