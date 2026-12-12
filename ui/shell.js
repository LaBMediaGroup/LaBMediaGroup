/* Shared behaviour for every redesigned page: the theme engine, the header, the menu,
   the motion switch and the film player. Exposes window.Lab for the page scripts. */
(() => {
  const root = document.documentElement;
  const L = window.LAB;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const KEY = 'lab-motion';

  /* ── Theme: set the custom properties for a subject's look ── */
  // The beaker mark is a white image: flip it on light grounds.
  const light = (hex) => { const [r, g, b] = hex.match(/\w\w/g).map((x) => parseInt(x, 16)); return (r * 299 + g * 587 + b * 114) / 1000 > 150; };
  function themeVars(id) {
    const t = L.themes[id] || L.themes.studio;
    return {
      '--bg': t.bg, '--ink': t.ink, '--dim': t.dim, '--line': t.line, '--accent': t.accent, '--on': t.on,
      '--display': t.display, '--display-weight': t.weight, '--display-style': t.style,
      '--display-case': t.case, '--display-track': t.track,
      '--logo-filter': light(t.bg) ? 'invert(1)' : 'none',
    };
  }
  function applyTheme(id, el = root) {
    for (const [k, v] of Object.entries(themeVars(id))) el.style.setProperty(k, String(v));
    if (el === root) {
      root.dataset.subject = id;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = (L.themes[id] || L.themes.studio).bg;
    }
  }

  /* ── Motion: the header switch, remembered; reduced-motion starts it off ── */
  let still = reduce.matches;
  try { const saved = localStorage.getItem(KEY); if (saved) still = saved === 'off'; } catch {}
  const motionBtn = document.querySelector('.motion-btn');
  function setMotion(off, save) {
    still = off;
    root.classList.toggle('still', off);
    if (motionBtn) {
      motionBtn.setAttribute('aria-pressed', String(off));
      motionBtn.querySelector('span').textContent = off ? 'Motion off' : 'Motion on';
    }
    document.querySelectorAll('video[data-loop]').forEach((v) => {
      if (off) v.pause();
      else if (v.dataset.active !== 'false') v.play().catch(() => {});
    });
    if (save) { try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch {} }
    document.dispatchEvent(new CustomEvent('lab:motion', { detail: { still: off } }));
  }
  setMotion(still, false);
  motionBtn?.addEventListener('click', () => setMotion(!still, true));

  /* A looping, muted preview that respects the switch. */
  function loop(src, poster) {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true'); v.dataset.loop = '';
    if (poster) v.poster = poster;
    v.src = src;
    if (!still) v.play().catch(() => {});
    return v;
  }

  /* ── Header: solid once you leave the hero; light text while over video ── */
  const head = document.querySelector('.site-head');
  const hero = document.querySelector('.hero');
  if (head && hero) {
    const onScroll = () => {
      const over = hero.getBoundingClientRect().bottom > head.offsetHeight;
      head.classList.toggle('on-media', over && !menu?.classList.contains('open'));
      head.classList.toggle('solid', !over);
    };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    requestAnimationFrame(onScroll);
  } else head?.classList.add('always');

  /* ── Menu (phones) ── */
  const menuBtn = document.querySelector('.menu-btn');
  const menu = document.querySelector('.site-nav');
  menuBtn?.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    head.classList.toggle('on-media', false);
    if (open) menu.querySelector('a')?.focus();
  });
  menu?.addEventListener('click', (e) => { if (e.target.closest('a')) { menu.classList.remove('open'); menuBtn?.setAttribute('aria-expanded', 'false'); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu?.classList.contains('open')) { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); } });

  /* ── Player: one full-screen dialog for every film ── */
  let dialog;
  function player() {
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.className = 'player';
    dialog.setAttribute('aria-label', 'Film player');
    dialog.innerHTML = '<div class="player-bar"><strong></strong><button type="button">Close</button></div><div class="player-screen"></div>';
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { dialog.querySelector('.player-screen').replaceChildren(); opener?.focus(); });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
    return dialog;
  }
  let opener = null;
  function play(film, from = 0) {
    const d = player(); opener = document.activeElement;
    d.querySelector('strong').textContent = film.title + ' — ' + film.type + (film.runtime ? ' · ' + film.runtime : '');
    const screen = d.querySelector('.player-screen');
    if (film.full) {
      const v = document.createElement('video');
      v.controls = true; v.playsInline = true; v.poster = film.poster; v.src = film.full;
      v.addEventListener('loadedmetadata', () => { if (from > 2 && from < v.duration) v.currentTime = from; }, { once: true });
      screen.replaceChildren(v);
      d.showModal(); v.play().catch(() => {}); v.focus();
    } else {
      const f = document.createElement('iframe');
      f.title = film.title + ' on YouTube';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      f.src = 'https://www.youtube-nocookie.com/embed/' + film.yt + '?autoplay=1&rel=0' + (from > 2 ? '&start=' + Math.round(from) : '');
      screen.replaceChildren(f); d.showModal();
    }
  }

  const caseHref = (p) => '/case.html?p=' + p.id;
  window.Lab = { applyTheme, themeVars, loop, play, caseHref, get still() { return still; } };
})();
