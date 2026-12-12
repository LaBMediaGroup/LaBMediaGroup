/* All work: one index of every site, film and tool, filtered by kind.
   Filters write the hash (#websites, #films, #tools) so a filtered view can be linked. */
(() => {
  const D = window.LAB_INDEX;
  if (!D) return;
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const link = (href, text) => { const a = el('a', '', text); a.href = href; if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };

  function card(item) {
    const art = el('article', 'wk-card');
    art.id = item.kind + '-' + item.id;
    const main = item.kind === 'film' ? '/films.html#' + item.id : item.href;
    const media = link(main, '');
    media.className = 'wk-media';
    media.setAttribute('aria-label', (item.kind === 'film' ? 'Watch ' : item.kind === 'site' ? 'Open ' : 'Open ') + item.title);
    const img = el('img');
    img.src = item.img; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    media.append(img);
    if (item.vid) {
      const v = el('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.dataset.src = item.vid; v.setAttribute('aria-hidden', 'true');
      media.append(v);
    }
    if (item.runtime) media.append(el('span', 'wk-runtime', item.runtime));

    const meta = el('p', 'wk-meta');
    const who = el('span', 'wk-who', item.who); who.dataset.who = item.who;
    meta.append(who);
    if (item.year) meta.append(el('span', '', item.year));

    const h = el('h3', 'wk-title', item.title + ' ');
    h.append(el('span', '', '— ' + item.type));

    const links = el('p', 'wk-links');
    if (item.kind === 'film') {
      links.append(link('/films.html#' + item.id, 'Watch in the Cut Room'));
      if (item.yt) links.append(link(item.watch, 'YouTube ↗'));
      if (item.notes) links.append(link(item.notes, 'Production notes'));
    } else if (item.kind === 'site') {
      links.append(link(item.href, item.hrefLabel + ' ↗'));
      (item.more || []).forEach(([t, href]) => links.append(link(href, t + ' ↗')));
    } else {
      links.append(link(item.href, 'Open ' + item.title));
    }

    art.append(media, meta, h, el('p', 'wk-line', item.line));
    if (item.built) art.append(el('p', 'wk-line', 'Built: ' + item.built));
    art.append(links);
    return art;
  }

  const groups = { websites: D.sites, films: D.films, tools: D.tools };
  Object.entries(groups).forEach(([key, list]) => {
    const grid = $('#grid-' + key);
    if (grid) list.forEach((item) => grid.append(card(item)));
    const count = $('[data-filter="' + key + '"] small');
    if (count) count.textContent = list.length;
  });
  const all = $('[data-filter="all"] small');
  if (all) all.textContent = D.sites.length + D.films.length + D.tools.length;

  const buttons = [...document.querySelectorAll('[data-filter]')];
  const live = $('#wk-status');
  function show(key, write) {
    if (!['all', 'websites', 'films', 'tools'].includes(key)) key = 'all';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === key)));
    document.querySelectorAll('.wk-group').forEach((g) => { g.hidden = key !== 'all' && g.dataset.group !== key; });
    if (live) live.textContent = key === 'all' ? 'Showing all work' : 'Showing ' + key;
    if (write) history.replaceState(null, '', key === 'all' ? location.pathname : '#' + key);
  }
  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.filter, true)));
  show(location.hash.slice(1), false);
  addEventListener('hashchange', () => show(location.hash.slice(1), false));

  // A short preview loop on hover, for mouse users who haven't asked for less motion.
  document.addEventListener('pointerover', (e) => {
    const m = e.target.closest?.('.wk-media');
    if (!m || !hover.matches || reduce.matches) return;
    const v = m.querySelector('video');
    if (!v) return;
    if (!v.src) v.src = v.dataset.src;
    v.play().then(() => m.classList.add('is-previewing')).catch(() => {});
  });
  document.addEventListener('pointerout', (e) => {
    const m = e.target.closest?.('.wk-media');
    if (!m || m.contains(e.relatedTarget)) return;
    const v = m.querySelector('video');
    m.classList.remove('is-previewing');
    if (v) v.pause();
  });
})();
