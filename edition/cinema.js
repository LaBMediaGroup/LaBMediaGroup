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
  const viewerOpen = () => $("#viewer").open || $("#feature-viewer").open;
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
    const sites = $("#sites");
    const disc = $(".record img", sites);
    const record = disc.parentElement;
    // Equal arc-length samples pair the brand outline and the rim. Both paths
    // start at twelve o'clock and run clockwise, so the neck cannot twist.
    const outline = "M620 24H693C733 24 733 80.5 693 80.5H675.5V173L814 401Q857 471 777 471H463Q392 471 428 402L567.5 173V80.5H548C506 80.5 506 24 548 24Z";
    const fill = "M620 277C644 257 667 247 691 260L778 404Q798 440 766 440H472Q438 439 460 403L524 298Q546 310 569 307Q594 305 620 277Z";
    function perimeter(d) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      const length = path.getTotalLength();
      return Array.from({length:160}, (_,i) => path.getPointAtLength(length*i/160));
    }
    const glass = perimeter(outline), liquid = perimeter(fill);
    const rim = glass.map((_,i) => {
      const theta = i * Math.PI * 2 / glass.length;
      return {x:Math.sin(theta), y:-Math.cos(theta)};
    });
    const graduations = new Path2D("M548 80.5H693 M568 109H601 M568 137H593 M568 165H605");
    let w, h, dpr, markScale, focusX, focusY, radius, landX, landY, p = 0;
    let lines = [], introX, introY, introScale, chapterScale;
    const chapterHeading = $("#sites-heading", sites);
    const statement = $(".studio-intro", pin);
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
      chapterScale = Math.min(3.6, (w - 2 * chapterHeading.offsetLeft) / Math.max(1, chapterHeading.offsetWidth));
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
      introScale = Math.min(w*.16,h*.12,92)/460;
      introX = statement.offsetLeft + 210*introScale;
      introY = statement.offsetTop - 18 - 105*introScale;
      focusX = left + 210 * markScale;
      focusY = top + 342 * markScale;
      radius = record.offsetWidth / 2;
      landX = record.offsetLeft;
      landY = record.offsetTop;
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
      const gather = smooth(.025,.22,p);
      const travel = smooth(.53,.91,p);
      const form = smooth(.56,.89,p);
      const scale = lerp(markScale,introScale,gather);
      const cx = lerp(lerp(focusX,introX,gather),landX,travel);
      const cy = lerp(lerp(focusY,introY,gather),landY,travel);
      const r = lerp(165*scale,radius,travel);
      function contour(points) {
        l.beginPath();
        points.forEach((pt,i) => {
          const x = cx + lerp((pt.x-620)*scale, rim[i].x*r, form);
          const y = cy + lerp((pt.y-366)*scale, rim[i].y*r, form);
          if (i) l.lineTo(x,y); else l.moveTo(x,y);
        });
        l.closePath();
      }
      l.resetTransform();
      l.globalCompositeOperation = "source-over";
      l.clearRect(0, 0, L.width, L.height);
      l.setTransform(dpr,0,0,dpr,0,0);
      l.fillStyle = "#fff";
      l.save();
      const exit = smooth(.015,.18,p);
      l.globalAlpha = 1-exit;
      l.translate(w*.18*exit,-h*.14*exit);
      l.rotate(-.12*exit);
      for (const line of lines) {
        l.font = '400 ' + line.size + 'px "Bebas Neue"';
        l.fillText(line.text, line.x, line.y);
      }
      l.restore();
      contour(liquid);
      l.fill();
      contour(glass);
      l.strokeStyle = "#fff";
      l.lineWidth = lerp(15*scale,1.5,form);
      l.lineJoin = "round";
      l.stroke();
      l.save();
      l.translate(cx,cy);
      l.scale(scale*(1+form*.8),scale*(1-form*.98));
      l.translate(-620,-366);
      l.globalAlpha = 1-smooth(.53,.76,p);
      l.lineWidth=15;
      l.stroke(graduations);
      l.restore();
      // Rasterize the video before compositing. WebKit can paint an accelerated
      // video draw outside a source-in mask; canvas-to-canvas preserves the glyph alpha.
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.globalAlpha = 1;
      m.fillStyle = "#0b0a09";
      m.fillRect(0, 0, M.width, M.height);
      cover(m, src, 1.02);
      // Keep the performer inside the small mark while it sits by the intro.
      if (gather > 0 && form < 1 && (src.videoWidth || src.naturalWidth)) {
        const sw = src.videoWidth || src.naturalWidth;
        const sh = src.videoHeight || src.naturalHeight;
        const size = Math.min(sw,sh);
        m.globalAlpha = gather*(1-form);
        m.drawImage(src,(sw-size)*.50,0,size,size,
          (cx-235*scale)*dpr,(cy-350*scale)*dpr,480*scale*dpr,480*scale*dpr);
        m.globalAlpha = 1;
      }
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = "source-in";
      l.drawImage(M, 0, 0);
      // lift the shadows inside the glyphs so dark footage still reads as letters
      l.globalCompositeOperation = "source-atop";
      l.fillStyle = `rgba(243,235,221,${(1 - travel) * .36})`;
      l.fillRect(0, 0, L.width, L.height);
      // The site's own record artwork replaces the filmed interior. The DOM
      // uses this same texture at the same center and diameter for the handoff.
      if (disc.complete && disc.naturalWidth && p>.69) {
        l.globalAlpha = smooth(.69,.91,p);
        l.save();
        l.translate(cx*dpr,cy*dpr);
        l.rotate((parseFloat(record.style.getPropertyValue("--turn")) || 0) * Math.PI / 180);
        l.drawImage(disc,-r*dpr,-r*dpr,2*r*dpr,2*r*dpr);
        l.restore();
        l.globalAlpha = 1;
      }
      l.globalCompositeOperation = "source-over";
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.fillStyle = "#0b0a09";
      m.fillRect(0, 0, M.width, M.height);
      m.drawImage(L, 0, 0);
      if (ink.ok) ink.frame(t);
      if ((src.videoWidth || src.naturalWidth) && !sec.classList.contains("has-frame")) {
        sec.classList.add("has-frame");
        ScrollTrigger.refresh();
      }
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
      statement.style.setProperty("--reveal",(smooth(.12,.25,p)*(1-smooth(.49,.62,p))).toFixed(3));
      statement.style.setProperty("--rise",(18*(1-smooth(.12,.25,p))-12*smooth(.49,.62,p)).toFixed(1)+"px");
      const settle = smooth(.73,.95,p);
      sites.style.setProperty("--chapter-label",smooth(.57,.68,p).toFixed(3));
      sites.style.setProperty("--chapter-zoom",lerp(chapterScale,1,settle).toFixed(3));
      sites.style.setProperty("--chapter-y",((1-settle)*h*.13).toFixed(1)+"px");
      const dock = smooth(.90, .99, p);
      const shift = Math.min(0, headerHeight() - sites.getBoundingClientRect().top);
      sites.style.setProperty("--dock", dock.toFixed(3));
      sites.style.setProperty("--dock-shift", shift.toFixed(1) + "px");
      sites.classList.toggle("approaching", p < .985);
      if (p >= .999 && sec.classList.contains("has-frame")) {
        video.pause();
        return false;
      }
      if (video.paused) video.play().catch(() => {});
      const fade = (1 - smooth(.025,.14,p)).toFixed(3);
      for (const el of $$(".open-h1, .open-now, .open-cue, .open-slug", pin))
        el.style.opacity = fade;
      if (ink.ok) {
        if (throughSurface !== (p >= .66)) {
          throughSurface = p >= .66;
          const travel = smooth(.53,.91,p);
          ink.poke(lerp(introX, landX, travel), lerp(introY, landY, travel), .9);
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
    new ResizeObserver(layout).observe(record);
    addEventListener("resize", layout);
    return {
      update,
      ink,
      video,
    };
  }
  const email = $(".contact-email");
  email.href = "mailto:" + email.dataset.user + "@" + email.dataset.domain + "." + email.dataset.tld;
  const reel = $("#open");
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
    const active = hero.update(now, speed);
    previousY = scrollY;
    previousTime = now;
    if (active !== false) heroFrame = requestAnimationFrame(runHero);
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
  addEventListener("scroll", syncHero, {passive:true});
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
