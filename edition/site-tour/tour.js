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
  let angle = 0, lastSound = -Infinity, drag = null, dragged = false;
  function turn(degrees) {
    angle = (angle + degrees) % 360;
    deck.style.setProperty("--turn", angle + "deg");
    if (sound.getAttribute("aria-pressed") !== "true" || performance.now()-lastSound < 95) return;
    const sample = scratches[Number(degrees > 0)];
    sample.currentTime = 0;
    sample.play().catch(() => {});
    lastSound = performance.now();
  }
  function needle(e) {
    const b = deck.getBoundingClientRect();
    return Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2)*180/Math.PI;
  }
  deck.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = needle(e);
    dragged = false;
    deck.setPointerCapture(e.pointerId);
  });
  deck.addEventListener("pointermove", e => {
    if (drag === null || !deck.hasPointerCapture(e.pointerId)) return;
    const next = needle(e), delta = (next-drag+540)%360-180;
    if (Math.abs(delta) < 1) return;
    drag = next; dragged = true; turn(delta);
  });
  deck.addEventListener("lostpointercapture", () => {drag = null});
  deck.addEventListener("click", () => {if (!dragged) turn(28); dragged=false});
  deck.addEventListener("keydown", e => {
    if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
    e.preventDefault(); turn(e.key === "ArrowLeft" ? -18 : 18);
  });
  function showPlayback() {
    play.setAttribute("aria-pressed", String(!excerpt.paused));
    play.textContent = excerpt.paused ? "Play live excerpt" : "Pause excerpt";
  }
  play.addEventListener("click", () => {
    if (!excerpt.paused) return excerpt.pause();
    if (sound.getAttribute("aria-pressed") !== "true") sound.click();
    excerpt.play().catch(() => {play.textContent = "Retry live excerpt"});
  });
  excerpt.addEventListener("play",showPlayback);
  excerpt.addEventListener("pause",showPlayback);
  function silence() {excerpt.pause(); scratches.forEach(sample => sample.pause())}
  new MutationObserver(() => {
    if (sound.getAttribute("aria-pressed") !== "true") silence();
  }).observe(sound,{attributes:true,attributeFilter:["aria-pressed"]});
  new IntersectionObserver(([e]) => {if (!e.isIntersecting) silence()}).observe(deck);
  document.addEventListener("visibilitychange", () => {if (document.hidden) silence()});

  const wipe = find(".wipe-control");
  wipe.addEventListener("input", () => wipe.parentElement.style.setProperty("--divide",wipe.value+"%"));

  const archive = {
    games:[["jokesonwho","Jokes on Who"],["the-ultimate-pregame-board-game","The Ultimate Pre-Game Board Game"]],
    story:[["detroit-chinatown","Detroit Chinatown"],["ghostdrive","Ghost Drive"]]
  };
  let category = "games", artwork = 0, turnPage;
  function flip() {
    const frames = archive[category];
    const [slug,title] = frames[artwork];
    const cel = find(".animation-cel");
    cel.querySelector("img").src = "/edition/site-tour/"+slug+".webp";
    cel.querySelector("figcaption").textContent = title;
    find(".strip-echo").src = "/edition/site-tour/"+frames[1-artwork][0]+".webp";
    turnPage?.cancel();
    if (!off()) turnPage = cel.animate([
      {transform:"rotate(-7deg) translateX(7%) rotateY(-15deg)"},
      {transform:"rotate(-4deg)"}
    ],{duration:280,easing:"cubic-bezier(.16,.7,.3,1)"});
  }
  const categories = [...document.querySelectorAll("[data-category]")];
  categories.forEach(button => button.addEventListener("click", () => {
    if (category === button.dataset.category) return;
    category = button.dataset.category; artwork = 0;
    categories.forEach(b => b.setAttribute("aria-pressed",String(b===button)));
    flip();
  }));
  find(".next-art").addEventListener("click",() => {artwork=1-artwork;flip()});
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
  const modes = { beaker: "Beaker cut", fly: "Fly-through", side: "Side door" };
  const requested = new URLSearchParams(location.search).get("motion");
  const studio = requested === "studio";
  let crossing, studioUnavailable = false;
  const comparing = Object.hasOwn(modes,requested);
  let preview = comparing && requested !== "beaker" ? requested : null;
  const glassMask = find("#glass-aperture use");
  const rim = find(".glass-rim");
  const cel = find(".animation-cel");
  let artworkBox;
  let cameraY, lastPaint = 0;
  const progress = new Array(chapters.length);
  const previousLeave = new Array(chapters.length);
  let lastSeam;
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
  // Light from the tunnel appears in a glass silhouette at the spindle.
  function openGlass(t, center, width) {
    const reach = Math.hypot(Math.max(center.x,width-center.x),Math.max(center.y,height-center.y));
    const mark = deck.offsetWidth*.67/440;
    const scale = mark*easeRange(0,.30,t) + (reach/85)*easeRange(.31,1,t)**2;
    const pose = `translate(${center.x} ${center.y}) scale(${scale}) translate(-620 -355)`;
    glassMask.setAttribute("transform",pose);
    rim.setAttribute("transform",pose);
    rim.setAttribute("stroke-width",1.8/Math.max(.001,scale));
    rim.style.opacity = easeRange(0,.12,t)*(1-easeRange(.47,.78,t));
    deck.style.setProperty("--exit-scale",1+.18*t);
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
  function measureArtwork() {
    const img = cel.querySelector("img"), box = img.getBoundingClientRect();
    const panel = surfaces[2].getBoundingClientRect();
    const rot = new DOMMatrix(getComputedStyle(cel).transform);
    return {x:box.left+box.width/2-panel.left, y:box.top+box.height/2-panel.top,
      w:img.offsetWidth,h:img.offsetHeight,cos:rot.a,sin:rot.b};
  }
  // A slit across the printed cel opens to its four corners, then the room
  // carries those corners to the edges of the viewport.
  function unfoldRoom(t,width) {
    const b = artworkBox;
    const unfold = easeRange(0,.42,t), expand = easeRange(.32,1,t);
    const points = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy]) => {
      const x = sx*b.w/2, y = sy*b.h/2*unfold;
      return px(blend(b.x+x*b.cos-y*b.sin,sx>0?width:0,expand))+" "+
        px(blend(b.y+x*b.sin+y*b.cos,sy>0?height:0,expand));
    });
    return "polygon("+points.join(",")+")";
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
    const center = {x:deck.offsetLeft,y:deck.offsetTop};
    const seam = width * Number(wipe.value) / 100;
    for (let i=1; i<chapters.length; i++) {
      const d = distances[i];
      const raw = unit(1-d/(studio && i===1 ? height*1.8 : span));
      const t = raw*raw*(3-2*raw);
      if (t === progress[i] && (i !== 2 || lastSeam === seam)) continue;
      progress[i] = t;
      let mask = d>0 ? "inset(100% 0 0)" : "none";
      const studioCut = studio && i === 1;
      if (studioCut) {
        if (!studioUnavailable) crossing?.paint(raw);
        surfaces[0].toggleAttribute("data-past-record", raw > .30);
        // The tunnel plate registers with the final camera frame. Give the
        // still and its controls the last part of the scroll to take over.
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
        openGlass(t,center,width);
        if (t>.6 && !excerpt.paused) silence();
        if (t>0 && t<1) mask = 'url("#glass-aperture")';
      }
      if (i===2) {
        lastSeam = seam;
        if (t>0 && t<1) mask = splitSeam(t,seam,width);
      }
      if (i===3) {
        if (t>0 && t<1) mask = unfoldRoom(t,width);
        surfaces[i].style.setProperty("--room-entry",1+.085*(1-t));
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
    height=surfaces[0].offsetHeight;
    // A short screen needs ordinary scroll travel to reach every control.
    active=!off() && height<=innerHeight-mast.offsetHeight+2;
    run.style.setProperty("--panel-height",px(height));
    run.style.setProperty("--step",px(height*(preview ? 2.06 : 1.32)));
    run.style.setProperty("--overlap",px(preview ? previewSpan() : height*.86));
    if (studio) {
      chapters[0].style.setProperty("--step",px(height*2.56));
      chapters[1].style.setProperty("--overlap",px(height*1.8));
    }
    crossing?.size(active && !studioUnavailable);
    progress.fill(undefined);
    cameraY = undefined;
    run.classList.toggle("with-camera",active);
    surfaces.forEach(panel=>{
      for (const property of ["opacity","pointer-events","clip-path","transform","transform-origin","--arrived","--leaving","--room-entry"])
        panel.style.removeProperty(property);
    });
    deck.style.removeProperty("--exit-scale");
    rim.style.opacity = 0;
    if (active) {
      artworkBox = measureArtwork();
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
