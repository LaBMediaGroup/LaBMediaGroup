"use strict";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const phone = matchMedia("(max-width:720px)");
const viewer = $("#viewer"),
  viewerBody = $("#viewer-body");
// Every film with a playable cut, client work first. The Pandys (YouTube only) lives in the Cut Room.
const filmOrder = ["moz", "brass", "lejuice", "scattered", "gone", "boy", "trail", "lookout"];
const films = filmOrder.map((id) => window.LAB_WORK.films.find((film) => film.id === id)).filter((film) => film && film.full);
const sites = ["sweetbabe", "ballcap", "sideways", "splitbone"].map((id) =>
  window.LAB_WORK.websites.find((site) => site.id === id),
);
const siteNames = [
  "Sweet Babe",
  "Ballcap Productions",
  "Sideways Studios",
  "Splitbone",
];
let paused = false,
  soundOn = false,
  audioContext,
  lastTrigger,
  viewerTimer;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
const stopMotion = () => reduced.matches || paused;
function button(label, className) {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  if (className) el.className = className;
  return el;
}
function still(src, alt = "") {
  const img = new Image();
  img.alt = alt;
  img.loading = "lazy";
  img.src = src;
  return img;
}
// Short contact sounds share the context unlocked by the masthead Sound button.
let foleyNoise;
const activeFoley = new Set();
const lastFoley = new Map();
function playFoley(kind) {
  const ctx = audioContext;
  if (!soundOn || ctx?.state !== "running" || document.hidden || document.querySelector("dialog[open]")) return;
  const now = ctx.currentTime;
  if (now - (lastFoley.get(kind) ?? -Infinity) < .30) return;
  lastFoley.set(kind, now);

  function strike(source, voice, level, delay, duration, attack) {
    const gain = ctx.createGain();
    const start = now + delay;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    voice.connect(gain).connect(ctx.destination);
    activeFoley.add(source);
    source.onended = () => {
      activeFoley.delete(source);
      source.disconnect();
      voice.disconnect();
      gain.disconnect();
    };
    source.start(start);
    source.stop(start + duration);
  }
  function knock(high, low, level, duration, delay = 0) {
    const body = ctx.createOscillator();
    body.frequency.setValueAtTime(high, now + delay);
    body.frequency.exponentialRampToValueAtTime(low, now + delay + duration);
    strike(body, body, level, delay, duration, .002);
  }
  function brush(hz, level, duration, attack, delay = 0) {
    if (!foleyNoise) {
      foleyNoise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .25), ctx.sampleRate);
      const samples = foleyNoise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const grain = ctx.createBufferSource();
    grain.buffer = foleyNoise;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = hz;
    band.Q.value = .72;
    grain.connect(band);
    strike(grain, band, level, delay, duration, attack);
  }
  switch (kind) {
    case "record-seat":
      brush(1280, .17, .13, .035);
      knock(320, 135, .18, .095, .055);
      break;
    case "stylus":
      knock(1850, 790, .11, .016);
      brush(2300, .12, .12, .004, .009);
      break;
    case "pencil-catch":
      knock(1100, 670, .13, .033);
      knock(1660, 890, .054, .029, .019);
      break;
    case "split":
      brush(2100, .15, .046, .002);
      knock(750, 340, .09, .038, .011);
      break;
    case "shoe":
      brush(920, .19, .13, .02);
      knock(270, 155, .11, .065, .032);
      break;
    case "switch":
      brush(2600, .16, .039, .003);
      break;
  }
}
$("#sound").onclick = async () => {
  if (!audioContext) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audioContext = new Audio();
  }
  soundOn = !soundOn;
  if (soundOn) {
    await audioContext.resume();
    playFoley("switch");
  } else {
    for (const source of activeFoley) source.stop();
    await audioContext.suspend();
  }
  $("#sound small").textContent = soundOn ? "On" : "Off";
  $("#sound").setAttribute("aria-pressed", String(soundOn));
  $("#sound").setAttribute(
    "aria-label",
    soundOn ? "Mute sound" : "Enable sound",
  );
};
function media() {
  window.dispatchEvent(new Event("edition:media"));
}
$("#motion").onclick = () => {
  paused = !paused;
  $("#motion").setAttribute("aria-pressed", String(paused));
  $("#motion").textContent = paused ? "Resume motion" : "Pause motion";
  document.documentElement.classList.toggle("motion-paused", paused);
  media();
  ScrollTrigger.refresh();
};
reduced.addEventListener("change", () => {
  media();
  ScrollTrigger.refresh();
});
function openViewer(title) {
  clearTimeout(viewerTimer);
  lastTrigger = document.activeElement;
  $("#viewer-title").textContent = title;
  viewerBody.replaceChildren();
  viewer.showModal();
  media();
  $("#close-viewer").focus({ preventScroll: true });
}
// Name just the selected card and the live viewer for the two snapshots.
let projectTransfer;
function transferProject(from, to, update, returning = false) {
  projectTransfer?.skipTransition();
  if (from.matches(".case-open") || to.matches(".case-open") || stopMotion() || !document.startViewTransition || document.hidden) {
    update();
    return;
  }
  const root = document.documentElement;
  root.classList.add("project-transfer");
  root.classList.toggle("project-return", returning);
  from.style.viewTransitionName = "lab-project";
  const transition = document.startViewTransition(() => {
    from.style.viewTransitionName = "";
    update();
    to.style.viewTransitionName = "lab-project";
  });
  projectTransfer = transition;
  transition.finished.finally(() => {
    if (projectTransfer !== transition) return;
    projectTransfer = null;
    from.style.viewTransitionName = to.style.viewTransitionName = "";
    root.classList.remove("project-transfer", "project-return");
  });
}
let siteTrigger = null;
let closingProject = false;
function closeViewer() {
  if (!siteTrigger) return viewer.close();
  if (closingProject) return;
  closingProject = true;
  transferProject(viewer, siteTrigger, () => viewer.close(), true);
}
viewer.addEventListener("cancel", event => {
  if (!siteTrigger) return;
  event.preventDefault();
  closeViewer();
});
$("#close-viewer").onclick = closeViewer;
viewer.addEventListener("click", (e) => {
  if (e.target === viewer) {
    const r = viewer.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeViewer();
  }
});
viewer.addEventListener("close", () => {
  if (viewer.open) return;
  siteTrigger = null;
  closingProject = false;
  clearTimeout(viewerTimer);
  viewerBody.querySelectorAll("video").forEach((v) => {
    v.pause();
    v.removeAttribute("src");
    v.load();
  });
  viewerBody.replaceChildren();
  lastTrigger?.focus({ preventScroll: true });
  media();
});
function openSite(i, trigger) {
  const site = sites[i];
  openViewer(siteNames[i]);
  lastTrigger = trigger;
  const foot = document.createElement("div");
  foot.className = "view-foot";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  const mode = button("Watch recording", "view-mode");
  foot.append(status, mode);
  function show(recorded) {
    clearTimeout(viewerTimer);
    viewerBody.replaceChildren();
    const surface = document.createElement(recorded ? "video" : "iframe");
    surface.className = "site-frame";
    viewerBody.append(surface, foot);
    if (recorded) {
      status.textContent = "Recorded walkthrough";
      mode.textContent = "Try live site";
      surface.controls = true;
      surface.playsInline = true;
      surface.muted = true;
      surface.src = phone.matches
        ? "/title-sequence/previews/" + site.id + ".mp4"
        : site.vid;
      surface.play().catch(() => {});
    } else {
      status.textContent = "Opening live site…";
      mode.textContent = "Watch recording";
      surface.title = siteNames[i] + " live website";
      surface.setAttribute(
        "sandbox",
        "allow-scripts allow-same-origin allow-forms allow-presentation",
      );
      viewerTimer = setTimeout(() => show(true), 9500);
      surface.onload = () => {
        if (surface.isConnected) {
          clearTimeout(viewerTimer);
          status.textContent = "Live site";
        }
      };
      surface.onerror = () => {
        if (surface.isConnected) show(true);
      };
      surface.src = site.links[0][1];
    }
    mode.onclick = () => show(!recorded);
  }
  show(false);

}
for (const project of all("[data-site], [data-tour-open]")) {
  const i = sites.findIndex((site) => site.id === (project.dataset.site || project.dataset.tourOpen));
  project.onclick = () => {
    if (viewer.open) return;
    transferProject(project, viewer, () => {
      siteTrigger = project;
      openSite(i, project);
    });
  };
}
function openFilm(id, trigger) {
  const f = films.find((f) => f.id === id);
  if (!f) return;
  openViewer(f.title);
  lastTrigger = trigger;
  const section = document.createElement("div");
  section.className = "screening " + id + "-film";
  const player = document.createElement("video");
  player.controls = true;
  player.playsInline = true;
  player.poster = f.img;
  player.muted = !soundOn;
  player.src = f.full;
  const aside = document.createElement("aside");
  const meta = document.createElement("small");
  meta.textContent = f.year + " / " + f.tag;
  const title = document.createElement("h3");
  title.textContent = f.title;
  const line = document.createElement("p");
  line.textContent = f.line;
  aside.append(meta, title, line);
  if (id === "brass") {
    const art = still(f.img);
    art.className = "film-detail";
    aside.prepend(art);
  }
  const credit = document.createElement("dl");
  f.cred.forEach(([k, v]) => {
    const dt = document.createElement("dt"),
      dd = document.createElement("dd");
    dt.textContent = k;
    dd.textContent = v;
    credit.append(dt, dd);
  });
  aside.append(credit);
  section.append(player, aside);
  viewerBody.append(section);
  player.play().catch(() => {});
  const starts = {
    lejuice: "inset(0 30% 0 30%)",
    moz: "inset(0 0 0 92%)",
    brass: "polygon(0 0, 5% 0, 0 100%, 0 100%)",
  };
  const ends = {
    brass: "polygon(0 0,100% 0,100% 100%,0 100%)",
  };
  if (!stopMotion())
    section.animate(
      [
        { clipPath: starts[id] },
        { clipPath: ends[id] || "inset(0% 0% 0% 0% round 0px)" },
      ],
      { duration: 390, easing: "cubic-bezier(.15,.7,.2,1)" },
    );
}
films.forEach((f) => {
  const row = button("", "film-row");
  row.dataset.film = f.id;
  const frame = document.createElement("span");
  frame.className = "film-frame";
  const duration = document.createElement("span");
  duration.className = "film-runtime";
  duration.textContent = f.runtime;
  frame.append(still(f.indexStill || f.img), duration);

  const title = document.createElement("strong");
  title.textContent = f.title;
  const year = document.createElement("small");
  year.textContent = f.year;
  const hook = document.createElement("span");
  hook.className = "film-hook";
  hook.textContent = f.shortLine || f.line;
  row.setAttribute("aria-label", "Play " + f.title + ", " + f.runtime);
  hook.id = "film-hook-" + f.id;
  row.setAttribute("aria-describedby", hook.id);
  row.append(frame, title, year, hook);
  $("#film-list").append(row);
});
all("[data-film]").forEach(
  (el) => (el.onclick = () => openFilm(el.dataset.film, el)),
);
// Open the footer slash into the Scattered tunnel, then follow the real link.
const ballcapCredit = $(".film-credit");
let ballcapCut;
function clearBallcapCut() {
  ballcapCut?.remove();
  ballcapCut = null;
}
window.addEventListener("pagehide", clearBallcapCut);
window.addEventListener("pageshow", clearBallcapCut);
ballcapCredit.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || stopMotion() || !Element.prototype.animate) return;
  event.preventDefault();
  if (ballcapCut) return;

  const slash = ballcapCredit.querySelector(".bp-mark i").getBoundingClientRect();
  const x = slash.left + slash.width / 2;
  const y = slash.top + slash.height / 2;
  const tilt = .27;
  function aperture(top, bottom, halfWidth) {
    const a = x + (y - top) * tilt, b = x + (y - bottom) * tilt;
    return `polygon(${a-halfWidth}px ${top}px,${a+halfWidth}px ${top}px,${b+halfWidth}px ${bottom}px,${b-halfWidth}px ${bottom}px)`;
  }
  const fullWidth = Math.max(x, innerWidth - x) + innerHeight * tilt + 2;
  const frames = [
    { clipPath: aperture(slash.top, slash.bottom, 2) },
    { clipPath: aperture(0, innerHeight, 13), offset: .38 },
    { clipPath: aperture(0, innerHeight, fullWidth) },
  ];
  const cut = document.createElement("div");
  cut.className = "ballcap-cut";
  cut.setAttribute("aria-hidden", "true");
  const tunnel = document.createElement("div");
  cut.append(tunnel);
  document.body.append(cut);
  ballcapCut = cut;
  const timing = { duration: 340, easing: "cubic-bezier(.48,.02,.22,1)", fill: "both" };
  cut.animate(frames, timing);
  const photo = tunnel.animate(frames, { ...timing, delay: 38 });
  function follow() {
    if (ballcapCut !== cut) return;
    location.assign(ballcapCredit.href);
    // Restore the page if navigation is stopped while the destination loads.
    setTimeout(() => { if (ballcapCut === cut) clearBallcapCut(); }, 1200);
  }
  photo.finished.then(follow, follow);
});
window.editionMotionOff = stopMotion;
document.addEventListener("visibilitychange", media);
media();
window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
