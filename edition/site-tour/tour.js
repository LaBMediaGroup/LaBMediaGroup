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
  const vinyl = find(".sb-vinyl");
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
  let angle = 0, entrySpin = 0, exitSpin = 0, vel = 0.042, lastSound = -Infinity;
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
    deck.style.setProperty("--turn", ((angle + entrySpin + exitSpin) % 360).toFixed(2) + "deg");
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
  const recordContacts = [
    { at: .20, sound: "record-seat", armed: false },
    { at: .40, sound: "stylus", armed: false },
  ];
  addEventListener("edition:stage-in", e => {
    stageInVal = typeof e.detail === "number" ? e.detail : (e.detail && typeof e.detail.progress === "number" ? e.detail.progress : 1);
    for (const contact of recordContacts) {
      if (stageInVal < contact.at - .09) contact.armed = true;
      if (stageInVal < contact.at || !contact.armed) continue;
      contact.armed = false;
      // Jumping to a later exhibit skips the sounds along with the pictures.
      if (stageInVal < contact.at + .085 && !off() && excerpt.paused && !armDrag) playFoley(contact.sound);
    }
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
        const u = clamp01((stageInVal - 0.40) / 0.19);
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
      playFoley("switch");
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

  const swCase = find(".case-sideways");
  const swBoardFrame = find(".sw-board-frame");
  const ballcap = find(".case-ballcap");
  const broadcast = ballcap.querySelector(".bp-room video");
  const cue = ballcap.querySelector(".bp-cue");
  const cueLabel = cue.querySelector(".bp-cue-label");
  const back = ballcap.querySelector(".bp-back");
  const roomName = ballcap.querySelector(".bp-room-name");
  const forecastPoster = broadcast.poster;
  const forecastCaptions = broadcast.querySelector("track");
  function syncBroadcastSound() {
    broadcast.muted = sound.getAttribute("aria-pressed") !== "true";
    if (forecastCaptions.isConnected) forecastCaptions.track.mode = broadcast.muted ? "showing" : "disabled";
  }
  const deskArrival = 3.17;
  let atDesk = false, roomVisible = false, userPaused = false;
  let signoffY = null, entryY = null, exitStep = null;
  let previousRoomY = scrollY;

  function updateCue() {
    const playing = !broadcast.paused && !broadcast.ended;
    let label = playing ? "Pause forecast" : "Play forecast";
    if (atDesk) label = playing ? "Pause scene" : broadcast.ended ? "Replay scene" : "Play scene";
    else if (broadcast.ended) label = "Enter newsroom";
    cueLabel.textContent = label;
    cue.firstElementChild.textContent = playing ? "Ⅱ" : "▶";
    back.hidden = !atDesk;
  }
  function playBroadcast() {
    syncBroadcastSound();
    if (broadcast.error) broadcast.load();
    broadcast.play().catch(updateCue);
  }
  function cameraCrop(seconds) {
    if (!atDesk) return;
    const t = unit(seconds / deskArrival);
    const portrait = matchMedia("(orientation:portrait)").matches;
    const origin = portrait ? 89 : 82;
    // The video wall is central once the camera clears the control-room bay.
    const center = portrait ? 49 : 50;
    broadcast.style.objectPosition = blend(origin, center, easeRange(0,.84,t)) + (portrait ? "% 45%" : "% 42%");
    ballcap.style.setProperty("--room-shade", String(1 - .35 * t));
    ballcap.toggleAttribute("data-floor", t === 1);
    const location = t === 1 ? "Anchor desk" : "Studio floor";
    if (roomName.textContent !== location) roomName.textContent = location;
  }
  function switchScene(desk, play = true) {
    atDesk = desk;
    if (desk) forecastCaptions.remove();
    else if (!forecastCaptions.isConnected) broadcast.append(forecastCaptions);
    syncBroadcastSound();
    signoffY = null;
    entryY = desk ? scrollY : null;
    userPaused = !play;
    ballcap.toggleAttribute("data-desk", desk);
    ballcap.removeAttribute("data-floor");
    if (!desk) {
      exitStep = null;
      if (active && !preview) ballcap.style.setProperty("--step", px(height * 2.94));
    }
    ballcap.style.removeProperty("--room-shade");
    broadcast.style.removeProperty("object-position");
    roomName.textContent = desk ? "Studio floor" : "Control room";
    broadcast.poster = desk && off() ? broadcast.dataset.floorPoster : forecastPoster;
    // Share one inline media element between the report and the approach.
    // Both the projection and the distance mix follow the same playback clock.
    broadcast.src = desk ? broadcast.dataset.deskSrc : broadcast.dataset.src;
    broadcast.setAttribute("aria-label", desk ? "The camera enters the studio as Scattered plays on the video wall behind the anchor desk." : "Bart Jones gives the forecast on the Ballcap News control-room monitor.");
    if (desk && off()) broadcast.currentTime = deskArrival;
    if (play) playBroadcast();
    updateCue();
  }
  function roomScroll(visible, distance, canEnter) {
    const y = scrollY;
    const lastY = previousRoomY;
    const down = y > lastY;
    previousRoomY = y;
    visible = visible && !document.hidden;
    if (atDesk && entryY !== null && !down && y < entryY - 36 && distance < .12) {
      switchScene(false, visible && !off());
    }
    if (visible !== roomVisible) {
      roomVisible = visible;
      if (!visible) broadcast.pause();
      else if (!off() && !userPaused && !broadcast.ended) {
        if (!broadcast.hasAttribute("src")) broadcast.src = broadcast.dataset.src;
        playBroadcast();
      }
    }
    if (!visible || off() || atDesk || !down) return;
    // Measure from the actual sign-off, including when Bart finished a little
    // before the panel reached the sticky header.
    const afterSignoff = broadcast.ended && y - (signoffY ?? lastY) >= 10;
    if (afterSignoff && canEnter) switchScene(true);
  }
  broadcast.addEventListener("ended", () => {
    if (!atDesk) signoffY = scrollY;
    else if (roomVisible && active && !preview) {
      // Bring the existing Sideways slash to the current scroll position.
      // The desk stays put until the viewer scrolls again.
      const distance = (mast.offsetHeight - ballcap.getBoundingClientRect().top) / height;
      exitStep = Math.min(2.94, Math.max(.86, distance + .86));
      ballcap.style.setProperty("--step", px(height * exitStep));
      scheduleJourney();
    }
    updateCue();
  });
  broadcast.addEventListener("loadedmetadata",syncBroadcastSound);
  broadcast.addEventListener("timeupdate", () => cameraCrop(broadcast.currentTime));
  if (broadcast.requestVideoFrameCallback) {
    const followCamera = (_, frame) => {
      cameraCrop(frame.mediaTime);
      broadcast.requestVideoFrameCallback(followCamera);
    };
    broadcast.requestVideoFrameCallback(followCamera);
  }
  for (const event of ["play","pause","error","loadedmetadata"]) broadcast.addEventListener(event,updateCue);
  cue.hidden = false;
  cue.addEventListener("click", () => {
    if (!atDesk && broadcast.ended) { switchScene(true); return; }
    if (broadcast.paused) {
      userPaused = false;
      if (!broadcast.hasAttribute("src")) broadcast.src = broadcast.dataset.src;
      if (broadcast.ended) broadcast.currentTime = atDesk && off() ? deskArrival : 0;
      playBroadcast();
    } else {
      userPaused = true;
      broadcast.pause();
    }
  });
  back.addEventListener("click", () => {
    switchScene(false, true);
    if (active) window.scrollBy({top:ballcap.getBoundingClientRect().top-mast.offsetHeight,behavior:"instant"});
  });
  new MutationObserver(syncBroadcastSound)
    .observe(sound,{attributes:true,attributeFilter:["aria-pressed"]});
  document.addEventListener("visibilitychange",()=>{if (document.hidden) {roomVisible=false;broadcast.pause();}});
  addEventListener("edition:media",()=>{if (off()) {broadcast.pause();if(atDesk && broadcast.currentTime < deskArrival) broadcast.currentTime = deskArrival;}});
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
  const glassMask = find("#glass-aperture use");

  const fracture = find(".sw-fracture");
  const paper = fracture.querySelector(".fracture-paper");
  const cutEdge = find(".bp-cut-edge");
  const pencil = find(".exit-pencil");
  const score = fracture.querySelector(".fracture-score");
  const stages = surfaces.map(panel => panel.parentElement);
  const touchScreen = matchMedia("(pointer:coarse)");
  let boardBox;
  let vinylDiameter;
  const bone = fracture.querySelector(".fracture-bone");
  const halves = [bone.querySelector(".bone-left"), bone.querySelector(".bone-right")];
  const studioAudio = find(".sp-audio");
  const studioListen = find(".sp-listen");
  studioListen.hidden = false;
  function syncStudioAudio() {
    studioListen.dataset.playing = String(!studioAudio.paused);
    studioListen.setAttribute("aria-pressed",String(!studioAudio.paused));
    studioListen.setAttribute("aria-label",(studioAudio.paused ? "Play" : "Pause")+" White Lightning by Queen Jayne");
  }
  studioListen.addEventListener("click",()=>{
    if (!studioAudio.paused) { studioAudio.pause(); return; }
    if (sound.getAttribute("aria-pressed")!=="true") sound.click();
    studioAudio.play().catch(error=>{
      if (error.name!=="AbortError") studioListen.querySelector("small").textContent="Audio unavailable · retry";
    });
  });
  studioAudio.addEventListener("playing",()=>{
    studioListen.querySelector("small").textContent="Queen Jayne";
    syncStudioAudio();
  });
  studioAudio.addEventListener("pause",syncStudioAudio);
  new MutationObserver(()=>{
    if (sound.getAttribute("aria-pressed")!=="true") studioAudio.pause();
  }).observe(sound,{attributes:true,attributeFilter:["aria-pressed"]});
  new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting) studioAudio.pause();
  }).observe(studioListen);
  document.addEventListener("visibilitychange",()=>{if (document.hidden) studioAudio.pause();});
  window.addEventListener("pagehide",()=>studioAudio.pause());

  const studioPanel = surfaces[3];
  const siteIndex = find("#site-index");
  let cameraY, lastPaint = 0;
  const progress = new Array(chapters.length);
  const previousLeave = new Array(chapters.length);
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
  function clearRecordExit() {
    sbCase.classList.remove("record-exiting", "record-covered", "record-reverse");
    surfaces[0].style.removeProperty("opacity");
    surfaces[0].style.removeProperty("--deck-alpha");
    vinyl.style.removeProperty("transform");
    vinyl.style.removeProperty("--groove-black");
    sbArm.style.removeProperty("--cut-angle");
    exitSpin = 0;
    applyTurn();
  }

  function paintRecordExit(t, width) {
    if (t <= 0 || t >= 1) {
      clearRecordExit();
      return t >= 1 ? "none" : "inset(100% 0 0)";
    }
    // The incoming shot is clipped until the reverse of the vinyl covers the lens.
    const covered = t >= .74;
    const panel = surfaces[0];
    sbCase.classList.add("record-exiting");
    sbCase.classList.toggle("record-covered", covered);
    panel.style.opacity = 1 - easeRange(.78, 1, t);
    if (covered) return "none";

    const park = easeRange(0, .19, t);
    const lift = easeRange(.05, .34, t);
    const flip = easeRange(.13, .57, t);
    // Swap faces edge-on. Keeping only the visible face in the compositor
    // prevents WebKit from painting the printed label through the underside.
    const reverse = flip >= .5;
    const pitch = (reverse ? 180 : 0) - 180 * flip;
    sbCase.classList.toggle("record-reverse", reverse);
    const rush = unit((t - .17) / .55);
    const coverScale = 1.45 * Math.hypot(width, height) / vinylDiameter;
    const scale = (1 + .13 * lift) * Math.pow(coverScale, rush * rush);
    sbArm.style.setProperty("--cut-angle", blend(armAngle, ARM_REST, park) + "deg");
    panel.style.setProperty("--deck-alpha", 1 - easeRange(.25, .62, t));
    vinyl.style.setProperty("--groove-black", easeRange(.61, .72, t));
    // Scale in the screen plane so the tilted rim never crosses the CSS camera.
    vinyl.style.transform = `translate3d(0,${px(-height * .045 * lift)},${px(62 * lift)}) scale(${scale}) rotateZ(${-11 * lift}deg) rotateX(${pitch}deg)`;
    exitSpin = 145 * flip;
    applyTurn();
    return "inset(100% 0 0)";
  }
  function measureBoard() {
    const frame = swBoardFrame.getBoundingClientRect();
    const panel = surfaces[2].getBoundingClientRect();
    return {x:frame.left-panel.left, y:frame.top-panel.top, w:frame.width, h:frame.height};
  }

  function paintStoryboard(t, width) {
    // Ballcap's slash uncovers the actual sheet of Sideways paper.
    cutEdge.hidden = t<=0 || t>=1;
    if (cutEdge.hidden) return t>=1 ? "none" : "inset(100% 0 0)";
    const slant = height*.34;
    const foot = blend(-slant-8,width+8,easeRange(0,1,t));
    const tip = foot+slant;
    const lip = Math.min(12, width*.015)*Math.sin(Math.PI*t);
    cutEdge.style.clipPath = `polygon(${px(tip-lip)} 0,${px(tip)} 0,${px(foot)} 100%,${px(foot-lip)} 100%)`;
    return `polygon(0 0,${px(tip)} 0,${px(foot)} 100%,0 100%)`;
  }

  const actCanvas = find(".sw-actors");
  const actInk = actCanvas.getContext("2d");
  const castSheet = new Image();
  const reelPencil = find(".sw-reel-pencil");
  const paperStage = reelPencil.closest(".sw-paper-stage");
  const playerOrigin = "https://player.vimeo.com";
  let player = null, playerReady = false, contact = false, fallbackTimer = 0;

  function reelSoundEnabled() {
    return sound.getAttribute("aria-pressed") === "true";
  }
  function syncReelSound() {
    if (!playerReady) return;
    const enabled = reelSoundEnabled();
    player.contentWindow.postMessage({method:"setMuted", value:!enabled}, playerOrigin);
    if (enabled) player.contentWindow.postMessage({method:"getVolume"}, playerOrigin);
  }
  new MutationObserver(syncReelSound).observe(sound, {attributes:true, attributeFilter:["aria-pressed"]});

  function dismissPlayer() {
    clearTimeout(fallbackTimer);
    player?.remove();
    player = null;
    playerReady = contact = false;
    paperStage.classList.remove("reel-exposed");
    swBoardFrame.style.removeProperty("--reel-black");
    reelPencil.hidden = true;
    swBoardFrame.classList.remove("reel-ready");
  }
  function playOnContact() {
    contact = true;
    if (!playerReady) return;
    swBoardFrame.classList.add("reel-ready");
    player.tabIndex = 0;
    player.contentWindow.postMessage({method:"play"}, playerOrigin);
    // Expose the native controls if autoplay needs a tap.
    clearTimeout(fallbackTimer);
    fallbackTimer = setTimeout(exposeReel, 1800);
  }
  function exposeReel() {
    clearTimeout(fallbackTimer);
    paperStage.classList.add("reel-exposed");
  }
  function preparePlayer() {
    if (player) return;
    player = document.createElement("iframe");
    player.title = "Sideways Studio 2024 Animation Reel";
    player.allow = "autoplay; fullscreen; picture-in-picture";
    player.allowFullscreen = true;
    player.tabIndex = -1;
    player.referrerPolicy = "strict-origin-when-cross-origin";
    player.src = playerOrigin + `/video/938684872?muted=${reelSoundEnabled() ? 0 : 1}&playsinline=1&dnt=1&title=0&byline=0&portrait=0`;
    player.onload = () => player?.contentWindow.postMessage({method:"ping"},playerOrigin);
    swBoardFrame.append(player);
    fallbackTimer = setTimeout(() => {
      if (!playerReady) dismissPlayer();
    },8000);
  }
  window.addEventListener("message", event => {
    if (!player || event.origin !== playerOrigin || event.source !== player.contentWindow) return;
    let data = event.data;
    if (typeof data === "string") {
      try { data=JSON.parse(data); } catch { return; }
    }
    if (!data) return;
    // A saved zero volume can keep Vimeo silent even after unmuting.
    if (data.method === "getVolume" && data.value === 0 && reelSoundEnabled()) {
      player.contentWindow.postMessage({method:"setVolume", value:1}, playerOrigin);
    }
    if (contact && data.event === "error" && data.data?.method === "play") exposeReel();
    if (contact) followReel(data);
    if (contact && !paperStage.classList.contains("reel-exposed") && (data.event === "playing" || (data.event === "timeupdate" && data.data?.seconds > 0))) {
      exposeReel();
      return;
    }
    if (playerReady || (data.event !== "ready" && data.method !== "ping")) return;
    playerReady=true;
    syncReelSound();
    clearTimeout(fallbackTimer);
    for (const value of ["playing","timeupdate","pause","seeked","ended","bufferstart","bufferend","playbackratechange"]) {
      player.contentWindow.postMessage({method:"addEventListener",value}, playerOrigin);
    }
    if (contact) playOnContact();
  });
  let actFrame = 0, actStart = 0, actPlaying = false, actWanted = false, actTime = 0;
  let stageWidth = 0, stageHeight = 0, frameX = 0, frameY = 0, frameWidth = 0, frameHeight = 0;
  const tossStart = 2.08, tossLength = .62, actEnd = 3.02;
  // Columns 0–3 are the original keys, 4–7 the breakdowns and 8–9 the downward looks.
  const joeCues = [[0,0],[.67,5],[.82,1],[.99,6],[1.09,2],[1.41,7],[1.63,3],[1.98,8],[2.34,9]];
  const alCues = [[0,0],[1.05,1],[1.30,5],[1.55,1],[1.68,2],[1.97,1],[2.06,5],[2.23,1],[2.38,6],[2.52,3],[2.66,8],[2.80,9]];
  // The resting, leaning and reaction cels share a common shoe baseline.
  const watchSheet = new Image();
  const spectators = [...paperStage.querySelectorAll(".sw-spectator")].map(button => ({
    button, pose:0, rest:0, blinkAt:0, breathPhase:0, sequence:null, step:0, due:0, priority:0
  }));
  const gestures = {
    notice:[[1,240],[0,180]],
    detail:[[1,120],[2,690],[1,150]],
    smile:[[1,120],[3,640],[1,130]],
    laugh:[[1,110],[3,330],[1,100],[3,260],[1,140]]
  };
  // End times in seconds within each piece of acting. The opening and recovery
  // drawings keep the held expression readable on the small player.
  const filmActions = {
    peer:    [[4,.16],[1,.38],[2,1.18],[1,1.44],[4,1.68]],
    focus:   [[8,.33],[4,.56],[0,1.48],[4,1.78]],
    brace:   [[8,.88],[4,1.20]],
    recoil:  [[9,.78],[8,1.14],[10,1.88],[8,2.13]],
    share:   [[8,.19],[10,1.14],[8,1.43]],
    laugh:   [[10,.32],[4,.50],[3,.98],[1,1.12],[3,1.52],[4,1.78]],
    approve: [[4,.20],[1,.40],[3,1.31],[1,1.48],[4,1.69]]
  };
  // The two tracks follow picture time in Sideways Studio's 2024 reel.
  // Joe leads on the skull push-in and the produce chase. Al answers each take.
  const pictureCues = [
    [
      [2.98,"focus"],[10.95,"share"],[16.78,"brace"],
      [19.73,"focus"],[20.54,"recoil"],[26.94,"peer"],
      [29.12,"share"],[30.94,"laugh"],[34.14,"share"],
      [39.38,"peer"],[46.05,"share"],[51.85,"laugh"],
      [55.20,"focus"],[60.64,"laugh"],[65.83,"brace"],
      [73.17,"peer"],[78.04,"share"],[82.43,"share"],
      [86.72,"focus"],[92.92,"share"]
    ],[
      [5.06,"peer"],[8.06,"focus"],[13.88,"brace"],
      [19.51,"peer"],[20.87,"recoil"],[24.08,"focus"],
      [30.00,"peer"],[32.13,"share"],[36.20,"focus"],
      [42.19,"share"],[49.97,"approve"],[53.22,"peer"],
      [59.12,"share"],[61.86,"recoil"],[67.18,"share"],
      [71.12,"focus"],[76.92,"peer"],[81.11,"brace"],
      [84.32,"peer"],[90.16,"share"]
    ]
  ];
  let watching=false, watchTimer=0, reelState="waiting";
  let pictureSecond=null, pictureTick=0, pictureRate=1;

  function pictureTime(now) {
    if (pictureSecond===null) return null;
    // Vimeo usually reports time four times a second. Stop extrapolating
    // if playback stalls before it can send a buffering event.
    return pictureSecond+(reelState==="playing" ? Math.min(.35,(now-pictureTick)/1000)*pictureRate : 0);
  }
  function pictureReaction(i,second) {
    if (second===null) return null;
    const cues=pictureCues[i];
    for (let c=cues.length-1;c>=0;c--) {
      const [start,action]=cues[c];
      if (start>second) continue;
      const elapsed=second-start;
      const key=filmActions[action].find(([,until])=>elapsed<until);
      if (!key) return null;
      // The shoulders recoil and settle over the planted shoes. The laugh
      // has two smaller compressions as the chest catches its breath.
      const recoil=action==="recoil" ? Math.sin(Math.min(1,elapsed/.52)*Math.PI) : 0;
      const chuckle=action==="laugh" && key[0]===3 ? Math.abs(Math.sin((elapsed-.50)*Math.PI*2.25)) : 0;
      return {pose:key[0],shear:(i===0 ? 1 : -1)*.027*recoil,compression:.018*chuckle};
    }
    return null;
  }
  function idleDelay() { return 5300 + Math.random()*5200; }
  function gesture(actor, name, priority, now) {
    if (actor.sequence && actor.priority >= priority) return false;
    // Travel through the half-rise on the way into and out of a bent gesture.
    const approach=actor.pose>=5 ? [[4,125],[0,100]] : [];
    const recover=actor.rest ? [[0,130],[4,150],[6,160]] : [];
    actor.sequence=[...approach,...gestures[name],...recover];
    actor.step=0;
    actor.priority=priority;
    actor.due=now;
    return true;
  }
  const signature = find(".sw-signature");
  const lockup = find(".sw-lockup");
  const strokes = [...signature.querySelectorAll("path")];
  const lengths = strokes.map(path => path.getTotalLength());
  const inkLength = lengths.reduce((a,b) => a+b,0);
  const penLift = 24; // distance-equivalent beat between lifted strokes
  const introLength = 2.85;
  function writeStudio(time, palm, size) {
    const entered = easeRange(0,.47,time);
    lockup.style.opacity = entered;
    lockup.style.translate = '0 ' + px(-11*(1-entered));
    const travel = unit((time-.42)/1.82)*(inkLength+penLift*(strokes.length-1));
    let start = 0, tip;
    for (const [i,path] of strokes.entries()) {
      const length = lengths[i], along = Math.min(length,Math.max(0,travel-start));
      path.style.strokeDasharray = length+' '+(length+2);
      path.style.strokeDashoffset = length-along;
      path.style.visibility = along>0 ? '' : 'hidden';
      if (travel>=start || i===0) {
        tip = path.getPointAtLength(along);
        const lift = unit((travel-start-length)/penLift);
        if (lift && strokes[i+1]) {
          const next = strokes[i+1].getPointAtLength(0);
          tip.x = blend(tip.x,next.x,lift);
          tip.y = blend(tip.y,next.y,lift)-Math.sin(Math.PI*lift)*18;
        }
      }
      start += length+penLift;
    }
    const matrix = strokes[0].getScreenCTM();
    if (!matrix) return palm;
    const root = actCanvas.getBoundingClientRect();
    const projected = tip.matrixTransform(matrix);
    const drop = unit((time-2.24)/(introLength-2.24));
    const h = size*.24;
    return [blend(projected.x-root.left+h*.19,palm[0],drop),
      blend(projected.y-root.top-h*.46,palm[1],drop*drop)-Math.sin(Math.PI*drop)*size*.11];
  }
  function finishSignature() {
    lockup.style.removeProperty("opacity");
    lockup.style.removeProperty("translate");
    for (const path of strokes) path.removeAttribute("style");
  }

  const jumpLayer = find(".sw-jump"), landing = find(".sw-landing"), nextStudio = find(".sw-next");
  const jumpCells = [...jumpLayer.children];
  let jumpStart = null, jumpFrame = 0, nudgeFrame = 0, didNudge = false, peek = 0;
  let lastIntent = -Infinity, touchHeld = false;
  function interruptNudge() {
    lastIntent = performance.now();
    cancelAnimationFrame(nudgeFrame);
    nudgeFrame = 0;
  }
  addEventListener("wheel",interruptNudge,{passive:true});
  addEventListener("touchstart",()=>{touchHeld=true;interruptNudge();},{passive:true});
  for (const type of ["touchend","touchcancel"]) addEventListener(type,e=>{touchHeld=e.touches.length>0;interruptNudge();},{passive:true});
  addEventListener("pointerdown",interruptNudge,{passive:true});
  addEventListener("keydown",interruptNudge);
  addEventListener("scroll",()=>{if (!nudgeFrame) lastIntent=performance.now();},{passive:true});
  function landingNudge() {
    if (didNudge || touchHeld || off() || !actWanted || document.hidden || document.fullscreenElement ||
        performance.now()-lastIntent<1450) return;
    const rect = swBoardFrame.getBoundingClientRect();
    if (rect.top<0 || rect.bottom>innerHeight) return;
    const remaining = active ? chapters[3].getBoundingClientRect().top-mast.offsetHeight-height*1.55-3 : Infinity;
    const distance = Math.min(80,innerHeight*.08,remaining);
    if (distance<4) return;
    didNudge = true;
    const origin = scrollY;
    const begin = performance.now();
    let expected = origin;
    function step(now) {
      if (jumpStart===null || document.hidden || off() || Math.abs(scrollY-expected)>2) {
        nudgeFrame=0;
        return;
      }
      const t = unit((now-begin)/440);
      expected = Math.round(origin+distance*(1-(1-t)**3));
      window.scrollTo({top:expected,behavior:"instant"});
      peek = Math.min(42,(scrollY-origin)*.58);
      scheduleJourney();
      nudgeFrame=t<1 ? requestAnimationFrame(step) : 0;
    }
    nudgeFrame=requestAnimationFrame(step);
  }
  function resetLanding() {
    cancelAnimationFrame(jumpFrame);
    cancelAnimationFrame(nudgeFrame);
    jumpFrame=nudgeFrame=0;
    jumpStart=null;
    jumpLayer.hidden=nextStudio.hidden=true;
    paperStage.classList.remove("has-landed");
    for (const {button} of spectators) button.style.removeProperty("translate");
    if (peek) { peek=0; scheduleJourney(); }
  }
  function drawJump(now) {
    if (jumpStart===null) return;
    const elapsed = (now-jumpStart)/1000;
    const size = Math.min(stageHeight*1.04,stageWidth*.35);
    const gap = Math.min(stageWidth*.44,size*2.45);
    const ledge = actCanvas.parentElement.offsetTop+stageHeight;
    const floor = landing.offsetTop+landing.offsetHeight;
    const endSize = Math.min(size,landing.offsetHeight*1.02);
    for (const [i,cell] of jumpCells.entries()) {
      const side = i ? 1 : -1;
      const t = elapsed-i*.19, air = unit((t-.20)/.57);
      const x = stageWidth/2 + side*(blend(gap/2,Math.min(stageWidth*.34,104),air)+Math.sin(Math.PI*air)*stageWidth*.10);
      const y = blend(ledge,floor,air*air)-Math.sin(Math.PI*air)*size*.43;
      const scale = blend(size,endSize,air)/256;
      const pose = t<.20 ? 0 : air<1 ? 1 : t<.97 ? 2 : 3;
      cell.toggleAttribute("data-impact",pose===2);
      cell.style.backgroundPosition=(-256*pose)+'px '+(-256*i)+'px';
      cell.style.transform='translate('+px(x-128)+','+px(y-250)+') scale('+scale+')';
    }
    if (elapsed>=.96 && nextStudio.hidden) {
      if (elapsed < 1.13) playFoley("shoe");
      nextStudio.hidden=false;
      paperStage.classList.add("has-landed");
      landingNudge();
    }
    if (elapsed<1.26) jumpFrame=requestAnimationFrame(drawJump);
    else {
      for (const [i,{button}] of spectators.entries()) {
        button.style.left=px(stageWidth/2+(i ? 1 : -1)*Math.min(stageWidth*.34,104));
        button.style.translate="0 "+px(floor-ledge);
        button.style.height=px(endSize);
        button.style.width=px(endSize*.58);
        button.hidden=false;
      }
    }
  }
  function startLanding(now) {
    if (!watching || jumpStart!==null) return;
    clearTimeout(watchTimer);
    actInk.clearRect(0,0,stageWidth,stageHeight);
    for (const actor of spectators) actor.button.hidden=true;
    jumpStart=now;
    jumpLayer.hidden=false;
    drawJump(now);
  }
  function paintWatch() {
    clearTimeout(watchTimer);
    if (!watching || jumpStart!==null) return;
    const now=performance.now();
    for (const [i,actor] of spectators.entries()) {
      if (now-actor.blinkAt>=180) actor.blinkAt=now+2000+Math.random()*2400;
      if (now < actor.due) continue;
      if (!actor.sequence) {
        if (reelState!=="paused" && reelState!=="buffering") {
          const planted=actor.rest;
          actor.rest=planted===5 || (!planted && i===1) ? 7 : 5;
          actor.sequence=planted ? [[6,225]] : [[4,170],[6,195]];
          actor.step=0;
          actor.priority=0;
        } else { actor.due=Infinity; continue; }
      }
      const key=actor.sequence[actor.step++];
      if (key) {
        actor.pose=key[0];
        actor.due=now+key[1];
      } else {
        actor.pose=actor.rest;
        actor.sequence=null;
        actor.priority=0;
        actor.due=now+idleDelay();
      }
    }
    drawAct(actEnd);
    const next=Math.min(...spectators.map(actor=>actor.due));
    // Sample the quiet movement at animation-cel speed, waking earlier for a gesture key.
    watchTimer=setTimeout(paintWatch,Math.max(1,Math.min(50,Math.ceil(next-performance.now()))));
  }
  function startWatching() {
    if (watching || !actPlaying || actTime<actEnd || !watchSheet.naturalWidth) return;
    watching=true;
    const now=performance.now();
    for (const [i,actor] of spectators.entries()) {
      actor.button.hidden=false;
      actor.breathPhase=Math.random()*Math.PI*2;
      actor.blinkAt=now+700+i*1100+Math.random()*850;
      actor.due=now+2900+i*2300+Math.random()*1000;
    }
    paintWatch();
  }
  function stopWatching() {
    watching=false;
    resetLanding();
    clearTimeout(watchTimer);
    pictureSecond=null;
    pictureRate=1;
    reelState="waiting";
    for (const actor of spectators) {
      actor.button.hidden=true;
      Object.assign(actor,{pose:0,rest:0,sequence:null,priority:0});
    }
  }
  function followReel({event,data}) {
    const seconds=data?.seconds;
    const now=performance.now();
    if (jumpStart!==null && (event==="playing" || event==="seeked")) {
      resetLanding();
      reelState=event==="playing" ? "playing" : "paused";
      sizeAct();
      for (const actor of spectators) actor.button.hidden=false;
      paintWatch();
    }
    if (event==="playbackratechange" && data?.playbackRate>0) {
      pictureSecond=pictureTime(now);
      pictureTick=now;
      pictureRate=data.playbackRate;
      return;
    }
    if (Number.isFinite(seconds)) {
      pictureSecond=seconds;
      pictureTick=now;
    } else if (event==="pause" || event==="bufferstart") {
      pictureSecond=pictureTime(now);
      pictureTick=now;
    }
    if (event==="playing" || event==="bufferend") {
      pictureTick=now;
      reelState="playing";
      for (const actor of spectators) {
        if (!Number.isFinite(actor.due)) actor.due=now+idleDelay();
      }
      if (watching) paintWatch();
    } else if (event==="pause" || event==="bufferstart") {
      if (reelState!=="ended") reelState=event==="pause" ? "paused" : "buffering";
    } else if (event==="ended" && reelState!=="ended") {
      reelState="ended";
      pictureSecond=null;
      startLanding(now);
    } else if (event==="timeupdate" && reelState==="waiting" && seconds>0) {
      reelState="playing";
    }
  }
  for (const [i,actor] of spectators.entries()) {
    const react=(name,priority)=>{
      if (!watching) return;
      if (jumpStart!==null) {
        if (priority===3) playFoley("shoe");
        const cell=jumpCells[i];
        cell.animate([{translate:"0 0"},{translate:"0 -4px",offset:.32},{translate:"0 0"}],
          {duration:310,easing:"ease-out"});
        return;
      }
      if (gesture(actor,name,priority,performance.now()) && priority===3) playFoley("shoe");
      paintWatch();
    };
    actor.button.addEventListener("pointerenter", e=>{
      if (e.pointerType==="mouse") react("notice",2);
    });
    actor.button.addEventListener("click",()=>react(i===0 ? "laugh" : "smile",3));
  }
  function celAt(cues,time) {
    let cel = cues[0][1];
    for (const [at,index] of cues) {
      if (at > time) break;
      cel = index;
    }
    return cel;
  }
  // Centers of the near and far eyes in each registered 256 px drawing.
  // Joe's laughing cel already has closed eyes. Al's fingertip covers his far lens in cel 2.
  const watchEyes=[
    [[177,96,188,99],[177,96,188,98],[177,97,188,100],null,
      [174,85,185,88],[137,62,149,65],[137,68,147,70],[144,60,156,64],
      [153,62,166,65],null,null],
    [[70,87,56,87],[71,85,57,85],[67,84],[69,83,55,83],
      [85,83,72,83],[116,56,103,56],[110,62,96,63],[110,56,95,58],
      [98,70,84,71],null,null]
  ];
  function drawLid(x,y,rx,ry,tilt,closed) {
    actInk.save();
    actInk.translate(x,y);
    actInk.rotate(tilt);
    actInk.beginPath();
    actInk.ellipse(0,0,rx,ry,0,0,2*Math.PI);
    actInk.clip();
    const edge=ry*(2.25*closed-1.12);
    actInk.fillStyle="#dfad88";
    actInk.fillRect(-rx,-ry,2*rx,edge+ry);
    actInk.beginPath();
    const lash=edge-closed*ry*.85;
    actInk.moveTo(-rx,lash-ry*.4);
    actInk.quadraticCurveTo(0,lash+ry*.4,rx,lash);
    actInk.strokeStyle="#422d22";
    actInk.lineWidth=1.45;
    actInk.stroke();
    actInk.restore();
  }
  function drawWatcher(actor,i,x,baseline,scale,now) {
    const phase=now*(2*Math.PI/(i===0 ? 3900 : 4550))+actor.breathPhase;
    const lift=(1-Math.cos(phase))*.5;
    actInk.save();
    actInk.translate(x,baseline);
    const cue=actor.priority>=2 || reelState==="ended" ? null : pictureReaction(i,pictureTime(now));
    actInk.scale(scale,scale*(1+.014*lift));
    if (cue) actInk.transform(1,0,cue.shear,1-cue.compression,0,0);
    actInk.translate(-128,-250);
    const pose=cue?.pose ?? actor.pose;
    actInk.drawImage(watchSheet,pose*256,i*256,256,256,0,0,256,256);
    const elapsed=now-actor.blinkAt, eyes=watchEyes[i][pose];
    if (eyes && elapsed>=0 && elapsed<180) {
      const closed=Math.min(1,elapsed/46,(180-elapsed)/72);
      drawLid(eyes[0],eyes[1],i===0 ? 5.8 : 4.2,i===0 ? 4.7 : 3.3,.2,closed);
      if (eyes.length===4) drawLid(eyes[2],eyes[3],i===0 ? 3.5 : 2,i===0 ? 3.7 : 2.7,.22,closed);
    }
    actInk.restore();
  }
  function drawAct(time) {
    if (!actInk || !castSheet.naturalWidth || !stageWidth) return;
    const w = stageWidth, h = stageHeight, size = Math.min(h*1.04, w*.35);
    const gap = Math.min(w*.44, size*2.45);
    const joe = w/2-gap/2;
    const al = w/2+gap/2;
    const jc = celAt(joeCues,time), ac = celAt(alCues,time);
    const y = h-size*250/256, scale = size/256;
    actInk.clearRect(0,0,w,h);
    if (jumpStart!==null) return;
    if (watching) {
      const now=performance.now();
      for (const [i,actor] of spectators.entries()) {
        drawWatcher(actor,i,i===0 ? joe : al,h,scale,now);
      }
      return;
    }
    actInk.drawImage(castSheet,jc*256,0,256,256,joe-size/2,y,size,size);
    actInk.drawImage(castSheet,ac*256,256,256,256,al-size/2,y,size,size);
    // Palm landmarks in the registered cells retain contact through wind-up and catch.
    const joeHands = [[170,108],[45,193],[229,48],[150,180],[207,107],[69,198],[213,152],[212,109]];
    const alHands = [[91,164],[48,124],[92,119],[45,233],[64,163],[32,67],[75,174],[53,158]];
    const hand = (origin,point) => [origin+(point[0]-128)*scale,y+point[1]*scale];
    let point, angle = 0;
    if (!actPlaying || !player) { reelPencil.hidden=true; return; }
    const flight = unit((time-tossStart)/tossLength);
    if (time < 0) point=writeStudio(time+introLength,hand(joe,joeHands[jc]),size);
    else if (time < 1.09) point=hand(joe,joeHands[jc]);
    else if (time < 1.55) {
      const t=(time-1.09)/.46, from=hand(joe,joeHands[2]), to=hand(al,alHands[1]);
      point=[blend(from[0],to[0],t),blend(from[1],to[1],t)-4*t*(1-t)*size*.25];
      angle=t*Math.PI*2;
    } else if (time < tossStart) {
      point=hand(al,alHands[ac]);
      angle=-.24*easeRange(1.68,1.95,time);
    } else {
      // Throw from Al's extended hands into the opening drawing. The reel's
      // pencil is centered at 41.8% across, 43% down the 16:9 picture.
      const from = hand(al,alHands[5]);
      const destX = frameX + frameWidth*.418, destY = frameY + frameHeight*.43;
      point=[blend(from[0],destX,flight),
        blend(from[1],destY,flight) - 4*flight*(1-flight)*(destY-from[1])*.47];
      angle=-.24*(1-flight) - Math.PI*2*easeRange(0,.96,flight);
    }
    const outline = flight ? easeRange(frameY-size*.08,frameY+frameHeight*.14,point[1]) : 0;
    const depth = easeRange(.10,.95,flight);
    const pencilHeight = blend(size*.24,frameHeight*.25,depth);
    const pencilWidth = pencilHeight * blend(131/220,162/288,outline);
    reelPencil.hidden=time < .36-introLength;
    reelPencil.style.width=px(pencilWidth);
    reelPencil.style.height=px(pencilHeight);
    reelPencil.style.setProperty("--outline",outline);
    reelPencil.style.transform=`translate3d(${px(point[0]-pencilWidth/2)},${px(point[1]-pencilHeight/2)},0) rotate(${angle}rad)`;
    swBoardFrame.style.setProperty("--reel-black",easeRange(1.88,2.30,time));
    if (flight===1 && !contact) playOnContact();
  }
  function paintAct(now) {
    actFrame=0;
    if (!actWanted || !actPlaying) return;
    const previous=actTime;
    actTime=Math.min(actEnd,(now-actStart)/1000-introLength);
    if (previous<0 && actTime>=0) finishSignature();
    if (player && previous<1.55 && actTime>=1.55 && actTime<1.72) playFoley("pencil-catch");
    drawAct(actTime);
    if (actTime<actEnd) actFrame=requestAnimationFrame(paintAct);
    else startWatching();
  }
  function setAct(wanted) {
    actWanted=wanted && !off() && !document.hidden;
    if (!castSheet.naturalWidth || !actInk) return;
    if (actWanted===actPlaying) return;
    actPlaying=actWanted;
    if (actPlaying) paperStage.classList.remove("sw-debut");
    if (actPlaying) {
      actTime=-introLength;
      didNudge=false;
      preparePlayer();
      actStart=performance.now();
      sizeAct();
      actFrame=requestAnimationFrame(paintAct);
    } else {
      cancelAnimationFrame(actFrame);actFrame=0;actTime=actEnd;
      stopWatching();
      finishSignature();
      dismissPlayer();
      drawAct(actTime);
    }
  }
  function sizeAct() {
    stageWidth=actCanvas.clientWidth;stageHeight=actCanvas.clientHeight;
    const pixelRatio=Math.min(devicePixelRatio || 1,2);
    actCanvas.width=Math.round(stageWidth*pixelRatio);actCanvas.height=Math.round(stageHeight*pixelRatio);
    actInk?.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    const size=Math.min(stageHeight*1.04,stageWidth*.35);
    const gap=Math.min(stageWidth*.44,size*2.45);
    for (const [i,actor] of spectators.entries()) {
      const direction=i===0 ? 1 : -1;
      actor.button.style.left=px(stageWidth/2-direction*gap/2+direction*size*.07);
      actor.button.style.width=px(size*.61);
      actor.button.style.height=px(size*.96);
    }
    frameX = swBoardFrame.offsetLeft - actCanvas.parentElement.offsetLeft + swBoardFrame.clientLeft;
    frameY = swBoardFrame.offsetTop - actCanvas.parentElement.offsetTop + swBoardFrame.clientTop;
    frameWidth = swBoardFrame.clientWidth;
    frameHeight = swBoardFrame.clientHeight;
    drawAct(actPlaying ? actTime : actEnd);
    if (jumpStart!==null && performance.now()-jumpStart>1300) drawJump(performance.now());
  }
  new ResizeObserver(sizeAct).observe(actCanvas);
  watchSheet.onload=startWatching;
  castSheet.onload=()=>{paperStage.classList.add("sw-debut");sizeAct();setAct(actWanted);};
  const nearCast=new IntersectionObserver(entries=>{
    if (!entries.some(entry=>entry.isIntersecting)) return;
    const landingArt=new Image();
    landingArt.src="/edition/site-tour/sideways-landing.webp";
    watchSheet.src="/edition/site-tour/sideways-spectators.webp?v=reel-acting-2";
    castSheet.src="/edition/site-tour/sideways-cast.webp?v=watch-reel";nearCast.disconnect();
  },{rootMargin:"120% 0px"});
  nearCast.observe(swCase);
  // The last cel becomes the studio's bone title card. Hold the intact mark
  // before both halves and the room aperture travel along the same fracture.
  const boneSeam = [[196,100],[192,113],[193,134],[186,178],[184,204],[188,235],[194,271],
    [192,281],[196,293],[195,308],[201,321],[198,335],[203,351],[199,366],[202,376],[199,397]];
  function drawBoneScore(t, width, scale) {
    // The point of the pencil follows the same coordinates used to part the print.
    const entry = easeRange(.035,.185,t);
    const draw = easeRange(.185,.41,t);
    const flick = easeRange(.41,.56,t);
    const y = blend(boneSeam[0][1],boneSeam[boneSeam.length-1][1],draw);
    let end = 1;
    while (end < boneSeam.length-1 && boneSeam[end][1] < y) end++;
    const [ax,ay] = boneSeam[end-1], [bx,by] = boneSeam[end];
    const x = blend(ax,bx,(y-ay)/(by-ay));
    const points = [...boneSeam.slice(0,end),[x,y]];
    score.setAttribute("points",points.map(point=>point.join(",")).join(" "));
    score.style.opacity = draw > 0 ? 1-easeRange(.55,.59,t) : 0;
    const tipX = width*.5+(x-192)*scale;
    const tipY = height*.48+(y-250.5)*scale;
    const offscreen = width+12;
    // Lift the graphite off the paper and flick it past the right trim.
    const screenX = blend(blend(offscreen,tipX,entry),width+180,flick*flick);
    const screenY = tipY-(1-entry)*height*.09-height*.17*Math.sin(flick*Math.PI*.80);
    const tilt = 34-12*entry+6*draw+40*flick;
    pencil.style.transform = `translate(${px(screenX)},${px(screenY)}) rotate(${tilt}deg) translate(-18.32%,-95.45%)`;

  }

  let crackArmed = false;
  function paintFracture(t, width) {
    if (t < .32) crackArmed = true;
    if (t >= .50 && crackArmed) {
      crackArmed = false;
      if (t < .60) playFoley("split");
    }
    const finished = t >= .999;
    fracture.hidden = t <= 0 || t >= .78;
    pencil.hidden = t <= .035 || t >= .56;
    if (t <= 0 || finished) return finished ? "none" : "inset(100% 0 0)";

    const spread = easeRange(.50,.78,t);
    // The first opening trails the graphite. Its two edges become the full room reveal.
    const traced = easeRange(.185,.41,t);
    const hairline = Math.min(width*.018,10)*traced;
    const distance = blend(hairline, width*.5 + Math.min(height*.48,350)*.24 + 4, spread);
    const scale = Math.min(height*.48,350)/345;
    if (!pencil.hidden) drawBoneScore(t,width,scale);
    else score.style.opacity = t >= .56 ? 1-easeRange(.56,.59,t) : 0;
    if (!fracture.hidden) {
      const inset = 1-easeRange(.09,.28,t);
      const f = boardBox;
      fracture.style.clipPath = `inset(${px(f.y*inset)} ${px((width-f.x-f.w)*inset)} ${px((height-f.y-f.h)*inset)} ${px(f.x*inset)} round ${px(9*inset)})`;
      paper.style.opacity = easeRange(0,.12,t);
      bone.style.opacity = easeRange(.035,.16,t);
      halves.forEach((half,i) => half.setAttribute("transform", `translate(${(i ? 1 : -1)*distance/scale} 0)`));
    }
    if (!traced) return "inset(100% 0 0)";
    if (spread >= 1) return "none";
    const center = width/2, midY = height*.48;
    const lengthen = easeRange(.41,.57,t);
    const first = boneSeam[0], last = boneSeam[boneSeam.length-1];
    const tipY = blend(first[1],last[1],traced);
    const seam = [[center+(first[0]-192)*scale,blend(midY+(first[1]-250.5)*scale,-2,lengthen)]];
    for (let i=1; i<boneSeam.length; i++) {
      const [x,y] = boneSeam[i], [ax,ay] = boneSeam[i-1];
      const u = unit((tipY-ay)/(y-ay));
      seam.push([center+(blend(ax,x,u)-192)*scale,midY+(blend(ay,y,u)-250.5)*scale]);
      if (u<1) break;
    }
    if (lengthen) seam.push([center+(last[0]-192)*scale,blend(midY+(last[1]-250.5)*scale,height+2,lengthen)]);
    const edgeWidth = i => i===0 || i===seam.length-1 ? distance*lengthen : distance;
    const side = (point,offset) => px(point[0]+offset)+" "+px(point[1]);
    return "polygon("+[...seam.map((p,i)=>side(p,-edgeWidth(i))),...seam.map((p,i)=>side(p,edgeWidth(i))).reverse()].join(",")+")";
  }
  function paintJourney() {
    frame = 0;
    if (!active) {
      studioPanel.style.removeProperty("--studio-exit");
      const room = broadcast.getBoundingClientRect();
      roomScroll(room.bottom>innerHeight*.30 && room.top<innerHeight*.70,
        (mast.offsetHeight - ballcap.getBoundingClientRect().top) / height, true);
      const rect=swBoardFrame.getBoundingClientRect();
      setAct(rect.bottom>innerHeight*.33 && rect.top<innerHeight*.68);
      return;
    }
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
    setAct(distances[2]<height*.18 && distances[3]>height*1.55);
    if (preview) {
      paintPreview(distances, performance.now());
      return;
    }
    const width = run.clientWidth;
    const studioExit = easeRange(0, 1, (top + height - siteIndex.getBoundingClientRect().top) / height);
    studioPanel.style.setProperty("--studio-exit", studioExit.toFixed(3));
    const pastMonitor = -distances[1] / height;
    roomScroll(distances[1] < height*.12 && distances[2] > height*.1, pastMonitor, distances[2] >= height*.86);
    for (let i=1; i<chapters.length; i++) {
      const d = distances[i];
      const raw = unit(1-d/(height*(i === 3 ? 1.65 : .86)));
      const t = raw*raw*(3-2*raw);
      if (raw === progress[i] && !(i===3 && (peek || surfaces[3].hasAttribute("data-peek")))) continue;
      progress[i] = raw;
      let mask = d>0 ? "inset(100% 0 0)" : "none";
      if (i===1) {
        mask = paintRecordExit(raw, width);
        if (raw>.12 && !excerpt.paused) silence();
        if (t>.12) closeVenuePop();
      }
      if (i===2) {
        mask = paintStoryboard(raw,width);
        ballcap.style.setProperty("--desk-exit", t.toFixed(3));
      }
      if (i===3) {
        mask = paintFracture(raw, width);
        if (raw<.68 && !studioAudio.paused) studioAudio.pause();
        const strip = Math.max(0,peek*(1-easeRange(0,.10,raw)));
        surfaces[3].toggleAttribute("data-peek",strip>0);
        swCase.style.setProperty("--landing-peek",px(strip));
        if (strip>0 && raw<.035) {
          const topEdge=top+height-strip-surfaces[3].getBoundingClientRect().top;
          mask="inset("+px(Math.max(0,topEdge))+" 0 0)";
        }
        surfaces[2].style.visibility = raw >= .999 ? "hidden" : "";
      }
      const panel=surfaces[i];
      const arrival = i === 1 ? easeRange(.72,.98,t) : i === 3 ? easeRange(.73,.82,raw) : easeRange(.88,1,raw);
      const exit = i === 1 ? easeRange(.02,.28,t) : easeRange(0,.14,raw);
      panel.style.setProperty("--arrived",arrival.toFixed(3));
      surfaces[i-1].style.setProperty("--leaving",(1-exit).toFixed(3));
      panel.style.clipPath=mask;

    }
  }
  function scheduleJourney() {
    if (!frame) frame=requestAnimationFrame(paintJourney);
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
      // Sweet Babe shares the first 2.05H with #open's pinned 3D Macro Showcase,
      // then holds cleanly flat & playable before the vinyl spins off the platter.
      chapters[0].style.setProperty("--step", px(height * 3.38));
      // Land on the monitor, travel onto the floor, then hold before Sideways enters.
      chapters[1].style.setProperty("--step", px(height * (exitStep ?? 2.94)));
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
    clearRecordExit();


    swBoardFrame.style.removeProperty("transform");
    cutEdge.hidden = true;
    pencil.hidden = true;
    stages.forEach(stage => stage.style.removeProperty("clip-path"));
    fracture.hidden = true;
    if (active) {
      vinylDiameter = Math.max(1, sbDeck.offsetWidth);
      boardBox = measureBoard();
    }
    paintJourney();
  }
  document.addEventListener("visibilitychange",scheduleJourney);
  run.addEventListener("focusin",event=>{
    if (!active || !event.target.matches(":focus-visible")) return;
    const chapter=event.target.closest(".site-case");
    const d=chapter.getBoundingClientRect().top-mast.offsetHeight;
    if (Math.abs(d)>height*.32) window.scrollBy({top:d,behavior:"instant"});
  });
  addEventListener("scroll",scheduleJourney,{passive:true});

  addEventListener("resize",sizeJourney);
  addEventListener("edition:media",sizeJourney);
  const journeyResize = new ResizeObserver(sizeJourney);
  journeyResize.observe(surfaces[0]);
  journeyResize.observe(swBoardFrame);
  if (studio) {
    run.classList.add("studio-route");

    function useStillCut() {
      studioUnavailable = true;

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
