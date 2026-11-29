/* Pulling down from the opening title fills the beaker. The fixed header and
   sticky project stages keep their normal scroll positions throughout. */
(() => {
  "use strict";
  const opening = document.querySelector("#open");
  const label = document.querySelector("#pull-status");
  if (!opening || !label) return;
  const root = document.documentElement;
  const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches ||
    root.classList.contains("motion-paused");
  const threshold = 64;
  let gesture, busy = false;
  function paint(distance) {
    const fill = Math.min(1, distance / threshold);
    label.style.setProperty("--fill", fill);
    const message = !distance ? "" : fill === 1 ? "Release to refresh" : "Pull to refresh";
    if (label.textContent !== message) label.textContent = message;
    opening.dispatchEvent(new CustomEvent("edition:pull", {detail:fill}));
  }
  function cancel() {
    if (gesture) paint(0);
    gesture = null;
  }
  function blocked(target) {
    if (busy || scrollY > 0 || !matchMedia("(pointer: coarse)").matches) return true;
    if (document.querySelector("dialog[open]") || !(target instanceof Element) || !opening.contains(target)) return true;
    return Boolean(target.closest("a,button,input,textarea,select,iframe,video,[contenteditable],[data-no-pull]") ||
      document.activeElement?.matches("input,textarea,select,[contenteditable]"));
  }
  opening.addEventListener("touchstart", e => {
    if (e.touches.length !== 1 || blocked(e.target)) return cancel();
    const finger = e.touches[0];
    gesture = {x:finger.clientX, y:finger.clientY, pulling:false, distance:0};
  }, {passive:true});
  opening.addEventListener("touchmove", e => {
    if (!gesture) return;
    if (e.touches.length !== 1 || !e.cancelable) return cancel();
    const finger = e.touches[0];
    const dx = finger.clientX - gesture.x, dy = finger.clientY - gesture.y;
    if (!gesture.pulling) {
      if (Math.max(Math.abs(dy),Math.abs(dx)) < 8) return;
      if (dy <= 0 || Math.abs(dx) >= dy || scrollY > 0) return cancel();
      gesture.pulling = true;
    }
    e.preventDefault();
    gesture.distance = 110 * (1 - Math.exp(-Math.max(0,dy-8)/110));
    paint(gesture.distance);
  }, {passive:false});
  opening.addEventListener("touchend", () => {
    if (!gesture) return;
    if (gesture.distance < threshold) return cancel();
    gesture = null;
    busy = true;
    label.textContent = "Refreshing the LaB";
    setTimeout(() => location.reload(), quiet() ? 0 : 280);
  }, {passive:true});
  opening.addEventListener("touchcancel", cancel, {passive:true});
  addEventListener("pagehide", cancel);
  addEventListener("pageshow", event => {
    if (!event.persisted) return;
    busy=false;
    gesture=null;
    paint(0);
  });
})();
