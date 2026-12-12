/* All work: one list of every site, film and tool. Each project row takes on its own look
   when you point at it or tab to it. Filters write #websites, #films or #tools. */
(() => {
  const L = window.LAB, Lab = window.Lab;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const list = $('.work-list');

  function row(p) {
    const li = el('li'); li.dataset.group = p.kind === 'film' ? 'films' : 'websites';
    const a = el('a', 'work-row'); a.href = Lab.caseHref(p);
    const thumb = el('div', 'thumb'); const img = el('img'); img.src = p.still || p.poster; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; thumb.append(img);
    const name = el('div'); name.append(el('span', 'meta', p.subject), el('h2', 'name', p.title));
    const side = el('div', 'side'); side.append(el('span', 'tag', p.who), el('span', 'meta', p.type + ' · ' + p.year + (p.runtime ? ' · ' + p.runtime : '')));
    a.append(thumb, name, el('p', '', p.line), side);
    const t = L.themes[p.id];
    const on = () => {
      a.classList.add('themed');
      a.style.setProperty('--row-bg', t.bg); a.style.setProperty('--row-ink', t.ink); a.style.setProperty('--row-dim', t.dim); a.style.setProperty('--row-accent', t.accent);
      a.style.setProperty('--display', t.display); a.style.setProperty('--display-weight', t.weight); a.style.setProperty('--display-style', t.style);
      a.style.setProperty('--display-case', t.case); a.style.setProperty('--display-track', t.track);
    };
    const off = () => a.classList.remove('themed');
    a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off);
    a.addEventListener('focus', on); a.addEventListener('blur', off);
    li.append(a); return li;
  }
  function toolRow(t) {
    const li = el('li'); li.dataset.group = 'tools';
    const a = el('a', 'work-row'); a.href = t.href;
    const name = el('div'); name.append(el('span', 'meta', 'Tool'), el('h2', 'name', t.title));
    const side = el('div', 'side'); side.append(el('span', 'tag', 'Free'), el('span', 'meta', 'Open ↗'));
    const blank = el('div', 'thumb'); blank.setAttribute('aria-hidden', 'true');
    a.append(blank, name, el('p', '', t.line), side);
    li.append(a); return li;
  }
  [...L.films, ...L.sites].forEach((p) => list.append(row(p)));
  L.tools.forEach((t) => list.append(toolRow(t)));

  const counts = { all: L.films.length + L.sites.length + L.tools.length, websites: L.sites.length, films: L.films.length, tools: L.tools.length };
  const buttons = [...document.querySelectorAll('[data-filter]')];
  buttons.forEach((b) => { b.querySelector('small').textContent = counts[b.dataset.filter]; });
  function show(key, write) {
    if (!(key in counts)) key = 'all';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === key)));
    list.querySelectorAll('li').forEach((li) => { li.hidden = key !== 'all' && li.dataset.group !== key; });
    $('#work-status').textContent = 'Showing ' + (key === 'all' ? 'all work' : key);
    if (write) history.replaceState(null, '', key === 'all' ? location.pathname : '#' + key);
  }
  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.filter, true)));
  show(location.hash.slice(1), false);
  addEventListener('hashchange', () => show(location.hash.slice(1), false));
})();
