/* The reload shutter, for every page on labmedia.work.
   Each page has one line after its <title> that loads this file only when the page is being reloaded, so ordinary visits never fetch it.
   The page you had is a frame of film with the page's name on it. It winds on by one, then the shutter opens on the fresh page.
   Reduce Motion: the frame holds still and fades. A tap or a key opens it early. Nothing here loops. */
(() => {
  'use strict';
  const me = document.currentScript, root = document.documentElement;
  if (window.top !== window || !Element.prototype.animate || !root.attachShadow) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hold = me.hasAttribute('data-hold');           // the home page says when it is ready
  let no = 1;
  try { no = +sessionStorage.getItem('lab.frameNo') || 1; sessionStorage.setItem('lab.frameNo', no + 1); } catch {}

  const host = document.createElement('lab-shutter');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483646;display:block;overflow:hidden;touch-action:none;cursor:default';
  const line = n => `<div class="line"><span>LAB MEDIA</span><span class="no">${n}</span></div>`;
  const ticks = Array.from({ length: 10 }, (_, i) => `<i${i % 3 ? '' : ' class="maj"'}></i>`).join('');
  host.attachShadow({ mode: 'open' }).innerHTML = `<style>
@media print{:host{display:none!important}}
.dark,.gate{position:absolute}
.dark{inset:0;background:#0b0a09;will-change:transform,opacity}
/* same place as the finder frame on the home page */
.gate{--w:min(76vw,540px);left:calc(50% - var(--w)/2);width:var(--w);height:min(calc(var(--w)*.8),50%);top:47%;transform:translateY(-50%)}
.film{position:absolute;inset:0;overflow:hidden;border-radius:4px}
.strip{position:absolute;left:0;right:0;top:-100%;height:200%;will-change:transform}
.new,.old{position:absolute;left:0;right:0;height:50%}
.new{top:0;background:#1b1410}.old{top:50%;background:#e8e3d8;color:#14120e}
.name{position:absolute;inset:0 26px 22px;display:grid;place-items:center;text-align:center;font:italic 400 clamp(34px,min(11vw,9vh),76px)/1 Newsreader,"Instrument Serif",Instrument,Georgia,serif;letter-spacing:-.03em}
.name.hi{font-size:calc(var(--w)*.4);letter-spacing:-.06em}
.line{position:absolute;left:0;right:0;bottom:0;height:22px;padding:0 30px;display:flex;align-items:center;justify-content:space-between;background:#0d0a08;color:#eda13c;font:600 10px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em}
.no::before{content:"";display:inline-block;margin-right:5px;border-left:6px solid;border-top:3.5px solid transparent;border-bottom:3.5px solid transparent}
.perf{position:absolute;top:0;width:20px;height:100%}.perf.r{right:0}
.mark{position:absolute;width:24px;height:24px;border:2px solid #ffd23a}
.a{left:1px;top:1px;border-right:0;border-bottom:0}.b{right:1px;top:1px;border-left:0;border-bottom:0}.c{left:1px;bottom:1px;border-right:0;border-top:0}.d{right:1px;bottom:1px;border-left:0;border-top:0}
.ev{position:absolute;left:50%;top:calc(100% + 26px);width:min(180px,46vw);transform:translateX(-50%);opacity:0}
.t{position:relative;display:flex;justify-content:space-between;align-items:flex-end;height:14px}
.t i{width:1px;height:5px;background:rgba(239,233,222,.4)}.t i.maj{height:10px;background:rgba(239,233,222,.8)}
.t b{position:absolute;bottom:0;left:0;width:2px;height:14px;margin-left:-1px;background:#ffd23a;transition:left .16s linear}
.n{display:flex;justify-content:space-between;margin:5px -8px 0;font:10px/1 ui-monospace,Menlo,monospace;color:#efe9de}.n span{width:16px;text-align:center;opacity:.7}
</style><div class="dark"><div class="gate"><div class="film"><div class="strip"><div class="new">${line(no + 1)}</div><div class="old"><div class="name"></div>${line(no)}</div>${['', ' r'].map(c => `<svg class="perf${c}" width="20" height="100%"><defs><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 0h20v20H0z" fill="#0d0a08"/><rect x="5" y="4" width="10" height="12" rx="2.5" fill="#d9d0bb"/></pattern></defs><rect width="20" height="100%" fill="url(#p)"/></svg>`).join('')}</div></div><div class="ev"><div class="t">${ticks}<b></b></div><div class="n"><span>-3</span><span>-2</span><span>-1</span><span>0</span></div></div></div></div><div class="gate"><i class="mark a"></i><i class="mark b"></i><i class="mark c"></i><i class="mark d"></i></div>`;
  const $ = s => host.shadowRoot.querySelector(s);
  const name = $('.name');
  name.textContent = me.dataset.name || 'hi.';
  name.classList.toggle('hi', name.textContent === 'hi.');
  root.append(host);

  let opening = null, opensAt = 0, ready = false, t0 = 0, p = 0;
  const set = v => { p = Math.max(p, Math.min(1, v)); $('.t b').style.left = p * 100 + '%'; };
  const gone = () => { removeEventListener('keydown', skip, true); host.remove(); };

  // One frame on: a beat to see what you had, the wind, and it seats.
  const BEAT = calm ? 0 : 120, WIND = calm ? 480 : 400, SEAT = 50;
  const wind = $('.strip').animate(
    calm ? [{ opacity: 1 }, { opacity: 1 }] : [{ transform: 'translateY(0)' }, { transform: 'translateY(50%)' }],
    { duration: WIND, delay: BEAT, fill: 'both', easing: 'cubic-bezier(.5,0,.15,1)' });
  // Only a real wait brings out the light meter, and only where there is something true for it to show.
  if (hold) $('.ev').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 900, fill: 'both' });

  // The opening is booked ahead with a delay, so the browser runs it on time even while a 3D page is busy starting up.
  function open(wait) {
    if (opening) opening.forEach(a => a.cancel());
    const o = { duration: calm ? 260 : 240, delay: wait, fill: 'both', easing: calm ? 'linear' : 'cubic-bezier(.45,0,.6,1)' };
    opening = [
      $('.dark').animate(calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: 'translateY(100%)' }], o),
      host.shadowRoot.lastElementChild.animate([{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], o)];
    opensAt = performance.now() + wait;
    const mine = opening;
    opening[1].finished.then(gone, () => {});
    setTimeout(() => {
      if (mine !== opening) return;
      host.style.pointerEvents = 'none';
      try { api.onopen && api.onopen(); } catch {}
    }, wait);
    setTimeout(() => { if (mine === opening) gone(); }, wait + 700);
  }
  function skip() { if (!opening || performance.now() < opensAt) open(0); }
  const api = window.labShutter = {
    onopen: null,
    progress: set,
    ready() {
      if (ready) return;
      ready = true; set(1);
      if (!opening) open(Math.max(0, BEAT + WIND + SEAT - (wind.currentTime || 0)));
    },
  };
  host.addEventListener('pointerdown', skip);
  addEventListener('keydown', skip, true);

  let size = 0; try { size = +sessionStorage.getItem('lab.pageSize') || 0; } catch {}
  const watch = now => {
    if (opening) return;
    t0 ||= now;
    const body = document.body, loading = document.readyState === 'loading';
    if (hold) {
      // How much of the page's main script has streamed in, against its length last time.
      const s = body && document.scripts[document.scripts.length - 1];
      let n = 0; if (s && !s.src) for (const c of s.childNodes) n += c.length || 0;
      if (loading) set(body ? .15 + .45 * (size ? Math.min(1, n / size) : 0) : 0);
    } else if (!loading || (now - t0 > 1200 && body && body.scrollHeight > innerHeight / 2) || now - t0 > 4000) { api.ready(); return; }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
  // Whatever goes wrong, the page is given back.
  addEventListener('load', () => setTimeout(() => api.ready(), hold ? 600 : 0), { once: true });
  setTimeout(() => api.ready(), hold ? 15000 : 6000);
})();
