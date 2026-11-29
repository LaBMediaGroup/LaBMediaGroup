(() => {
  "use strict";
  const section = document.querySelector("#sites");
  const backdrop = section.querySelector(".water-backdrop");
  const plate = backdrop.querySelector("img");
  const canvas = backdrop.querySelector("canvas");
  const viewer = document.querySelector("#viewer");
  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");

  const vertex = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = vec2(position.x * .5 + .5, .5 - position.y * .5);
      gl_Position = vec4(position, 0., 1.);
    }`;
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D plate;
    uniform float aspect, imageAspect, seconds, descent, edgePx, canvasHeight;
    uniform vec3 wakes[3];

    // A finite packet of capillary waves travels outward from each touch.
    vec3 wave(vec2 screen, vec3 source) {
      float age = seconds - source.z;
      if (age < 0. || age > 2.6) return vec3(0.);
      vec2 delta = (screen - source.xy) * vec2(aspect, 1.);
      float r = length(delta);
      float front = r - .23 * age;
      float envelope = exp(-front * front * 650.) * exp(-1.45 * age)
                     * smoothstep(0., .075, age);
      float slope = sin(front * 117.) * envelope;
      return vec3(delta / max(.008, r) * slope, slope);
    }

    void main() {
      vec2 cover = min(vec2(1.), vec2(aspect / imageAspect, imageAspect / aspect));
      vec2 crop = uv * cover + (1. - cover) * vec2(.63, .5);
      // As the page descends, the angle of view shifts down into the light.
      vec2 p = .5 + (crop - .5) * (.946 - .02 * descent);
      p.y += .016 * descent;
      float surface = 1. - smoothstep(.10, .69, p.y);
      float crossSea = sin(17. * p.x - 8. * p.y + .53 * seconds);
      float swell = sin(29. * p.y + crossSea * 1.8 - .72 * seconds);
      float capillary = sin(83. * p.y + 23. * p.x - 1.1 * seconds + swell);
      vec3 ripple = wave(uv, wakes[0]) + wave(uv, wakes[1]) + wave(uv, wakes[2]);
      // The narrow meniscus at the split view magnifies the first strip of water.
      float crest = .48 + .19 * sin(uv.x * 5.9 + seconds * .8)
                    + .16 * sin(uv.x * 12.4 - seconds * .62)
                    + .055 * sin(uv.x * 29. + seconds);
      float below = uv.y * canvasHeight - crest * edgePx;
      float rim = 1. - smoothstep(0., max(1., edgePx * .44), below);
      p.y += rim * .016 * edgePx / 22.;
      vec2 bend = vec2(.0023 * swell, .0025 * crossSea + .0017 * capillary) * surface;
      bend += .012 * ripple.xy * cover / vec2(aspect, 1.);
      vec3 light = texture2D(plate, p + bend).rgb;
      light *= 1. + surface * .038 * capillary + .16 * ripple.z;
      light = mix(light, vec3(.78, .87, .80), rim * .30 * min(1., edgePx));
      gl_FragColor = vec4(light * vec3(1. - .21 * descent, 1. - .09 * descent, 1.),
                          edgePx < .1 ? 1. : smoothstep(0., 1., below));
    }`;

  function makeRenderer() {
    const gl = canvas.getContext("webgl", {alpha:true, premultipliedAlpha:false, antialias:false, depth:false, stencil:false});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const triangle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, plate);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    if (gl.getError() !== gl.NO_ERROR) return null;
    const location = name => gl.getUniformLocation(program, name);
    gl.uniform1f(location("imageAspect"), plate.naturalWidth / plate.naturalHeight);
    const aspect = location("aspect"), time = location("seconds"), depth = location("descent");
    const waves = location("wakes[0]"), edge = location("edgePx"), canvasHeight = location("canvasHeight");
    return () => {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform1f(aspect, width / height);
      gl.uniform1f(time, elapsed);
      gl.uniform1f(depth, descent);
      gl.uniform1f(edge, edgeHeight);
      gl.uniform1f(canvasHeight, cssHeight);
      gl.uniform3fv(waves, wakes);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  const wakes = new Float32Array([0,0,-5, 0,0,-5, 0,0,-5]);
  let nextWake = 0, elapsed = 0, previous = 0, frame = 0, visible = false;
  let width = 1, height = 1, cssHeight = 1, edgeHeight = 0, descent = 0, render, attempted = false;
  const opening = document.querySelector("#open");
  const mast = document.querySelector(".mast");
  function measure() {
    const box = backdrop.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / Math.max(1, box.width * box.height)));
    cssHeight = box.height;
    width = Math.max(1, Math.round(box.width * scale));
    height = Math.max(1, Math.round(box.height * scale));
    measureDepth();
  }
  function measureDepth() {
    if (!visible) return;
    const box = section.getBoundingClientRect();
    edgeHeight = 22 * Math.min(1, Math.max(0, (box.top - mast.offsetHeight) / 75));
    // Let water cross the lower portion of the actual opening photograph.
    const lift = Math.min(180, Math.max(0, scrollY) * .30);
    if (render && !window.editionMotionOff() && box.top > -innerHeight)
      opening.style.transform = "translateY(" + lift.toFixed(1) + "px)";
    descent = Math.max(0, Math.min(1, (innerHeight - box.top) / Math.max(1, box.height)));
  }
  function paint(now) {
    elapsed += previous ? Math.min(.08, (now - previous) / 1000) : 0;
    previous = now;
    render();
    if (!backdrop.classList.contains("is-rendered")) backdrop.classList.add("is-rendered");
    frame = requestAnimationFrame(paint);
  }
  function sync() {
    const still = motionQuery.matches || window.editionMotionOff() || navigator.connection?.saveData;
    if (!visible || still || document.hidden || viewer.open || !plate.naturalWidth) {
      cancelAnimationFrame(frame);
      frame = previous = 0;
      if (still) backdrop.classList.remove("is-rendered");
      if (still || !visible) opening.style.removeProperty("transform");
      return;
    }
    if (!attempted) {
      attempted = true;
      try { render = makeRenderer(); } catch { render = null; }
    }
    if (render && !frame) {
      measure();
      frame = requestAnimationFrame(paint);
    }
  }
  section.addEventListener("pointerdown", e => {
    if (!frame || e.target.closest("a, button, summary")) return;
    const r = canvas.getBoundingClientRect();
    wakes.set([(e.clientX-r.left)/r.width, (e.clientY-r.top)/r.height, elapsed], 3 * nextWake);
    nextWake = (nextWake + 1) % 3;
  }, {passive:true});
  let visibilityObserver;
  new ResizeObserver(() => {
    visibilityObserver?.disconnect();
    visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio > 0;
      sync();
    }, {rootMargin: "-" + mast.offsetHeight + "px 0px 0px", threshold: [0, .001]});
    visibilityObserver.observe(section);
  }).observe(mast);
  new ResizeObserver(measure).observe(backdrop);
  addEventListener("scroll", measureDepth, {passive:true});
  addEventListener("edition:media", sync);
  motionQuery.addEventListener("change", sync);
  plate.addEventListener("load", sync);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    render = null;
    frame = previous = 0;
    backdrop.classList.remove("is-rendered");
  });
  canvas.addEventListener("webglcontextrestored", () => { attempted = false; sync(); });
})();
