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
  const sitesEl = $("#sites");
  let currentStageIn = 0;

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
    poster.src = "/edition/projects/title-mix.webp";
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    // The title reel has eight two-second shots. Read the decoded playhead so
    // the credit follows every cut, including after a pause or a loop.
    const shots = ["Sideways Studio", "Anthony Brass", "Golden Hour", "Splitbone",
      "Scattered", "Story Generator", "Sweet Babe", "MOZ Interiors"];
    const shotLabel = $(".open-now b", pin);
    function labelShot(shot) {
      if (shotLabel.textContent !== shots[shot]) shotLabel.textContent = shots[shot];
    }
    video.addEventListener("loadedmetadata", () => {
      video.currentTime = Math.floor(Math.random() * shots.length) * 2;
    }, { once: true });
    video.src = "/edition/projects/title-mix.mp4";
    const sites = $("#sites");
    const sbBackdrop = $(".sb-backdrop", sites);
    let w = 0, h = 0, dpr = 1, letters = [], p = 0;
    const statement = $(".studio-intro", pin);
    const gasCanvas = $("#introGas", pin);
    const gasCtx = gasCanvas?.getContext("2d");
    const puffs = [];
    let gasW = 0, gasH = 0, lastGasX = null, lastGasY = null;

    function spawnPuff(x, y, vx, vy, radius, hue) {
      if (puffs.length > 36) puffs.shift();
      puffs.push({ x, y, vx, vy, r: radius, life: 1, decay: 0.012 + Math.random() * 0.008, hue });
    }
    function seedGas() {
      if (!gasW || !gasH) return;
      puffs.length = 0;
      for (let i = 0; i < 6; i++) {
        spawnPuff(
          gasW * (0.2 + 0.6 * Math.random()),
          gasH * (0.25 + 0.55 * Math.random()),
          (Math.random() - 0.5) * 0.35,
          -0.18 - Math.random() * 0.2,
          Math.min(gasW, gasH) * (0.26 + Math.random() * 0.16),
          i % 2 ? "222,214,61" : "239,165,98"
        );
      }
    }
    function paintGas(t) {
      if (!gasCtx || !gasW || !gasH) return;
      gasCtx.clearRect(0, 0, gasW, gasH);
      // Ambient gentle drift so the room breathes even before touch
      if (puffs.length < 7 && Math.random() < 0.06) {
        spawnPuff(
          gasW * (0.18 + Math.random() * 0.64),
          gasH * (0.55 + Math.random() * 0.35),
          (Math.random() - 0.5) * 0.4,
          -0.25 - Math.random() * 0.25,
          Math.min(gasW, gasH) * (0.28 + Math.random() * 0.14),
          Math.random() < 0.55 ? "222,214,61" : "232,126,68"
        );
      }
      gasCtx.globalCompositeOperation = "lighter";
      for (let i = puffs.length - 1; i >= 0; i--) {
        const pf = puffs[i];
        pf.vx += Math.sin(t * 0.0007 + pf.y * 0.008) * 0.014;
        pf.vy += Math.cos(t * 0.0005 + pf.x * 0.008) * 0.010 - 0.004;
        pf.vx *= 0.985;
        pf.vy *= 0.985;
        pf.x += pf.vx;
        pf.y += pf.vy;
        pf.r += 0.35;
        pf.life -= pf.decay;
        if (pf.life <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(pf.life * Math.PI) * 0.13;
        const g = gasCtx.createRadialGradient(pf.x, pf.y, 0, pf.x, pf.y, pf.r);
        g.addColorStop(0, `rgba(${pf.hue},${alpha.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(${pf.hue},${(alpha * 0.38).toFixed(3)})`);
        g.addColorStop(1, `rgba(${pf.hue},0)`);
        gasCtx.fillStyle = g;
        gasCtx.beginPath();
        gasCtx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
        gasCtx.fill();
      }
      gasCtx.globalCompositeOperation = "source-over";
    }
    function stirGas(clientX, clientY) {
      if (!gasCanvas || motionOff()) return;
      const b = pin.getBoundingClientRect();
      const x = (clientX - b.left) * 0.5;
      const y = (clientY - b.top) * 0.5;
      const vx = lastGasX === null ? 0 : clamp((x - lastGasX) * 0.18, -3.5, 3.5);
      const vy = lastGasY === null ? -0.6 : clamp((y - lastGasY) * 0.18, -3.5, 3.5);
      lastGasX = x; lastGasY = y;
      spawnPuff(x, y, vx, vy, Math.min(gasW, gasH) * 0.24, Math.random() < 0.6 ? "222,214,61" : "239,145,78");
    }
    pin.addEventListener("pointermove", e => {
      if (p > 0.18 && p < 0.88) stirGas(e.clientX, e.clientY);
    }, { passive: true });
    pin.addEventListener("pointerleave", () => { lastGasX = lastGasY = null; });

    // Minh Pham-style hold-to-reverse perspective inside #studio
    const holdCue = $("#holdCue", pin);
    const introAlt = $(".intro-alt", statement);
    let holdRadius = 0, holdTarget = 0, holdRaf = 0, holdStart = 0, holdDown = false, lockedFlip = false;
    function setHoldOrigin(clientX, clientY) {
      const b = statement.getBoundingClientRect();
      const x = clamp(((clientX - b.left) / Math.max(1, b.width)) * 100, 6, 94);
      const y = clamp(((clientY - b.top) / Math.max(1, b.height)) * 100, 8, 92);
      statement.style.setProperty("--hx", x.toFixed(1) + "%");
      statement.style.setProperty("--hy", y.toFixed(1) + "%");
    }
    function tickHold() {
      holdRaf = 0;
      const speed = holdTarget > holdRadius ? 0.14 : 0.18;
      holdRadius += (holdTarget - holdRadius) * speed;
      if (Math.abs(holdTarget - holdRadius) < 0.4) holdRadius = holdTarget;
      statement.style.setProperty("--hold-r", holdRadius.toFixed(1) + "%");
      if (introAlt) introAlt.setAttribute("aria-hidden", String(holdRadius < 45));
      if (holdRadius !== holdTarget) holdRaf = requestAnimationFrame(tickHold);
    }
    function setHoldTarget(target) {
      holdTarget = target;
      if (!holdRaf) holdRaf = requestAnimationFrame(tickHold);
    }
    function beginHold(e) {
      if (e.target.closest("a")) return;
      if (motionOff()) {
        lockedFlip = !lockedFlip;
        statement.classList.toggle("is-flipped", lockedFlip);
        holdCue?.setAttribute("aria-pressed", String(lockedFlip));
        return;
      }
      holdDown = true;
      holdStart = performance.now();
      setHoldOrigin(e.clientX, e.clientY);
      stirGas(e.clientX, e.clientY);
      lockedFlip = false;
      statement.classList.remove("is-flipped");
      holdCue?.setAttribute("aria-pressed", "true");
      setHoldTarget(155);
    }
    function endHold(e) {
      if (!holdDown) return;
      holdDown = false;
      const quickTapOnCue = e?.target?.closest?.("#holdCue") && performance.now() - holdStart < 220;
      if (quickTapOnCue) {
        lockedFlip = !lockedFlip;
        holdCue?.setAttribute("aria-pressed", String(lockedFlip));
        setHoldTarget(lockedFlip ? 155 : 0);
        return;
      }
      holdCue?.setAttribute("aria-pressed", "false");
      setHoldTarget(0);
    }
    statement.addEventListener("pointerdown", beginHold);
    addEventListener("pointerup", endHold);
    addEventListener("pointercancel", endHold);
    holdCue?.addEventListener("keydown", e => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        lockedFlip = !lockedFlip;
        statement.style.setProperty("--hx", "50%");
        statement.style.setProperty("--hy", "62%");
        holdCue.setAttribute("aria-pressed", String(lockedFlip));
        if (motionOff()) statement.classList.toggle("is-flipped", lockedFlip);
        else setHoldTarget(lockedFlip ? 155 : 0);
      }
    });

    function layout() {
      w = pin.clientWidth;
      h = pin.clientHeight;
      const mobile = w < 760;
      dpr = Math.min(devicePixelRatio || 1, mobile ? 1.75 : 1.5, Math.sqrt(1900000 / Math.max(1, w * h)));
      for (const c of [M, L]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      if (gasCanvas) {
        gasW = Math.max(1, Math.round(w * 0.5));
        gasH = Math.max(1, Math.round(h * 0.5));
        gasCanvas.width = gasW;
        gasCanvas.height = gasH;
        if (!puffs.length) seedGas();
      }
      if (ink.ok) ink.size(w, h, dpr);
      else {
        M.style.width = "100%";
        M.style.height = "100%";
      }
      const g = mobile ? 18 : 42;
      const F = '"Bebas Neue"';
      l.font = `400 100px ${F}`;
      const capH = l.measureText("H").actualBoundingBoxAscent / 100 || 0.7;
      const lines = mobile ? ["LAB", "MEDIA"] : ["LAB MEDIA"];
      const sizes = lines.map(t => (w - g * 2) / (l.measureText(t).width / 100));
      if (mobile) {
        sizes[0] = Math.min(sizes[0], (h * 0.27) / capH);
        sizes[1] = Math.min(sizes[1], (h * 0.27) / capH);
      } else {
        sizes[0] = Math.min(sizes[0], (h * 0.42) / capH);
      }
      letters = [];
      let y = mobile ? Math.max(58, h * 0.12) : h * 0.48 - sizes[0] * capH * 0.56;
      lines.forEach((t, li) => {
        const s = sizes[li];
        l.font = `400 ${s}px ${F}`;
        y += s * capH;
        const lineW = l.measureText(t).width;
        const x0 = (w - lineW) / 2;
        for (let i = 0; i < t.length; i++) {
          if (t[i] !== " ") {
            const x = x0 + l.measureText(t.slice(0, i)).width;
            const cw = l.measureText(t[i]).width;
            letters.push({ ch: t[i], x, cw, base: y, s, capH: s * capH });
          }
        }
        y += s * 0.055;
      });
      // Warhol-style falling order: the A drops first ("L B"), then the rest tumble cleanly.
      const order = [1, 6, 3, 0, 7, 4, 2, 5];
      order.forEach((li, k) => letters[li] && (letters[li].k = k));
      pin.style.setProperty("--h1y", `${Math.round(y + (mobile ? 22 : 34))}px`);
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
    // Light meter keeps live footage bright and legible inside the LAB MEDIA letters.
    const LM = document.createElement("canvas");
    LM.width = LM.height = 8;
    const lm = LM.getContext("2d", { willReadFrequently: true });
    let gain = 1.25, gainT = 1.25, metered = 0;
    function meter(src, t) {
      if (t - metered >= 400) {
        metered = t;
        try {
          lm.drawImage(src, 0, 0, 8, 8);
          const d = lm.getImageData(0, 0, 8, 8).data;
          let y = 0;
          for (let i = 0; i < d.length; i += 4)
            y += d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722;
          gainT = clamp(122 / Math.max(22, y / 64), 0.95, 1.65);
        } catch {}
      }
      gain = lerp(gain, gainT, 0.1);
    }
    function draw(t) {
      const src = video.readyState >= 2 && !video.seeking ? video : poster;
      const shot = src === video ? Math.min(shots.length - 1, Math.floor(video.currentTime / 2)) : 0;
      labelShot(shot);
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = "source-over";
      l.clearRect(0, 0, L.width, L.height);
      l.setTransform(dpr, 0, 0, dpr, 0, 0);
      l.fillStyle = "#fff";
      for (const a of letters) {
        const st = 0.02 + a.k * 0.022;
        const k = clamp((p - st) / 0.18);
        const e = k * k;
        if (e >= 1) continue;
        const dir = a.k % 2 ? 1 : -1;
        l.save();
        l.font = `400 ${a.s}px "Bebas Neue"`;
        l.translate(
          a.x + a.cw / 2 + dir * e * 38,
          a.base - a.capH / 2 + e * h * 1.15
        );
        l.rotate(dir * e * 0.48);
        l.fillText(a.ch, -a.cw / 2, a.capH / 2);
        l.restore();
      }
      meter(src, t);
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.globalAlpha = 1;
      m.fillStyle = "#0b0a09";
      m.fillRect(0, 0, M.width, M.height);
      if ("filter" in m)
        m.filter = `brightness(${gain.toFixed(2)}) contrast(1.06) saturate(1.12)`;
      cover(m, src, 1.02);
      if ("filter" in m) m.filter = "none";
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = "source-in";
      l.drawImage(M, 0, 0);
      l.globalCompositeOperation = "source-atop";
      l.fillStyle = `rgba(243,235,221,${0.18 + 0.18 * clamp((gain - 1) / 0.7)})`;
      l.fillRect(0, 0, L.width, L.height);
      l.globalCompositeOperation = "source-over";
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.clearRect(0, 0, M.width, M.height);
      m.drawImage(L, 0, 0);
      if (ink.ok) ink.frame(t);
      if ((src.videoWidth || src.naturalWidth) && !sec.classList.contains("has-frame")) {
        sec.classList.add("has-frame");
        ScrollTrigger.refresh();
      }
    }
    let lastProgress, lastEntryKey;
    const heroLabels = $$(".open-h1, .open-now, .open-cue, .open-slug, .film-project-link", pin);
    const sbTurntable = $(".sb-turntable", sites);
    const sbCallout = $("#sbDemoCallout", sites);
    function clearSeamVars() {
      lastEntryKey = undefined;
      sites.classList.remove("pre-stage", "approaching");
      for (const prop of [
        "--stage-in", "--sb-stage-alpha", "--sb-in-x", "--sb-in-y", "--sb-in-scale",
        "--sb-rx", "--sb-ry", "--sb-rz", "--sb-light-alpha", "--sb-ui-alpha",
        "--sb-marq-alpha", "--sb-marq-y", "--sb-marq-rx",
        "--sb-callout-alpha", "--sb-callout-y", "--sb-demo-prog"
      ]) {
        sites.style.removeProperty(prop);
        sbTurntable?.style.removeProperty(prop);
      }
      if (sbBackdrop) {
        sbBackdrop.style.removeProperty("--sb-bg-alpha");
        sbBackdrop.style.removeProperty("--sb-bg-clip");
      }
      currentStageIn = 1;
      window.dispatchEvent(new CustomEvent("edition:stage-in", { detail: { progress: 1 } }));
    }
    function applySeam(stageIn, enterIntro) {
      currentStageIn = stageIn;
      const pre = stageIn <= 0.002;
      const approaching = stageIn < 0.992;
      sites.classList.toggle("pre-stage", pre);
      sites.classList.toggle("approaching", approaching);
      sites.style.setProperty("--stage-in", stageIn.toFixed(3));
      let introAlpha = enterIntro;
      let introY = (22 * (1 - enterIntro)).toFixed(1) + "px";
      let introScale = "1";
      if (pre) {
        sites.style.setProperty("--sb-stage-alpha", "0");
        sites.style.setProperty("--sb-light-alpha", "0");
        sites.style.setProperty("--sb-ui-alpha", "0");
        sites.style.setProperty("--sb-marq-alpha", "0");
        sites.style.setProperty("--sb-callout-alpha", "0");
        if (sbBackdrop) sbBackdrop.style.setProperty("--sb-bg-alpha", "0");
      } else if (approaching) {
        // Locked 3D Macro Pull Feature Showcase:
        // Beat 1 (0.00->0.34): Macro 3D pitch over spinning grooves
        // Beat 2 (0.34->0.68): 3D orbit onto floating tonearm + live needle-seek sweep
        // Beat 3 (0.68->0.92): Level out + 3D neon venue-sign marquee sweep
        // Beat 4 (0.92->1.00): Flat, illuminated, immediately playable
        const b1 = smooth(0.0, 0.34, stageIn);
        const b2 = smooth(0.34, 0.68, stageIn);
        const b3 = smooth(0.68, 0.92, stageIn);
        introAlpha = enterIntro * (1 - smooth(0.0, 0.24, stageIn));
        introY = "0px";
        introScale = (1 - 0.14 * smooth(0.0, 0.28, stageIn)).toFixed(3);
        const rx = 58 - 8 * b1 - 24 * b2 - 26 * b3;
        const ry = -8 - 10 * b1 + 6 * b2 + 12 * b3;
        const rz = -22 + 10 * b1 + 9 * b2 + 3 * b3;
        const sc = 2.15 - 0.38 * b1 - 0.43 * b2 - 0.34 * b3;
        const inX = -3.5 * b1 - 3.5 * b2 + 7.0 * b3;
        const inY = 5 - 3 * b1 - 2 * b2;
        sites.style.setProperty("--sb-rx", rx.toFixed(2) + "deg");
        sites.style.setProperty("--sb-ry", ry.toFixed(2) + "deg");
        sites.style.setProperty("--sb-rz", rz.toFixed(2) + "deg");
        sites.style.setProperty("--sb-in-scale", sc.toFixed(3));
        sites.style.setProperty("--sb-in-x", inX.toFixed(2) + "vw");
        sites.style.setProperty("--sb-in-y", inY.toFixed(2) + "svh");
        sites.style.setProperty("--sb-stage-alpha", smooth(0.02, 0.20, stageIn).toFixed(3));
        if (sbBackdrop) sbBackdrop.style.setProperty("--sb-bg-alpha", smooth(0.02, 0.24, stageIn).toFixed(3));
        sites.style.setProperty("--sb-light-alpha", smooth(0.55, 0.92, stageIn).toFixed(3));
        const mT = smooth(0.66, 0.90, stageIn);
        sites.style.setProperty("--sb-marq-alpha", mT.toFixed(3));
        sites.style.setProperty("--sb-marq-y", (30 * (1 - mT)).toFixed(1) + "px");
        sites.style.setProperty("--sb-marq-rx", (34 * (1 - mT)).toFixed(1) + "deg");
        sites.style.setProperty("--sb-ui-alpha", smooth(0.84, 0.98, stageIn).toFixed(3));
        const calloutAlpha = smooth(0.08, 0.17, stageIn) * (1 - smooth(0.84, 0.92, stageIn));
        const calloutY = 14 * (1 - smooth(0.08, 0.17, stageIn)) - 96 * smooth(0.64, 0.78, stageIn);
        sites.style.setProperty("--sb-callout-alpha", calloutAlpha.toFixed(3));
        sites.style.setProperty("--sb-callout-y", calloutY.toFixed(1) + "px");
        sites.style.setProperty("--sb-demo-prog", clamp((stageIn - 0.06) / 0.84, 0, 1).toFixed(3));
      } else {
        introAlpha = 0;
        sites.style.setProperty("--sb-rx", "0deg");
        sites.style.setProperty("--sb-ry", "0deg");
        sites.style.setProperty("--sb-rz", "0deg");
        sites.style.setProperty("--sb-in-scale", "1");
        sites.style.setProperty("--sb-in-x", "0px");
        sites.style.setProperty("--sb-in-y", "0px");
        sites.style.setProperty("--sb-stage-alpha", "1");
        sites.style.setProperty("--sb-light-alpha", "1");
        sites.style.setProperty("--sb-marq-alpha", "1");
        sites.style.setProperty("--sb-marq-y", "0px");
        sites.style.setProperty("--sb-marq-rx", "0deg");
        sites.style.setProperty("--sb-ui-alpha", "1");
        sites.style.setProperty("--sb-callout-alpha", "0");
        sites.style.setProperty("--sb-demo-prog", "1");
        if (sbBackdrop) sbBackdrop.style.setProperty("--sb-bg-alpha", "1");
      }
      statement.style.setProperty("--reveal", introAlpha.toFixed(3));
      statement.style.setProperty("--intro-x", "0px");
      statement.style.setProperty("--rise", introY);
      statement.style.setProperty("--intro-scale", introScale);
      statement.style.setProperty("--intro-rot", "0deg");
      statement.dataset.interactive = String(introAlpha > 0.55 && stageIn < 0.06);
      if (introAlpha < 0.25 && (holdTarget > 0 || lockedFlip)) {
        lockedFlip = false;
        holdDown = false;
        setHoldTarget(0);
        holdCue?.setAttribute("aria-pressed", "false");
      }
      window.dispatchEvent(new CustomEvent("edition:stage-in", { detail: { progress: stageIn } }));
    }
    function syncSeam(force) {
      if (motionOff()) {
        clearSeamVars();
        return { visible: false, stageIn: 1, gasVis: 0 };
      }
      const head = headerHeight();
      const r = sec.getBoundingClientRect();
      const sr = sites.getBoundingClientRect();
      const pinH = h || pin.clientHeight || Math.max(1, vh() - head);
      const visible = r.bottom > 0 && r.top < vh();
      p = clamp((head - r.top) / Math.max(1, r.height - pinH));
      const overlapSpan = Math.max(1, (r.bottom - pinH) - sr.top);
      const sitesPast = head - sr.top;
      const stageIn = r.bottom <= head + 2 ? 1 : sr.top >= head ? 0 : clamp(sitesPast / overlapSpan, 0, 1);
      const enterIntro = smooth(0.19, 0.31, p);
      const gasVis = smooth(0.14, 0.29, p) * (1 - smooth(0.05, 0.45, stageIn));
      const key = `${p.toFixed(4)}|${stageIn.toFixed(4)}`;
      if (force || key !== lastEntryKey) {
        applySeam(stageIn, enterIntro);
        pin.style.setProperty("--gas-vis", gasVis.toFixed(3));
        const lettersOpacity = (1 - smooth(0.27, 0.37, p)).toFixed(3);
        out.style.opacity = lettersOpacity;
        if (!ink.ok) M.style.opacity = lettersOpacity;
        const labelFade = (1 - smooth(0.02, 0.11, p)).toFixed(3);
        for (const el of heroLabels) el.style.opacity = labelFade;
        lastProgress = p;
        lastEntryKey = key;
      }
      return { visible, stageIn, gasVis };
    }
    function update(t, scrollV) {
      const { visible, gasVis } = syncSeam(false);
      if (!visible || motionOff() || document.hidden || viewerOpen()) {
        video.pause();
        return;
      }
      if (gasVis > 0.01) paintGas(t);
      if (p >= 0.39 && sec.classList.contains("has-frame")) {
        video.pause();
        return gasVis > 0.01;
      }
      if (video.paused) video.play().catch(() => {});
      if (ink.ok) {
        ink.lens = Math.min(0.28, Math.abs(scrollV) / 7800);
        ink.turb = lerp(ink.turb, Math.min(0.36, Math.abs(scrollV) / 6200), 0.15);
        ink.smear = lerp(ink.smear, clamp(scrollV / 6000, -0.45, 0.45), 0.2);
      }
      draw(t);
    }
    document.fonts.load('400 100px "Bebas Neue"').then(layout);
    layout();
    new ResizeObserver(layout).observe(pin);
    addEventListener("resize", layout);
    syncSeam(true);
    return {
      update,
      showPosterCredit: () => labelShot(0),
      syncSeam,
      landingBox() {
        const rect = pin.getBoundingClientRect();
        return { x: rect.left + w * 0.5, y: rect.top + h * 0.42, height: Math.min(w, h) * 0.3 };
      },
      settledSitesY() {
        const head = headerHeight();
        const pinH = h || pin.clientHeight || Math.max(1, vh() - head);
        const docTop = sec.getBoundingClientRect().top + scrollY;
        return Math.max(0, Math.round(docTop + sec.offsetHeight - pinH - head + 4));
      },
      ink,
      video,
    };
  }
  const arrival = $(".beaker-arrival");
  let arriving = Boolean(arrival);
  function finishArrival() {
    arriving = false;
    arrival?.remove();
  }
  if (arrival) {
    // An ordinary link is already usable while the destination paints.
    setTimeout(finishArrival, 1100);
    addEventListener("pagehide", finishArrival, {once:true});
    addEventListener("wheel", finishArrival, {once:true, passive:true});
    addEventListener("touchstart", finishArrival, {once:true, passive:true});
  }
  function landAtTitle() {
    if (!arriving || !reel.classList.contains("has-frame")) return;
    arriving = false;
    const {x,y,height} = hero.landingBox();
    const mark = arrival.firstElementChild;
    const rect = mark.getBoundingClientRect();
    const dx = x - (rect.left + rect.width/2), dy = y - (rect.top + rect.height/2);
    const duration = 365;
    const pose = `translate(${dx}px,${dy}px) scale(${height/rect.height})`;
    mark.animate([{transform:"none"},{transform:pose}], {duration,fill:"both",easing:"cubic-bezier(.2,.7,.25,1)"});
    arrival.animate([{opacity:1},{opacity:1,offset:.46},{opacity:0}],{duration,fill:"both"}).finished.then(finishArrival,finishArrival);
  }
  // Clean navigation glide + active section underline (bespoke section-jump animations planned for Phase 2/3)
  const navBrand = $("#navBrand");
  const navBar = $(".mast nav");
  const navRail = $("#navRail");
  const navLinks = $$(".mast nav a[data-sec]");
  let activeNavSec = "hero";
  let glideRaf = 0;
  function cancelGlide() {
    if (glideRaf) { cancelAnimationFrame(glideRaf); glideRaf = 0; }
  }
  addEventListener("wheel", cancelGlide, { passive: true });
  addEventListener("touchstart", cancelGlide, { passive: true });
  function glideTo(targetY, duration = 540) {
    cancelGlide();
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const dest = clamp(Math.round(targetY), 0, maxScroll);
    if (motionOff() || Math.abs(dest - scrollY) < 4) {
      window.scrollTo({ top: dest, behavior: "auto" });
      hero?.syncSeam?.(true);
      syncNavState(true);
      return;
    }
    const startY = scrollY;
    const delta = dest - startY;
    const t0 = performance.now();
    function step(now) {
      const u = clamp((now - t0) / duration, 0, 1);
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      window.scrollTo(0, startY + delta * e);
      if (u < 1) glideRaf = requestAnimationFrame(step);
      else {
        glideRaf = 0;
        hero?.syncSeam?.(true);
        syncNavState(true);
      }
    }
    glideRaf = requestAnimationFrame(step);
  }
  function paintRail(secKey) {
    navLinks.forEach(a => a.classList.toggle("is-active", a.dataset.sec === secKey));
    if (!navRail || !navBar) return;
    const activeLink = navLinks.find(a => a.dataset.sec === secKey);
    if (!activeLink) {
      navRail.style.setProperty("--rail-o", "0");
      return;
    }
    const barW = Math.max(1, navBar.offsetWidth);
    navRail.style.setProperty("--rail-x", activeLink.offsetLeft.toFixed(1) + "px");
    navRail.style.setProperty("--rail-s", (activeLink.offsetWidth / barW).toFixed(4));
    navRail.style.setProperty("--rail-o", "1");
  }
  function detectActiveSection() {
    const head = headerHeight();
    const probe = head + innerHeight * 0.28;
    const contactEl = $("#contact");
    const filmsEl = $("#films");
    const toolsEl = $("#tools");
    if (contactEl && contactEl.getBoundingClientRect().top <= probe) return "contact";
    if (filmsEl && filmsEl.getBoundingClientRect().top <= probe) return "films";
    if (toolsEl && toolsEl.getBoundingClientRect().top <= probe) return "tools";
    if (sitesEl) {
      const sr = sitesEl.getBoundingClientRect();
      if (motionOff() ? sr.top <= probe : (sr.top <= head + 4 && currentStageIn >= 0.45)) return "sites";
    }
    return "hero";
  }
  function syncNavState(force = false) {
    const next = detectActiveSection();
    if (force || next !== activeNavSec) {
      activeNavSec = next;
      paintRail(next);
    }
  }
  function targetYForHash(hash) {
    const head = headerHeight();
    if (hash === "#sites") {
      if (!motionOff() && hero?.settledSitesY) return hero.settledSitesY();
      if (sitesEl) return sitesEl.getBoundingClientRect().top + scrollY - head;
    }
    const target = hash ? $(hash) : null;
    if (!target) return 0;
    return target.getBoundingClientRect().top + scrollY - head;
  }
  navBrand?.addEventListener("click", event => {
    event.preventDefault();
    if (!motionOff()) {
      navBrand.classList.remove("is-flashing");
      void navBrand.offsetWidth;
      navBrand.classList.add("is-flashing");
    }
    activeNavSec = "hero";
    paintRail("hero");
    glideTo(0, 560);
  });
  for (const link of $$(".mast nav a[href^='#'], .mast a.reach[href^='#'], .intro-next[href='#sites'], .film-project-link[href='#sites']")) {
    link.addEventListener("click", event => {
      const hash = link.getAttribute("href");
      if (!hash || !hash.startsWith("#")) return;
      event.preventDefault();
      const secKey = link.dataset.sec || hash.slice(1);
      activeNavSec = secKey;
      paintRail(secKey);
      glideTo(targetYForHash(hash), 560);
    });
  }
  addEventListener("scroll", () => syncNavState(false), { passive: true });
  addEventListener("resize", () => paintRail(activeNavSec));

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
    if (motionOff()) hero?.showPosterCredit();
  }
  function runHero(now) {
    heroFrame = 0;
    if (!heroVisible || document.hidden || motionOff() || viewerOpen())
      return stopHero();
    if (!hero) hero = createHero();
    const speed =
      ((scrollY - previousY) * 1000) / Math.max(16, now - previousTime);
    const active = hero.update(now, speed);
    if (arriving) landAtTitle();
    previousY = scrollY;
    previousTime = now;
    if (active !== false) heroFrame = requestAnimationFrame(runHero);
  }
  function syncHero() {
    hero?.syncSeam?.(false);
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
  requestAnimationFrame(() => {
    if (!hero && !motionOff()) hero = createHero();
    hero?.syncSeam?.(true);
    syncNavState(true);
  });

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
    filmVideo.poster = film.indexStill || film.img;
    filmVideo.src = film.vid;
    if (pointer.matches) {
      follower.append(filmVideo);
      follower.hidden = false;
      measureTip();
    } else row.querySelector(".film-frame").append(filmVideo);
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
