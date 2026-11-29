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

  const panels = [...document.querySelectorAll(".site-case:not(.case-sweetbabe) .work-panel")];
  // The camera is square by the time a visitor reaches a control.
  const entrances = [[-12,9],[10,-11],[-7,-6]];
  const motion = gsap.matchMedia();
  function mountPanels() {
    motion.revert();
    if (off()) return;
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      panels.forEach((panel,i) => {
        const heading = panel.querySelector("h3");
        const slice = document.createElement("span");
        slice.className = "title-slice";
        slice.setAttribute("aria-hidden","true");
        slice.textContent = heading.textContent;
        heading.append(slice);
        const [yaw, roll] = entrances[i];
        gsap.fromTo(panel, {rotationY:yaw,rotationZ:roll,scale:.84,transformPerspective:1200},
          {rotationY:0,rotationZ:0,scale:1,ease:"none",
           scrollTrigger:{trigger:panel.parentElement,start:"top 98%",end:"top 27%",scrub:true,invalidateOnRefresh:true,
             onUpdate:({progress}) => {
               const flash = Math.max(0,1 - Math.abs(progress - .48) / .17);
               panel.style.setProperty("--slice",Math.round(8*flash)+"px");
               panel.style.setProperty("--scan",(.22*flash).toFixed(2));
             }}});
      });
      return () => panels.forEach(panel => {
        panel.querySelector(".title-slice")?.remove();
        panel.style.removeProperty("--scan");
        panel.style.removeProperty("--slice");
      });
    });
  }
  let wasOff = off(); mountPanels();
  addEventListener("edition:media",() => {
    if (wasOff !== off()) {wasOff=off();mountPanels()}
  });
  const pond = find("#pondWord");
  function lightPond(e) {
    if (off()) return;
    const b=pond.getBoundingClientRect();
    pond.style.setProperty("--pond-x",100*(e.clientX-b.left)/b.width+"%");
    pond.style.setProperty("--pond-y",100*(e.clientY-b.top)/b.height+"%");
  }
  pond.addEventListener("pointerdown",lightPond,{passive:true});
  pond.addEventListener("pointermove",lightPond,{passive:true});

})();
