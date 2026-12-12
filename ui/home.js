/* Home: the two showcase films, the Subjects list that re-skins the page, the films and the
   project form. Everything is rendered from window.LAB so the copy lives in one place. */
(() => {
  const L = window.LAB, Lab = window.Lab;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const fine = matchMedia('(hover: hover) and (pointer: fine)');

  /* ── Hero: MOZ Interiors, then Anthony Brass ── */
  const showcase = ['moz', 'brass'].map((id) => L.byId[id]);
  const media = $('.hero-media');
  const layers = showcase.map((f, i) => {
    const v = Lab.loop(f.clip, f.poster);
    if (i) { v.dataset.off = ''; v.dataset.active = 'false'; v.pause(); }
    media.append(v);
    return v;
  });
  let current = 0;
  const title = $('.hero-title'), meta = $('.hero-meta'), line = $('.hero-line'), caseLink = $('.hero-case');
  function show(i) {
    current = i;
    const f = showcase[i];
    layers.forEach((v, n) => {
      const on = n === i;
      v.toggleAttribute('data-off', !on); v.dataset.active = String(on);
      if (on && !Lab.still) v.play().catch(() => {}); else if (!on) v.pause();
    });
    document.querySelectorAll('.hero-channels button').forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    title.textContent = f.title;
    meta.replaceChildren(...[f.type, f.year, f.runtime, f.who === 'Client' ? 'Client film' : 'Artist film'].map((t) => el('span', '', t)));
    line.textContent = f.line;
    caseLink.href = Lab.caseHref(f);
    $('.hero-play span').textContent = 'Watch the film (' + f.runtime + ')';
  }
  document.querySelectorAll('.hero-channels button').forEach((b, n) => b.addEventListener('click', () => show(n)));
  $('.hero-play').addEventListener('click', () => Lab.play(showcase[current]));
  show(0);

  /* ── Subjects: pick one and the page takes on its look ── */
  const list = $('.subject-list'), panel = $('.subject-panel'), section = $('#subjects');
  let active = null;
  function panelContent(p) {
    const frag = document.createDocumentFragment();
    const m = el('div', 'panel-media');
    const img = el('img'); img.src = p.still || p.poster; img.alt = ''; img.decoding = 'async';
    m.append(img);
    if (p.clip) { const v = Lab.loop(p.clip); v.addEventListener('playing', () => v.classList.add('playing'), { once: true }); m.append(v); }
    const tags = el('div', 'panel-tags');
    [p.type, p.who, p.year].forEach((t) => tags.append(el('span', 'tag', t)));
    const links = el('div', 'panel-links');
    const go = el('a', 'btn', 'Open the case study'); go.href = Lab.caseHref(p); links.append(go);
    if (p.kind === 'film') { const w = el('button', 'btn ghost', 'Watch'); w.type = 'button'; w.addEventListener('click', () => Lab.play(p)); links.append(w); }
    else { const s = el('a', 'btn ghost', p.hrefLabel + ' ↗'); s.href = p.href; links.append(s); }
    frag.append(m, tags, el('p', 'panel-line', p.line), links);
    return frag;
  }
  function select(id, from) {
    if (active === id) return;
    active = id;
    const p = L.byId[id];
    Lab.applyTheme(id);
    list.querySelectorAll('.subject').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    panel.replaceChildren(panelContent(p));
    list.querySelectorAll('.subject-detail').forEach((d) => { const on = d.dataset.id === id; d.hidden = !on; if (on) d.replaceChildren(panelContent(p)); else d.replaceChildren(); });
    $('#subjects-status').textContent = p.title + ', ' + p.type;
  }
  L.subjects.forEach((id, i) => {
    const p = L.byId[id];
    const li = el('li');
    const b = el('button', 'subject'); b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-pressed', 'false');
    b.append(el('span', 'n', String(i + 1).padStart(2, '0')), el('span', 'who', p.subject), el('span', 'name', p.title), el('span', 'kind', p.kind === 'film' ? 'Film' : 'Website'));
    b.addEventListener('click', () => select(id));
    b.addEventListener('pointerenter', () => { if (fine.matches) select(id); });
    b.addEventListener('focus', () => select(id));
    const detail = el('div', 'subject-detail'); detail.dataset.id = id; detail.hidden = true;
    li.append(b, detail); list.append(li);
  });
  // The look holds while you're in the section and lets go when you leave it.
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!active) select(L.subjects[0]); }
    else if (active) { active = null; Lab.applyTheme('studio'); list.querySelectorAll('.subject').forEach((b) => b.setAttribute('aria-pressed', 'false')); }
  }, { rootMargin: '-35% 0px -35% 0px' }).observe(section);

  /* ── Films ── */
  function filmCard(f, small) {
    const a = el('a', 'film-card'); a.href = Lab.caseHref(f);
    const frame = el('div', 'frame');
    const img = el('img'); img.src = small ? f.still : f.poster; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    frame.append(img);
    if (f.runtime) frame.append(el('span', 'rt', f.runtime));
    const row = el('div', 'row'); row.append(el('h3', '', f.title + ' — ' + f.type), el('span', 'meta', f.year));
    a.append(frame, row, el('p', '', f.line));
    a.addEventListener('pointerenter', () => {
      if (!fine.matches || Lab.still || !f.clip) return;
      let v = frame.querySelector('video');
      if (!v) { v = Lab.loop(f.clip); frame.append(v); }
      v.play().then(() => a.classList.add('previewing')).catch(() => {});
    });
    a.addEventListener('pointerleave', () => { a.classList.remove('previewing'); frame.querySelector('video')?.pause(); });
    return a;
  }
  L.films.slice(0, 2).forEach((f) => $('#films-lead').append(filmCard(f)));
  L.films.slice(2).forEach((f) => $('#films-more').append(filmCard(f, true)));

  /* ── Start a project ── */
  const form = $('#start-form'), status = $('#start-status');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const fields = Object.fromEntries(new FormData(form));
    if (fields.kind) fields.message = '[' + fields.kind + '] ' + fields.message;
    const btn = form.querySelector('button[type="submit"]'); btn.disabled = true;
    status.textContent = 'Sending…';
    try {
      const r = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'send failed');
      form.reset(); status.textContent = 'Sent. I’ll write back soon.';
    } catch (err) {
      status.textContent = 'That didn’t send. Use the email link instead, and I’ll write back.';
    } finally { btn.disabled = false; }
  });
})();
