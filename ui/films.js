/* The Cut Room: the films laid end to end like an edit, each clip its real length.
   Tap a clip or drag the playhead; play starts where the playhead sits. The page takes on
   the look of the film you're on. #<id> deep-links a film. */
(() => {
  const L = window.LAB, Lab = window.Lab;
  const films = L.films;
  const root = document.querySelector('[data-cut]');
  if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const tc = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const screen = $('.cut-screen'), info = $('.cut-info'), track = $('.track'), clipList = $('.clips'), head = $('.playhead'), grip = $('.playhead button'), readout = document.querySelector('.timeline-tc');

  let at = 0;
  const spans = films.map((f) => { const s = { start: at, end: at + f.seconds }; at += f.seconds; return s; });
  const total = at;
  for (let m = 0; m * 60 <= total; m += 2) { const s = el('span', '', m + ':00'); s.style.left = (m * 60 / total * 100) + '%'; $('.ruler').append(s); }

  let current = -1, offset = 0, lastPointer = '';
  const clips = films.map((f, i) => {
    const li = el('li'); li.style.flex = f.seconds + ' 1 0';
    const b = el('button', 'clip' + (f.runtime ? '' : ' open-length')); b.type = 'button';
    b.style.backgroundImage = 'url("' + f.still + '")';
    b.setAttribute('aria-label', f.title + ', ' + f.type + ', ' + (f.runtime || 'running time on YouTube'));
    b.title = f.title + (f.runtime ? ' · ' + f.runtime : '');
    const s = el('span', '', f.title); s.append(el('small', '', f.runtime || 'on YouTube')); b.append(s);
    b.addEventListener('click', (e) => { if (e.detail > 0 && lastPointer === 'mouse') return; select(i, 0, true); });
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault(); const n = Math.max(0, Math.min(films.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
      select(n, 0, true); clips[n].focus();
    });
    li.append(b); clipList.append(li); return b;
  });

  function playLabel(f) { return offset > 2 ? 'Play from ' + tc(offset) : 'Play ' + (f.runtime ? '(' + f.runtime + ')' : 'on YouTube'); }
  function renderScreen(f) {
    const img = el('img'); img.src = f.poster; img.alt = '';
    const nodes = [img];
    if (f.clip) nodes.push(Lab.loop(f.clip, f.poster));
    const b = el('button', 'btn cut-play'); b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l15 8-15 8z"/></svg>';
    b.append(el('span', '', playLabel(f)));
    b.addEventListener('click', () => Lab.play(f, offset));
    nodes.push(b);
    screen.replaceChildren(...nodes);
  }
  function renderInfo(f) {
    const tags = el('div', 'panel-tags'); [f.type, f.who, f.year].forEach((t) => tags.append(el('span', 'tag', t)));
    const dl = el('dl', 'facts'); f.facts.forEach(([k, v]) => dl.append(el('dt', '', k), el('dd', '', v)));
    const links = el('p'); links.style.cssText = 'display:flex;flex-wrap:wrap;gap:18px;margin:0';
    const c = el('a', 'link', 'Case study'); c.href = Lab.caseHref(f); links.append(c);
    if (f.yt) { const y = el('a', 'link', 'YouTube ↗'); y.href = f.watch; links.append(y); }
    info.replaceChildren(tags, el('h2', 'name', f.title), el('p', 'lede', f.line), dl, links);
  }
  function placeHead() {
    const f = films[current], s = spans[current].start + offset;
    head.style.left = (s / total * 100) + '%';
    readout.textContent = f.title + ' · ' + tc(offset) + (f.runtime ? ' of ' + f.runtime : '');
    grip.setAttribute('aria-valuenow', String(Math.round(s)));
    grip.setAttribute('aria-valuetext', f.title + ', ' + tc(offset) + ' in');
    const b = screen.querySelector('.cut-play span'); if (b) b.textContent = playLabel(f);
  }
  function select(i, off = 0, write = false) {
    const changed = i !== current;
    current = i; offset = Math.max(0, Math.min(films[i].seconds - 1, off));
    clips.forEach((c, n) => c.setAttribute('aria-current', String(n === i)));
    if (changed) { Lab.applyTheme(films[i].id); renderInfo(films[i]); renderScreen(films[i]); }
    placeHead();
    if (write) history.replaceState(null, '', '#' + films[i].id);
  }
  function seek(sec, write) {
    sec = Math.max(0, Math.min(total - 1, sec));
    let i = spans.findIndex((s) => sec >= s.start && sec < s.end); if (i < 0) i = films.length - 1;
    select(i, sec - spans[i].start, write);
  }
  const fromX = (x) => { const r = track.getBoundingClientRect(); return (x - r.left) / r.width * total; };
  let dragging = false;
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    lastPointer = e.pointerType;
    if (e.target.closest('.clip') && e.pointerType !== 'mouse') return;
    dragging = true; track.setPointerCapture?.(e.pointerId); seek(fromX(e.clientX), false);
  });
  track.addEventListener('pointermove', (e) => { if (dragging) seek(fromX(e.clientX), false); });
  const end = () => { if (dragging) { dragging = false; history.replaceState(null, '', '#' + films[current].id); } };
  track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
  grip.setAttribute('aria-valuemin', '0'); grip.setAttribute('aria-valuemax', String(total));
  grip.addEventListener('keydown', (e) => {
    const now = spans[current].start + offset, step = { ArrowRight: 10, ArrowLeft: -10, PageUp: 60, PageDown: -60 }[e.key];
    if (step) { e.preventDefault(); seek(now + step, true); }
    else if (e.key === 'Home') { e.preventDefault(); seek(0, true); }
    else if (e.key === 'End') { e.preventDefault(); seek(spans[films.length - 1].start, true); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); Lab.play(films[current], offset); }
  });
  const fromHash = () => Math.max(0, films.findIndex((f) => '#' + f.id === location.hash));
  select(fromHash());
  addEventListener('hashchange', () => select(fromHash()));
})();
