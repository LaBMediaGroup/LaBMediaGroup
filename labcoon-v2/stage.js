// Stage: two raccoons, one camera angle. Left (or top) is V2, right (or bottom) is the current one.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadFur, makeFur } from '/pond/labcoon/v2/fur.js?v=2';

const $ = s => document.querySelector(s), phone = matchMedia('(max-width: 760px), (pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
// clip name -> matching clip on the current model, walking speed, what he is holding
export const MOVES = {
  idle: { name: 'Stand', old: 'Labcoon_idle' }, walk: { name: 'Walk', old: 'Labcoon_walk', speed: .418 }, scurry: { name: 'Scurry', old: 'Labcoon_trot', speed: 1.19 }, sneak: { name: 'Sneak', y: .28, need: .74, wide: 1.1, old: 'Labcoon_walk', speed: .161 },
  listen: { name: 'Listen', old: 'Labcoon_look_back' }, peek: { name: 'Peek', old: 'Labcoon_sniff', props: ['Card'] }, pull: { name: 'Pull a cap', wide: 1.12, old: 'Labcoon_pry', props: ['Cap', 'Block'] }, inspect: { name: 'Inspect it', y: .36, need: .80, old: 'Labcoon_hold_find', props: ['Cap'] },
  ocarina: { name: 'Play ocarina', y: .36, need: .80, old: 'Labcoon_beg', props: ['Ocarina'] }, wave: { name: 'Wave', old: 'Labcoon_beg' }, swim: { name: 'Swim', y: .30, need: .72, wide: 1.1, old: 'Labcoon_swim', water: 1 },
  dance: { name: 'Dance', old: 'Labcoon_shake' }, sleep: { name: 'Sleep', y: .19, need: .66, wide: 1.0, old: 'Labcoon_sleep_curl' },
};
const canvas = $('#stage'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping;
const BG = new THREE.Color('#ece4dc'); renderer.setClearColor(BG);
let dprCap = Math.min(devicePixelRatio || 1, 2), amount = 1;

function lights(scene) {
  const key = new THREE.DirectionalLight('#fff8f1', 2.15); key.position.set(-1.1, 1.9, 1.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0012; key.shadow.normalBias = .006;
  Object.assign(key.shadow.camera, { left: -.75, right: .75, top: .85, bottom: -.55, near: .5, far: 5 }); key.target.position.set(0, .3, 0); scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#fbf7f4', '#bfaea2', 2.05), rim = new THREE.DirectionalLight('#ffe9d2', 1.5); rim.position.set(1.1, 1.1, -1.5); scene.add(hemi, rim); return { key, hemi, rim };
}
function floorMesh() { // soft ground: cast shadow, contact darkening and faint marks that slide past when he walks
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' }); m.userData = { off: { value: 0 }, marks: { value: 0 }, bg: { value: BG.clone() } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, m.userData); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float off, marks; uniform vec3 bg;').replace('#include <opaque_fragment>', `
      float sh=getShadowMask(); float r=length(vW.xz*vec2(1.,.9)); float c=exp(-dot(vW.xz,vW.xz)/.055)*.16;
      vec2 g=vec2(vW.x,vW.z-off)/.16; vec2 id=floor(g); vec2 j=fract(sin(vec2(dot(id,vec2(12.9,78.2)),dot(id,vec2(39.3,11.1))))*43758.5); float dt=length((fract(g)-.2-.6*j)*vec2(1.,.8)); float mk=smoothstep(.055+.03*j.x,.035,dt)*step(.45,j.y)*marks*smoothstep(1.1,.35,r);
      outgoingLight=bg*(1.-(1.-sh)*.30*smoothstep(.72,.22,r)-c-mk*.13);
#include <opaque_fragment>`);
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>').replace('#include <shadowmask_pars_fragment>\n#include <shadowmask_pars_fragment>', '#include <shadowmask_pars_fragment>'); };
  const f = new THREE.Mesh(new THREE.CircleGeometry(6, 64), m); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; return f;
}
function waterMesh() { // a round of pond for the swim: see-through, with rings where his body meets it
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, on: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float time, on; void main(){ float r=length(w.xz), b=length((w.xz-vec2(0.,.02))*vec2(1.75,1.)); float a=smoothstep(.98,.72,r)*on; if(a<.003) discard;
      float k=sin(b*62.-time*7.)*exp(-pow((b-.42)*5.5,2.)); vec2 q=w.xz*17.; float c=sin(q.x*1.3+time*1.4+sin(q.y*.9+time))*sin(q.y*1.1-time*1.1+sin(q.x*.7)); vec3 v=normalize(cameraPosition-w); float f=pow(1.-max(0.,v.y),3.);
      vec3 col=mix(vec3(.12,.27,.27),vec3(.62,.72,.70),clamp(f*.75+.10*c+.22*k,0.,1.)); gl_FragColor=vec4(col+smoothstep(.72,1.,k)*.16,a*(.62+.25*f));
#include <colorspace_fragment>
}` });
  const g = new THREE.Mesh(new THREE.CircleGeometry(1, 72), m); g.rotation.x = -Math.PI / 2; g.position.y = .215; g.renderOrder = 5; g.visible = false; return g;
}
function studioEnv() { // small softbox room, only used for eye, nose and prop reflections
  const s = new THREE.Scene(), box = (c, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color('#8f8279'); box('#fff', 9, 2.2, 2.6, [-3.2, 3.4, 4.2]); box('#ffe9d8', 3, 1.4, 3, [4.5, 1.8, 2.4]); box('#4a3c36', 1, 12, 12, [0, -3, 0]);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .02).texture; g.dispose(); return t;
}
const env = studioEnv();
function makeView() { const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = .35; const L = lights(scene), floor = floorMesh(); const water = waterMesh(); scene.add(floor, water); return { scene, floor, water, off: 0, ...L }; }
const A = makeView(), B = makeView();
const cam = new THREE.PerspectiveCamera(24, 1, .1, 20), view = { az: Q.has('az') ? +Q.get('az') : .38, el: .10, zoom: 1, tz: 1 };

// ---------- V2 ----------
const actor = { clip: 'idle' };
async function loadV2() {
  const [gltf, fur] = await Promise.all([new GLTFLoader().loadAsync('/pond/labcoon/v2/labcoon-v2.glb?v=2'), loadFur(phone && !Q.has('full') ? '/pond/labcoon/v2/fur-phone.bin' : '/pond/labcoon/v2/fur.bin')]);
  const root = gltf.scene; A.scene.add(root); A.root = root; A.mesh = {}; root.traverse(o => { if (o.isMesh) { A.mesh[o.name] = o; o.castShadow = true; o.receiveShadow = o.name === 'Body' || o.name === 'Jaw'; o.frustumCulled = false; const m = o.material; if (m.name === 'Skin') { m.roughness = .72; m.envMapIntensity = .5; } if (m.name === 'Eye') { m.roughness = .12; m.envMapIntensity = .7; m.clearcoat = 0;
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 nE=normalize(vNormal), vE=normalize(vViewPosition); // big soft catchlight up left, small bounce low right
      float hi=smoothstep(.0135,.0085,distance(nE.xy-vE.xy*.5,vec2(-.20,.27))*.09), lo=smoothstep(.0062,.003,distance(nE.xy-vE.xy*.5,vec2(.17,-.20))*.05)*.35; float edge=smoothstep(.0,.55,dot(nE,vE));
      outgoingLight=mix(outgoingLight*mix(.55,1.,edge),vec3(1.),max(hi,lo));
#include <opaque_fragment>`); }; } } if (o.isBone) A[o.name] = o; });
  A.body = A.mesh.Body; A.fur = makeFur(fur, A.body, { segs: phone ? 3 : 4, width: phone && !Q.has('full') ? 1.42 : 1 }); A.scene.add(A.fur); A.total = fur.count;
  const u = A.fur.material.uniforms; u.keyDir.value.copy(A.key.position).sub(A.key.target.position).normalize(); u.rimDir.value.copy(A.rim.position).normalize(); u.keyCol.value.copy(A.key.color).multiplyScalar(A.key.intensity / Math.PI * 1.08); u.skyCol.value.copy(A.hemi.color).multiplyScalar(A.hemi.intensity / Math.PI); u.gndCol.value.copy(A.hemi.groundColor).multiplyScalar(A.hemi.intensity / Math.PI); u.rimCol.value.copy(A.rim.color).multiplyScalar(A.rim.intensity * .62);
  A.mixer = new THREE.AnimationMixer(root); A.act = {}; for (const c of gltf.animations) A.act[c.name] = A.mixer.clipAction(c);
  setMove(Q.get('move') in MOVES ? Q.get('move') : 'idle', true);
}
// ---------- current LaBcoon, the same file the pond uses, read only ----------
async function loadOld() {
  const [{ KTX2Loader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/KTX2Loader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
  const ktx = new KTX2Loader().setTranscoderPath('/pond/vendor/three/addons/libs/basis/').detectSupport(renderer), gltf = await new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder).loadAsync('/pond/labcoon/labcoon_v07.glb');
  const root = gltf.scene; B.mixer = new THREE.AnimationMixer(root); B.act = {}; for (const c of gltf.animations) B.act[c.name] = B.mixer.clipAction(c);
  // same eyes, fur layers and tone curve the pond gives him, so the comparison is fair
  const coats = [], tone = m => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor.rgb=gl_FragColor.rgb*(2.51*gl_FragColor.rgb+.03)/(gl_FragColor.rgb*(2.43*gl_FragColor.rgb+.59)+.14); gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1./2.2));'); }; m.toneMapped = false; };
  const seen = new Set(); root.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material, n = m?.name || ''; if (n.includes('underfur')) coats.push(o); if (n.startsWith('Corneal')) o.castShadow = false; if (seen.has(m)) return; seen.add(m);
    if (m.transparent && /fur|fibres|hair|strand/i.test(n)) { m.alphaTest = .025; m.opacity = .52; m.depthWrite = false; m.color.multiplyScalar(.74); }
    if (n.startsWith('Iris')) { m.color.multiplyScalar(1.6); m.roughness = .18; } if (n.startsWith('Corneal')) { m.roughness = .05; m.metalness = 0; m.opacity = .07; m.color.setRGB(0, 0, 0); } if (n.startsWith('Lip')) m.color.setRGB(.34, .32, .3); if (/^(Corneal|Iris|Rhinarium)/.test(n)) { m.envMap = env; m.envMapIntensity = n.startsWith('Corneal') ? .55 : n.startsWith('Iris') ? .3 : .45; } tone(m); });
  for (const c of coats) for (let i = 1, L = phone ? 4 : 7; i <= L; i++) { const h = i / L, m = c.material.clone(); m.onBeforeCompile = s => { s.uniforms.shellHeight = { value: h };
    s.vertexShader = 'uniform float shellHeight; varying vec3 vFurPoint;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFurPoint=position; transformed+=normal*(.0027*shellHeight*(1.-smoothstep(.25,.29,abs(position.z))));');
    s.fragmentShader = 'uniform float shellHeight; varying vec3 vFurPoint;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nvec3 cell=floor(vFurPoint*1200.+vec3(shellHeight*.65,0.,0.)); if(fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453)<.41+.53*shellHeight) discard; diffuseColor.rgb*=.91+.13*shellHeight;'); }; tone(m);
    const k = new THREE.SkinnedMesh(c.geometry, m); k.position.copy(c.position); k.rotation.copy(c.rotation); k.scale.copy(c.scale); k.bindMode = c.bindMode; k.bind(c.skeleton, c.bindMatrix); k.frustumCulled = false; k.renderOrder = 1; c.parent.add(k); }
  B.act.Labcoon_idle?.play(); B.mixer.update(0); root.updateMatrixWorld(true);
  const bx = new THREE.Box3(); root.traverse(o => { if (o.isSkinnedMesh) { o.computeBoundingBox(); bx.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  const s = bx.getSize(new THREE.Vector3()), k = .98 / Math.max(s.x, s.z); B.info = { size: s.toArray(), k }; root.scale.setScalar(k); const c = bx.getCenter(new THREE.Vector3()).multiplyScalar(k); const g = new THREE.Group(); root.position.set(-c.x, -bx.min.y * k, -c.z); g.add(root); if (s.x > s.z) g.rotation.y = -Math.PI / 2; B.group = g; B.scene.add(g); setMove(actor.clip, true);
}
export function setMove(n, snap) {
  const M = MOVES[n]; if (!M) return; actor.clip = n; actor.since = 0;
  const go = (V, name) => { const a = V.act?.[name]; if (!a || V.cur === a) return; a.reset().setEffectiveWeight(1).play(); if (V.cur && !snap) { V.cur.crossFadeTo(a, .32, false); } else V.cur?.stop(); V.cur = a; };
  go(A, n); go(B, B.act?.[M.old] ? M.old : 'Labcoon_idle');
  if (A.mesh) for (const p of ['Cap', 'Ocarina', 'Card', 'Block']) if (A.mesh[p]) A.mesh[p].visible = !!M.props?.includes(p);
  if (snap) A.fur?.userData.snap(); document.querySelectorAll('[data-move]').forEach(b => b.setAttribute('aria-pressed', b.dataset.move === n));
}
// ---------- framing ----------
let mode = Q.get('show') || 'both', W = 0, H = 0;
export function setShow(m) { mode = m; document.body.dataset.show = m; document.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === m)); size(); }
function size() { const r = canvas.parentElement.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height); renderer.setPixelRatio(dprCap); renderer.setSize(W, H, false); }
new ResizeObserver(size).observe(canvas.parentElement);
const rects = () => mode !== 'both' ? [[mode === 'old' ? B : A, 0, 0, W, H]] : W > H * .95 ? [[A, 0, 0, Math.ceil(W / 2), H], [B, Math.ceil(W / 2), 0, Math.floor(W / 2), H]] : [[A, 0, Math.floor(H * .42), W, Math.ceil(H * .58)], [B, 0, 0, W, Math.floor(H * .42)]];
function headroom(V) { // the current LaBcoon rears up for some moves: ease the camera back so his head stays in
  V.bones ??= (() => { const b = []; V.group?.traverse(o => o.isBone && b.push(o)); return b.length ? b : undefined; })(); let top = 0; for (const b of V.bones || []) top = Math.max(top, b.matrixWorld.elements[13]);
  const want = Math.max(0, top - .62); return V.rise = (V.rise ?? want) + (want - (V.rise ?? want)) * .12;
}
function frameCam(w, h, V) {
  cam.aspect = w / h; const old = V === B, F = V.fr ??= { y: .435, need: .93, wide: 1.02 }, rise = old ? headroom(V) : 0, need = old ? .80 + rise * 1.15 : F.need, wide = old ? 1.12 : F.wide, pad = old ? 1.10 : 1.17, t = Math.tan(cam.fov * Math.PI / 360), d = Math.max(need * pad / 2 / t, wide * pad / 2 / t / cam.aspect) * view.zoom;
  const y = old ? .27 + rise * .55 : F.y; const f = V.focus ??= new THREE.Vector3(0, y, 0); f.y = y + (view.zoom < 1 && !old ? (1 - view.zoom) * .38 : 0);
  cam.position.set(Math.sin(view.az) * Math.cos(view.el), Math.sin(view.el), Math.cos(view.az) * Math.cos(view.el)).multiplyScalar(d).add(f); cam.lookAt(f); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
// ---------- touch and mouse ----------
const ptr = { x: 0, y: 0, on: -1e9 }, pts = new Map(); let pinch = 0, moved = 0;
canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); moved = 0; });
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = 1 - (e.clientY - r.top) / r.height * 2; ptr.on = performance.now(); const p = pts.get(e.pointerId); if (!p) return;
  if (pts.size === 1) { view.az -= (e.clientX - p[0]) * .009; view.el = Math.min(.9, Math.max(-.02, view.el + (e.clientY - p[1]) * .005)); moved += Math.abs(e.clientX - p[0]) + Math.abs(e.clientY - p[1]); }
  p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.tz = Math.min(1.25, Math.max(.36, view.tz * pinch / d)); pinch = d; moved = 99; }
});
const up = e => { pts.delete(e.pointerId); pinch = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); view.tz = Math.min(1.25, Math.max(.36, view.tz * Math.exp(e.deltaY * .0012))); }, { passive: false });
canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { view.az += k[0]; view.el = Math.min(.9, Math.max(-.02, view.el + k[1])); e.preventDefault(); } if (e.key === '+' || e.key === '=') view.tz = Math.max(.36, view.tz * .85); if (e.key === '-') view.tz = Math.min(1.25, view.tz / .85); });
export const zoomTo = z => { view.tz = z; };
// ---------- his gaze follows you while he is standing around ----------
const LOOK = { idle: 1, wave: .5, walk: .55, inspect: .25 }, qA = new THREE.Quaternion(), qP = new THREE.Quaternion(), eu = new THREE.Euler(), gaze = { x: 0, y: 0 };
function look(dt) {
  const k = (LOOK[actor.clip] || 0) * (performance.now() - ptr.on < 2600 && !pts.size ? 1 : 0), side = mode === 'both' && W > H * .95 ? .5 : 0; let yaw = ((ptr.x + side) * 1.1 + view.az * .8), pit = -(ptr.y - .25) * .42; if (Math.abs(yaw) > 1.7) yaw = 0;
  gaze.x += (THREE.MathUtils.clamp(yaw, -.75, .75) * k - gaze.x) * (1 - Math.exp(-dt * 6)); gaze.y += (THREE.MathUtils.clamp(pit, -.32, .36) * k - gaze.y) * (1 - Math.exp(-dt * 6)); if (Math.abs(gaze.x) + Math.abs(gaze.y) < .002) return;
  const turn = (b, y, p) => { if (!b) return; b.parent.getWorldQuaternion(qP); qA.setFromEuler(eu.set(p, y, 0, 'YXZ')); b.quaternion.premultiply(qP.clone().invert().multiply(qA).multiply(qP)); b.updateMatrixWorld(true); };
  turn(A.Neck, gaze.x * .25, gaze.y * .2); turn(A.Head, gaze.x * .5, gaze.y * .5); turn(A.LeftEye, gaze.x * .38, gaze.y * .5); turn(A.RightEye, gaze.x * .38, gaze.y * .5);
}
// ---------- frame loop, with a governor that thins the coat before it ever stutters ----------
const stat = { ms: 16, n: 0, low: 0, frames: [] }; let last = 0, time = 0, held = Q.has('t');
function shadowTo(V) { const s = V.key.shadow, u = V.fur?.material.uniforms; if (u && s.map) { u.shMap.value = s.map.texture; u.shMat.value.copy(s.matrix); u.shOn.value = 1; } }
export function draw(dt) {
  view.zoom += (view.tz - view.zoom) * (calm ? 1 : 1 - Math.exp(-dt * 7)); time += dt; const sp = MOVES[actor.clip].speed || 0;
  for (const V of [A, B]) { if (!V.mixer) continue; V.mixer.update(dt); const m = V.floor.material.userData; m.off.value -= sp * dt * (V === B ? 1 : 1); const wa = V.water.material.uniforms; wa.time.value = time; wa.on.value += ((MOVES[actor.clip].water ? 1 : 0) - wa.on.value) * Math.min(1, dt * 6); V.water.visible = wa.on.value > .01; m.marks.value += ((sp ? 1 : 0) - m.marks.value) * Math.min(1, dt * 5); }
  { const M = MOVES[actor.clip], F = A.fr ??= { y: .435, need: .93, wide: 1.02 }, k = calm ? 1 : 1 - Math.exp(-dt * 4); F.y += ((M.y ?? .435) - F.y) * k; F.need += ((M.need ?? .93) - F.need) * k; F.wide += ((M.wide ?? 1.02) - F.wide) * k; }
  if (A.root) { A.root.updateMatrixWorld(true); look(dt); A.body.skeleton.update(); A.fur.userData.update(Math.max(dt, 1e-4), time); }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.clear(); renderer.setScissorTest(true);
  for (const [V, x, y, w, h] of rects()) { frameCam(w, h, V); renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); if (V === A && A.fur) { A.fur.material.uniforms.px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / (h * dprCap); shadowTo(A); } renderer.render(V.scene, cam); }
}
function loop(now) {
  requestAnimationFrame(loop); const raw = now - last; last = now; if (document.hidden || raw > 400) return; if (!held) draw(calm && !actor.wanted ? 1e-4 : Math.min(raw / 1000, .05));
  stat.frames.push(raw); if (stat.frames.length > 90) stat.frames.shift(); if (!A.fur || ++stat.n < 90 || Q.has('lock')) return; const med = [...stat.frames].sort((a, b) => a - b)[45]; stat.ms = med;
  if (med > 21) { if (++stat.low > 20) { stat.low = 0; stat.n = 0; if (dprCap > 1.5) { dprCap = 1.5; size(); } else if (amount > .4) { amount = Math.max(.4, amount - .2); A.fur.userData.setAmount(amount); } else if (dprCap > 1) { dprCap = 1; size(); } } } else stat.low = 0;
}
$('#moves').innerHTML = Object.entries(MOVES).map(([k, m]) => `<button type="button" data-move="${k}" aria-pressed="false">${m.name}</button>`).join('');
$('#moves').addEventListener('click', e => { const b = e.target.closest('[data-move]'); if (b) { actor.wanted = true; setMove(b.dataset.move); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-set]'); if (b) setShow(b.dataset.set); const z = e.target.closest('[data-zoom]'); if (z) { view.tz = view.tz < .7 ? 1 : .46; z.setAttribute('aria-pressed', view.tz < .7); } });
setShow(mode); requestAnimationFrame(loop);
const fail = (who, e) => { console.error(e); $(who).hidden = false; };
const ready = Promise.allSettled([loadV2().catch(e => fail('#failNew', e)), loadOld().catch(e => fail('#failOld', e))]).then(() => { document.body.classList.add('ready'); });
window.COON = { MOVES, A, B, view, stat, setMove, setShow, draw, ready, renderer, hold: v => { held = v; }, get dpr() { return dprCap; }, get amount() { return amount; }, setAmount: f => { amount = f; A.fur.userData.setAmount(f); } };
