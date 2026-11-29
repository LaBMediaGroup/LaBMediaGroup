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
  const sbDeck = find(".sb-deck");
  const sbArm = find(".sb-arm");
  const sbStatus = find(".sb-status");
  const sbTime = find(".sb-time");
  const deck = find(".record");
  const play = find(".listen");
  const excerpt = new Audio();
  excerpt.preload = "none";
  excerpt.src = "/edition/site-tour/beautiful-girl-live.mp3";
  const needleDrop = new Audio();
  needleDrop.preload = "none";
  needleDrop.src = "/edition/site-tour/needle-drop.mp3";
  const scratches = ["back","fwd"].map(name => {
    const sample = new Audio();
    sample.preload = "none";
    sample.src = "/edition/site-tour/scratch-" + name + ".mp3";
    return sample;
  });

  // Exact sweetbabemusic.com tonearm seek-by-radius geometry & physics:
  // outer groove = 0:00 (-12deg), inner groove near label = 5:01 (+6.5deg), rest = -28deg.
  const ARM_REST = -28, ARM_START = -12, ARM_END = 6.5;
  let armAngle = ARM_REST, armDrag = null, lifted = false, stageInVal = 1, pendingSeek = null;
  let angle = 0, entrySpin = 0, vel = 0.042, lastSound = -Infinity;
  let drag = null, dragged = false, lastDragT = 0, sbInView = true, spinRaf = 0, lastSpinT = 0;
  const BASE_RPM = 0.042;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const songLength = () => (isFinite(excerpt.duration) && excerpt.duration > 1 ? excerpt.duration : 301.17);
  const songProgress = () => clamp01((pendingSeek !== null ? pendingSeek : excerpt.currentTime) / songLength());
  const armFor = prog => ARM_START + (ARM_END - ARM_START) * clamp01(prog);
  const progForArm = deg => clamp01((deg - ARM_START) / (ARM_END - ARM_START));
  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function updateGrooveVisual(prog, activeGlow) {
    const p = clamp01(prog);
    // Outer groove is inset 7%, inner groove near yellow label is inset 19%
    deck.style.setProperty("--groove-inset", (7 + 12 * p).toFixed(2) + "%");
    deck.style.setProperty("--groove-alpha", activeGlow ? "0.72" : "0.34");
    sbArm?.setAttribute("aria-valuenow", String(Math.round(p * 100)));
    if (sbTime) sbTime.textContent = fmtTime(p * songLength()) + " / " + fmtTime(songLength());
  }
  function setArm(deg, smooth) {
    armAngle = deg;
    if (!sbArm) return;
    sbArm.style.transition = smooth ? "" : "none";
    sbArm.style.setProperty("--arm-deg", deg.toFixed(2) + "deg");
  }
  function armPivot() {
    const r = sbDeck.getBoundingClientRect();
    return [r.left + 0.977 * r.width, r.top + 0.031 * r.width];
  }
  function pointerAngle(e) {
    const [x, y] = armPivot();
    return Math.atan2(e.clientY - y, e.clientX - x) * 180 / Math.PI;
  }
  function playCrackle() {
    if (sound.getAttribute("aria-pressed") !== "true") return;
    needleDrop.currentTime = 0;
    needleDrop.play().catch(() => {});
  }
  function commitPendingSeek() {
    if (pendingSeek === null || excerpt.readyState < 1) return;
    const t = Math.max(0, Math.min(songLength() - 0.5, pendingSeek));
    try { excerpt.currentTime = t; } catch {}
  }
  excerpt.addEventListener("loadedmetadata", commitPendingSeek);
  excerpt.addEventListener("canplay", commitPendingSeek);
  excerpt.addEventListener("seeked", () => {
    if (pendingSeek !== null && Math.abs(excerpt.currentTime - pendingSeek) < 2) pendingSeek = null;
  });
  function startAt(t) {
    if (sound.getAttribute("aria-pressed") !== "true") sound.click();
    const target = Math.max(0, Math.min(songLength() - 0.5, t));
    pendingSeek = target;
    playCrackle();
    setArm(armFor(target / songLength()), true);
    updateGrooveVisual(target / songLength(), true);
    if (excerpt.readyState >= 1) {
      commitPendingSeek();
      excerpt.play().catch(() => { if (sbStatus) sbStatus.textContent = "Tap play to start audio"; });
    } else {
      excerpt.preload = "auto";
      excerpt.load();
      excerpt.play().then(commitPendingSeek).catch(() => { if (sbStatus) sbStatus.textContent = "Tap play to start audio"; });
    }
  }
  function liftNeedle() {
    if (excerpt.paused || lifted) return;
    lifted = true;
    excerpt.pause();
    needleDrop.pause();
  }
  function applyTurn() {
    deck.style.setProperty("--turn", ((angle + entrySpin) % 360).toFixed(2) + "deg");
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
      // During the record-led entrance, the motor revs smoothly up with stageInVal
      const motor = stageInVal < 0.96 ? BASE_RPM * (0.15 + 0.85 * stageInVal) : (excerpt.paused ? BASE_RPM : 0.062);
      vel += (motor - vel) * Math.min(1, dt * 0.0045);
      angle = (angle + vel * dt) % 360;
      applyTurn();
    }
    if (!excerpt.paused && !armDrag) {
      const p = songProgress();
      setArm(armFor(p), false);
      updateGrooveVisual(p, true);
    }
    spinRaf = requestAnimationFrame(spinTick);
  }
  function syncTurntableState() {
    const playing = !excerpt.paused;
    const engaged = playing || drag !== null || armDrag !== null;
    sbCase?.classList.toggle("is-engaged", engaged);
    if (sbStatus && !armDrag) {
      sbStatus.textContent = playing
        ? "Now playing · drag needle to seek"
        : drag !== null
          ? "Scratching live"
          : "Drop the needle anywhere to seek";
    }
    if (!playing && !armDrag) {
      const restDrop = stageInVal > 0.72 ? ARM_START : ARM_REST;
      if (stageInVal >= 0.98) setArm(restDrop, true);
      updateGrooveVisual(songProgress(), false);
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
  // Scroll-driven 3D Macro Showcase auto-demo:
  // Beat 1 (0.00->0.34): Macro spinning grooves in 3D pitch
  // Beat 2 (0.34->0.68): Tonearm drops & sweeps inward showing radius=song-time seek live
  // Beat 3 (0.68->0.92): Tonearm resets to 0:00 while custom Detroit venue signs sweep in
  // Beat 4 (0.92->1.00): Flat, ready, immediately playable!
  const demoStep = find("#sbDemoCallout .sb-demo-step");
  const demoBadge = find("#sbDemoCallout .sb-demo-badge");
  const demoTitle = find("#sbDemoCallout .sb-demo-title");
  const demoSub = find("#sbDemoCallout .sb-demo-sub");
  let lastDemoBeat = -1;
  addEventListener("edition:stage-in", e => {
    stageInVal = typeof e.detail === "number" ? e.detail : (e.detail && typeof e.detail.progress === "number" ? e.detail.progress : 1);
    entrySpin = 420 * stageInVal * stageInVal;
    applyTurn();
    if (excerpt.paused && !armDrag) {
      const beat = stageInVal < 0.34 ? 1 : stageInVal < 0.68 ? 2 : 3;
      if (beat !== lastDemoBeat && demoStep && demoTitle && demoSub && demoBadge) {
        lastDemoBeat = beat;
        if (beat === 1) {
          demoStep.textContent = "01 / 03";
          demoBadge.textContent = "LIVE VINYL";
          demoTitle.textContent = "Spin & scratch real grooves";
          demoSub.textContent = "Built directly from sweetbabemusic.com";
        } else if (beat === 2) {
          demoStep.textContent = "02 / 03";
          demoBadge.textContent = "SEEK 0:00 / 5:01";
          demoTitle.textContent = "Needle radius = song time";
          demoSub.textContent = "Drag closer to center to jump ahead";
        } else {
          demoStep.textContent = "03 / 03";
          demoBadge.textContent = "LIVE ROOMS";
          demoTitle.textContent = "Hand-built venue signs";
          demoSub.textContent = "Tap any Detroit bar sign to inspect it";
        }
      }
      if (stageInVal < 0.28) {
        setArm(ARM_REST, false);
        updateGrooveVisual(0, stageInVal > 0.12);
      } else if (stageInVal < 0.40) {
        const u = clamp01((stageInVal - 0.28) / 0.12);
        const eased = u * u * (3 - 2 * u);
        setArm(ARM_REST + (ARM_START - ARM_REST) * eased, false);
        updateGrooveVisual(0, true);
      } else if (stageInVal < 0.68) {
        // Live radius-seek showcase: needle sweeps inward toward center label while groove ring contracts!
        const u = clamp01((stageInVal - 0.40) / 0.28);
        const eased = u * u * (3 - 2 * u);
        const demoProg = 0.82 * eased;
        setArm(armFor(demoProg), false);
        updateGrooveVisual(demoProg, true);
        if (demoBadge) demoBadge.textContent = "SEEK " + fmtTime(demoProg * songLength()) + " / " + fmtTime(songLength());
      } else if (stageInVal < 0.90) {
        // Glide cleanly back to 0:00 outer groove so turntable lands ready to play
        const u = clamp01((stageInVal - 0.68) / 0.22);
        const eased = u * u * (3 - 2 * u);
        const demoProg = 0.82 * (1 - eased);
        setArm(armFor(demoProg), false);
        updateGrooveVisual(demoProg, eased < 0.75);
      } else {
        setArm(ARM_START, false);
        updateGrooveVisual(0, false);
      }
    }
  });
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

  // Draggable tonearm needle seek (exact sweetbabemusic.com behavior)
  // Both the arm tube and the enlarged headshell circle are grab targets.
  const armHits = sbArm ? [...sbArm.querySelectorAll(".sb-arm-hit, .sb-arm-hit-head")] : [];
  armHits.forEach(armHit => {
    armHit.addEventListener("pointerdown", e => {
      e.stopPropagation();
      e.preventDefault();
      armDrag = { start: pointerAngle(e), from: armAngle };
      try { armHit.setPointerCapture(e.pointerId); } catch {}
      sbDeck?.classList.add("arm-held");
      drag = null;
      liftNeedle();
      syncTurntableState();
    });
    armHit.addEventListener("pointermove", e => {
      if (!armDrag) return;
      let d = pointerAngle(e) - armDrag.start;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      const next = Math.max(ARM_REST, Math.min(ARM_END + 1.5, armDrag.from + d));
      setArm(next, false);
      if (next < ARM_START - 3) {
        if (sbStatus) sbStatus.textContent = "Release on rest to stop";
        updateGrooveVisual(0, false);
      } else {
        const p = progForArm(next);
        if (sbStatus) sbStatus.textContent = "Drop needle at " + fmtTime(p * songLength());
        updateGrooveVisual(p, true);
      }
    });
    const armUp = e => {
      if (!armDrag) return;
      e?.stopPropagation();
      armDrag = null;
      sbDeck?.classList.remove("arm-held");
      lifted = false;
      if (armAngle < ARM_START - 3) {
        setArm(ARM_REST, true);
        excerpt.pause();
        syncTurntableState();
        return;
      }
      const clamped = Math.min(ARM_END, Math.max(ARM_START, armAngle));
      const p = progForArm(clamped);
      startAt(p * songLength());
    };
    armHit.addEventListener("pointerup", armUp);
    armHit.addEventListener("pointercancel", armUp);
    armHit.addEventListener("click", e => e.stopPropagation());
  });
  sbArm?.addEventListener("keydown", e => {
    if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const step = e.key === "ArrowRight" ? 0.08 : -0.08;
    const nextP = clamp01(songProgress() + step);
    startAt(nextP * songLength());
  });
  function showPlayback() {
    play.setAttribute("aria-pressed", String(!excerpt.paused));
    play.setAttribute("aria-label", excerpt.paused ? "Play Beautiful Girl live" : "Pause Beautiful Girl live");
    syncTurntableState();
  }
  play.addEventListener("click", () => {
    if (!excerpt.paused) {
      excerpt.pause();
      setArm(ARM_REST, true);
      return;
    }
    const startSec = excerpt.currentTime > 0 && excerpt.currentTime < songLength() - 1 ? excerpt.currentTime : 0;
    startAt(startSec);
  });
  excerpt.addEventListener("play",showPlayback);
  excerpt.addEventListener("pause",showPlayback);
  excerpt.addEventListener("ended",() => { setArm(ARM_REST, true); showPlayback(); });
  function silence() {excerpt.pause(); needleDrop.pause(); scratches.forEach(sample => sample.pause()); syncTurntableState();}
  new MutationObserver(() => {
    if (sound.getAttribute("aria-pressed") !== "true") silence();
  }).observe(sound,{attributes:true,attributeFilter:["aria-pressed"]});
  new IntersectionObserver(([e]) => {
    sbInView = e.isIntersecting;
    if (!sbInView) silence();
    else {
      if (excerpt.preload === "none") excerpt.preload = "metadata";
      syncTurntableState();
    }
  }).observe(deck);
  document.addEventListener("visibilitychange", () => {if (document.hidden) silence(); else syncTurntableState();});
  setArm(ARM_START, false);
  updateGrooveVisual(0, false);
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
  const bpFrame = wipe.parentElement;
  const bpPresets = [...document.querySelectorAll("[data-bp-split]")];
  const setTag = bpFrame.querySelector(".bp-tag-set");
  const filmTag = bpFrame.querySelector(".bp-tag-film");
  function setBallcapSplit(pct, fromUser) {
    const v = Math.max(0, Math.min(100, Number(pct)));
    wipe.value = String(v);
    bpFrame.style.setProperty("--divide", v + "%");
    wipe.setAttribute("aria-valuetext", v + "% in the film, " + (100 - v) + "% on set");
    setTag.hidden = v === 100;
    filmTag.hidden = v === 0;
    if (fromUser) bpFrame.classList.add("is-dragged");
    bpPresets.forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.bpSplit) === v)));
  }
  setBallcapSplit(wipe.value, false);
  wipe.addEventListener("input", () => setBallcapSplit(wipe.value, true));
  bpPresets.forEach(b => b.addEventListener("click", () => setBallcapSplit(b.dataset.bpSplit, true)));

  // Sideways Studio: Press ▶ to animate the Detroit 1800s street in -> live yellow-pencil comparison
  const swCase = find(".case-sideways");
  const swPaperStage = find(".sw-paper-stage");
  const swBoardFrame = find(".sw-board-frame");
  const swImgFinal = find(".sw-img-final");
  const swAnimVideo = find(".sw-anim-video");
  const swPlayTrigger = find("#swPlayTrigger");
  const swReplayBtn = find("#swReplayBtn");
  const swWipeInput = find(".sw-wipe-input");
  const swGhost = find(".sw-ghost");
  const swPieceButtons = [...document.querySelectorAll("[data-sw-piece]")];
  const swPieces = {
    detroit: "/edition/site-tour/detroit-street-final.webp",
    jokes: "/edition/site-tour/jokesonwho.webp",
    ghost: "/edition/site-tour/ghostdrive.webp"
  };
  let swWipePct = 28;
  function setSwState(state) {
    swCase?.setAttribute("data-sw-state", state);
    if (swReplayBtn) swReplayBtn.hidden = state !== "ready" || swPaperStage?.dataset.swPieceActive !== "detroit";
    if (state === "ready" && swBoardFrame) {
      swBoardFrame.style.setProperty("--sw-wipe", swWipePct + "%");
      if (swWipeInput) swWipeInput.value = String(Math.round(swWipePct));
    }
  }
  function triggerDetroitPlay() {
    if (!swAnimVideo || !swCase) return;
    if (swPaperStage) swPaperStage.dataset.swPieceActive = "detroit";
    swPieceButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.swPiece === "detroit")));
    swImgFinal.src = swPieces.detroit;
    if (off()) {
      setSwState("ready");
      return;
    }
    setSwState("playing");
    try { swAnimVideo.currentTime = 0; } catch {}
    const p = swAnimVideo.play();
    if (p && typeof p.catch === "function") p.catch(() => setSwState("ready"));
  }
  swPlayTrigger?.addEventListener("click", triggerDetroitPlay);
  swReplayBtn?.addEventListener("click", triggerDetroitPlay);
  swAnimVideo?.addEventListener("ended", () => setSwState("ready"));

  function setSwPiece(key) {
    const src = swPieces[key];
    if (!src || !swPaperStage || !swImgFinal) return;
    swAnimVideo?.pause();
    swPaperStage.dataset.swPieceActive = key;
    swImgFinal.src = src;
    swPieceButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.swPiece === key)));
    if (key === "detroit") {
      setSwState(swCase?.dataset.swState === "idle" ? "idle" : "ready");
    } else {
      if (swReplayBtn) swReplayBtn.hidden = true;
    }
  }
  swPieceButtons.forEach(btn => btn.addEventListener("click", () => setSwPiece(btn.dataset.swPiece)));

  swWipeInput?.addEventListener("input", () => {
    swWipePct = Number(swWipeInput.value);
    swBoardFrame?.style.setProperty("--sw-wipe", swWipePct + "%");
  });

  swGhost?.addEventListener("click", () => {
    const activeGhost = swPaperStage?.dataset.swPieceActive === "ghost";
    swGhost.setAttribute("aria-expanded", String(!activeGhost));
    setSwPiece(activeGhost ? "detroit" : "ghost");
  });
  const roomPanel = find(".case-splitbone .work-panel");
  const visit = find(".station-visit");
  const stationHeading = find("#station-heading");
  const move = find(".station-move");
  const stationStill = find(".station-still");
  const stationReturn = find(".station-return");
  const offers = [...visit.querySelectorAll("[data-offer]")];
  const roomControls = [...roomPanel.querySelectorAll(".room-frame,.case-actions,.case-copy,.feature-copy")];
  let stationTrigger = null;

  function finishStationMove() {
    move.hidden = true;
    move.pause();
  }
  move.addEventListener("ended", finishStationMove);
  move.addEventListener("error", finishStationMove);
  function leaveStation(restoreFocus) {
    if (visit.hidden) return;
    finishStationMove();
    visit.hidden = true;
    roomControls.forEach(el => { el.inert = false; });
    if (restoreFocus) stationTrigger.focus({preventScroll:true});
    stationTrigger = null;
  }
  function enterStation(button) {
    const key = button.dataset.station, kit = key === "kit";
    stationTrigger = button;
    offers.forEach(el => { el.hidden = el.dataset.offer !== key; });
    stationHeading.textContent = kit ? "Recording at the red kit" : "Mixing & mastering";
    stationStill.src = "/edition/site-tour/" + (kit ? "splitbone-kit-close.webp" : "splitbone-mixing-view.webp");
    stationStill.alt = kit ? "Inside the red tracking kit at Splitbone Studios" : "The mix session on Splitbone’s stacked monitors";
    roomControls.forEach(el => { el.inert = true; });
    visit.hidden = false;
    stationHeading.focus({preventScroll:true});
    if (off()) return;
    move.poster = "/edition/site-tour/splitbone-tracking-view.webp";
    move.hidden = false;
    move.src = "/edition/site-tour/visit-" + key + ".mp4";
    move.play().catch(() => { if (stationTrigger === button && move.paused) finishStationMove(); });
  }
  roomPanel.querySelectorAll("[data-station]").forEach(button => button.addEventListener("click", () => enterStation(button)));
  stationReturn.addEventListener("click", () => leaveStation(true));
  visit.addEventListener("keydown", e => { if (e.key === "Escape") leaveStation(true); });
  addEventListener("edition:media", () => { if (off()) finishStationMove(); });

  // "See full tour": shot 1 is the full 7–11s phone walkthrough, shot 2 the feature close-up.
  const shots = {
    sweetbabe:[["Full tour","A full pass through sweetbabemusic.com on a phone."],["Hear the room","Choose a take from the Stray Cat Lounge."]],
    ballcap:[["Full tour","Scroll through bcp.labmedia.work, from the tunnel to the films."],["Between takes","Every film has its own production photos."]],
    sideways:[["Full tour","The moving wordmark, the reel, and the games filter on ssa.labmedia.work."],["Pick a kind of work","Games pulls the game spots out of the full archive."]],
    splitbone:[["Full tour","Walk from the garage into the tracking floor and the desk."],["From the room to a rate","The desks and drums lead to their services and prices."]]
  };
  const liveUrls = {
    sweetbabe:"https://sweetbabemusic.com",
    ballcap:"https://bcp.labmedia.work/",
    sideways:"https://ssa.labmedia.work",
    splitbone:"https://splitbone-room.labmedia.work"
  };
  const dialog = find("#feature-viewer"), clip = dialog.querySelector("video");
  const choices = [...dialog.querySelectorAll("[data-shot]")];
  const demoVisit = find("#demoVisit");
  let project, trigger;
  function shot(i) {
    const stem = i === 0 ? "/title-sequence/previews/"+project : "/edition/site-tour/"+project+"-2";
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
  if (demoVisit) demoVisit.onclick = () => { if (project && liveUrls[project]) window.open(liveUrls[project], "_blank", "noopener"); };
  find("#close-demo").onclick = () => dialog.close();
  dialog.addEventListener("close",() => {
    if (dialog.open) return;
    clip.pause();clip.removeAttribute("src");clip.load();
    trigger?.focus({preventScroll:true});window.dispatchEvent(new Event("edition:media"));
  });
  addEventListener("edition:media",() => {
    if (off() && dialog.open) clip.pause();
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
  const fracture = find(".sw-fracture");
  const paper = fracture.querySelector(".fracture-paper");
  const frameGate = find(".frame-gate");
  const filmFrame = frameGate.querySelector(".film-wipe");
  const pencil = find(".exit-pencil");
  const score = fracture.querySelector(".fracture-score");
  const stages = surfaces.map(panel => panel.parentElement);
  const touchScreen = matchMedia("(pointer:coarse)");
  let boardBox;
  const bone = fracture.querySelector(".fracture-bone");
  const halves = [bone.querySelector(".bone-left"), bone.querySelector(".bone-right")];
  const flight = find(".room-flythrough");
  const pass = flight.querySelector("video");
  // Both copies share one pose across the aperture, which clips the incoming room.
  const roomPencil = pencil.cloneNode(true);
  flight.append(roomPencil);
  const portrait = matchMedia("(orientation:portrait)");
  let passTime = 0;

  // The room pass is captured from the deployed workshop, including its actual
  // mixing and recording camera positions. Seek only when the decoder is ready.
  function syncRoomFrame() {
    if (pass.readyState < 2 || pass.seeking || Math.abs(pass.currentTime - passTime) < 1 / 60) return;
    pass.currentTime = passTime;
  }
  pass.addEventListener("loadeddata", syncRoomFrame);
  pass.addEventListener("seeked", syncRoomFrame);
  let requestedPass;
  let pendingPass;
  async function loadRoomPass() {
    const src = portrait.matches ? pass.dataset.portrait : pass.dataset.src;
    if (requestedPass === src) return;
    requestedPass = src;
    pendingPass?.abort();
    pendingPass = new AbortController();
    try {
      const response = await fetch(src,{signal:pendingPass.signal});
      if (!response.ok) return;
      const blob = await response.blob();
      if (requestedPass !== src) return;
      const url = URL.createObjectURL(blob);
      pass.addEventListener("loadeddata", () => URL.revokeObjectURL(url), {once:true});
      pass.preload = "auto";
      pass.src = url;
    } catch {
      // The still from the same camera remains available on a poor connection.
    }
  }
  portrait.addEventListener("change",()=>{ if (requestedPass && active && !preview) loadRoomPass(); });
  const nearRoom = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting) && active && !preview) loadRoomPass();
  }, {rootMargin:"100% 0px"});
  nearRoom.observe(chapters[2]);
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
  const stylus = sbArm.querySelector(".sb-stylus-pulse");

  // The camera stays on the deck. The stylus scores a line, then the two
  // edges part along that same line to expose the tunnel underneath.
  function paintNeedleCut(t, width) {
    const cutting = t > 0 && t < .98;
    sbCase.classList.toggle("needle-cutting", cutting);
    if (!cutting) {
      sbArm.style.removeProperty("--cut-angle");
      slashBar.style.clipPath = "inset(100% 0 0)";
      return t >= .98 ? "none" : "inset(100% 0 0)";
    }
    const drop = easeRange(0, .16, t);
    sbArm.style.setProperty("--cut-angle", blend(armAngle, ARM_END, drop) + "deg");

    // Both panels are pinned during the overlap. Measure the rendered tip
    // so the cut stays registered across deck sizes, zoom and orientation.
    const tip = stylus.getBoundingClientRect();
    const frameBox = surfaces[1].getBoundingClientRect();
    const x = tip.left + tip.width / 2 - frameBox.left;
    const y = tip.top + tip.height / 2 - frameBox.top;
    const trace = easeRange(.12, .48, t);
    const spread = easeRange(.39, .98, t);
    const top = blend(y, -2, trace);
    const bottom = blend(y, height + 2, trace);
    const lineAt = row => x + (y - row) * .34;
    const half = 2.5 * trace;
    const leftAt = row => blend(lineAt(row) - half, -2, spread);
    const rightAt = row => blend(lineAt(row) + half, width + 2, spread);
    const shape = (lt, rt, rb, lb) =>
      `polygon(${px(lt)} ${px(top)}, ${px(rt)} ${px(top)}, ${px(rb)} ${px(bottom)}, ${px(lb)} ${px(bottom)})`;
    const lt = leftAt(top), lb = leftAt(bottom);
    const lip = (2 * half + 9 * Math.sin(Math.PI * spread)) * (1 - spread);
    slashBar.style.clipPath = shape(lt, lt + lip, lb + lip, lb);
    return shape(lt, rightAt(top), rightAt(bottom), lb);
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
  function measureBoard() {
    const frame = swBoardFrame.getBoundingClientRect();
    const panel = surfaces[2].getBoundingClientRect();
    return {x:frame.left-panel.left, y:frame.top-panel.top, w:frame.width, h:frame.height};
  }

  function paintStoryboard(t, width) {
    const between = t > 0 && t < 1;
    const panel = surfaces[2];
    swCase.classList.toggle("is-boarding", between);
    swCase.style.setProperty("--board-ui",easeRange(.77,.96,t));
    frameGate.hidden = !between || t >= .79;
    if (!between) {
      panel.style.removeProperty("opacity");
      return t >= 1 ? "none" : "inset(100% 0 0)";
    }
    panel.style.opacity = easeRange(.025,.13,t);
    if (!frameGate.hidden) {
      const f = boardBox;
      const crop = easeRange(.12,.47,t);
      frameGate.style.inset = [f.y,width-f.x-f.w,height-f.y-f.h,f.x].map(v=>px(v*crop)).join(" ");
      frameGate.style.borderRadius = px(10*crop);
      filmFrame.style.setProperty("--divide",wipe.value+"%");
      // Open the rough drawing along Ballcap's forward slash. Measure it in pixels
      // so its angle matches the stylus cut on both a tall phone and a wide screen.
      const gateW = blend(width,f.w,crop), gateH = blend(height,f.h,crop);
      const lean = .34*gateH;
      const advance = easeRange(.41,.79,t);
      const edge = blend(-lean-10,gateW+10,advance);
      const tip = edge+lean;
      const lip = (4+5*Math.sin(Math.PI*advance))*Math.sin(Math.PI*advance);
      filmFrame.style.clipPath = `polygon(${px(tip)} 0,100% 0,100% 100%,${px(edge)} 100%)`;
      frameGate.style.setProperty("--splice",`polygon(${px(tip-lip)} 0,${px(tip)} 0,${px(edge)} 100%,${px(edge-lip)} 100%)`);
    }
    return "none";
  }

  // The last cel becomes the studio's bone title card. Hold the intact mark
  // before both halves and the room aperture travel along the same fracture.
  const boneSeam = [[196,100],[192,113],[193,134],[186,178],[184,204],[188,235],[194,271],
    [192,281],[196,293],[195,308],[201,321],[198,335],[203,351],[199,366],[202,376],[199,397]];
  function drawBoneScore(t, width, scale) {
    // The point of the pencil follows the same coordinates used to part the print.
    const entry = easeRange(.035,.185,t);
    const draw = easeRange(.185,.41,t);
    const dive = easeRange(.415,.69,t);
    const y = blend(boneSeam[0][1],boneSeam[boneSeam.length-1][1],draw);
    let end = 1;
    while (end < boneSeam.length-1 && boneSeam[end][1] < y) end++;
    const [ax,ay] = boneSeam[end-1], [bx,by] = boneSeam[end];
    const x = blend(ax,bx,(y-ay)/(by-ay));
    const points = [...boneSeam.slice(0,end),[x,y]];
    score.setAttribute("points",points.map(point=>point.join(",")).join(" "));
    score.style.opacity = draw > 0 ? 1-easeRange(.41,.45,t) : 0;
    const tipX = width*.5+(x-192)*scale;
    const tipY = height*.48+(y-250.5)*scale;
    const offscreen = width+12;
    const screenX = blend(blend(offscreen,tipX,entry),width*.48,dive);
    const screenY = blend(tipY-(1-entry)*height*.09,height*.46,dive);
    const tilt = 34-12*entry+6*draw-47*dive;
    // Pin rotation to the graphite point, then send it into the vanishing point.
    const pose = `translate(${px(screenX)},${px(screenY)}) rotate(${tilt}deg) scale(${1-.95*dive}) translate(-18.32%,-95.45%)`;
    pencil.style.transform = roomPencil.style.transform = pose;
    pencil.style.opacity = roomPencil.style.opacity = 1-easeRange(.60,.69,t);
  }

  function paintFracture(t, width) {
    const finished = t >= .999;
    fracture.hidden = t <= 0 || t >= .67;
    pencil.hidden = t <= .035 || t >= .69;
    roomPencil.hidden = t <= .41 || t >= .69;
    flight.hidden = t <= .41 || finished;
    if (t <= 0 || finished) return finished ? "none" : "inset(100% 0 0)";

    const spread = easeRange(.41,.67,t);
    const distance = (width*.5 + Math.min(height*.48,350)*.24 + 4)*spread;
    const scale = Math.min(height*.48,350)/345;
    if (!pencil.hidden) drawBoneScore(t,width,scale);
    else score.style.opacity = 0;
    if (!fracture.hidden) {
      const inset = 1-easeRange(.09,.28,t);
      const f = boardBox;
      fracture.style.clipPath = `inset(${px(f.y*inset)} ${px((width-f.x-f.w)*inset)} ${px((height-f.y-f.h)*inset)} ${px(f.x*inset)} round ${px(9*inset)})`;
      paper.style.opacity = easeRange(0,.12,t);
      bone.style.opacity = easeRange(.035,.16,t);
      halves.forEach((half,i) => half.setAttribute("transform", `translate(${(i ? 1 : -1)*distance/scale} 0)`));
    }
    if (flight.hidden) return "inset(100% 0 0)";
    loadRoomPass();
    passTime = easeRange(.45,.93,t)*(63/30);
    syncRoomFrame();
    flight.style.opacity = 1-easeRange(.93,.995,t);
    if (spread >= 1) return "none";
    const center = width/2, midY = height*.48;
    const seam = [[center+(boneSeam[0][0]-192)*scale,-2],
      ...boneSeam.map(([x,y]) => [center+(x-192)*scale,midY+(y-250.5)*scale]),
      [center+(199-192)*scale,height+2]];
    const side = (point,offset) => px(point[0]+offset)+" "+px(point[1]);
    return "polygon("+[...seam.map(p=>side(p,-distance)),...seam.reverse().map(p=>side(p,distance))].join(",")+")";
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
    if (touchScreen.matches && !preview) {
      // Outgoing sticky stages can continue scrolling into Safari's obscured top inset.
      const tops = stages.map(stage => stage.getBoundingClientRect().top);
      stages.forEach((stage,i) => {
        const cut = Math.min(height,Math.max(0,top-tops[i]));
        stage.style.clipPath = cut ? `inset(${px(cut)} 0 0)` : "";
      });
    }
    if (preview) {
      paintPreview(distances, performance.now());
      return;
    }
    const width = run.clientWidth;
    for (let i=1; i<chapters.length; i++) {
      const d = distances[i];
      const raw = unit(1-d/(height*(i === 3 ? 1.65 : .86)));
      const t = raw*raw*(3-2*raw);
      if (raw === progress[i] && (i !== 2 || lastSeam === wipe.value)) continue;
      progress[i] = raw;
      let mask = d>0 ? "inset(100% 0 0)" : "none";
      if (i===1) {
        mask = paintNeedleCut(t, width);
        if (t>.42 && !excerpt.paused) silence();
        if (t>.12) closeVenuePop();
      }
      if (i===2) {
        lastSeam = wipe.value;
        mask = paintStoryboard(raw,width);
        if (t <= 0.05 && swCase?.dataset.swState === "playing") {
          swAnimVideo?.pause();
          setSwState("idle");
        }
      }
      if (i===3) {
        if (raw < .995 && !visit.hidden) leaveStation(false);
        mask = paintFracture(raw, width);
        surfaces[2].style.visibility = raw >= .999 ? "hidden" : "";
      }
      const panel=surfaces[i];
      const arrival = i === 1 ? easeRange(.72,.98,t) : easeRange(.88,1,raw);
      const exit = i === 1 ? easeRange(.02,.28,t) : easeRange(0,.14,raw);
      panel.style.setProperty("--arrived",arrival.toFixed(3));
      surfaces[i-1].style.setProperty("--leaving",(1-exit).toFixed(3));
      panel.style.clipPath=mask;

    }
  }
  function scheduleJourney() {
    if (active && !frame) frame=requestAnimationFrame(paintJourney);
  }
  function sizeJourney() {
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
    if (active && !preview && chapters[0]) {
      // Sweet Babe shares the first 0.95H with #open's pinned 3D Macro Showcase,
      // then holds cleanly flat & playable before Ballcap's diagonal parchment slash begins.
      chapters[0].style.setProperty("--step", px(height * 2.28));
      chapters[2].style.setProperty("--step", px(height * (1.32 + 1.65 - .86)));
      chapters[3].style.setProperty("--overlap", px(height * 1.65));
    }
    if (!active) {
      section.classList.remove("pre-stage", "approaching");
    }
    progress.fill(undefined);
    cameraY = undefined;
    run.classList.toggle("with-camera",active);
    surfaces.forEach(panel=>{
      for (const property of ["opacity","visibility","pointer-events","clip-path","transform","transform-origin","--arrived","--leaving"])
        panel.style.removeProperty(property);
    });
    sbCase.classList.remove("needle-cutting");
    sbArm.style.removeProperty("--cut-angle");
    slashBar.style.clipPath = "inset(100% 0 0)";
    rim.style.opacity = 0;
    swCase.classList.remove("is-boarding");
    swCase.style.removeProperty("--board-ui");
    swBoardFrame.style.removeProperty("transform");
    frameGate.hidden = true;
    pencil.hidden = roomPencil.hidden = true;
    stages.forEach(stage => stage.style.removeProperty("clip-path"));
    fracture.hidden = true;
    flight.hidden = true;
    if (active) {
      boardBox = measureBoard();
      paintJourney();
    }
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
  const journeyResize = new ResizeObserver(sizeJourney);
  journeyResize.observe(surfaces[0]);
  journeyResize.observe(swBoardFrame);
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
