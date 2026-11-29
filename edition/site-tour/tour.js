// The scroll selects a detail. Only the selected site's recording needs a decoder.
(() => {
  const cases = [...document.querySelectorAll(".site-case")];
  const viewer = document.querySelector("#viewer");
  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute("aria-hidden", "true");
  video.style.pointerEvents = "none";
  let currentSource = "", frame = 0;
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => n * n * (3 - 2 * n);
  function changeShot(src, plane) {
    if (src === currentSource) return;
    currentSource = src;
    video.pause();
    video.remove();
    if (!src) {
      video.removeAttribute("src");
      video.load();
      return;
    }
    video.hidden = true;
    video.src = src;
    plane.querySelector("svg").before(video);
    video.play().catch(() => {});
  }
  video.addEventListener("playing", () => { video.hidden = false; });
  function update() {
    frame = 0;
    const top = document.querySelector(".mast").offsetHeight;
    const line = (innerHeight + top) / 2;
    const off = window.editionMotionOff();
    const bounds = cases.map(el => el.getBoundingClientRect());
    let source = "", activePlane;
    cases.forEach((el,i) => {
      const rect = bounds[i];
      // Switching motion modes can move a chapter offscreen before its captions update.
      const offscreen = rect.bottom < 0 || rect.top > innerHeight;
      if (offscreen && el.classList.contains("case-static") === off) return;
      const stage = el.querySelector(".case-stage");
      const plane = el.querySelector(".case-plane");
      const travel = Math.max(1, rect.height - stage.offsetHeight);
      const progress = clamp((top - rect.top) / travel);
      const beat = off || progress < .51 ? 0 : 1;
      const notes = [...el.querySelectorAll(".case-caption p")];
      const note = notes[beat];
      if (el.dataset.beat !== String(beat) || el.classList.contains("case-static") !== off) {
        el.dataset.beat = beat;
        el.classList.toggle("case-static",off);
        notes.forEach((n,j) => { n.hidden = !off && j !== beat; });
        const img = plane.querySelector("img");
        img.src = note.dataset.stem + ".webp";
        const [x,y] = note.dataset.point.split(" ").map(Number);
        // The leader exits at the caption's left rule, on both screen sizes.
        plane.querySelector("path").setAttribute("d", 'M '+x+' '+(y+14)+' L '+x+' '+(y+35)+' L 2 '+(y+80)+' V 550');
        const ring = plane.querySelector("circle");
        ring.setAttribute("cx", x); ring.setAttribute("cy", y);
        plane.querySelector("svg").style.display = off ? "none" : "";
      }
      const entry = ease(clamp((rect.top - top) / (innerHeight*.92)));
      const trace = beat ? (progress-.51)/.12 : (1-entry)*2-.65;
      stage.style.setProperty("--trace",(1-ease(clamp(trace))).toFixed(3));
      if (!off && !viewer.open && !document.hidden && rect.top <= line && rect.bottom > line) {
        source = note.dataset.stem + ".mp4"; activePlane = plane;
      }
    });
    changeShot(source, activePlane);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  // A paused/background tab can suspend rAF. Release the decoder and expose
  // both static captions as soon as the motion preference changes.
  function syncMedia() { cancelAnimationFrame(frame); update(); }
  addEventListener("edition:media", syncMedia);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", syncMedia);
  document.querySelector(".site-picker").addEventListener("toggle",schedule);
  schedule();
})();
