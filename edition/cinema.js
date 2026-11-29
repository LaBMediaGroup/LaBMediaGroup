(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const W = window.LAB_WORK;
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");
  const fine = pointer.matches;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, v) => {
    const p = clamp((v - a) / (b - a));
    return p * p * (3 - 2 * p);
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const vh = () => innerHeight;
  const headerHeight = () => $(".mast").offsetHeight;
  const motionOff = () => window.editionMotionOff();
  const viewerOpen = () => $("#viewer").open;
  function createHero() {
    const sec = $("#open"),
      pin = $(".pin", sec),
      out = $("#openGL");
    const M = document.createElement("canvas"),
      L = document.createElement("canvas");
    const m = M.getContext("2d"),
      l = L.getContext("2d");
    const ink = new Ink(out, {
      src: M,
      dynamic: true,
      res: fine ? 150 : 100,
      amp: 0.75,
    });
    function use2D() {
      M.id = "openGL";
      M.setAttribute("aria-hidden", "true");
      out.replaceWith(M);
    }
    if (!ink.ok) use2D();
    ink.onlost = use2D;
    const poster = new Image();
    poster.src = "/edition/projects/sweetbabe-live.webp";
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.src = "/edition/projects/sweetbabe-live.mp4";
    // Original LaB logo coordinates from the brand entrance. Keep the glass
    // outline separate from the liquid so the camera can enter the filled area.
    const glass = new Path2D("M548 24H693C733 24 733 80.5 693 80.5H548C506 80.5 506 24 548 24Z M567.5 81V173L428 402C406 446 420 471 463 471H777C825 471 840 445 814 401L675.5 173V81 M568 109H601 M568 137H593 M568 165H605");
    const liquid = new Path2D("M524 298Q546 310 569 307C605 302.3 638 231 691 260L778 404Q798 440 766 440H472Q438 439 460 403Z");
    let w, h, dpr, markScale, focusX, focusY, finalZoom, p = 0;
    let lines = [];
    function layout() {
      w = pin.clientWidth;
      h = pin.clientHeight;
      const mobile = w < 720 && h > w;
      dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1900000 / (w*h)));
      for (const c of [M, L]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      if (ink.ok) ink.size(w, h, dpr);
      const gutter = w * .045;
      const usable = w - 2 * gutter;
      l.font = '100px "Bebas Neue"';
      const cap = l.measureText("H").actualBoundingBoxAscent / 100 || .71;
      const widthOf = text => l.measureText(text).width / 100;
      const rowText = mobile ? "LAB" : "LAB MEDIA";
      const size = Math.min(usable / (widthOf(rowText) + cap * 1.03), h * .35 / cap);
      const rowH = size * cap;
      const mediaSize = mobile ? Math.min(usable / widthOf("MEDIA"), .28 * h / cap) : 0;
      const gap = mobile ? rowH * .09 : 0;
      const top = (h - rowH - gap - mediaSize * cap) * .41;
      const left = (w - size * (widthOf(rowText) + cap * 1.03)) / 2;
      markScale = rowH / 460;
      focusX = left + 210 * markScale;
      focusY = top + 342 * markScale;
      finalZoom = 1.15 * Math.max(w / (150 * markScale), h / (113 * markScale));
      lines = [{text:rowText, size, x:left + rowH * 1.03, y:top + rowH}];
      if (mobile) lines.push({text:"MEDIA", size:mediaSize,
        x:(w - widthOf("MEDIA") * mediaSize) / 2, y:top + rowH + gap + mediaSize * cap});
      pin.style.setProperty("--h1y", Math.round(lines.at(-1).y + h * .045) + "px");
    }
    function cover(ctx, src, s = 1) {
      const sw = src.videoWidth || src.naturalWidth,
        sh = src.videoHeight || src.naturalHeight;
      if (!sw) return;
      const W2 = ctx.canvas.width,
        H2 = ctx.canvas.height,
        k = Math.max(W2 / sw, H2 / sh) * s;
      ctx.drawImage(src, (W2 - sw * k) / 2, (H2 - sh * k) / 2, sw * k, sh * k);
    }
    function draw(t) {
      const src = video.readyState >= 2 ? video : poster;
      const travel = smooth(.06, .94, p);
      const zoom = Math.pow(finalZoom, travel);
      const centerX = lerp(focusX, w/2, travel);
      const centerY = lerp(focusY, h/2, travel);
      l.resetTransform();
      l.globalCompositeOperation = "source-over";
      l.clearRect(0, 0, L.width, L.height);
      l.setTransform(dpr * zoom, 0, 0, dpr * zoom,
        dpr * (centerX - zoom * focusX), dpr * (centerY - zoom * focusY));
      l.fillStyle = "#fff";
      for (const line of lines) {
        l.font = '400 ' + line.size + 'px "Bebas Neue"';
        l.fillText(line.text, line.x, line.y);
      }
      l.save();
      l.translate(focusX, focusY);
      l.scale(markScale, markScale);
      l.translate(-620, -366);
      l.fill(liquid);
      l.strokeStyle = "#fff";
      l.lineWidth = 15;
      l.lineCap = "round";
      l.lineJoin = "round";
      l.stroke(glass);
      l.restore();
      // Rasterize the video before compositing. WebKit can paint an accelerated
      // video draw outside a source-in mask; canvas-to-canvas preserves the glyph alpha.
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.globalAlpha = 1;
      m.fillStyle = "#0b0a09";
      m.fillRect(0, 0, M.width, M.height);
      cover(m, src, 1.02);
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = "source-in";
      l.drawImage(M, 0, 0);
      // lift the shadows inside the glyphs so dark footage still reads as letters
      l.globalCompositeOperation = "source-atop";
      l.fillStyle = `rgba(243,235,221,${(1 - travel) * .36})`;
      l.fillRect(0, 0, L.width, L.height);
      l.globalCompositeOperation = "source-over";
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.fillStyle = "#0b0a09";
      m.fillRect(0, 0, M.width, M.height);
      m.drawImage(L, 0, 0);
      if (ink.ok) ink.frame(t);
      if (src.videoWidth || src.naturalWidth) sec.classList.add("has-frame");
    }
    let throughSurface = false;
    function update(t, scrollV) {
      const r = sec.getBoundingClientRect();
      const visible = r.bottom > 0 && r.top < vh();
      p = clamp((headerHeight() - r.top) / Math.max(1, r.height - h));
      if (!visible || motionOff() || document.hidden || viewerOpen()) {
        video.pause();
        return;
      }
      if (video.paused) video.play().catch(() => {});

      pin.style.setProperty("--endA", smooth(0.88, 0.98, p).toFixed(3));
      const fade = (1 - smooth(0.08, 0.23, p)).toFixed(3);
      for (const el of $$(".open-h1, .open-now, .open-cue, .open-slug", pin))
        el.style.opacity = fade;
      if (ink.ok) {
        if (throughSurface !== (p >= .4)) {
          throughSurface = p >= .4;
          const travel = smooth(.06, .94, p);
          ink.poke(lerp(focusX, w / 2, travel), lerp(focusY, h / 2, travel), .9);
        }
        ink.lens = Math.min(.32, Math.abs(scrollV) / 7500);
        ink.turb = lerp(
          ink.turb,
          Math.min(0.4, Math.abs(scrollV) / 6000),
          0.15,
        );
        ink.smear = lerp(ink.smear, clamp(scrollV / 6000, -0.5, 0.5), 0.2);
      }
      draw(t);
    }
    document.fonts.load('400 100px "Bebas Neue"').then(layout);
    layout();
    addEventListener("resize", layout);
    return {
      update,
      ink,
      video,
    };
  }
  const email = $(".contact-email");
  email.href = "mailto:" + email.dataset.user + "@" + email.dataset.domain + "." + email.dataset.tld;
  const reel = $("#open"),
    studio = $(".studio-sheet"),
    portrait = $(".director-portrait");
  const strip = $("video", portrait);
  let hero,
    heroFrame = 0,
    previousY = scrollY,
    previousTime = 0,
    heroVisible = false;
  function stopHero() {
    cancelAnimationFrame(heroFrame);
    heroFrame = 0;
    hero?.video.pause();
  }
  function runHero(now) {
    heroFrame = 0;
    if (!heroVisible || document.hidden || motionOff() || viewerOpen())
      return stopHero();
    if (!hero) hero = createHero();
    const speed =
      ((scrollY - previousY) * 1000) / Math.max(16, now - previousTime);
    hero.update(now, speed);
    previousY = scrollY;
    previousTime = now;
    heroFrame = requestAnimationFrame(runHero);
  }
  function syncHero() {
    if (
      heroVisible &&
      !heroFrame &&
      !motionOff() &&
      !document.hidden &&
      !viewerOpen()
    ) {
      previousY = scrollY;
      previousTime = performance.now();
      heroFrame = requestAnimationFrame(runHero);
    } else if (!heroVisible || motionOff() || document.hidden || viewerOpen())
      stopHero();
  }
  let heroObserver;
  new ResizeObserver(() => {
    heroObserver?.disconnect();
    heroObserver = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting && entry.intersectionRect.height > 1;
      syncHero();
    }, {rootMargin: "-" + headerHeight() + "px 0px 0px", threshold: [0, .002]});
    heroObserver.observe(reel);
  }).observe($(".mast"));

  const heads = new Map();
  let inkFrame = 0;
  function paintInk(t) {
    inkFrame = 0;
    if (motionOff() || document.hidden || viewerOpen()) return;
    let stirring = false;
    for (const ink of heads.values())
      if (ink && ink.ink.frame(t)) stirring = true;
    if (stirring) inkFrame = requestAnimationFrame(paintInk);
  }
  function ripple(target, x, y) {
    if (!target?.ok || motionOff() || viewerOpen()) return;
    const box = target.canvas.getBoundingClientRect();
    target.poke(x - box.left, y - box.top, 0.8);
  }
  function touchInk(e) {
    const finger = e.touches?.[0] || e;
    if (reel.contains(e.target))
      ripple(hero?.ink, finger.clientX, finger.clientY);
    else {
      const headline = e.target.closest("[data-ink]");
      if (!headline) return;
      ripple(heads.get(headline)?.ink, finger.clientX, finger.clientY);
      if (!inkFrame) inkFrame = requestAnimationFrame(paintInk);
    }
  }
  document.addEventListener("pointermove", touchInk, { passive: true });
  reel.addEventListener("pointerdown", touchInk, { passive: true });
  const headlines = $$("[data-ink]");
  const headlineObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      if (motionOff()) continue;
      const el = e.target;
      if (!heads.has(el)) {
        const item = Ink.text(el);
        heads.set(el, item);
        item?.reveal();
      }
      el.classList.add("revealed");
      headlineObserver.unobserve(el);
    }
  });
  document.fonts.ready.then(() =>
    headlines.forEach((el) => headlineObserver.observe(el)),
  );
  let resizeTimer;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => heads.forEach((item) => item?.build()), 160);
  });

  let portraitOn = false;
  function syncPortrait() {
    const on = portraitOn && !motionOff() && !viewerOpen() && !document.hidden;
    if (on) {
      if (!strip.src) strip.src = strip.dataset.src;
      strip.play().catch(() => {});
    } else strip.pause();
  }
  new IntersectionObserver(([e]) => {
    portraitOn = e.isIntersecting;
    syncPortrait();
    if (portraitOn) studio.classList.add("signed");
  }).observe(portrait);
  function positionStrip(p) {
    portrait.style.setProperty("--strip", clamp(p, 0.04, 0.74) * 100 + "%");
  }
  portrait.addEventListener("pointermove", (e) => {
    if (motionOff() || e.pointerType !== "mouse") return;
    const r = portrait.getBoundingClientRect();
    positionStrip((e.clientX - r.left) / r.width - 0.14);
  });

  const projects = $$(".project[data-site]"),
    rows = $$(".film-row"),
    index = $("#film-list");
  const follower = document.createElement("div");
  follower.className = "tip-screen";
  follower.hidden = true;
  follower.setAttribute("aria-hidden", "true");
  document.body.append(follower);
  function previewVideo() {
    const v = document.createElement("video");
    v.className = "moving-preview";
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "none";
    v.setAttribute("aria-hidden", "true");
    return v;
  }
  const projectVideo = previewVideo(),
    filmVideo = previewVideo();
  let activeProject = null,
    activeRow = null,
    hoverProject = null,
    hoverRow = null,
    activeMode = null;
  let x = 0,
    y = 0,
    scrollFrame = 0;
  function stopVideo(video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
  }
  function changeProject(project) {
    if (activeProject === project) return;
    activeProject?.classList.remove("previewing");
    if (activeProject) stopVideo(projectVideo);
    activeProject = project;
    if (!project) return;
    const work = W.websites.find((site) => site.id === project.dataset.site);
    projectVideo.poster = work.img;
    projectVideo.src = pointer.matches
      ? work.vid
      : "/title-sequence/previews/" + work.id + ".mp4";
    project.prepend(projectVideo);
    project.classList.add("previewing");
    projectVideo.play().catch(() => {});
  }
  // Let the film frame trail the hand. Its lag supplies the bank and pitch,
  // so a slow browse barely tips it and a reversal throws its weight across.
  let tipX, tipY, bank = 0, pitch = 0, bankSpeed = 0;
  let tipWidth = 0, tipHeight = 0, tipFrame = 0, lastTick = 0;

  function tickTip(now) {
    tipFrame = 0;
    const dt = Math.min((now - lastTick) / 1000, 1 / 30);
    lastTick = now;
    const margin = 12;
    const side = smooth(0.25, 0.92, x / innerWidth);
    const targetX = clamp(x + 19 - side * (tipWidth + 38), margin, innerWidth - tipWidth - margin);
    const targetY = clamp(y - tipHeight * 0.65, margin, innerHeight - tipHeight - margin);
    tipX ??= targetX;
    tipY ??= targetY;
    const dx = targetX - tipX, dy = targetY - tipY;
    const follow = 1 - Math.exp(-22 * dt);
    tipX += dx * follow;
    tipY += dy * follow;
    const desiredBank = clamp(dx * 0.19, -13, 13);
    bankSpeed += ((desiredBank - bank) * 360 - bankSpeed * 24) * dt;
    bank += bankSpeed * dt;
    pitch += (clamp(-dy * 0.25, -11, 11) - pitch) * follow;
    const moving = Math.abs(dx) + Math.abs(dy) + Math.abs(bank) + Math.abs(pitch) + Math.abs(bankSpeed) > 0.09;
    if (!moving) {
      tipX = targetX;
      tipY = targetY;
      bank = pitch = bankSpeed = 0;
    }
    follower.style.transform = `translate3d(${tipX}px,${tipY}px,0) perspective(720px) rotateZ(${bank}deg) rotateX(${pitch}deg)`;
    if (moving) tipFrame = requestAnimationFrame(tickTip);
  }
  function moveTip() {
    if (tipFrame || follower.hidden) return;
    lastTick = performance.now() - 1000 / 60;
    tipFrame = requestAnimationFrame(tickTip);
  }
  function measureTip() {
    if (follower.hidden) return;
    tipWidth = follower.offsetWidth;
    tipHeight = follower.offsetHeight;
    moveTip();
  }
  addEventListener("resize", measureTip);
  function changeRow(row) {
    if (activeRow === row && activeMode === pointer.matches) return;
    activeRow?.classList.remove("previewing");
    if (activeRow) stopVideo(filmVideo);
    activeRow = row;
    activeMode = pointer.matches;
    if (!row || !pointer.matches) {
      follower.hidden = true;
      cancelAnimationFrame(tipFrame);
      tipFrame = bank = pitch = bankSpeed = 0;
      tipX = tipY = undefined;
    }
    if (!row) return;
    const film = W.films.find((f) => f.id === row.dataset.film);
    filmVideo.poster = film.img;
    filmVideo.src = film.vid;
    if (pointer.matches) {
      follower.append(filmVideo);
      follower.hidden = false;
      measureTip();
    } else row.prepend(filmVideo);
    row.classList.add("previewing");
    filmVideo.play().catch(() => {});
  }
  function touchProject() {
    if (!$(".site-picker").open) return null;
    const r = $(".project-wall").getBoundingClientRect(),
      axis = innerHeight * 0.54;
    if (r.bottom < axis || r.top > axis) return null;
    if (axis < projects[1].getBoundingClientRect().top) return projects[0];
    if (axis >= projects[3].getBoundingClientRect().top) return projects[3];
    const mid = projects[1].getBoundingClientRect();
    return projects[axis < mid.top + mid.height * 0.5 ? 1 : 2];
  }
  function touchRow() {
    const axis = innerHeight * 0.5;
    return rows.find((row) => {
      const r = row.getBoundingClientRect();
      return r.top <= axis && r.bottom > axis;
    });
  }
  function syncPreviews() {
    scrollFrame = 0;
    const play = !document.hidden && !viewerOpen() && !motionOff();
    changeProject(
      play ? (pointer.matches ? hoverProject : touchProject()) : null,
    );
    changeRow(play ? (pointer.matches ? hoverRow : touchRow()) : null);
    if (portraitOn && play && !portrait.matches(":hover")) {
      const r = portrait.getBoundingClientRect();
      positionStrip((0.75 * (innerHeight - r.top)) / (innerHeight + r.height));
    }
  }
  function requestSync() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(syncPreviews);
  }
  for (const project of projects) {
    project.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        hoverProject = project;
        requestSync();
      }
    });
    project.addEventListener("pointerleave", () => {
      hoverProject = null;
      requestSync();
    });
  }
  for (const row of rows)
    row.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        hoverRow = row;
        x = e.clientX;
        y = e.clientY;
        requestSync();
      }
    });
  index.addEventListener("pointermove", (e) => {
    x = e.clientX;
    y = e.clientY;
    if (!follower.hidden) moveTip();
  });
  index.addEventListener("pointerleave", () => {
    hoverRow = null;
    requestSync();
  });
  function syncAll() {
    syncHero();
    syncPortrait();
    cancelAnimationFrame(scrollFrame);
    syncPreviews();
  }
  addEventListener("edition:media", syncAll);
  document.addEventListener("visibilitychange", syncAll);
  addEventListener("scroll", requestSync, { passive: true });
  addEventListener("resize", requestSync);
  pointer.addEventListener("change", () => {
    hoverProject = hoverRow = null;
    changeProject(null);
    changeRow(null);
    requestSync();
  });
  requestSync();
})();
