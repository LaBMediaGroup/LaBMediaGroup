(() => {
  const bench = document.querySelector(".cut-bench");
  const films = window.LAB_WORK?.films;
  if (!bench || !films?.length) return;

  const reel = bench.querySelector(".cut-reel");
  const image = bench.querySelector(".cut-image");
  const screen = bench.querySelector(".cut-screen");
  const title = bench.querySelector(".cut-slate strong");
  const meta = bench.querySelector(".cut-slate small");
  const output = bench.querySelector("output");
  const [previous, next] = bench.querySelectorAll(".cut-transport button");
  const rows = [...document.querySelectorAll("#film-list .film-row")];
  const frames = 24;
  const last = films.length * frames - 1;
  const loaded = new Set();
  const loading = new Set();
  const pad = value => String(value).padStart(2, "0");
  let frame = -1;
  let filmIndex = -1;
  let nearby = false;
  let manual = false;
  let drawRequest = 0;

  function sheetURL(id) {
    return "/edition/cuts/" + id + ".webp";
  }

  function draw(value) {
    const index = Math.floor(value / frames);
    const film = films[index];
    const exposure = value % frames;
    if (index !== filmIndex) {
      rows[filmIndex]?.classList.remove("on-reel");
      rows[index]?.classList.add("on-reel");
      title.textContent = film.title;
      meta.textContent = film.year + " / " + film.tag;
      screen.setAttribute("aria-label", "Watch " + film.title);
      previous.disabled = index === 0;
      next.disabled = index === films.length - 1;
      filmIndex = index;
    }
    if (loaded.has(film.id)) {
      image.style.backgroundImage = 'url("' + sheetURL(film.id) + '")';
      image.style.backgroundSize = "600% 400%";
      image.style.backgroundPosition = (exposure % 6) * 20 + "% " + Math.floor(exposure / 6) * 100 / 3 + "%";
    } else {
      const poster = index === 0 ? "/edition/doorway/open.webp" : film.img;
      image.style.background = 'center / cover no-repeat url("' + poster + '")';
    }
    frame = value;
    reel.setAttribute("aria-valuenow", value);
    reel.setAttribute("aria-valuetext", film.title + ", frame " + (exposure + 1) + " of " + frames);
    output.textContent = pad(index + 1) + " / " + pad(films.length) + " · FR " + pad(exposure + 1);
    if (nearby) loadSheet(film.id);
  }

  function loadSheet(id) {
    if (loaded.has(id) || loading.has(id)) return;
    loading.add(id);
    const sheet = new Image();
    sheet.onload = () => {
      loading.delete(id);
      loaded.add(id);
      if (films[filmIndex].id === id) draw(frame);
    };
    sheet.onerror = () => loading.delete(id);
    sheet.src = sheetURL(id);
  }

  function travel() { return reel.scrollWidth - reel.clientWidth; }
  function seek(value) {
    const target = Math.max(0, Math.min(last, value));
    reel.scrollLeft = target * travel() / last;
    draw(target);
  }
  function readReel() {
    drawRequest = 0;
    const value = Math.max(0, Math.min(last, Math.round(reel.scrollLeft * last / (travel() || 1))));
    if (value !== frame) draw(value);
  }
  reel.addEventListener("scroll", () => {
    if (!drawRequest) drawRequest = requestAnimationFrame(readReel);
  }, { passive: true });

  function changeFilm(offset) {
    manual = true;
    release();
    seek((filmIndex + offset) * frames);
  }
  previous.onclick = () => changeFilm(-1);
  next.onclick = () => changeFilm(1);
  screen.onclick = () => openFilm(films[filmIndex].id, screen);
  reel.setAttribute("aria-valuemax", last);
  reel.addEventListener("keydown", event => {
    const targets = {
      ArrowLeft: frame - 1, ArrowRight: frame + 1, ArrowDown: frame - 1, ArrowUp: frame + 1,
      PageDown: (filmIndex + 1) * frames, PageUp: Math.max(0, filmIndex - 1) * frames, Home: 0, End: last,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    manual = true;
    release();
    seek(targets[event.key]);
  });
  // Touch and trackpads use the browser's own momentum. A mouse pulls the print.
  let drag = null;
  reel.addEventListener("wheel", event => { if (event.deltaX || event.shiftKey) { manual = true; release(); } }, { passive: true });
  reel.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    manual = true;
    release();
    if (event.pointerType !== "mouse") return;
    drag = { x: event.clientX, left: reel.scrollLeft };
    reel.setPointerCapture(event.pointerId);
  });
  reel.addEventListener("pointermove", event => {
    if (drag) reel.scrollLeft = drag.left + drag.x - event.clientX;
  });
  reel.addEventListener("pointerup", event => {
    if (drag && Math.abs(event.clientX - drag.x) < 4) {
      const rect = reel.getBoundingClientRect();
      reel.scrollLeft += event.clientX - rect.left - rect.width / 2;
    }
    drag = null;
  });
  reel.addEventListener("lostpointercapture", () => { drag = null; });

  // Carry the last exposure out of the sticky doorway and into the bench.
  // Its crop changes with the window, so the face keeps its proportions.
  const pin = document.querySelector(".gone-pin");
  const room = pin.querySelector(".room");
  const carry = document.createElement("div");
  carry.className = "cut-carried";
  carry.setAttribute("aria-hidden", "true");
  carry.hidden = true;
  room.after(carry);
  function release() {
    carry.hidden = true;
    pin.classList.remove("giving-frame");
    screen.classList.remove("taking-frame");
  }
  function approach() {
    if (!nearby || manual || window.editionMotionOff() || document.querySelector("#viewer").open) {
      release();
      return;
    }
    const dest = screen.getBoundingClientRect();
    const origin = room.getBoundingClientRect();
    const head = document.querySelector(".mast").offsetHeight;
    const distance = Math.max(0, head - origin.top);
    const landing = Math.min(innerHeight * .38, innerHeight - dest.height - 40);
    const progress = Math.min(1, distance / Math.max(1, dest.top + distance - landing));
    if (progress > 0 && dest.top > landing && origin.bottom < innerHeight + 2) {
      const t = progress * progress * (3 - 2 * progress);
      const between = (a, b) => a + (b - a) * t;
      pin.classList.add("giving-frame");
      screen.classList.add("taking-frame");
      screen.style.setProperty("--label-arrival", Math.max(0, (t - .85) / .15));
      carry.hidden = false;
      const parent = pin.getBoundingClientRect();
      carry.style.transform = "translate3d(" + (between(origin.left, dest.left) - parent.left) + "px," +
        (between(origin.top, dest.top) - parent.top) + "px,0)";
      carry.style.width = between(origin.width, dest.width) + "px";
      carry.style.height = between(origin.height, dest.height) + "px";
      carry.style.backgroundPositionX = (60 - 10 * t) + "%";
    } else {
      release();
    }
    const rewind = Math.max(0, Math.min(1, (landing - dest.top) / (innerHeight * .2)));
    const value = Math.round(rewind * rewind * (3 - 2 * rewind) * (frames - 1));
    if (value !== frame) seek(value);
  }
  bench.hidden = false;
  seek(0);
  const observer = new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    if (nearby) {
      loadSheet(films[filmIndex].id);
      approach();
    }
    else release();
  }, { rootMargin: "100% 0px" });
  observer.observe(bench);
  let approachRequest = 0;
  function requestApproach() {
    if (!nearby || manual || approachRequest) return;
    approachRequest = requestAnimationFrame(() => { approachRequest = 0; approach(); });
  }
  addEventListener("scroll", requestApproach, { passive: true });
  addEventListener("resize", () => { seek(frame); requestApproach(); });
  addEventListener("edition:media", () => {
    if (window.editionMotionOff() || document.querySelector("#viewer").open) release();
    else requestApproach();
  });
})();
