/* LaBcoon's den: one real 3D room. The room was modelled and lit in Blender (Sideband Handoffs/20261223-duet-playground/den/build).
   Every light in it was rendered as its own picture from the camera's own spot and laid back over the real shapes, so turning a
   lamp on here is just adding that picture in. LaBcoon himself is the pond's own body.js, used as he is. */
import * as THREE from 'three';
import {loadBody} from '/pond/labcoon/v3/body.js?v=1';

const HERE = '/a/playground/den/', V3 = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const LAMPS = ['day', 'sun', 'lamp', 'bulbs', 'loft'];
// what the window does to the room: how strong each light is, and its colour
const SKY = [
  {k: 'day', sky: [1, 0, 0], day: [.94, 1, 1, 1], sun: [.95, 1, .97, .92], bulbs: .8, beam: .055, hemi: ['#f3f1ea', '#a58a6c', 2.15], key: ['#fff1dc', 1.75]},
  {k: 'golden', sky: [0, 1, 0], day: [.36, 1.10, .86, .74], sun: [1.75, 1.25, .74, .40], bulbs: 3, beam: .17, hemi: ['#ffdcb4', '#9a6c48', 1.45], key: ['#ffb163', 2.5]},
  {k: 'night', sky: [0, 0, 1], day: [.085, .50, .68, 1.2], sun: [.085, .50, .72, 1.25], bulbs: 13, beam: .03, hemi: ['#d9b08c', '#6d4a31', .95], key: ['#ffbe7a', 1.35]},
];
const PREMISES = [
  "Two strangers wait at a bus stop. One knows the buses aren't running today.", 'Someone finds an old letter they never sent. They decide to mail it today.',
  'Two old friends meet for coffee. One doesn\u2019t recognize the other.', 'A late-night diner has only two customers. They\u2019re clearly avoiding each other.',
  'A taxi driver\u2019s last fare of the night asks to go nowhere in particular.', 'Two people play a card game in silence. The winner doesn\u2019t celebrate.',
  "Someone watches their neighbor's routine through a window. Today, the routine changed.", 'Two strangers share an umbrella in a sudden downpour. Neither speaks.',
  'A photographer reviews old photos on a camera they just found in a closet.', 'Someone is packing a suitcase. They keep unpacking it and starting over.',
];
const AGX = /* glsl */`
vec3 agxCurve(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
vec3 film(vec3 c){ // the same soft film curve the room was lit through in Blender
  const mat3 A=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),B=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
  const mat3 I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859),O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
  c=I*(A*max(c,0.));c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);c=agxCurve(c);
  c=pow(max(c,0.),vec3(1.27));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.20;
  c=B*pow(max(O*c,0.),vec3(2.2));c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}`;
const COONTONE = 'gl_FragColor.rgb=gl_FragColor.rgb*(2.51*gl_FragColor.rgb+.03)/(gl_FragColor.rgb*(2.43*gl_FragColor.rgb+.59)+.14); gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1./2.2));';

const get = async (u, as, signal) => { const r = await fetch(u, {signal}); if (!r.ok) throw new Error(u + ' ' + r.status); return r[as](); };
const picture = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u; });

