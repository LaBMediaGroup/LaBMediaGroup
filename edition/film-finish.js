// Scroll speed in viewports per second gives a phone and a wide screen the same response.
(() => {
  const glass = document.createElement("div");
  glass.className = "film-glass";
  glass.setAttribute("aria-hidden", "true");
  document.body.append(glass);

  const canvas = document.createElement("canvas");
  canvas.className = "clip-lens";
  canvas.setAttribute("aria-hidden", "true");
  const viewer = document.querySelector("#viewer");
  let strength = 0, lastY = scrollY, lastTime = 0, frame = 0;
  let clip = null, renderer;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    strength = 0;
    lastY = scrollY;
    lastTime = 0;
    glass.style.opacity = "0";
    canvas.remove();
  }

  function enabled() {
    return !document.hidden && !viewer.open && !window.editionMotionOff();
  }

  function paint(now) {
    frame = 0;
    if (!enabled()) return clear();
    const dt = Math.max(4, Math.min(64, now - lastTime));
    const distance = Math.abs(scrollY - lastY);
    const speed = distance * 1000 / (dt * Math.max(1, innerHeight));
    const target = Math.min(1, speed / 2.6);
    const response = target > strength ? 36 : 60;
    strength += (target - strength) * (1 - Math.exp(-dt / response));
    lastY = scrollY;
    lastTime = now;
    if (!distance && strength < .008) return clear();

    glass.style.opacity = strength.toFixed(3);
    if (clip && !clip.hidden && clip.parentElement && clip.readyState >= 2) {
      renderer ??= new Ink(canvas, {clipOnly: true});
      if (renderer.drawClip(clip, strength)) {
        if (canvas.previousElementSibling !== clip) clip.after(canvas);
      } else canvas.remove();
    } else canvas.remove();
    frame = requestAnimationFrame(paint);
  }

  function onScroll() {
    if (frame) return;
    if (!enabled()) return clear();
    lastTime = performance.now() - 16.7;
    frame = requestAnimationFrame(paint);
  }

  window.editionFilmFinish = {
    get strength() { return strength; },
    setClip(video) {
      canvas.remove();
      clip = video;
    },
  };
  canvas.addEventListener("webglcontextlost", () => canvas.remove());
  addEventListener("scroll", onScroll, {passive: true});
  addEventListener("edition:media", clear);
  addEventListener("pageshow", clear);
  document.addEventListener("visibilitychange", clear);
})();
