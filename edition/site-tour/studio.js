// Each sheet holds eight successive camera frames. The transparent edge in the
// opening frames follows the projected edge of Sweet Babe's display wall.
export function studioCrossing(panel, onFailure) {
  const canvas = document.createElement("canvas");
  canvas.className = "studio-crossing";
  canvas.setAttribute("aria-hidden", "true");
  panel.append(canvas);
  const ctx = canvas.getContext("2d");
  const sheets = new Map();
  let progress = 0, format, width, height, enabled = false, nearby = false;
  let lastFrame = -1;

  function load(index) {
    if (index < 0 || index > 17 || sheets.has(index)) return;
    const img = new Image();
    sheets.set(index, img);
    img.onload = () => {
      if (sheets.get(index) === img) draw();
    };
    img.onerror = () => { if (enabled && sheets.get(index) === img) onFailure(); };
    img.src = "/edition/site-tour/studio/" + format + "-" + String(index).padStart(2, "0") + ".webp";
  }
  function draw() {
    if (!enabled || !nearby || !ctx) return;
    // Start at the moving jamb, accelerate across the set, then let the
    // last few metres settle as the film image becomes the working slider.
    const travel = Math.min(1, progress / .94);
    const frame = Math.round(10 + 133 * travel * (1.32 - .32 * travel));
    const index = Math.floor(frame / 8);
    for (const old of sheets.keys()) {
      if (Math.abs(index - old) > 1) sheets.delete(old);
    }
    load(index);
    load(index + 1);
    load(index - 1);
    const img = sheets.get(index);
    if (!img?.complete || !img.naturalWidth || !canvas.width || !canvas.height || lastFrame === frame) return;
    const sw = img.naturalWidth / 4, sh = img.naturalHeight / 2;
    const scale = Math.max(canvas.width / sw, canvas.height / sh);
    const w = sw * scale, h = sh * scale;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, (frame % 4) * sw, (Math.floor(frame / 4) % 2) * sh, sw, sh,
      (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    lastFrame = frame;
  }
  function size(on) {
    enabled = on && !!ctx;
    canvas.hidden = !enabled;
    if (!enabled) {
      sheets.clear();
      lastFrame = -1;
      canvas.width = canvas.height = 0;
      return;
    }
    const w = panel.clientWidth, h = panel.clientHeight;
    const next = w / h < .85 ? "portrait" : "wide";
    if (next !== format) {
      format = next;
      lastFrame = -1;
      sheets.clear();
      panel.closest(".work-run").querySelector(".film-wipe > img").src =
        "/edition/site-tour/studio/" + format + "-land.webp";
    }
    if (w !== width || h !== height || !canvas.width) {
      width = w;
      height = h;
      const density = Math.min(devicePixelRatio || 1, 960 / w, 720 / h);
      canvas.width = Math.max(1, Math.round(w * density));
      canvas.height = Math.max(1, Math.round(h * density));
      lastFrame = -1;
    }
    draw();
  }
  new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    if (nearby) draw();
    else { sheets.clear(); lastFrame = -1; }
  }, { rootMargin: "110% 0px" }).observe(panel.closest("article"));
  return { size, paint(value) { progress = value; draw(); } };
}