export async function startRoom({canvas, stage, layout, version = '1', onTap, onReady, fromPond = false}) {
  const tall = layout === 'tall', coarse = matchMedia('(max-width: 760px), (pointer: coarse)').matches, stop = new AbortController(), v = '?v=' + version;
  const VIEWS = ['pond-day', 'pond-golden', 'pond-night', 'step-day', 'step-golden', 'step-night'];
  const [J, blob, ...all] = await Promise.all([get(`${HERE}${layout}.json${v}`, 'json', stop.signal), get(`${HERE}${layout}.bin${v}`, 'arrayBuffer', stop.signal), ...LAMPS.map(l => picture(`${HERE}${layout}-${l}.webp${v}`)), ...VIEWS.map(l => picture(`${HERE}${l}.webp${v}`))]), pics = all.slice(0, LAMPS.length);
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor('#2a1c13');
  const dprMax = Math.min(devicePixelRatio || 1, 2); let dpr = dprMax; renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene(), junk = [], own = x => (junk.push(x), x);
  const T = Object.fromEntries(LAMPS.map((l, i) => { const t = own(new THREE.Texture(pics[i])); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; renderer.initTexture(t); return [l, t]; }));

  // ---------- cameras: the one the pictures were taken from, and the one you look through ----------
  const at = new V3(...J.cam.target), home = new V3(...J.cam.pos), D = J.cam.dist, plateCam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(J.plate[1] / 2 / D)), J.plate[0] / J.plate[1], .5, 12);
  plateCam.position.copy(home); plateCam.lookAt(at); plateCam.updateMatrixWorld(); plateCam.updateProjectionMatrix();
  const cam = new THREE.PerspectiveCamera(20, 1, .5, 12); cam.position.copy(home); cam.lookAt(at);
  const VP = new THREE.Matrix4().multiplyMatrices(plateCam.projectionMatrix, plateCam.matrixWorldInverse);

  // ---------- the room ----------
  const L = J.loftrect, S = J.scale, U = {VP: {value: VP}, ph: {value: J.tex.plate / J.tex.h}, loftR: {value: new THREE.Vector4(...L)}, night: {value: 0}};
  for (const l of LAMPS) { U['t_' + l] = {value: T[l]}; U['w_' + l] = {value: new V3()}; }
  const VERT = 'uniform mat4 VP,rest;varying vec4 q;varying vec3 lp;void main(){vec3 p=position*SCALE;lp=p;q=VP*(rest*vec4(p,1.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}';
  const SUM = `uniform sampler2D ${LAMPS.map(l => 't_' + l).join()};uniform vec3 ${LAMPS.map(l => 'w_' + l).join()};uniform vec2 shift;uniform vec4 loftR;uniform float ph;uniform mat4 VP,rest;varying vec4 q;varying vec3 lp;
    vec3 un(sampler2D t,vec2 u){return pow(texture2D(t,u).rgb,vec3(2.4));}
    vec2 spot(){vec2 u=q.xy/q.w*.5+.5;return vec2(u.x,1.-u.y);}
    vec3 room(vec2 u){vec2 a=vec2(u.x,u.y*ph)+shift;vec3 c=un(t_day,a)*w_day+un(t_sun,a)*w_sun+un(t_lamp,a)*w_lamp+un(t_bulbs,a)*w_bulbs;c*=1.62;vec2 o=(u-loftR.xy)/loftR.zw;vec2 e=smoothstep(0.,.30,o)*smoothstep(0.,.30,1.-o);if(e.x*e.y>0.)c+=un(t_loft,o)*w_loft*e.x*e.y;return c;}
    float grain(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5)/255.-.5/255.;}` + AGX;
  const I4 = new THREE.Matrix4();
  const paint = (extra = {}, body = 'vec3 c=room(spot());') => own(new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {...U, shift: {value: new THREE.Vector2()}, rest: {value: I4}, ...extra}, defines: {SCALE: '.000125'}, vertexShader: VERT, fragmentShader: Object.keys(extra).filter(k => extra[k].glsl).map(k => `uniform ${extra[k].glsl} ${k};`).join('') + SUM + `void main(){${body}gl_FragColor=vec4(film(c)+grain(gl_FragCoord.xy),1.);}`}));
  const shape = p => { const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(blob, p.pos, p.v * 4), 4)); g.setIndex(new THREE.BufferAttribute(p.big ? new Uint32Array(blob, p.idx, p.i) : new Uint16Array(blob, p.idx, p.i), 1)); return g; };
  const roomMesh = new THREE.Mesh(shape(J.parts.Room), paint()); roomMesh.frustumCulled = false; scene.add(roomMesh);
  const part = {};
  const mat4 = m => new THREE.Matrix4().set(...m.flat());
  function mover(name, extra, body) {
    const p = J.parts[name], rest = mat4(p.m), hold = new THREE.Group(), move = new THREE.Group(), m = paint({rest: {value: rest}, shift: {value: new THREE.Vector2(...p.shift)}, ...extra}, body), mesh = new THREE.Mesh(shape(p), m);
    mesh.frustumCulled = false; hold.matrixAutoUpdate = false; hold.matrix.copy(p.parent ? mat4(J.parts[p.parent].m).invert().multiply(rest) : rest); hold.add(move); move.add(mesh); (p.parent ? part[p.parent].move : scene).add(hold); return part[name] = {hold, move, mesh, m};
  }
  mover('Stick'); mover('Needle'); mover('Cups', {tint: {value: new V3(.70, .17, .045), glsl: 'vec3'}}, 'vec3 c=tint*(w_day*.62+w_lamp*.25+w_bulbs*3.)*(.72+lp.y*22.);'); mover('Drone'); for (let i = 0; i < 4; i++) mover('Prop' + i);
  mover('Door', {dim: {value: 1, glsl: 'float'}}, 'vec3 c=room(spot())*dim;');
  mover('Cover', {bare: {value: 0, glsl: 'float'}}, 'vec3 c=room(spot());if(bare>.5)c=vec3(.52,.33,.14)*(w_day*.62+w_lamp*.35+w_bulbs*3.);');
  const pageC = document.createElement('canvas'); pageC.width = 420; pageC.height = 430; const pg = pageC.getContext('2d'), pageT = own(new THREE.CanvasTexture(pageC)); pageT.colorSpace = THREE.NoColorSpace;
  mover('Page', {ink: {value: pageT, glsl: 'sampler2D'}, up: {value: 0, glsl: 'float'}}, 'if(lp.y+up<.104)discard;vec3 c=room(spot());vec4 k=texture2D(ink,vec2(lp.x/.21+.5,(lp.y-.106)/.215));c*=k.rgb;');
  // the take number: a clean bit of slate, with the new digit on it
  const takeC = document.createElement('canvas'); takeC.width = takeC.height = 128; const tk = takeC.getContext('2d'), takeT = own(new THREE.CanvasTexture(takeC)); takeT.colorSpace = THREE.NoColorSpace;
  { const s = J.slate, m = mat4(s.m), px = s.w / 1100, g = own(new THREE.PlaneGeometry(180 * px, 190 * px)), sm = paint({rest: {value: m}, ink: {value: takeT, glsl: 'sampler2D'}, blank: {value: new V3((775 - 550) * px, (350.5 - 300) * px, 0), glsl: 'vec3'}}, `vec4 b=VP*(rest*vec4(blank,1.));vec2 u=b.xy/b.w*.5+.5;vec3 c=room(vec2(u.x,1.-u.y));float k=texture2D(ink,(lp.xy-vec2(${((920 - 550) * px).toFixed(5)},${((350.5 - 308) * px).toFixed(5)}))/vec2(${(180 * px).toFixed(5)},${(190 * px).toFixed(5)})+.5).a;c=mix(c,vec3(.62,.36,.07)*(w_day*.62+w_sun*.02+w_lamp*.55+w_bulbs*.35),k);`);
    sm.uniforms.rest = {value: m}; g.translate((920 - 550) * px, (350.5 - 308) * px, .0008); sm.defines = {SCALE: '1.'}; const q = new THREE.Mesh(g, sm); q.matrixAutoUpdate = false; q.matrix.copy(m); q.frustumCulled = false; q.visible = false; scene.add(q); part.Take = q; }

  // ---------- outside the window: pictures of his real 3D pond (explore.html), by day, at golden hour and at night ----------
  const [wx, wy, wz, wr] = J.win, out = VIEWS.map((_, i) => { const t = own(new THREE.Texture(all[LAMPS.length + i])); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; renderer.initTexture(t); return t; });
  const skyM = own(new THREE.ShaderMaterial({uniforms: {s: {value: new V3(1, 0, 0)}, time: {value: 0}, a: {value: out[0]}, b: {value: out[1]}, c: {value: out[2]}}, vertexShader: 'varying vec2 p,u;void main(){p=position.xy;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 s;uniform float time;uniform sampler2D a,b,c;varying vec2 p,u;
    float h2(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5);}
    void main(){float up=smoothstep(-.03,.03,p.y),low=1.-smoothstep(-.10,-.07,p.y);
      vec2 w=u+vec2(sin(p.y*210.+time*1.3)*.0016+sin(p.y*90.-time*.8)*.0012,0.)*low;                       // the water moves a little
      vec3 day=texture2D(a,w).rgb,gold=texture2D(b,w).rgb,nite=texture2D(c,w).rgb;
      float d=length((p-vec2(.135,-.005))*vec2(1.,1.1));gold+=vec3(1.,.62,.26)*(exp(-d*9.)*.62+smoothstep(.036,.031,d)*.7*step(-.036,p.y));
      gold+=vec3(1.,.55,.22)*exp(-abs(p.x-.135)*26.)*low*(.16+.10*sin(p.y*330.+time*2.));
      vec2 g=floor(p*74.);nite+=up*step(.982,h2(g))*smoothstep(.42,.1,length(fract(p*74.)-.5))*(.45+.4*sin(time*1.7+h2(g+3.)*40.));
      float m=length(p-vec2(.12,.155));vec2 cr=floor(p*52.);nite=mix(nite,vec3(.93,.90,.78)*(.90+.10*h2(cr)),smoothstep(.045,.041,m));nite+=vec3(.42,.48,.60)*exp(-m*11.)*.5+vec3(.40,.46,.55)*exp(-abs(p.x-.12)*30.)*low*(.13+.08*sin(p.y*300.+time*1.6));
      gl_FragColor=vec4(day*s.x+gold*s.y+nite*s.z,1.);}`}));
  const sky = new THREE.Mesh(own(new THREE.PlaneGeometry(1.0, .767)), skyM); sky.position.set(wx * 1.04, wy + .005, wz - .42); scene.add(sky);
  // ---------- outside the door: the bank of the same pond, laid over a bit of ground and a backdrop so he can walk out onto it ----------
  const [ox, oy, oz, oR, oTurn] = J.door, doorAt = new V3(ox, oz, -oy), doorIn = new V3(Math.sin(oTurn), 0, Math.cos(oTurn)), yard = new THREE.Group(); yard.position.copy(doorAt); yard.rotation.y = oTurn; yard.visible = false; scene.add(yard);
  { const c = doorAt.clone().project(plateCam), e = doorAt.clone().add(new V3(0, oR, 0)).project(plateCam), ry = Math.abs(e.y - c.y) * 1.22;
    const m = own(new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {s: skyM.uniforms.s, VP: {value: VP}, mid: {value: new THREE.Vector2(c.x, c.y)}, half_: {value: new THREE.Vector2(ry / plateCam.aspect, ry)}, a: {value: out[3]}, b: {value: out[4]}, c: {value: out[5]}}, vertexShader: 'uniform mat4 VP;varying vec4 q;varying float deep;void main(){vec4 w=modelMatrix*vec4(position,1.);q=VP*w;deep=-position.z;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform vec3 s;uniform vec2 mid,half_;uniform sampler2D a,b,c;varying vec4 q;varying float deep;void main(){vec2 u=clamp((q.xy/q.w-mid)/half_*.5+.5,0.,1.);gl_FragColor=vec4((texture2D(a,u).rgb*s.x+texture2D(b,u).rgb*s.y+texture2D(c,u).rgb*s.z)*mix(.45,1.,smoothstep(0.,.22,deep)),1.);}'}));
    const back = new THREE.PlaneGeometry(2.4, 1.5), floor = new THREE.PlaneGeometry(2.4, .74).rotateX(-Math.PI / 2); back.translate(0, .3, -.74); floor.translate(0, .008 - oz, -.37); for (const g of [back, floor]) yard.add(new THREE.Mesh(own(g), m)); }

  // ---------- a shaft of light with dust in it, and halos round the lamps ----------
  const sunDir = new V3(...(tall ? [.20, -1.55, 1.10] : [.66, -.98, 1.22])).normalize(), beamG = own(new THREE.BufferGeometry());
  { const n = 40, pos = [], u = [], ix = [], w = new V3(); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; w.set(wx + Math.cos(a) * wr * .93, wy + Math.sin(a) * wr * .93, wz + .05); const k = -w.y / sunDir.y; pos.push(w.x, w.y, w.z, w.x + sunDir.x * k, .02, w.z + sunDir.z * k); u.push(i / n, 0, i / n, 1); if (i < n) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } beamG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); beamG.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); beamG.setIndex(ix); }
  const beamM = own(new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {k: {value: 0}, col: {value: new THREE.Color('#ffd9a0')}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;uniform vec3 col;varying vec2 u;void main(){float a=(1.-u.y)*(1.-u.y)*smoothstep(0.,.10,u.y)*(.72+.28*sin(u.x*37.));gl_FragColor=vec4(col*a*k,1.);}'}));
  const beam = new THREE.Mesh(beamG, beamM); beam.renderOrder = 6; scene.add(beam);
  const MN = coarse ? 34 : 70, mG = own(new THREE.BufferGeometry()), mp = new Float32Array(MN * 3), ms = new Float32Array(MN); for (let i = 0; i < MN; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * wr * .85, t = .12 + Math.random() * .75, k = t * wy / -sunDir.y; mp.set([wx + Math.cos(a) * r + sunDir.x * k, wy + Math.sin(a) * r + sunDir.y * k, wz + .05 + sunDir.z * k], i * 3); ms[i] = Math.random() * 60; }
  mG.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mG.setAttribute('sd', new THREE.BufferAttribute(ms, 1));
  const moteM = own(new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {k: beamM.uniforms.k, col: beamM.uniforms.col, time: skyM.uniforms.time, px: {value: 1}}, vertexShader: 'attribute float sd;uniform float time,px;varying float a;void main(){vec3 p=position+vec3(sin(time*.13+sd)*.05,sin(time*.09+sd*2.)*.06,cos(time*.11+sd)*.04);a=.35+.65*sin(time*.6+sd*3.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=px*(1.6+1.6*fract(sd));}', fragmentShader: 'uniform float k;uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col*max(0.,a)*smoothstep(.5,.1,d)*k*4.,1.);}'}));
  const motes = new THREE.Points(mG, moteM); motes.frustumCulled = false; motes.renderOrder = 7; scene.add(motes);
  const haloT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.10, '#fffffff0'); g.addColorStop(.17, '#ffffff70'); g.addColorStop(.42, '#ffffff22'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return own(new THREE.CanvasTexture(c)); })();
  const halo = (p, size, col) => { const s = new THREE.Sprite(own(new THREE.SpriteMaterial({map: haloT, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0}))); s.position.set(...p); s.scale.setScalar(size); s.renderOrder = 8; scene.add(s); return s; };
  const bulbs = J.bulbs.map(p => halo([p[0], p[1] + .02, p[2] + .03], .17, '#ffbf78'));
  const lampAt = new V3(0, 0, .07).applyMatrix4(mat4(J.lamp.m)), lampGlow = halo(lampAt.toArray(), .85, '#ffc47e'), loftGlow = halo([J.loft[0], J.loft[1] - .02, J.loft[2] + .14], .62, '#ffcf95');

  // ---------- state ----------
  const st = {sky: 0, lamp: 0, loft: 0, take: 1, page: -1, wind: null, open: 0, fly: 0, door: 0}, cur = {sky: new V3(1, 0, 0), lamp: 0, loft: 0, needle: 0, door: 0, stick: 0, cover: 0, lift: 0, spin: 0, page: 0, cup: .8, mph: 6}, W0 = {}; let time = 0;
  const mix3 = f => SKY[0].sky && f;
  function light(dt) {
    const k = 1 - Math.exp(-dt * 3.2), aim = SKY[st.sky].sky; cur.sky.x += (aim[0] - cur.sky.x) * k; cur.sky.y += (aim[1] - cur.sky.y) * k; cur.sky.z += (aim[2] - cur.sky.z) * k;
    cur.lamp += (st.lamp - cur.lamp) * (1 - Math.exp(-dt * 9)); cur.loft += (st.loft - cur.loft) * (1 - Math.exp(-dt * 5));
    const s = [cur.sky.x, cur.sky.y, cur.sky.z], sum = f => SKY.reduce((a, q, i) => a + f(q) * s[i], 0), stopdown = 1 - .42 * cur.lamp;
    const put = (l, f, d) => U['w_' + l].value.set(sum(q => q[f][0] * q[f][1]), sum(q => q[f][0] * q[f][2]), sum(q => q[f][0] * q[f][3])).multiplyScalar(S[l] * d);
    put('day', 'day', stopdown); put('sun', 'sun', 1 - .25 * cur.lamp); const b = sum(q => q.bulbs); U.w_bulbs.value.setScalar(S.bulbs * b * (1 - .15 * cur.lamp)); U.w_lamp.value.setScalar(S.lamp * cur.lamp * (.62 + .25 * cur.sky.z)); U.w_loft.value.setScalar(S.loft * (.16 + cur.loft * 1.15));
    skyM.uniforms.s.value.copy(cur.sky); beamM.uniforms.k.value = sum(q => q.beam); beamM.uniforms.col.value.setRGB(1, lerp(.80, .95, s[2]), lerp(.50, 1.2, s[2]) + s[0] * .3);
    const dark = .20 + .55 * s[1] * .6 + .8 * s[2]; for (const h of bulbs) h.material.opacity = .42 + dark * .55; lampGlow.material.opacity = cur.lamp * .85; loftGlow.material.opacity = cur.loft * (.16 + .25 * s[2]);
    return {s, sum};
  }

  // ---------- LaBcoon ----------
  const spot = new V3(J.spot[0], .012, J.spot[2]), bx = J.bed.map(p => p[0]), bz = J.bed.map(p => p[2]), BED = new V3((Math.min(...bx) + Math.max(...bx)) / 2 - (tall ? .02 : .03), tall ? .055 : .068, tall ? .52 : .50);
  const C = {root: null, body: null, want: 'idle', pos: spot.clone(), yaw: 0, face: 0, path: null, then: null, busy: 0, last: 0, bed: false, look: new THREE.Vector2(), gaze: new THREE.Vector2(), alive: 0, trip: 0, away: false};
  const hemi = new THREE.HemisphereLight('#fff', '#a58a6c', 2), key = new THREE.DirectionalLight('#fff', 1.6), rim = new THREE.DirectionalLight('#ffd9b0', .8); key.position.set(-.8, 1.5, 1.4); rim.position.set(wx, wy + .4, wz); scene.add(hemi, key, key.target, rim, rim.target);
  const blobM = own(new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, uniforms: {k: {value: 0}}, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){float d=dot(u,u);float a=k*(.62*exp(-d*5.5)+.30*exp(-d*2.2))*smoothstep(1.,.6,d);gl_FragColor=vec4(mix(vec3(1.),vec3(.20,.11,.07),a),1.);}'}));
  const blobMesh = new THREE.Mesh(own(new THREE.PlaneGeometry(.52, .62)), blobM); blobMesh.rotation.x = -Math.PI / 2; blobMesh.renderOrder = 1; scene.add(blobMesh);
  const coon = {actions: {}, envMats: [], mixer: null, clip: 'idle', swimming: false, asleep: false};
  const ONCE = new Set(['wave', 'shake', 'sniff', 'look_back', 'beg', 'sleepy_yawn', 'wake_stretch', 'listen', 'moon', 'wash', 'settle_curl', 'draw']);
  function play(n, fade = .28) { const a = coon.actions[n]; if (!a || coon.clip === n && C.cur === a) return; a.reset().setEffectiveWeight(1); a.setLoop(ONCE.has(n) ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = true; a.play(); if (C.cur) C.cur.crossFadeTo(a, fade, false); C.cur = a; coon.clip = n; }
  const long = n => coon.actions[n]?.getClip().duration || 1;
  function act(n, secs) { play(n); C.busy = secs ?? long(n); }
  const yawTo = p => Math.atan2(p.x - C.pos.x, p.z - C.pos.z);
  function go(to, then, run) { let way = [to].flat(); if (way.length === 1 && way[0] !== byDoor && way[0] !== outside && depth(C.pos) < .45) way = [...route.slice().reverse(), ...way]; const [first, ...more] = way; C.path = first.clone(); C.more = more; C.run = run; C.then = then; C.busy = 0; }
  function getUp(next) { if (C.away) return stay(next); if (!C.bed) return next(); coon.asleep = false; act('wake_stretch'); C.queue = () => { C.bed = false; C.pos.y = spot.y; go(spot, next); }; }
  // where he goes and what he does about each thing you touch
  const face = p => Math.atan2(p.x - C.pos.x, p.z - C.pos.z), mid = k => J.tools[k].reduce((a, p) => a.add(new V3(...p)), new V3()).divideScalar(8);
  const M = Object.fromEntries(Object.keys(J.tools).map(k => [k, mid(k)]));
  const near = tall ? {story: new V3(.10, .012, .16), notebook: new V3(.06, .012, .12), home: spot, away: new V3(.14, .012, .30)} : {story: new V3(.27, .012, .36), notebook: new V3(.08, .012, .28), home: spot, away: new V3(.40, .012, .38), slate: new V3(-.36, .012, .52)};
  const turnTo = (p, k = .60) => { C.face = clamp(face(p), -Math.PI * k, Math.PI * k); };
  // the round door: over to it, open it, out. Anything else you touch on the way calls him back
  const byDoor = doorAt.clone().addScaledVector(doorIn, .29).setY(spot.y), outside = doorAt.clone().addScaledVector(doorIn, -.46).setY(spot.y), route = tall ? [new V3(.20, .012, .02)] : [new V3(.78, .012, .12), new V3(1.05, .012, -.02)];
  const depth = p => (p.x - doorAt.x) * doorIn.x + (p.z - doorAt.z) * doorIn.z;               // how far into the room from the door
  function stay(next) { C.trip++; C.away = false; C.queue = null; C.busy = 0; if (depth(C.pos) < .12) go(byDoor, () => { st.door = 0; next(); }, true); else { st.door = 0; next(); } }
  function leave() {
    C.last = 0; const n = ++C.trip; return new Promise(ok => {
      const done = () => ok(n === C.trip), late = setTimeout(done, 11000), end = () => { clearTimeout(late); setTimeout(done, 120); };
      if (!C.root) { st.door = 1; clearTimeout(late); setTimeout(done, 900); return; }
      if (C.away) { C.away = false; if (depth(C.pos) < .12) { C.away = true; return end(); } }
      getUp(() => { if (n !== C.trip) return; C.away = true; const ahead = C.pos.distanceTo(byDoor) < .5 ? [byDoor] : [...route.filter(p => p.x > C.pos.x), byDoor]; go(ahead, () => { C.face = Math.atan2(-doorIn.x, -doorIn.z); st.door = 1; C.busy = .62; C.queue = () => go(outside, () => { C.face = Math.atan2(-doorIn.x, -doorIn.z); C.busy = 1e6; end(); }, true); }, true); });
    });
  }
  const REACT = {
    golden: () => { turnTo(M.golden, .60); act(st.sky === 2 ? 'moon' : 'listen'); },
    room: () => { turnTo(M.room, .35); act(st.lamp ? 'dance' : 'sleepy_yawn', st.lamp ? 4.4 : undefined); },
    loft: () => { const f = () => { turnTo(M.loft, .55); act('sniff'); }; near.loft ? go(near.loft, f) : f(); },
    slate: () => { if (C.pos.distanceTo(M.slate) < 1.0) go(near.away, () => { turnTo(M.slate, .5); act('listen'); }, true); else { turnTo(M.slate, .5); act('listen'); } },
    story: () => go(near.story, () => { turnTo(M.story, .62); act('listen'); }),
    weather: () => { turnTo(M.weather, .60); act('look_back'); },
    guide: () => { const f = () => { turnTo(M.guide, .5); act('beg'); }; near.guide ? go(near.guide, f) : f(); },
    notebook: () => go(near.notebook, () => { turnTo(M.notebook, .60); act('sniff'); }),
    board: () => go(spot, () => { C.face = 0; act('sniff'); }),
    labcoon: () => { C.face = 0; act('wave'); },
  };
  const IDLE = ['listen', 'sniff', 'wash', 'look_back', 'ocarina', 'wave', 'draw'];
  function think(dt) {
    C.last = C.playing ? 0 : C.last + dt; if (C.path) {
      const d = Math.hypot(C.path.x - C.pos.x, C.path.z - C.pos.z); if (C.more?.length && d < .10) { C.path = C.more.shift().clone(); } else if (d < .012) { C.path = null; const f = C.then; C.then = null; C.face = 0; play('idle'); f?.(); }
      else { const speed = C.run ? .595 : .209, want = yawTo(C.path), off = Math.atan2(Math.sin(want - C.yaw), Math.cos(want - C.yaw)); C.face = want; play(C.run ? 'trot' : 'walk', .18); if (Math.abs(off) < .9) { const s = Math.min(d, speed * dt); C.pos.x += (C.path.x - C.pos.x) / d * s; C.pos.z += (C.path.z - C.pos.z) / d * s; } }
    } else if (C.busy > 0) { C.busy -= dt; if (C.busy <= 0) { const q = C.queue; C.queue = null; if (q) q(); else if (!C.bed) { play('idle', .4); if (Math.abs(C.face) > .7) C.face = .25 * Math.sign(C.face); C.rest = 5 + Math.random() * 6; } } }
    else if (!C.bed) {
      if (C.last > 48) go(BED, () => { C.pos.copy(BED); C.bed = true; C.face = tall ? -.7 : -.9; act('settle_curl'); C.queue = () => { play('sleep', .5); coon.asleep = true; }; });
      else if ((C.rest -= dt) < 0) { if (C.pos.distanceTo(spot) > .1) go(spot); else { C.face = (Math.random() - .5) * .7; act(IDLE[Math.floor(Math.random() * IDLE.length)], undefined); } }
    }
    const inBed = clamp(1 - Math.hypot(C.pos.x - BED.x, C.pos.z - BED.z) / (tall ? .26 : .33), 0, 1); C.pos.y = lerp(spot.y, BED.y, Math.min(1, inBed * 2.2)) + (C.path && inBed > 0 && inBed < .9 ? Math.sin(inBed * Math.PI) * .10 : 0); { const o = Math.hypot(C.pos.x - doorAt.x, C.pos.z - doorAt.z); if (o < .20) C.pos.y += .034 * (1 - (o / .20) ** 2); }   // a step over the sill
    const off = Math.atan2(Math.sin(C.face - C.yaw), Math.cos(C.face - C.yaw)); C.yaw += off * (1 - Math.exp(-dt * 5.5));
  }
  const qA = new THREE.Quaternion(), qP = new THREE.Quaternion(), eu = new THREE.Euler(), turned = [], turn = (b, y, p) => { if (!b) return; turned.push([b, b.quaternion.clone()]); b.parent.getWorldQuaternion(qP); qA.setFromEuler(eu.set(p, y, 0, 'YXZ')); b.quaternion.premultiply(qP.clone().invert().multiply(qA).multiply(qP)); b.updateMatrixWorld(true); };
  const headV = new V3();
  function eyes(dt) {
    const on = ({idle: 1, wave: .5, walk: .4, listen: .35})[coon.clip] || 0, fresh = performance.now() - ptr.on < 3200 ? 1 : 0, h = headV.copy(C.pos); h.y += .42; h.project(cam); const k = 1 - Math.exp(-dt * 6);
    let y = clamp((ptr.x - h.x) * cam.aspect * .95, -.95, .95) - Math.sin(C.yaw) * .8; const p = clamp(-(ptr.y - h.y) * .55, -.42, .34);
    C.gaze.x += (clamp(y, -.8, .8) * on * fresh - C.gaze.x) * k; C.gaze.y += (p * on * fresh - C.gaze.y) * k; if (Math.abs(C.gaze.x) + Math.abs(C.gaze.y) < .003) return;
    const {x, y: g} = C.gaze; turn(C.bone.Neck, x * .25, g * .2); turn(C.bone.Head, x * .5, g * .5); turn(C.bone.LeftEye, x * .38, g * .5); turn(C.bone.RightEye, x * .38, g * .5);
  }
  // his look is added on top of the animation, so it has to come off again before the next frame: the mixer skips bones that aren't moving, and his head would wind round and round
  function comeHome() { // you came in by the oak, so he does too
    C.pos.copy(outside); C.yaw = C.face = Math.atan2(doorIn.x, doorIn.z); st.door = cur.door = 1; C.busy = .5; C.queue = () => go(byDoor, () => { st.door = 0; go([...route.slice().reverse(), spot], () => { C.face = 0; act('wave'); }, true); });
  }
  function comeIn() { // the lights were on before he was here: he trots in from outside the frame
    const from = spot.clone(), step = tall ? new V3(-.05, 0, .045) : new V3(.07, 0, .028); for (let i = 0; i < 60; i++) { from.add(step); C.pos.copy(from); const b = boxOf([[from.x - .3, 0, from.z], [from.x + .3, .5, from.z]]); if (b.left > 1.02 || b.right < -.02 || b.top > 1.02) break; }
    C.yaw = C.face = Math.atan2(spot.x - from.x, spot.z - from.z); go(spot, () => { C.face = 0; act('wave'); }, true);
  }
  async function wakeCoon() {
    const envS = new THREE.Scene(); envS.background = new THREE.Color('#6d5a48'); const panel = (c, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(i), side: 2})); m.position.set(...p); m.lookAt(0, 0, 0); envS.add(m); }; panel('#fff', 8, 2.2, 2.6, [-3.2, 3.4, 4.2]); panel('#ffd9ae', 3, 1.4, 3, [4.5, 1.8, 2.4]); panel('#3a2a20', 1, 12, 12, [0, -3, 0]);
    const pm = new THREE.PMREMGenerator(renderer), env = own(pm.fromScene(envS, .02).texture); pm.dispose();
    const displayEncode = m => { const was = m.onBeforeCompile; m.toneMapped = false; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', COONTONE); }; };
    const b = await loadBody({coon, W: {scene, renderer}, env, coarse, displayEncode}); if (dead) return;
    C.body = b; C.root = b.root; C.bone = {}; b.root.traverse(o => { if (o.isBone) C.bone[o.name] = o; }); scene.add(b.root); C.cur = null; coon.clip = ''; play('idle'); C.last = 0; C.rest = 4; if (fromPond) comeHome(); else if (C.late) comeIn(); else act('wave'); await renderer.compileAsync?.(scene, cam).catch(() => {}); stage.classList.add('den-coon');
  }

  // ---------- the things themselves ----------
  function drawPage(text, n) {
    pg.fillStyle = '#fff'; pg.fillRect(0, 0, 420, 430); pg.fillStyle = '#26201a'; pg.font = '600 31px "Courier New",Courier,monospace'; const words = text.split(' '), lines = []; let l = ''; for (const w of words) { if (pg.measureText(l + w).width > 356) { lines.push(l.trimEnd()); l = ''; } l += w + ' '; } lines.push(l.trimEnd());
    let left = n, y = 62; for (const s of lines) { pg.fillText(s.slice(0, Math.max(0, left)), 34, y); left -= s.length + 1; y += 41; if (left < 0) break; } pageT.needsUpdate = true;
  }
  function drawTake(n) { tk.clearRect(0, 0, 128, 128); tk.fillStyle = '#000'; tk.font = '700 118px "Bebas Neue","Arial Narrow","Helvetica Neue",Arial,sans-serif'; tk.textAlign = 'center'; tk.textBaseline = 'middle'; tk.save(); tk.translate(64, 68); const w = tk.measureText(n).width; tk.scale(Math.min(1, 108 / w) * (w > 60 ? .82 : 1), 1); tk.fillText(n, 0, 0); tk.restore(); takeT.needsUpdate = true; }
  drawPage('', 0);
  const DO = {
    golden: () => { st.sky = (st.sky + 1) % 3; return {sky: SKY[st.sky].k}; },
    room: () => { st.lamp = st.lamp ? 0 : 1; return {on: !!st.lamp}; },
    loft: () => { st.loft = st.loft ? 0 : 1; return {on: !!st.loft}; },
    slate: () => { cur.clap = 0; st.take = st.take % 99 + 1; return {take: st.take}; },
    story: () => { let n; do n = Math.floor(Math.random() * PREMISES.length); while (n === st.page); st.page = n; cur.typed = 0; cur.page = 1; return {premise: PREMISES[n]}; },
    weather: () => { cur.gust = 1; if (st.wind == null) fetch('https://api.open-meteo.com/v1/forecast?latitude=42.67&longitude=-83.03&current=wind_speed_10m&wind_speed_unit=mph', {signal: stop.signal}).then(r => r.json()).then(j => { const w = j?.current?.wind_speed_10m; if (Number.isFinite(w)) { st.wind = w; onTap?.('wind', {mph: Math.round(w)}); } }).catch(() => {}); return {mph: st.wind == null ? null : Math.round(st.wind)}; },
    guide: () => { st.fly = 6.5; return {}; },
    notebook: () => { st.open = st.open ? 0 : 1; return {on: !!st.open}; },
    board: () => ({}),
    door: () => ({}),
    labcoon: () => ({}),
  };
  const ease = t => t * t * (3 - 2 * t);
  function things(dt) {
    if (cur.clap != null) { cur.clap += dt; const t = cur.clap, a = t < .22 ? -.16 * ease(t / .22) : t < .29 ? lerp(-.16, 1, (t - .22) / .07) : t < .75 ? 1 : 1 - ease(Math.min(1, (t - .75) / .5)); if (t > .29 && !cur.hit) { cur.hit = 1; drawTake(String(st.take)); part.Take.visible = true; } cur.stick = a; if (t > 1.3) { cur.clap = null; cur.hit = 0; cur.stick = 0; } }
    part.Stick.move.rotation.z = -.36 * cur.stick;
    cur.door += (st.door - cur.door) * (1 - Math.exp(-dt * (st.door ? 6.5 : 5))); if (cur.door < .002 && !st.door) cur.door = 0; part.Door.move.rotation.y = -1.75 * cur.door; part.Door.m.uniforms.dim.value = 1 - .38 * cur.door; yard.visible = cur.door > 0;
    const mph = st.wind ?? 7; cur.gust = Math.max(0, (cur.gust || 0) - dt * .55); cur.mph += ((mph + cur.gust * 26 + Math.sin(time * 1.3) * .5 + Math.sin(time * 2.9) * .3) - cur.mph) * (1 - Math.exp(-dt * 4)); part.Needle.move.rotation.z = -(clamp(cur.mph, 0, 40) - 20) / 40 * 260 * Math.PI / 180; part.Cups.move.rotation.y += dt * (.6 + cur.mph * .35);
    cur.cover += (st.open - cur.cover) * (1 - Math.exp(-dt * 5.5)); part.Cover.move.rotation.x = -2.86 * cur.cover; part.Cover.m.uniforms.bare.value = cur.cover > .52 ? 1 : 0;
    if (cur.typed != null) { const t = PREMISES[st.page], was = cur.typed; cur.typed += dt * 34; const n = Math.floor(cur.typed); if (n !== Math.floor(was) && n <= t.length + 1) drawPage(t, n); cur.page = Math.max(0, 1 - ease(clamp(cur.typed / (t.length + 6), 0, 1))); if (cur.typed > t.length + 8) cur.typed = null; }
    const pageUp = -.165 * cur.page; part.Page.move.position.y = pageUp; part.Page.m.uniforms.up.value = pageUp;
    st.fly = Math.max(0, st.fly - dt); const up = st.fly > 1.2 ? 1 : 0; cur.spin += ((st.fly > 0 ? 1 : 0) - cur.spin) * (1 - Math.exp(-dt * 4)); cur.lift += ((cur.spin > .6 ? up : 0) - cur.lift) * (1 - Math.exp(-dt * 2.1));
    const dm = part.Drone.move, h = cur.lift; dm.position.set(Math.sin(time * 1.1) * .035 * h, (tall ? .17 : .34) * h + Math.sin(time * 2.3) * .012 * h, Math.sin(time * .8) * .02 * h); dm.rotation.set(Math.sin(time * 1.7) * .04 * h, Math.sin(time * .9) * .16 * h, Math.cos(time * 1.3) * .05 * h);
    for (let i = 0; i < 4; i++) part['Prop' + i].move.rotation.y += (i % 3 ? 1 : -1) * cur.spin * dt * 47;
  }

  // ---------- pointer, size, loop ----------
  const ptr = {x: 0, y: 0, on: -1e9}, sway = new THREE.Vector2(), hear = {signal: stop.signal, passive: true};
  addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = 1 - (e.clientY - r.top) / r.height * 2; if (Math.abs(ptr.y) < 1.3) ptr.on = performance.now(); }, hear);
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; cam.aspect = w / h; cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(J.region[1], J.region[0] / cam.aspect) / 2 / D)); cam.updateProjectionMatrix(); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); moteM.uniforms.px.value = h * dpr / 700; places(); }
  const pt = new V3(), boxes = {};
  function boxOf(pts) { let a = 9, b = 9, c = -9, d = -9; for (const p of pts) { pt.set(...p).project(cam); a = Math.min(a, pt.x); c = Math.max(c, pt.x); b = Math.min(b, pt.y); d = Math.max(d, pt.y); } return {left: (a + 1) / 2, right: (c + 1) / 2, top: (1 - d) / 2, bottom: (1 - b) / 2}; }
  function places() { const keep = cam.position.clone(); cam.position.copy(home); cam.lookAt(at); cam.updateMatrixWorld(); for (const k in J.tools) boxes[k] = boxOf(J.tools[k]); cam.position.copy(keep); onReady?.(boxes, false); }
  const coonBox = () => { if (!C.root) return null; const {x, z} = C.pos, y = C.pos.y, t = C.bed ? .22 : .48; return boxOf([[x - .15, y, z], [x + .15, y, z], [x - .15, y + t, z], [x + .15, y + t, z]]); };
  let raf = 0, prev = 0, dead = false, seen = true, slow = 0, frames = [];
  function draw(dt) {
    time += dt; skyM.uniforms.time.value = time; const {s, sum} = light(dt); things(dt);
    const fine = !coarse && performance.now() - ptr.on < 6000 ? 1 : 0; sway.x += ((fine ? clamp(ptr.x, -1, 1) : Math.sin(time * .21) * .35) - sway.x) * (1 - Math.exp(-dt * 2.4)); sway.y += ((fine ? clamp(ptr.y, -1, 1) : 0) - sway.y) * (1 - Math.exp(-dt * 2.4)); cam.position.set(home.x + sway.x * .075, home.y + sway.y * .035, home.z); cam.lookAt(at); cam.updateMatrixWorld();
    if (C.root) {
      think(dt); while (turned.length) { const [b, q] = turned.pop(); b.quaternion.copy(q); } coon.mixer.update(dt); C.root.position.copy(C.pos); C.root.rotation.y = C.yaw; C.root.updateMatrixWorld(true); eyes(dt);
      const col = (l, f) => { const a = new THREE.Color(0, 0, 0); SKY.forEach((q, i) => { const c = new THREE.Color(q[f][0]); a.r += c.r * s[i]; a.g += c.g * s[i]; a.b += c.b * s[i]; }); l.copy(a); };
      col(hemi.color, 'hemi'); hemi.groundColor.set(SKY[0].hemi[1]).lerp(new THREE.Color(SKY[2].hemi[1]), s[2]); hemi.intensity = sum(q => q.hemi[2]) * (1 - .30 * cur.lamp); col(key.color, 'key'); key.intensity = sum(q => q.key[1]); key.position.set(-.8, 1.5, 1.4);
      if (cur.lamp > .01) { const d = lampAt.clone().sub(C.pos); d.z += .9; key.position.lerp(d, cur.lamp); key.color.lerp(new THREE.Color('#ffc083'), cur.lamp * .8); key.intensity = lerp(key.intensity, 3.1, cur.lamp); }
      rim.intensity = s[0] * .7 + s[1] * 2.2 + s[2] * .5; rim.color.setRGB(1, lerp(.74, .85, s[2]), lerp(.45, 1.1, s[2]) + s[0] * .4);
      C.body.update(dt, {hemi, sun: key, night: s[2] * .45, facing: Math.max(0, Math.cos(C.yaw))}); C.alive = Math.min(1, C.alive + dt * 2.5); blobM.uniforms.k.value = C.alive; blobMesh.position.set(C.pos.x, C.pos.y + (C.bed ? .012 : .008), C.pos.z); blobMesh.rotation.z = C.yaw;
    }
    renderer.render(scene, cam);
  }
  function loop(now) {
    raf = 0; if (dead || !seen || document.hidden) return; raf = requestAnimationFrame(loop); const raw = now - prev; prev = now; if (raw > 400) return draw(.016); draw(Math.min(raw / 1000, .05));
    frames.push(raw); if (frames.length >= 80) { const m = frames.sort((a, b) => a - b)[40]; frames = []; if (m > 22 && dpr > 1) { if (++slow > 1) { slow = 0; dpr = Math.max(1, dpr - .35); size(); } } else slow = 0; } // a slower phone gets a slightly softer picture, never a stutter
  }
  const kick = () => { if (!raf && !dead && seen && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  const ro = new ResizeObserver(() => { size(); if (!raf) draw(0); }); ro.observe(stage); const io = new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; kick(); }, {rootMargin: '80px'}); io.observe(stage); document.addEventListener('visibilitychange', kick, {signal: stop.signal});
  size(); draw(0); kick(); const awake = wakeCoon().catch(e => { if (!dead) console.warn('LaBcoon could not come in', e); });
  return {
    leave, stay() { if (C.away) stay(() => go(depth(C.pos) < .5 ? [...route.slice().reverse(), spot] : spot, () => { C.face = 0; }, true)); else { C.trip++; st.door = 0; } },
    tap(k) { C.last = 0; const r = DO[k]?.() || {}; if (C.root && k !== 'door') getUp(() => REACT[k]?.()); return r; },
    look(k) { if (!k || !boxes[k]) return; const b = boxes[k]; ptr.x = b.left + b.right - 1; ptr.y = 1 - (b.top + b.bottom); ptr.on = performance.now(); },
    // while a game is on he stays at the board; then he takes it well, or he doesn't
    game(e) { C.last = 0; C.playing = e === 'start' || C.playing && e !== 'end'; if (!C.root) return; const f = {start: () => { C.face = 0; act('listen'); }, win: () => { C.face = 0; act('shake'); }, loss: () => { C.face = 0; act('dance', 5); }, draw: () => { C.face = 0; act('wave'); }}[e]; if (f) getUp(() => C.pos.distanceTo(spot) > .05 ? go(spot, f) : f()); },
    lit() { if (!C.root) C.late = true; }, awake, cam, boxes, coonBox, state: st, cur, C, draw, still(on) { seen = !on; if (!on) kick(); }, pause() { seen = false; },
    dispose() { dead = true; cancelAnimationFrame(raf); stop.abort(); ro.disconnect(); io.disconnect(); coon.mixer?.stopAllAction(); scene.traverse(o => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) m?.dispose?.(); }); for (const j of junk) j.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
