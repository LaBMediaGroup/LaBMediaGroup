/* The Cut Room: every film laid end to end on one timeline, like an edit.
   Each clip's width is its real running time. Drag the playhead (or tap a clip) to pick a
   film; where the playhead sits inside that clip is where the film starts when you press
   play. Arrow keys work on the clips and on the playhead. #<film id> deep-links a film. */
(() => {
  const films = window.LAB_INDEX?.films;
  const root = document.querySelector('[data-cut-room]');
  if (!films || !root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const tc = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  const screen = $('.cr-screen'), info = $('.cr-info'), track = $('.cr-track'), clipsList = $('.cr-clips');
  const head = $('.cr-head'), grip = $('.cr-head-grip'), readout = $('.cr-tc');
  let paused = reduce.matches;
  let current = 0, offset = 0;

  // Spans on the reel, in seconds.
  let at = 0;
  const spans = films.map((f) => { const s = { start: at, end: at + f.seconds }; at += f.seconds; return s; });
  const total = at;

  // Ruler every five minutes.
  const ruler = $('.cr-ruler');
  for (let m = 0; m * 60 <= total; m += 5) {
    const mark = el('span', '', m + ':00');
    mark.style.left = (m * 60 / total * 100) + '%';
    ruler.append(mark);
  }
  // Bands over each run of films of the same kind.
  const bands = $('.cr-bands');
  const bandName = (f) => f.who === 'Festival' ? 'Festival shorts' : f.who === 'Band' ? 'Music' : 'Brand & artist films';
  films.forEach((f, i) => {
    const name = bandName(f);
    const last = bands.lastElementChild;
    if (last && last.dataset.name === name) last.style.flexGrow = Number(last.style.flexGrow) + f.seconds;
    else { const b = el('span', 'cr-band', name); b.dataset.name = name; b.style.flexGrow = f.seconds; b.style.flexBasis = '0'; bands.append(b); }
  });

  // The clips.
  const clips = films.map((f, i) => {
    const li = el('li');
    li.style.flex = f.seconds + ' 1 0';
    const b = el('button', 'cr-clip' + (f.runtime ? '' : ' is-open-length'));
    b.type = 'button';
    b.style.backgroundImage = 'url("' + f.img + '")';
    b.setAttribute('aria-label', f.title + ', ' + f.type + ', ' + (f.runtime || 'running time on YouTube'));
    b.title = f.title + (f.runtime ? ' · ' + f.runtime : '');
    const label = el('span', '', f.title);
    label.append(el('small', '', f.runtime || 'on YouTube'));
    b.append(label);
    // A mouse press already placed the playhead where it landed; keep that. Taps and Enter start at the top.
    b.addEventListener('click', (e) => { if (e.detail > 0 && lastPointer === 'mouse') return; select(i, 0, true); });
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const n = Math.max(0, Math.min(films.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
        select(n, 0, true); clips[n].focus();
      }
    });
    li.append(b); clipsList.append(li);
    return b;
  });

  function placeHead() {
    const s = spans[current].start + offset;
    head.style.left = (s / total * 100) + '%';
    const f = films[current];
    readout.textContent = f.title + ' · ' + tc(offset) + (f.runtime ? ' of ' + f.runtime : '');
    grip.setAttribute('aria-valuenow', String(Math.round(s)));
    grip.setAttribute('aria-valuetext', f.title + ', ' + tc(offset) + ' in');
  }

  function renderInfo(f) {
    info.replaceChildren();
    const meta = el('p', 'wk-meta');
    const who = el('span', 'wk-who', f.who); who.dataset.who = f.who;
    meta.append(who, el('span', '', f.year));
    const h = el('h2', 'wk-title', f.title + ' ');
    h.append(el('span', '', '— ' + f.type));
    const facts = el('dl', 'cr-facts');
    const fact = (k, v) => { if (!v) return; facts.append(el('dt', '', k), el('dd', '', v)); };
    fact('Runtime', f.runtime || 'See it on YouTube');
    fact('Shot', f.shot);
    const links = el('p', 'wk-links');
    if (f.yt) { const a = el('a', '', 'Watch on YouTube ↗'); a.href = f.watch; a.target = '_blank'; a.rel = 'noopener'; links.append(a); }
    if (f.notes) { const a = el('a', '', 'Production notes'); a.href = f.notes; links.append(a); }
    info.append(meta, h, el('p', 'wk-line', f.line), facts, links);
  }

  function renderScreen(f) {
    screen.replaceChildren();
    const img = el('img'); img.src = f.poster || f.img; img.alt = ''; screen.append(img);
    if (f.vid && !paused) {
      const v = el('video'); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
      v.src = f.vid; v.setAttribute('aria-hidden', 'true'); screen.append(v);
      v.play().catch(() => {});
    }
    const play = el('button', 'cr-play');
    play.type = 'button';
    play.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l15 8-15 8z"/></svg>';
    play.append(document.createTextNode(offset > 2 ? 'Play from ' + tc(offset) : 'Play ' + f.title + (f.runtime ? ' (' + f.runtime + ')' : '')));
    play.addEventListener('click', () => playFilm(f));
    screen.append(play);
    if (f.vid) {
      const p = el('button', 'cr-pause', paused ? 'Play preview' : 'Pause preview');
      p.type = 'button'; p.setAttribute('aria-pressed', String(paused));
      p.addEventListener('click', () => { paused = !paused; renderScreen(f); screen.querySelector('.cr-pause')?.focus(); });
      screen.append(p);
    }
  }

  function playFilm(f) {
    screen.replaceChildren();
    if (f.full) {
      const v = el('video', 'is-full'); v.controls = true; v.playsInline = true; v.poster = f.poster || f.img;
      v.src = f.full;
      v.addEventListener('loadedmetadata', () => { if (offset > 2 && offset < v.duration) v.currentTime = offset; }, { once: true });
      screen.append(v); v.play().catch(() => {}); v.focus();
    } else if (f.yt) {
      const fr = el('iframe');
      fr.title = f.title + ' on YouTube';
      fr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      fr.allowFullscreen = true;
      fr.src = 'https://www.youtube-nocookie.com/embed/' + f.yt + '?autoplay=1&rel=0' + (offset > 2 ? '&start=' + Math.round(offset) : '');
      screen.append(fr);
    }
  }

  function select(i, off = 0, write = false) {
    const changed = i !== current || !info.childElementCount;
    current = i; offset = Math.max(0, Math.min(films[i].seconds - 1, off));
    clips.forEach((c, n) => c.setAttribute('aria-current', String(n === i)));
    placeHead();
    if (changed) { renderInfo(films[i]); renderScreen(films[i]); }
    else { const b = screen.querySelector('.cr-play'); if (b) b.lastChild.textContent = offset > 2 ? 'Play from ' + tc(offset) : 'Play ' + films[i].title + (films[i].runtime ? ' (' + films[i].runtime + ')' : ''); }
    if (write) history.replaceState(null, '', '#' + films[i].id);
  }

  function seek(seconds, write) {
    seconds = Math.max(0, Math.min(total - 1, seconds));
    const i = spans.findIndex((s) => seconds >= s.start && seconds < s.end);
    select(i < 0 ? films.length - 1 : i, seconds - spans[Math.max(0, i)].start, write);
    const c = clips[current];
    const sc = root.querySelector('.cr-scroller');
    const r = c.getBoundingClientRect(), sr = sc.getBoundingClientRect();
    if (r.left < sr.left || r.right > sr.right) sc.scrollBy({ left: r.left - sr.left - sr.width / 3, behavior: reduce.matches ? 'auto' : 'smooth' });
  }

  // Dragging: the grip, or anywhere on the track.
  const fromX = (x) => { const r = track.getBoundingClientRect(); return (x - r.left) / r.width * total; };
  let dragging = false, lastPointer = '';
  const start = (e) => {
    lastPointer = e.pointerType;
    if (e.target.closest('.cr-clip') && e.pointerType !== 'mouse') return; // let a tap be a tap on touch
    dragging = true; track.setPointerCapture?.(e.pointerId); seek(fromX(e.clientX), false);
  };
  track.addEventListener('pointerdown', (e) => { if (e.button === 0) start(e); });
  track.addEventListener('pointermove', (e) => { if (dragging) seek(fromX(e.clientX), false); });
  const end = () => { if (dragging) { dragging = false; history.replaceState(null, '', '#' + films[current].id); } };
  track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);

  grip.setAttribute('aria-valuemin', '0');
  grip.setAttribute('aria-valuemax', String(Math.round(total)));
  grip.addEventListener('keydown', (e) => {
    const now = spans[current].start + offset;
    const step = { ArrowRight: 10, ArrowLeft: -10, PageUp: 60, PageDown: -60 }[e.key];
    if (step) { e.preventDefault(); seek(now + step, true); }
    else if (e.key === 'Home') { e.preventDefault(); seek(0, true); }
    else if (e.key === 'End') { e.preventDefault(); seek(spans[films.length - 1].start, true); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playFilm(films[current]); }
  });

  const fromHash = () => { const i = films.findIndex((f) => '#' + f.id === location.hash); return i < 0 ? 0 : i; };
  info.replaceChildren();
  select(fromHash(), 0, false);
  addEventListener('hashchange', () => select(fromHash(), 0, false));
  root.classList.add('is-ready');
})();
