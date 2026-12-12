/* A case study, from case.html?p=<id>. The page takes on the project's look. */
(() => {
  const L = window.LAB, Lab = window.Lab;
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  // No project named: open the lead showcase film.
  const id = new URLSearchParams(location.search).get('p') || 'moz';
  const order = L.subjects;
  const p = L.byId[id];
  if (!p) { $('.case-title').textContent = 'Not found'; $('.case-line').innerHTML = 'That project isn’t here. <a class="link" href="/work.html">See all work</a>.'; return; }

  Lab.applyTheme(p.id);
  document.title = p.title + ' — ' + p.type + ' | LaB Media';
  $('meta[name="description"]').content = p.line;
  $('.case-kicker').textContent = p.subject + ' · ' + p.who + ' · ' + p.year;
  $('.case-title').textContent = p.title;
  $('.case-type').textContent = p.type;
  $('.case-line').textContent = p.line;

  const media = $('.case-media');
  const img = el('img'); img.src = p.poster; img.alt = ''; media.append(img);
  if (p.clip) media.append(Lab.loop(p.clip, p.poster));
  if (p.kind === 'film') {
    const b = el('button', 'btn'); b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l15 8-15 8z"/></svg>';
    b.append(document.createTextNode(p.full ? 'Watch the film (' + p.runtime + ')' : 'Watch on YouTube'));
    b.addEventListener('click', () => Lab.play(p)); media.append(b);
  } else {
    const a = el('a', 'btn', p.hrefLabel + ' ↗'); a.href = p.href; media.append(a);
  }

  const story = $('.case-story');
  p.body.forEach((t) => story.append(el('p', '', t)));
  const links = el('p'); links.style.cssText = 'display:flex;flex-wrap:wrap;gap:18px';
  if (p.kind === 'site') { const a = el('a', 'link', p.hrefLabel + ' ↗'); a.href = p.href; links.append(a); (p.more || []).forEach(([t, h]) => { const m = el('a', 'link', t + ' ↗'); m.href = h; links.append(m); }); }
  else { if (p.yt) { const y = el('a', 'link', 'Watch on YouTube ↗'); y.href = p.watch; links.append(y); } const c = el('a', 'link', 'Open in the Cut Room'); c.href = '/films.html#' + p.id; links.append(c); }
  story.append(links);

  const made = $('.made'); p.made.forEach((t) => made.append(el('li', '', t)));
  const facts = $('.case-facts'); p.facts.forEach(([k, v]) => facts.append(el('dt', '', k), el('dd', '', v)));

  const gallery = $('.gallery');
  if (p.gallery.length) p.gallery.forEach((src) => { const g = el('img'); g.src = src; g.alt = ''; g.loading = 'lazy'; g.decoding = 'async'; gallery.append(g); });
  else $('#case-gallery').hidden = true;

  const next = L.byId[order[(order.indexOf(p.id) + 1) % order.length]];
  const n = $('.case-next'); n.href = Lab.caseHref(next);
  n.querySelector('.name').textContent = next.title;
  n.querySelector('.meta').textContent = 'Next · ' + next.subject;
  const t = L.themes[next.id];
  n.querySelector('.name').style.cssText = `font-family:${t.display};font-weight:${t.weight};font-style:${t.style};text-transform:${t.case};letter-spacing:${t.track}`;
})();
