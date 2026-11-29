(() => {
  const track = document.querySelector(".track"),
    stage = track.querySelector(".stage");
  const origin = stage.querySelector(".origin"),
    cut = stage.querySelector(".cross"),
    end = stage.querySelector(".destination");
  const first = stage.querySelector(".start"),
    last = stage.querySelector(".finish"),
    cue = stage.querySelector(".scroll-cue");
  const button = document.querySelector("#motion"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lens = document.querySelector(".refraction"),
    ctx = lens.getContext("2d");
  let moving = false,
    requested = false,
    loaded = false,
    progress = 0,
    raf = 0,
    desired = 0;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  function fade(a, b, p) {
    const u = clamp((p - a) / (b - a));
    return u * u * (3 - 2 * u);
  }
  function layer(el, opacity, interactive = false) {
    el.style.opacity = opacity;
    el.style.visibility = opacity > 0.002 ? "visible" : "hidden";
    if (interactive) el.inert = opacity < 0.75;
  }
  function runVideo(el, playing) {
    if (playing && el.paused && !document.hidden) el.play().catch(() => {});
    if (!playing && !el.paused) el.pause();
  }
  function seek() {
    if (!moving || !loaded || cut.seeking || !Number.isFinite(cut.duration))
      return;
    const t = desired * Math.max(0, cut.duration - 1 / 24);
    if (Math.abs(cut.currentTime - t) > 0.012) cut.currentTime = t;
  }
  cut.addEventListener("seeked", seek);
  function paint() {
    raf = 0;
    if (!moving) return;
    const h = stage.offsetHeight,
      y = track.getBoundingClientRect().top;
    progress = clamp(-y / Math.max(1, track.offsetHeight - h));
    const before = 1 - fade(0.018, 0.105, progress),
      after = fade(0.9, 0.978, progress);
    // Reframe toward the performer as the tunnel fills a portrait screen.
    const portrait = clamp((1 - stage.clientWidth / h) / 0.54);
    cut.style.objectPosition =
      50 - 26 * portrait * fade(0.62, 0.98, progress) + "% 50%";
    end.style.objectPosition = 50 - 16 * portrait + "% 50%";
    desired = progress;
    const visible = y <= h && y + track.offsetHeight > 0 && !document.hidden;
    layer(cut, 1);
    layer(origin, before);
    layer(end, after);
    layer(first, 1 - fade(0.015, 0.17, progress), true);
    layer(last, fade(0.83, 0.985, progress), true);
    layer(cue, 1 - fade(0.005, 0.09, progress), true);
    runVideo(origin, visible && before > 0.001);
    runVideo(end, visible && after > 0.001);
    lens.style.visibility = "hidden";
    seek();
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(paint);
  }
  function setMode(on) {
    requested = on;
    button.textContent = on ? "Pause motion" : "Play motion";
    if (on && !cut.hasAttribute("src")) {
      cut.src = "./crossing.mp4";
      cut.load();
    }
    const next = on && loaded;
    if (next === moving) return;
    const inStory =
      document.querySelector("#story").getBoundingClientRect().top <= 60;
    moving = next;
    document.body.classList.toggle("moving", moving);
    if (moving) {
      schedule();
    } else {
      for (const el of [cut, origin, end, first, last, cue]) {
        el.removeAttribute("style");
        el.inert = false;
      }
      runVideo(origin, false);
      runVideo(end, false);
      lens.style.visibility = "hidden";
    }
    if (inStory)
      document.querySelector("#story").scrollIntoView({ behavior: "instant" });
  }
  cut.addEventListener("loadeddata", () => {
    loaded = true;
    setMode(requested);
  });
  cut.addEventListener("error", () => {
    loaded = false;
    setMode(false);
    button.hidden = true;
  });
  button.hidden = false;
  button.onclick = () => setMode(!requested);
  reduced.addEventListener("change", () => setMode(!reduced.matches));
  setMode(!reduced.matches);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  document.addEventListener("visibilitychange", schedule);
  addEventListener("pagehide", () => {
    origin.pause();
    end.pause();
  });
  addEventListener("pageshow", schedule);
  function refract(e) {
    if (!moving || !ctx || e.target.closest("a,button")) return;
    const video = progress < 0.07 ? origin : progress > 0.95 ? end : cut;
    if (video.readyState < 2) return;
    const box = stage.getBoundingClientRect(),
      x = e.clientX - box.left,
      y = e.clientY - box.top;
    const k = Math.max(
      box.width / video.videoWidth,
      box.height / video.videoHeight,
    );
    const focus = parseFloat(getComputedStyle(video).objectPosition) / 100;
    const u = (x + (video.videoWidth * k - box.width) * focus) / k,
      v = (y + (video.videoHeight * k - box.height) / 2) / k;
    const size = 104 / (k * 1.13);
    ctx.drawImage(
      video,
      u - size / 2,
      v - size / 2,
      size,
      size,
      0,
      0,
      lens.width,
      lens.height,
    );
    lens.style.left = x - 52 + "px";
    lens.style.top = y - 52 + "px";
    lens.style.visibility = "visible";
  }
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") refract(e);
  });
  stage.addEventListener("pointerdown", refract);
  for (const type of ["pointerleave", "pointercancel", "pointerup"])
    stage.addEventListener(type, () => {
      lens.style.visibility = "hidden";
    });

  const back = document.querySelector(".colophon a");
  const atBottom = () =>
    scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  let bottomTime = 0,
    lastWheel = -Infinity,
    touchY = null,
    leaving = false;
  function markBottom() {
    if (!atBottom()) bottomTime = 0;
    else if (!bottomTime) bottomTime = performance.now();
  }
  function returnToProjects() {
    if (leaving) return;
    leaving = true;
    location.assign(back.href);
  }
  addEventListener("scroll", markBottom, { passive: true });
  addEventListener("pageshow", () => {
    leaving = false;
    markBottom();
  });
  addEventListener(
    "wheel",
    (e) => {
      const now = performance.now(),
        fresh = now - lastWheel > 220;
      lastWheel = now;
      if (
        fresh &&
        e.deltaY > 3 &&
        Math.abs(e.deltaY) > Math.abs(e.deltaX) &&
        atBottom() &&
        bottomTime &&
        now - bottomTime > 250
      )
        returnToProjects();
    },
    { passive: true },
  );
  addEventListener(
    "touchstart",
    (e) => {
      touchY =
        e.touches.length === 1 && atBottom() && !e.target.closest("a,button")
          ? e.touches[0].clientY
          : null;
    },
    { passive: true },
  );
  addEventListener(
    "touchend",
    (e) => {
      if (
        touchY !== null &&
        e.changedTouches.length &&
        touchY - e.changedTouches[0].clientY > 48 &&
        atBottom()
      )
        returnToProjects();
      touchY = null;
    },
    { passive: true },
  );
  addEventListener(
    "touchcancel",
    () => {
      touchY = null;
    },
    { passive: true },
  );
})();
