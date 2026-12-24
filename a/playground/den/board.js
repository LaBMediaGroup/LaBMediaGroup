/* His board in the den: the pond's own checkers and chess (/pond/games), opened here in a dialog.
   Wins and losses go in the same record as at the pond, so it's one long rivalry. */
const KEY = 'labcoon-games', HERE = '/a/playground/den/';
export const record = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
export const tally = () => { const r = record(); let w = 0, l = 0, d = 0; for (const g of ['checkers', 'chess']) if (r[g]) { w += r[g].w || 0; l += r[g].l || 0; d += r[g].d || 0; } return w + l + d ? `So far: you ${w}, him ${l}${d ? `, draws ${d}` : ''}.` : ''; };
const css = v => new Promise((ok, no) => { if (document.getElementById('den-board-css')) return ok(); const l = document.createElement('link'); l.id = 'den-board-css'; l.rel = 'stylesheet'; l.href = `${HERE}board.css?v=${v}`; l.onload = ok; l.onerror = () => { l.remove(); no(new Error('board styles')); }; document.head.append(l); });

export async function openBoard(kind, {host, version, onResult, onClose}) {
  const [G, A, H] = await Promise.all([import('/pond/games/games-ui.js?v=7'), import('/pond/explore-audio.js?v=5'), kind === 'chess' ? import('/pond/games/chess-ui.js?v=6') : null, css(version)]);
  if (!host.isConnected) return null;
  // the site's own FX switch decides about sound, without changing what he remembers for the pond
  let fx = true, was = null; try { fx = localStorage.getItem('lm3-sfx') !== 'off'; was = localStorage.getItem('labcoon-sound'); } catch {}
  if (A.sound.on !== (fx && was !== 'off')) { A.sound.set(fx && was !== 'off'); try { was == null ? localStorage.removeItem('labcoon-sound') : localStorage.setItem('labcoon-sound', was); } catch {} }
  if (A.sound.on) A.ensure();
  const box = document.createElement('dialog'); box.className = 'den-game'; box.setAttribute('aria-label', `${kind === 'chess' ? 'Chess' : 'Checkers'} with LaBcoon`); box.innerHTML = '<div id="hud2"></div>'; host.append(box); box.showModal();
  let done = false; const quick = matchMedia('(prefers-reduced-motion:reduce)').matches;
  try { history.pushState({...history.state, denGame: true}, ''); } catch {}
  const gone = () => { if (box.open) box.close(); box.remove(); };
  // closing steps back over the history entry the game added; the page's popstate handler answers with den-leave, so the dialog stays in the page until then
  const finish = back => {
    if (done) return; done = true; removeEventListener('keydown', keys, true); watch.disconnect(); G.closeGame();
    setTimeout(() => { if (box.open) box.close(); onClose?.(); }, quick ? 0 : 230);
    if (back && history.state?.denGame) { try { history.back(); } catch {} setTimeout(gone, 1500); } else setTimeout(gone, 260);
  };
  box.addEventListener('den-leave', () => done ? setTimeout(gone, 260) : finish(false));
  // the game closes itself (its X, or a tap outside the board): it takes its class off first
  const watch = new MutationObserver(() => { const s = box.querySelector('.game-scrim'); if (square >= 0 && (!document.activeElement || document.activeElement === document.body || document.activeElement === box)) box.querySelector('#board')?.children[square]?.focus({preventScroll: true}); if (!s || s.dataset.up && !s.classList.contains('on')) finish(true); else if (s.classList.contains('on')) s.dataset.up = 1; });
  G.openGame(kind, {chess: H?.playChess, onResult: r => {
    try { const rec = record(), g = rec[r.game] || {w: 0, l: 0, d: 0}; g[r.result[0]]++; rec[r.game] = g; localStorage.setItem(KEY, JSON.stringify(rec)); } catch {}
    onResult?.(r);
  }});
  box.querySelector('[data-leave]').setAttribute('aria-label', 'Back to the den');
  watch.observe(box, {subtree: true, childList: true, attributes: true, attributeFilter: ['class']});
  // every move redraws the squares, which drops keyboard focus to the page: put it back on the same square, and catch Escape wherever it lands
  let square = -1; const keys = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); finish(true); } }; addEventListener('keydown', keys, true);
  box.addEventListener('focusin', e => { square = e.target.closest('.sq') ? [...e.target.parentElement.children].indexOf(e.target) : -1; });
  box.addEventListener('cancel', e => { e.preventDefault(); finish(true); });
  box.querySelector('[data-leave]').focus({preventScroll: true});
  return {close: () => finish(false)};
}
