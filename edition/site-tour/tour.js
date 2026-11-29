// Each exhibit gives the visitor one of the project's own interactions.
(() => {
  const find = selector => document.querySelector(selector);
  const off = () => window.editionMotionOff();
  const sound = find("#sound");
  const section = find("#sites");
  section.addEventListener("focusin", event => {
    if (!off() && section.classList.contains("approaching") && event.target.closest(".case-sweetbabe,.projects-head")) section.scrollIntoView();
  });
  const picker = find("#site-index");
  function openIndex() {
    if (location.hash === "#site-index") picker.open = true;
  }
  find(".index-shortcut").addEventListener("click", () => {picker.open = true});
  addEventListener("hashchange",openIndex);
  openIndex();
  const sbCase = find(".case-sweetbabe");
  const sbTurntable = find(".sb-turntable");
  const sbStatus = find(".sb-status");
  const deck = find(".record");
  const play = find(".listen");
  const excerpt = new Audio();
  excerpt.preload = "none";
  excerpt.src = "/edition/site-tour/beautiful-girl-excerpt.mp3";
  const scratches = ["back","fwd"].map(name => {
    const sample = new Audio();
    sample.preload = "none";
    sample.src = "/edition/site-tour/scratch-" + name + ".mp3";
    return sample;
  });
  let angle = 0, exitSpin = 0, vel = 0.042, lastSound = -Infinity, drag = null, dragged = false, lastDragT = 0, sbInView = true, spinRaf = 0, lastSpinT = 0;
  const BASE_RPM = 0.042; // smooth 33⅓ RPM ambient spin so the record is visibly alive on arrival
  function applyTurn() {
    deck.style.setProperty("--turn", ((angle + exitSpin) % 360).toFixed(2) + "deg");
  }
  function turn(degrees) {
    angle = (angle + degrees) % 360;
    applyTurn();
    if (sound.getAttribute("aria-pressed") !== "true" || performance.now()-lastSound < 85) return;
    const sample = scratches[Number(degrees > 0)];
    sample.currentTime = 0;
    sample.play().catch(() => {});
    lastSound = performance.now();
  }
  function spinTick(now) {
    spinRaf = 0;
    if (!sbInView || off() || document.hidden) return;
    const dt = lastSpinT ? Math.min(50, now - lastSpinT) : 16.7;
    lastSpinT = now;
    if (drag === null) {
      const targetVel = excerpt.paused ? BASE_RPM : 0.062;
      vel += (targetVel - vel) * Math.min(1, dt * 0.0045);
      angle = (angle + vel * dt) % 360;
      applyTurn();
    }
    spinRaf = requestAnimationFrame(spinTick);
  }
  function syncTurntableState() {
    const engaged = !excerpt.paused || drag !== null;
    sbCase?.classList.toggle("is-engaged", engaged);
    if (sbStatus) {
      sbStatus.textContent = !excerpt.paused
        ? "Now playing"
        : drag !== null
          ? "Scratching live"
          : "Spinning live · drag to scratch";
    }
    if (sbInView && !off() && !document.hidden) {
      if (!spinRaf) {
        lastSpinT = performance.now();
        spinRaf = requestAnimationFrame(spinTick);
      }
    } else if (spinRaf) {
      cancelAnimationFrame(spinRaf);
      spinRaf = 0;
    }
  }
  function needle(e) {
    const b = deck.getBoundingClientRect();
    return Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2)*180/Math.PI;
  }
  deck.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = needle(e);
    dragged = false;
    lastDragT = performance.now();
    deck.setPointerCapture(e.pointerId);
    syncTurntableState();
  });
  deck.addEventListener("pointermove", e => {
    if (drag === null || !deck.hasPointerCapture(e.pointerId)) return;
    const now = performance.now();
    const next = needle(e), delta = (next-drag+540)%360-180;
    if (Math.abs(delta) < 0.6) return;
    const dt = Math.max(8, now - lastDragT);
    vel = Math.max(-1.4, Math.min(1.4, delta / dt));
    lastDragT = now;
    drag = next; dragged = true; turn(delta);
  });
  deck.addEventListener("lostpointercapture", () => {drag = null; syncTurntableState();});
  deck.addEventListener("click", () => {if (!dragged) { vel = 0.55; turn(24); } dragged=false});
  deck.addEventListener("keydown", e => {
    if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
    e.preventDefault(); vel = e.key === "ArrowLeft" ? -0.45 : 0.45; turn(e.key === "ArrowLeft" ? -18 : 18);
  });
  find(".sb-arm-hit")?.addEventListener("click", () => play.click());
  function showPlayback() {
    play.setAttribute("aria-pressed", String(!excerpt.paused));
    play.setAttribute("aria-label", excerpt.paused ? "Play Beautiful Girl live excerpt" : "Pause Beautiful Girl live excerpt");
    syncTurntableState();
  }
  play.addEventListener("click", () => {
    if (!excerpt.paused) return excerpt.pause();
    if (sound.getAttribute("aria-pressed") !== "true") sound.click();
    excerpt.play().catch(() => {if (sbStatus) sbStatus.textContent = "Tap again to play excerpt"});
  });
  excerpt.addEventListener("play",showPlayback);
  excerpt.addEventListener("pause",showPlayback);
  excerpt.addEventListener("ended",showPlayback);
  function silence() {excerpt.pause(); scratches.forEach(sample => sample.pause()); syncTurntableState();}
  new MutationObserver(() => {
    if (sound.getAttribute("aria-pressed") !== "true") silence();
  }).observe(sound,{attributes:true,attributeFilter:["aria-pressed"]});
  new IntersectionObserver(([e]) => {
    sbInView = e.isIntersecting;
    if (!sbInView) silence();
    else syncTurntableState();
  }).observe(deck);
  document.addEventListener("visibilitychange", () => {if (document.hidden) silence(); else syncTurntableState();});
  syncTurntableState();

  // Sweet Babe bespoke bar-sign venue popover (direct showcase of sweetbabemusic.com detail)
  const venueInfo = {
    straycat: {
      note: "Built custom glowing neon script and a vector martini icon matching Stray Cat Lounge’s actual bar sign—one of Kyle’s signature live rooms.",
      addr: "22148 Harper Ave · St. Clair Shores, MI"
    },
    dodge: {
      note: "Hand-tuned neon border and flicker typography echoing the iconic New Dodge Lounge window sign in Hamtramck.",
      addr: "8850 Joseph Campau Ave · Hamtramck, MI"
    },
    olddetroit: {
      note: "Paired blackletter Fraktur and condensed Oswald inside a double-bordered bar plaque, matching Old Detroit Bar & Grille’s real signage.",
      addr: "6870 N Rochester Rd · Rochester Hills, MI"
    },
    oasis: {
      note: "Custom animated steaming coffee mug SVG paired with Dessert Oasis Coffee Roasters’ stacked emblem for Kyle’s acoustic nights.",
      addr: "336 S Main St · Rochester, MI"
    },
    eagles: {
      note: "Gold-rimmed navy crest using Rye display type—every room in Sweet Babe’s banner gets its own sign instead of generic plain text.",
      addr: "650 Woodward Ave · Rochester, MI"
    }
  };
  const venuePop = find("#sbVenuePop");
  const venueSignBox = venuePop?.querySelector(".sb-venue-sign");
  const venueNote = venuePop?.querySelector(".sb-venue-note");
  const venueAddr = venuePop?.querySelector(".sb-venue-addr");
  let lastVenueTrigger = null;
  function closeVenuePop() {
    if (!venuePop || venuePop.hidden) return;
    venuePop.hidden = true;
    lastVenueTrigger?.focus({ preventScroll: true });
    lastVenueTrigger = null;
  }
  document.querySelectorAll(".sb-v[data-venue]").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.venue;
      const info = venueInfo[key];
      if (!info || !venuePop) return;
      lastVenueTrigger = btn;
      venueSignBox.className = "sb-venue-sign " + [...btn.classList].find(c => c.startsWith("v-"));
      venueSignBox.innerHTML = btn.innerHTML;
      venueNote.textContent = info.note;
      venueAddr.textContent = info.addr;
      venuePop.hidden = false;
      venuePop.querySelector(".sb-venue-close")?.focus({ preventScroll: true });
    });
  });
  venuePop?.querySelector(".sb-venue-close")?.addEventListener("click", closeVenuePop);
  venuePop?.addEventListener("click", e => { if (e.target === venuePop) closeVenuePop(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closeVenuePop(); });

  const wipe = find(".wipe-control");
  wipe.addEventListener("input", () => wipe.parentElement.style.setProperty("--divide",wipe.value+"%"));

  // Sideways Studio live full-frame "It starts on paper" + Option A/B transition switcher
  const swCase = find(".case-sideways");
  const swPaperStage = find(".sw-paper-stage");
  const swBoardFrame = find(".sw-board-frame");
  const swImgFinal = find(".sw-img-final");
  const swWipeInput = find(".sw-wipe-input");
  const swGhost = find(".sw-ghost");
  const swReelCaption = find(".sw-reel-caption");
  const swModeButtons = [...document.querySelectorAll("[data-sw-opt]")];
  const swPieceButtons = [...document.querySelectorAll("[data-sw-piece]")];
  const swPieces = {
    detroit: { src: "/edition/site-tour/detroit-street-final.webp", caption: "It starts on paper · Drag the pencil across" },
    jokes: { src: "/edition/site-tour/jokesonwho.webp", caption: "Game spot · Joke’s On Who" },
    ghost: { src: "/edition/site-tour/ghostdrive.webp", caption: "Character short · Ghost Drive" }
  };
  let swMode = new URLSearchParams(location.search).get("sideways") === "b" ? "b" : "a";
  let swUserDraggedWipe = false;
  let swUserWipePct = 36;
  function setSwMode(next) {
    swMode = next === "b" ? "b" : "a";
    swCase?.setAttribute("data-sw-mode", swMode);
    swModeButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.swOpt === swMode)));
    progress[2] = undefined;
    scheduleJourney();
  }
  swModeButtons.forEach(btn => btn.addEventListener("click", () => setSwMode(btn.dataset.swOpt)));
  if (swMode === "b") setSwMode("b");

  function setSwPiece(key) {
    const piece = swPieces[key];
    if (!piece || !swPaperStage || !swImgFinal) return;
    swPaperStage.dataset.swPieceActive = key;
    swImgFinal.src = piece.src;
    if (swReelCaption) swReelCaption.textContent = piece.caption;
    swPieceButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.swPiece === key)));
    if (key === "detroit" && swBoardFrame) {
      swImgFinal.style.clipPath = "";
      swBoardFrame.style.setProperty("--sw-wipe", swUserWipePct + "%");
      if (swWipeInput) swWipeInput.value = String(Math.round(swUserWipePct));
    }
  }
  swPieceButtons.forEach(btn => btn.addEventListener("click", () => setSwPiece(btn.dataset.swPiece)));

  swWipeInput?.addEventListener("input", () => {
    swUserDraggedWipe = true;
    swUserWipePct = Number(swWipeInput.value);
    swBoardFrame?.style.setProperty("--sw-wipe", swUserWipePct + "%");
    if (swImgFinal) swImgFinal.style.clipPath = "";
  });

  swGhost?.addEventListener("click", () => {
    const activeGhost = swPaperStage?.dataset.swPieceActive === "ghost";
    swGhost.setAttribute("aria-expanded", String(!activeGhost));
    setSwPiece(activeGhost ? "detroit" : "ghost");
  });
  const stations = [...document.querySelectorAll("[data-station]")];
  stations.forEach(button => button.addEventListener("click", () => {
    stations.forEach(b => b.setAttribute("aria-pressed",String(b===button)));
    find(".room-frame").dataset.view = button.dataset.station;
    find(".station-info").textContent = button.dataset.station === "kit"
      ? "Recording · Track it in the workshop" : "Mixing & mastering · Bring your tracks to the desk";
  }));

  // The full two-shot walkthroughs are available by choice. One decoder
  // serves all four projects and is released as soon as the viewer closes.
  const shots = {
    sweetbabe:[["Scratch the record","Kyle’s own song supplies the scratches."],["Hear the room","Choose a take from the Stray Cat Lounge."]],
    ballcap:[["Inside Scattered","The site opens in the tunnel from the film."],["Between takes","Every film has its own production photos."]],
    sideways:[["The moving wordmark","A pencil and a play button share the studio lettering."],["Pick a kind of work","Games pulls the game spots out of the full archive."]],
    splitbone:[["Walk into the garage","Look around to enter the tracking floor."],["From the room to a rate","The desks and drums lead to their services and prices."]]
  };
  const dialog = find("#feature-viewer"), clip = dialog.querySelector("video");
  const choices = [...dialog.querySelectorAll("[data-shot]")];
  let project, trigger;
  function shot(i) {
    const stem = "/edition/site-tour/"+project+"-"+(i+1);
    clip.poster = stem+".webp";
    clip.src = stem+".mp4";
    choices.forEach((button,j) => {
      button.textContent = shots[project][j][0];
      button.setAttribute("aria-pressed",String(i===j));
    });
    find(".demo-note").textContent = shots[project][i][1];
    if (!off()) clip.play().catch(() => {});
  }
  document.querySelectorAll("[data-demo]").forEach(button => button.onclick = () => {
    trigger = button; project = button.dataset.demo;
    find("#feature-name").textContent = button.closest("article").querySelector("h3").firstChild.textContent;
    silence(); dialog.showModal(); shot(0);
    window.dispatchEvent(new Event("edition:media"));
  });
  choices.forEach((button,i) => button.onclick = () => shot(i));
  find("#close-demo").onclick = () => dialog.close();
  dialog.addEventListener("close",() => {
    if (dialog.open) return;
    clip.pause();clip.removeAttribute("src");clip.load();
    trigger?.focus({preventScroll:true});window.dispatchEvent(new Event("edition:media"));
  });
  addEventListener("edition:media",() => {
    if (off()) {turnPage?.cancel(); if (dialog.open) clip.pause()}
    if (find("#viewer").open) silence();
  });

  // The articles stay in document order. During each overlap, the next
  // panel occupies the same screen as the outgoing project's control.
  const run = find(".work-run");
  const chapters = [...run.querySelectorAll(".site-case")];
  const surfaces = chapters.map(chapter => chapter.querySelector(".work-panel"));
  const mast = find(".mast");
  const modes = { beaker: "Unified", fly: "Fly-through", side: "Side door" };
  const requested = new URLSearchParams(location.search).get("motion");
  // Drop the low-res 3D studio room: Ballcap's own diagonal parchment slash replaces it.
  const studio = false;
  let crossing, studioUnavailable = true;
  const comparing = Object.hasOwn(modes,requested);
  let preview = comparing && requested !== "beaker" ? requested : null;
  const slashBar = document.createElement("div");
  slashBar.className = "ballcap-slash-bar";
  slashBar.setAttribute("aria-hidden", "true");
  surfaces[1].append(slashBar);
  const glassMask = find("#glass-aperture use");
  const rim = find(".glass-rim");
  let artworkBox;
  let cameraY, lastPaint = 0;
  const progress = new Array(chapters.length);
  const previousLeave = new Array(chapters.length);
  let lastSeam, lastDetroitRaw = 0, detroitSettleTimer = 0, pointerHeld = false;
  let frame = 0, active = false, height = 0;

  const unit = x => Math.max(0, Math.min(1,x));
  const blend = (a,b,t) => a+(b-a)*t;
  const px = n => n.toFixed(2)+"px";
  function easeRange(a,b,t) {
    const k=unit((t-a)/(b-a));
    return k*k*(3-2*k);
  }
  // One wheel impulse on the reference moved the project edge about 400px
  // per 740px of input. The camera catches up without changing native scroll.
  const previewSpan = () => height * 1.85;
  function paintPreview(distances, now) {
    const y = scrollY;
    const elapsed = now - lastPaint;
    const dt = elapsed > 100 ? 1000/60 : Math.min(50,elapsed);
    if (cameraY === undefined || Math.abs(y-cameraY) > innerHeight*2) cameraY = y;
    // A longer final settle keeps the last few pixels from snapping into place.
    const settle = 1-unit(Math.abs(y-cameraY)/(height*.18));
    const decay = Math.exp(-dt / (220 + 35*settle));
    cameraY = y + (cameraY - y)*decay;
    if (Math.abs(cameraY-y)<.2) cameraY = y;
    lastPaint = now;
    const span = previewSpan();
    const arrival = distances.map((d,i) => i ? unit(1 - (d + y - cameraY)/span) : 1);
    const width = run.clientWidth;
    surfaces.forEach((panel,i) => {
      const t = arrival[i], leave = arrival[i+1] || 0;
      if (progress[i] === t && previousLeave[i] === leave) return;
      progress[i] = t;
      previousLeave[i] = leave;
      const incoming = 1-t;
      const bank = Math.max(0,1-t/.53);
      panel.style.transformOrigin = preview === "fly" ? "50% 0" : "100% 50%";
      if (preview === "fly") {
        const angle = -27.6 * bank * bank;
        panel.style.transform = `translate3d(0,${px(height*(incoming-.43*leave))},0) rotate(${angle-4*leave}deg) scale(${1-.13*incoming-.12*leave})`;
      } else {
        const angle = (i%2 ? -1 : 1) * 38 * incoming;
        panel.style.transform = `perspective(950px) translate3d(${px(width*.85*incoming)},${px(height*.24*incoming)},${px(-height*.42*incoming)}) rotateY(${angle}deg) scale(${1-.13*leave})`;
      }
      panel.style.clipPath = t === 0 || leave === 1 ? "inset(100% 0 0)" : "none";
      panel.style.setProperty("--arrived",easeRange(.48,.89,t).toFixed(3));
      panel.style.setProperty("--leaving",(1-easeRange(.09,.56,leave)).toFixed(3));
    });
    if (arrival[1]>.6 && !excerpt.paused) silence();
    if (cameraY !== y) scheduleJourney();
  }
  function installComparison() {
    const menus = [];
    for (const host of [find(".projects-head"), ...chapters.map(c=>c.querySelector(".case-copy small"))]) {
      const select=document.createElement("select");
      select.className="motion-compare";
      select.setAttribute("aria-label","Compare project transitions");
      for (const [id,name] of Object.entries(modes)) select.add(new Option(name,id));
      select.value=preview || "beaker";
      select.addEventListener("change",()=>{
        const oldStep = parseFloat(run.style.getPropertyValue("--step"));
        const start = run.getBoundingClientRect().top + scrollY - mast.offsetHeight;
        const chapterPosition = (scrollY-start)/oldStep;
        const selected = select.value;
        preview = selected === "beaker" ? null : selected;
        const url=new URL(location.href);
        url.searchParams.set("motion",selected);
        history.replaceState(history.state,"",url);
        menus.forEach(m=>m.value=selected);
        sizeJourney();
        if (active && chapterPosition > 0 && chapterPosition < chapters.length-1) {
          scrollTo({top:start+chapterPosition*parseFloat(run.style.getPropertyValue("--step")), behavior:"instant"});
        }
      });
      host.append(select);
      menus.push(select);
    }
  }
  // Ballcap's own warm-parchment diagonal slash slices across Sweet Babe while
  // Sweet Babe's turntable accelerates its spin and pushes past the camera left.
  function paintDiagonalSlash(t, width) {
    const tilt = Math.min(130, width * 0.24);
    const sweep = easeRange(0.06, 0.96, t);
    const edgeTop = blend(width + tilt + 36, -36, sweep);
    const edgeBot = edgeTop - tilt;
    const barW = Math.max(18, width * 0.085) * Math.sin(Math.PI * sweep);
    if (sbTurntable) {
      const drift = easeRange(0, 0.88, t);
      exitSpin = 140 * drift;
      applyTurn();
      sbTurntable.style.setProperty("--sb-exit-x", px(-width * 0.46 * drift));
      sbTurntable.style.setProperty("--sb-exit-y", px(-height * 0.06 * drift));
      sbTurntable.style.setProperty("--exit-scale", (1 + 0.42 * drift).toFixed(3));
    }
    if (barW > 1 && sweep > 0 && sweep < 1) {
      slashBar.style.clipPath = `polygon(${px(edgeTop)} -2px, ${px(edgeTop + barW)} -2px, ${px(edgeBot + barW)} ${px(height + 2)}, ${px(edgeBot)} ${px(height + 2)})`;
    } else {
      slashBar.style.clipPath = "inset(100% 0 0)";
    }
    if (sweep <= 0) return "inset(100% 0 0)";
    if (sweep >= 1) return "none";
    return `polygon(${px(edgeTop)} -2px, ${px(width + 2)} -2px, ${px(width + 2)} ${px(height + 2)}, ${px(edgeBot)} ${px(height + 2)})`;
  }
  // The two image edges break apart at the visitor's last slider position.
  function splitSeam(t,seam,width) {
    const points = [];
    const amplitude = Math.min(width*.046, width*t*.36)*Math.sin(Math.PI*t);
    for (const side of [0,1]) {
      const x = blend(seam,side*width,t);
      for (let j=0;j<=16;j++) {
        const y = side ? 1-j/16 : j/16;
        const wave = Math.sin((y*1.25-t*.85+side*.22)*2*Math.PI);
        points.push(px(x+amplitude*wave)+" "+px(y*height));
      }
    }
    return "polygon("+points.join(",")+")";
  }
  // Organic rising ink/paper wash from bottom (foreground street) up over the Opera House.
  function washMask(t, width, height) {
    const baseY = blend(height + 26, -26, t);
    const amp = Math.min(28, height * 0.045) * Math.sin(Math.PI * t);
    const pts = [`-2px ${px(height + 2)}`];
    const steps = 16;
    for (let j = 0; j <= steps; j++) {
      const u = j / steps;
      const x = u * (width + 4) - 2;
      const ripple = Math.sin((u * 1.65 + t * 1.4) * Math.PI * 2) * 0.65
        + Math.cos((u * 3.1 - t * 1.1) * Math.PI * 2) * 0.35;
      pts.push(px(x) + " " + px(baseY + amp * ripple));
    }
    pts.push(`${px(width + 2)} ${px(height + 2)}`);
    return "polygon(" + pts.join(",") + ")";
  }
  function measureArtwork() {
    const frameEl = swBoardFrame || surfaces[2];
    const box = frameEl.getBoundingClientRect();
    const panel = surfaces[2].getBoundingClientRect();
    return {
      x: box.left + box.width / 2 - panel.left,
      y: box.top + box.height / 2 - panel.top,
      w: box.width, h: box.height, cos: 1, sin: 0
    };
  }
  // A slit across the printed cel opens to its four corners, then the room
  // carries those corners to the edges of the viewport.
  function unfoldRoom(t,width) {
    const b = artworkBox;
    const unfold = easeRange(0,.42,t), expand = easeRange(.32,1,t);
    const points = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy]) => {
      const x = sx*b.w/2, y = sy*b.h/2*unfold;
      return px(blend(b.x+x*b.cos-y*b.sin,sx>0?width+2:-2,expand))+" "+
        px(blend(b.y+x*b.sin+y*b.cos,sy>0?height+2:-2,expand));
    });
    return "polygon("+points.join(",")+")";
  }
  function cancelDetroitSettle() {
    if (detroitSettleTimer) {
      clearTimeout(detroitSettleTimer);
      detroitSettleTimer = 0;
    }
  }
  function scheduleDetroitSettle(raw, detroitOverlap) {
    cancelDetroitSettle();
    if (pointerHeld || raw <= 0.46 || raw >= 0.88) return;
    detroitSettleTimer = setTimeout(() => {
      detroitSettleTimer = 0;
      if (!active || pointerHeld || preview) return;
      const dNow = chapters[2].getBoundingClientRect().top - mast.offsetHeight;
      const rawNow = unit(1 - dNow / detroitOverlap);
      if (rawNow <= 0.46 || rawNow >= 0.88) return;
      const targetRaw = rawNow < 0.67 ? 0.41 : 1.0;
      const delta = (targetRaw - rawNow) * detroitOverlap;
      if (Math.abs(delta) > 6) {
        window.scrollTo({ top: scrollY + delta, behavior: "smooth" });
      }
    }, 280);
  }
  function paintJourney() {
    frame = 0;
    if (!active) return;
    const top = mast.offsetHeight;
    const distances = chapters.map(el => el.getBoundingClientRect().top-top);
    if (preview) {
      paintPreview(distances, performance.now());
      return;
    }
    const width = run.clientWidth;
    const span = height*.86;
    const detroitOverlap = height*1.6;
    const center = {x:deck.offsetLeft,y:deck.offsetTop};
    const seam = width * Number(wipe.value) / 100;
    for (let i=1; i<chapters.length; i++) {
      const d = distances[i];
      const travel = studio && i===1 ? height*1.8 : i===2 ? detroitOverlap : span;
      const raw = unit(1-d/travel);
      const t = raw*raw*(3-2*raw);
      if (raw === progress[i] && (i !== 2 || lastSeam === seam)) continue;
      progress[i] = raw;
      let mask = d>0 ? "inset(100% 0 0)" : "none";
      const studioCut = studio && i === 1;
      const detroitCut = i === 2 && swBoardFrame && swImgFinal;
      if (studioCut) {
        if (!studioUnavailable) crossing?.paint(raw);
        surfaces[0].toggleAttribute("data-past-record", raw > .30);
        const landed = easeRange(.84, .995, raw);
        surfaces[1].style.opacity = landed;
        surfaces[1].style.pointerEvents = raw < .98 ? "none" : "";
        mask = landed > 0 ? "none" : "inset(100% 0 0)";
        if (studioUnavailable) {
          surfaces[1].style.opacity = 1;
          mask = "inset(0 0 0 " + (100*(1-easeRange(.12,.92,raw))) + "%)";
        }
        if (raw > .34 && !excerpt.paused) silence();
      } else if (i===1) {
        mask = paintDiagonalSlash(t, width);
        if (t>.42 && !excerpt.paused) silence();
        if (t>.12) closeVenuePop();
      }
      if (detroitCut) {
        lastSeam = seam;
        lastDetroitRaw = raw;
        const panel = surfaces[2];
        const isDetroit = swPaperStage?.dataset.swPieceActive === "detroit";
        const waveT = easeRange(0, .28, raw);
        const effectiveSeam = seam < 12 ? width * 0.5 : seam;
        mask = waveT <= 0 ? "inset(100% 0 0)" : waveT < 1 ? splitSeam(waveT, effectiveSeam, width) : "none";

        if (swMode === "a") {
          // Option A — Full-Frame Pencil Wipe ("It starts on paper" live, zero card-shrink!)
          const tilt = blend(16, 0, easeRange(.06, .38, raw));
          const zoomIn = blend(1.12, 1.0, easeRange(.16, .88, raw));
          const periodVis = easeRange(.18, .34, raw) * (1 - easeRange(.72, .86, raw));
          const siteTitleVis = easeRange(.78, .92, raw);
          const wipeProgress = easeRange(.32, .86, raw);
          // Wipe sweeps right->left across Detroit (100% = full pencil, 28% = mostly color with pencil edge ready to drag!)
          const autoWipePct = blend(100, 26, wipeProgress);
          const finalWipePct = raw >= 0.96 && swUserDraggedWipe ? swUserWipePct : autoWipePct;
          if (raw < 0.92) swUserDraggedWipe = false;
          if (isDetroit) {
            swImgFinal.style.clipPath = "";
            swBoardFrame.style.setProperty("--sw-wipe", finalWipePct.toFixed(1) + "%");
            if (swWipeInput && !swUserDraggedWipe) swWipeInput.value = String(Math.round(finalWipePct));
          }
          panel.style.setProperty("--wm-vis", "0");
          panel.style.setProperty("--wm-scale", "1");
          panel.style.setProperty("--sw-board-vis", "1");
          panel.style.setProperty("--sw-zoom", zoomIn.toFixed(4));
          panel.style.setProperty("--sw-pencil-vis", easeRange(.24, .38, raw).toFixed(3));
          panel.style.setProperty("--detroit-tilt", px(tilt));
          panel.style.setProperty("--period-vis", periodVis.toFixed(3));
          panel.style.setProperty("--site-title-vis", siteTitleVis.toFixed(3));
          panel.style.setProperty("--arrived", easeRange(.76, .94, raw).toFixed(3));
        } else {
          // Option B — sidew▶ys Wordmark Punch-In -> Full-Frame Organic Ink-to-Color Wash!
          const wmZoom = easeRange(.24, .56, raw);
          const wmScale = 1 + 13 * wmZoom * wmZoom;
          const wmVis = easeRange(.04, .18, raw) * (1 - easeRange(.44, .58, raw));
          const boardVis = easeRange(.44, .56, raw);
          const zoomIn = blend(1.18, 1.0, easeRange(.46, .94, raw));
          const periodVis = easeRange(.46, .58, raw) * (1 - easeRange(.80, .92, raw));
          const siteTitleVis = easeRange(.84, .95, raw);
          const washT = easeRange(.54, .88, raw);
          if (isDetroit) {
            if (raw < 0.94) {
              swUserDraggedWipe = false;
              const bw = swBoardFrame.clientWidth || width;
              const bh = swBoardFrame.clientHeight || height * 0.55;
              swImgFinal.style.clipPath = washT <= 0 ? "inset(100% 0 0)" : washT >= 1 ? "none" : washMask(washT, bw, bh);
              swBoardFrame.style.setProperty("--sw-wipe", "26%");
            } else if (swUserDraggedWipe) {
              swImgFinal.style.clipPath = "";
              swBoardFrame.style.setProperty("--sw-wipe", swUserWipePct + "%");
            } else {
              swImgFinal.style.clipPath = "none";
              swBoardFrame.style.setProperty("--sw-wipe", "0%");
            }
          }
          panel.style.setProperty("--wm-vis", wmVis.toFixed(3));
          panel.style.setProperty("--wm-scale", wmScale.toFixed(3));
          panel.style.setProperty("--sw-board-vis", boardVis.toFixed(3));
          panel.style.setProperty("--sw-zoom", zoomIn.toFixed(4));
          panel.style.setProperty("--sw-pencil-vis", easeRange(.90, .98, raw).toFixed(3));
          panel.style.setProperty("--detroit-tilt", px(blend(14, 0, easeRange(.46, .76, raw))));
          panel.style.setProperty("--period-vis", periodVis.toFixed(3));
          panel.style.setProperty("--site-title-vis", siteTitleVis.toFixed(3));
          panel.style.setProperty("--arrived", easeRange(.86, .97, raw).toFixed(3));
        }
        surfaces[1].style.setProperty("--leaving", (1 - easeRange(.02, .20, raw)).toFixed(3));
        panel.style.clipPath = mask;
        scheduleDetroitSettle(raw, detroitOverlap);
        continue;
      } else if (i===2) {
        lastSeam = seam;
        if (t>0 && t<1) mask = splitSeam(t,seam,width);
      }
      if (i===3) {
        const closed = t >= .985 || d <= 2;
        if (closed) mask = "none";
        else if (t>0 && t<1) mask = unfoldRoom(t,width);
        surfaces[i].style.setProperty("--room-entry",1+.085*(1-t));
        // Prevent Sideways' cream backdrop or rotated echo card from bleeding a 1px sliver on Splitbone's right edge.
        surfaces[2].style.visibility = closed ? "hidden" : "";
      }
      const panel=surfaces[i];
      panel.style.setProperty("--arrived",(studioCut ? easeRange(.91,1,raw) : easeRange(.72,.98,t)).toFixed(3));
      surfaces[i-1].style.setProperty("--leaving", (studioCut ? 1 : 1-easeRange(.02,.28,t)).toFixed(3));
      panel.style.clipPath=mask;

    }
  }
  function scheduleJourney() {
    if (active && !frame) frame=requestAnimationFrame(paintJourney);
  }
  function sizeJourney() {
    cancelDetroitSettle();
    height=surfaces[0].offsetHeight;
    // A short screen needs ordinary scroll travel to reach every control.
    active=!off() && height<=innerHeight-mast.offsetHeight+2;
    run.style.setProperty("--panel-height",px(height));
    run.style.setProperty("--step",px(height*(preview ? 2.06 : 1.32)));
    run.style.setProperty("--overlap",px(preview ? previewSpan() : height*.86));
    chapters.forEach(c => {
      c.style.removeProperty("--step");
      c.style.removeProperty("--overlap");
    });
    if (studio && !preview) {
      chapters[0].style.setProperty("--step",px(height*2.56));
      chapters[1].style.setProperty("--overlap",px(height*1.8));
    }
    if (!preview && swBoardFrame) {
      chapters[1].style.setProperty("--step",px(height*2.24));
      chapters[2].style.setProperty("--overlap",px(height*1.6));
    }
    crossing?.size(active && !studioUnavailable);
    progress.fill(undefined);
    cameraY = undefined;
    run.classList.toggle("with-camera",active);
    surfaces.forEach(panel=>{
      for (const property of ["opacity","visibility","pointer-events","clip-path","transform","transform-origin","--arrived","--leaving","--room-entry","--detroit-tilt","--period-vis","--site-title-vis","--wm-vis","--wm-scale","--sw-board-vis","--sw-zoom","--sw-pencil-vis"])
        panel.style.removeProperty(property);
    });
    if (swImgFinal) swImgFinal.style.removeProperty("clip-path");
    if (sbTurntable) {
      exitSpin = 0;
      applyTurn();
      sbTurntable.style.removeProperty("--sb-exit-x");
      sbTurntable.style.removeProperty("--sb-exit-y");
      sbTurntable.style.removeProperty("--exit-scale");
    }
    slashBar.style.clipPath = "inset(100% 0 0)";
    rim.style.opacity = 0;
    if (active) {
      artworkBox = measureArtwork();
      paintJourney();
    }
  }
  for (const ev of ["touchstart","pointerdown"]) {
    addEventListener(ev, () => { pointerHeld = true; cancelDetroitSettle(); }, {passive:true});
  }
  for (const ev of ["touchend","touchcancel","pointerup","pointercancel"]) {
    addEventListener(ev, () => {
      pointerHeld = false;
      if (active && !preview && swBoardFrame) scheduleDetroitSettle(lastDetroitRaw, height * 1.6);
    }, {passive:true});
  }
  for (const ev of ["wheel","keydown"]) {
    addEventListener(ev, cancelDetroitSettle, {passive:true});
  }
  run.addEventListener("focusin",event=>{
    if (!active || !event.target.matches(":focus-visible")) return;
    const chapter=event.target.closest(".site-case");
    const d=chapter.getBoundingClientRect().top-mast.offsetHeight;
    if (Math.abs(d)>height*.32) window.scrollBy({top:d,behavior:"instant"});
  });
  addEventListener("scroll",scheduleJourney,{passive:true});
  wipe.addEventListener("input",scheduleJourney);
  addEventListener("resize",sizeJourney);
  addEventListener("edition:media",sizeJourney);
  new ResizeObserver(sizeJourney).observe(surfaces[0]);
  if (studio) {
    run.classList.add("studio-route");
    const tunnelPoster = find(".film-wipe > img");
    const originalPoster = tunnelPoster.getAttribute("src");
    function useStillCut() {
      studioUnavailable = true;
      tunnelPoster.src = originalPoster;
      sizeJourney();
    }
    import("./studio.js").then(({studioCrossing}) => {
      crossing = studioCrossing(surfaces[0], useStillCut);
      sizeJourney();
    }).catch(useStillCut);
  }
  if (comparing) installComparison();
  sizeJourney();
})();
