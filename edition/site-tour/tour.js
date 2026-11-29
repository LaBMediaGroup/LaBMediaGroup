// Each exhibit gives the visitor one of the project's own interactions.
(() => {
  const find = selector => document.querySelector(selector);
  const off = () => window.editionMotionOff();
  const sound = find("#sound");
  const section = find("#sites");
  section.addEventListener("focusin", event => {
    if (!off() && section.classList.contains("approaching") && event.target.closest(".case-sweetbabe,.projects-head")) section.scrollIntoView();
  });
  find(".index-shortcut").addEventListener("click", () => {find(".site-picker").open = true});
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
  const sheet = find(".animation-cel");
  let frame = 0, active = false, height = 0;

  const unit = x => Math.max(0, Math.min(1,x));
  const blend = (a,b,t) => a+(b-a)*t;
  const px = n => n.toFixed(2)+"px";
  function easeRange(a,b,t) {
    const k=unit((t-a)/(b-a));
    return k*k*(3-2*k);
  }
  function paintJourney() {
    frame = 0;
    if (!active) return;
    const top = mast.offsetHeight;
    const distances = chapters.map(el => el.getBoundingClientRect().top-top);
    const width = run.clientWidth;
    const span = height*.86;
    const center = {x:deck.offsetLeft,y:deck.offsetTop};
    for (let i=1; i<chapters.length; i++) {
      const d = distances[i];
      const raw = unit(1-d/span);
      const t = raw*raw*(3-2*raw);
      let mask = d>0 ? "inset(100% 0 0)" : "none";
      if (i===1) {
        // The first light in the tunnel grows out of the record's spindle.
        const far = Math.hypot(Math.max(center.x,width-center.x),Math.max(center.y,height-center.y))+2;
        const radius = deck.offsetWidth/2;
        if (t>.6 && !excerpt.paused) silence();
        deck.style.setProperty("--exit-scale", String(blend(1,far/radius,t)));
        if (t>0 && t<1) mask = "circle("+px(far*t)+" at "+px(center.x)+" "+px(center.y)+")";
      }
      if (i===2 && t>0 && t<1) {
        // Both sides of the comparison split at the visitor's last slider position.
        const seam = width*Number(wipe.value)/100;
        const a=seam*(1-t), b=blend(seam,width,t), skew=width*.035*Math.sin(t*Math.PI);
        mask="polygon("+px(a+skew)+" 0,"+px(b+skew)+" 0,"+px(b-skew)+" 100%,"+px(a-skew)+" 100%)";
      }
      if (i===3 && t>0 && t<1) {
        // The artwork's tilted centerline opens into a view of the studio.
        const card=sheet.getBoundingClientRect(), panel=surfaces[2].getBoundingClientRect();
        const cx=card.left-panel.left+card.width/2, cy=card.top-panel.top+card.height/2;
        const half=sheet.offsetWidth*.48, angle=-4*Math.PI/180;
        const corners=[[-1,0,0],[1,width,0],[1,width,height],[-1,0,height]];
        mask="polygon("+corners.map(([side,x,y]) =>
          px(blend(cx+side*half*Math.cos(angle),x,t))+" "+px(blend(cy+side*half*Math.sin(angle),y,t))).join(",")+")";
      }
      const panel=surfaces[i];
      panel.style.setProperty("--arrived",easeRange(.72,.98,t).toFixed(3));
      panel.style.setProperty("--camera-scale",String(blend(1.19,1,t)));
      panel.style.setProperty("--camera-yaw", ((i===2 ? 12 : -8)*(1-t)).toFixed(2)+"deg");
      surfaces[i-1].style.setProperty("--out-scale",String(1+t*(i===3 ? .6 : .15)));
      surfaces[i-1].style.setProperty("--out-roll",String((i===3 ? 4 : 0)*t)+"deg");
      surfaces[i-1].style.setProperty("--leaving", (1-easeRange(.02,.28,t)).toFixed(3));
      panel.style.clipPath=mask;
      panel.style.transform=(d>0 && d<span) ? "translateY("+px(-d)+")" : "";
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
    run.style.setProperty("--step",px(height*1.32));
    run.classList.toggle("with-camera",active);
    if (active) paintJourney();
    else {
      surfaces.forEach(panel=>{
        for (const property of ["clip-path","transform","--arrived","--leaving","--camera-scale","--camera-yaw","--out-scale","--out-roll"])
          panel.style.removeProperty(property);
      });
      deck.style.removeProperty("--exit-scale");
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
  sizeJourney();
})();
