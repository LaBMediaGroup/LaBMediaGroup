/* Golden Hour Loft — private isolated candidate; authored room GLB and CC0 textures. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const PLACE={lat:42.67,lon:-83.03,tz:'America/Detroit',label:'Shelby Township, MI'}, WINDOW_FACES=232;
const B=(x,y,z)=>new THREE.Vector3(x,z,-y), C=h=>new THREE.Color(h);
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const fmt=new Intl.DateTimeFormat('en-US',{timeZone:PLACE.tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const clockFmt=new Intl.DateTimeFormat('en-US',{timeZone:PLACE.tz,hour:'numeric',minute:'2-digit'});
const parts=d=>Object.fromEntries(fmt.formatToParts(d).map(x=>[x.type,x.value]));
const offset=ms=>{const p=parts(new Date(ms));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-ms};
function instant(date,minute){const [y,m,d]=date.split('-').map(Number),g=Date.UTC(y,m-1,d,0,minute);return new Date(g-offset(g-offset(g)));}
const minuteOf=d=>{const p=parts(d);return (+p.hour%24)*60+ +p.minute;};
const today=parts(new Date()), p=new URLSearchParams(location.search);
const dateValid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&Number.isFinite(Date.parse(d))&&d>='2000-01-01'&&d<='2099-12-31';
const initial=dateValid(p.get('date'))?p.get('date'):`${today.year}-${today.month}-${today.day}`;
const state={date:initial,minute:null,day:null,sun:{azimuth:0,elevation:0},snow:p.get('outside')==='snow',lamps:'auto',softbox:false,view:'window',yaw:-Math.PI*.59,pitch:-.08};
const views={window:{yaw:-Math.PI*.59,label:'At the window'},desk:{yaw:0,label:'Editing desk'},set:{yaw:Math.PI/2,label:'Lighting set'},lounge:{yaw:Math.PI,label:'Lounge'}};
let renderer,scene,camera,sky,ground,treeLine,farTrees,country,sunLight,hemi,bounce,practicals=[],bulbMat,softLight,softDiffuser,treeSnow,room,goldExtent=0,needsFrame=true,motion=null,animationStarted=false;
function sunVector(az,el){const A=THREE.MathUtils.degToRad(az+270-WINDOW_FACES),E=THREE.MathUtils.degToRad(el);return new THREE.Vector3(Math.sin(A)*Math.cos(E),Math.sin(E),-Math.cos(A)*Math.cos(E));}
function setDay(){
  state.day=LaBSun.getDay(state.date,PLACE.lat,PLACE.lon);const d=state.day,lo=Math.max(0,minuteOf(d.civilDawn)-30),hi=Math.min(1439,minuteOf(d.civilDusk)+45);
  const el=$('scrub');el.min=lo;el.max=hi;
  const mark=t=>clamp((minuteOf(t)-lo)/(hi-lo),0,1)*100;
  const stops=[['#303650',0],['#545e89',mark(d.civilDawn)],['#ee9a65',mark(d.sunrise)],['#f4cc94',mark(d.morningGoldenEnd)],['#b8bfcb',mark(d.morningGoldenEnd)+2],['#b8bfcb',mark(d.eveningGoldenStart)-1],['#edbc7e',mark(d.eveningGoldenStart)],['#cd835f',mark(d.sunset)],['#566284',mark(d.civilDusk)],['#303650',100]];
  el.style.setProperty('--track',`linear-gradient(90deg,${stops.map(([c,n])=>`${c} ${clamp(n,0,100).toFixed(1)}%`).join(',')})`);
  $('firstTick').textContent='Sunrise '+clockFmt.format(d.sunrise);$('lastTick').textContent='Sunset '+clockFmt.format(d.sunset);
  $('facts').textContent=`Civil dawn ${clockFmt.format(d.civilDawn)} · sunrise ${clockFmt.format(d.sunrise)} · evening gold ${clockFmt.format(d.eveningGoldenStart)} · sunset ${clockFmt.format(d.sunset)} · civil dusk ${clockFmt.format(d.civilDusk)}.`;
  return[lo,hi];
}
const [lo,hi]=setDay();const requested=p.get('minute');
state.minute=requested!==null&&Number.isFinite(+requested)?clamp(+requested,lo,hi):clamp(minuteOf(state.day.eveningGoldenStart)+9,lo,hi);
$('date').value=state.date;$('scrub').value=state.minute;

function rng(seed) { return () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) ^ Math.imul(seed ^ (seed >>> 13), 3266489909), (seed ^= seed >>> 16) >>> 0) / 4294967296); }
function canvasTex(size, draw, { color = true, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function speckle(g, s, r, n, colors, min, max, alpha) {
  for (let i = 0; i < n; i++) { g.globalAlpha = alpha * r(); g.fillStyle = colors[(r() * colors.length) | 0]; const d = min + r() * (max - min); g.beginPath(); g.arc(r() * s, r() * s, d, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
const TEX = {
  plaster: () => canvasTex(512, (g, s) => { const r = rng(3); g.fillStyle = '#d6cbb8'; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, ['#cbbfa9', '#e0d7c6', '#c4b8a2'], 6, 40, .25); speckle(g, s, r, 4000, ['#b9ad97', '#efe7d8'], .5, 1.6, .35); }, { repeat: [0.5, 0.5] }),
  brick: (bump) => canvasTex(1024, (g, s) => {
    const r = rng(11), bw = s * 0.205, bh = s * 0.068, m = 5;
    g.fillStyle = bump ? '#333' : '#d9d2c6'; g.fillRect(0, 0, s, s);
    for (let row = 0; row * bh < s; row++) for (let col = -1; col * bw < s; col++) {
      const x = col * bw + (row % 2) * bw / 2, y = row * bh;
      const tone = r();
      g.fillStyle = bump ? `rgb(${190 + tone * 50},${190 + tone * 50},${190 + tone * 50})` : `hsl(${18 + tone * 10},${16 + tone * 14}%,${56 + tone * 12}%)`;
      g.fillRect(x + m / 2, y + m / 2, bw - m, bh - m);
    }
    if (!bump) {
      for (let k = 0; k < 220; k++) { const x = r() * s, w = 14 + r() * 50, y = r() * s, h = 60 + r() * 300; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(240,235,226,0)'); gr.addColorStop(.5, `rgba(240,235,226,${.12 + r() * .22})`); gr.addColorStop(1, 'rgba(240,235,226,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
      speckle(g, s, r, 3000, ['#a8826c', '#efe9de'], .6, 2, .25);
    }
  }, { color: !bump }),
  oak: (bump) => canvasTex(1024, (g, s) => {   // 1024 px = 2 m; planks 0.18 m wide run along x
    const r = rng(5), pw = s * 0.09;
    for (let row = 0; row * pw < s; row++) {
      let x = -r() * s * .6;
      while (x < s) {
        const len = s * (0.45 + r() * 0.6), tone = r();
        g.fillStyle = bump ? '#bdbdbd' : `hsl(${30 + tone * 6},${38 + tone * 14}%,${44 + tone * 14}%)`;
        g.fillRect(x, row * pw, len, pw);
        if (!bump) for (let k = 0; k < 26; k++) { g.globalAlpha = .08 + r() * .12; g.fillStyle = r() > .5 ? '#5a3a20' : '#e9c99c'; const yy = row * pw + r() * pw; g.fillRect(x, yy, len, .6 + r() * 1.6); }
        g.globalAlpha = 1; g.fillStyle = bump ? '#222' : '#3a2616'; g.fillRect(x, row * pw, 2, pw); x += len;
      }
      g.fillStyle = bump ? '#222' : '#2e1e12'; g.fillRect(0, row * pw, s, 2);
    }
  }, { color: !bump, repeat: [0.5, 0.5] }),
  grain: (base, seed) => canvasTex(512, (g, s) => { const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, s, s); for (let k = 0; k < 260; k++) { g.globalAlpha = .05 + r() * .12; g.fillStyle = r() > .5 ? '#000' : '#fff'; g.fillRect(0, r() * s, s, .5 + r() * 2); } }, { repeat: [1, 1] }),
  cork: () => canvasTex(512, (g, s) => { const r = rng(9); g.fillStyle = '#a77a4d'; g.fillRect(0, 0, s, s); speckle(g, s, r, 9000, ['#7a4f2a', '#c49768', '#8e623a', '#d8b183'], .6, 2.6, .8); }, { repeat: [1.5, 1.5] }),
  rug: () => canvasTex(512, (g, s) => { const r = rng(4); g.fillStyle = '#6e2a1a'; g.fillRect(0, 0, s, s); for (let i = 0; i < 18; i++) { g.fillStyle = ['#8c3a22', '#4f1d14', '#b27a43', '#2f3a3a'][i % 4]; g.globalAlpha = .55; g.fillRect(0, i * s / 18 + 6, s, s / 60); } g.globalAlpha = 1; speckle(g, s, r, 6000, ['#5a2014', '#8a3c26'], .6, 1.4, .5); }, { repeat: [0.4, 0.4] }),
};

/* scanned CC0 surfaces (Poly Haven, assets/tex/CREDITS.md): colour, OpenGL normal and roughness maps,
   tiled at the scan's real size on the room's metre UVs */
function scanned(id, metres) {
  const L = new THREE.TextureLoader(), rep = 1 / metres;
  const load = (suffix, color) => { const t = L.load(`assets/tex/${id}_${suffix}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: load('diff', true), normalMap: load('nor_gl'), roughnessMap: load('rough') };
}
function makeMaterials() {
  return {
    M_Limewash: new THREE.MeshStandardMaterial({ ...scanned('painted_plaster_wall', 2), color: '#f4e9d8', roughness: 1, normalScale: new THREE.Vector2(.8, .8) }),
    M_LimewashBrick: new THREE.MeshStandardMaterial({ ...scanned('painted_worn_brick', 1.8), color: '#fbf3e6', roughness: 1, normalScale: new THREE.Vector2(1.2, 1.2) }),
    M_OakFloor: new THREE.MeshStandardMaterial({ ...scanned('wood_floor_worn', 2), color: '#efe2d0', roughness: .9, normalScale: new THREE.Vector2(.9, .9) }),
    M_FirBeam: new THREE.MeshStandardMaterial({ map: TEX.grain('#7a5434', 21), roughness: .8 }),
    M_Walnut: new THREE.MeshStandardMaterial({ map: TEX.grain('#4a2f1e', 22), roughness: .5 }),
    M_Cork: new THREE.MeshStandardMaterial({ map: TEX.cork(), roughness: 1 }),
    M_Paper: new THREE.MeshStandardMaterial({ color: '#ece6d8', roughness: .85 }),
    M_BlackSteel: new THREE.MeshStandardMaterial({ color: '#1b1b1b', roughness: .45, metalness: .6 }),
    M_RugWool: new THREE.MeshStandardMaterial({ map: TEX.rug(), roughness: 1 }),
    M_Canvas: new THREE.MeshStandardMaterial({ color: '#b5ab95', roughness: .95 }),
    M_GearBlack: new THREE.MeshStandardMaterial({ color: '#141416', roughness: .5 }),
    M_Aluminium: new THREE.MeshStandardMaterial({ color: '#a9abae', roughness: .35, metalness: 1 }),
    M_ProjectorBeige: new THREE.MeshStandardMaterial({ color: '#b6a585', roughness: .55 }),
    M_WindowGlass: new THREE.MeshBasicMaterial({ color: '#cfe2e8', transparent: true, opacity: .025, depthWrite: false }),
    M_FridgeEnamel: new THREE.MeshPhysicalMaterial({ color: '#7e9d8c', roughness: .34, clearcoat: .5, clearcoatRoughness: .25 }),
    M_Chrome: new THREE.MeshStandardMaterial({ color: '#e6e8ec', roughness: .08, metalness: 1 }),
    M_Stainless: new THREE.MeshStandardMaterial({ color: '#b9bcbf', roughness: .32, metalness: 1 }),
    M_Gasket: new THREE.MeshStandardMaterial({ color: '#111', roughness: .7 }),
    M_ShadeLinen: new THREE.MeshStandardMaterial({ map: TEX.grain('#3b3631', 41), roughness: 1, side: THREE.DoubleSide }),
    M_TinRed: new THREE.MeshStandardMaterial({ color: '#8c1d12', roughness: .35, metalness: .3 }),
    M_ProjectorGrey: new THREE.MeshStandardMaterial({ color: '#2b2e2b', roughness: .45, metalness: .2 }),
    M_Bulb: new THREE.MeshStandardMaterial({ color: '#fff3df', emissive: '#ffb066', emissiveIntensity: 0 }),
  };
}

/* sky dome: gradient + sun glow, driven by solar elevation */
/* sky dome: scattering gradient, a sun halo, golden-hour clouds. It carries its own exposure (expComp) so the
   room's camera exposure (dusk lamps, screenings) never changes how the outside looks. */
const NOISE = `
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }`;
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { sunDir: { value: new THREE.Vector3(0, 1, 0) }, zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
      sunAmt: { value: 1 }, golden: { value: 0 }, expComp: { value: 1 }, time: { value: 0 }, night: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 sunDir,zenith,horizon,glow; uniform float sunAmt,golden,expComp,time,night; varying vec3 vDir;
      ${NOISE}
      void main(){ vec3 d=normalize(vDir); vec3 sd=normalize(sunDir); float h=clamp(d.y,0.,1.);
        vec3 c=mix(horizon,zenith,pow(h,.5));
        float s=max(dot(d,sd),0.);
        // forward scattering: a wide halo, a tight bloom, the disc
        c+=glow*(pow(s,4.)*.32+pow(s,26.)*.7+pow(s,240.)*1.6)*(1.-h*.5);
        // golden hour: the band of fire along the horizon, strongest under the sun
        vec2 a=normalize(d.xz+1e-4), b=normalize(sd.xz+1e-4); float toward=max(dot(a,b),0.);
        c+=glow*golden*pow(1.-h,7.)*(.25+.75*pow(toward,3.))*1.1;
        // clouds on a high deck, lit from below when the sun is low
        if(d.y>.015){
          vec2 uv=d.xz/(d.y+.12)*.55+vec2(time*.0035,time*.001);
          float n=fbm(uv*1.3), n2=fbm(uv*3.1+7.);
          float cov=smoothstep(.4,.7,n*.8+n2*.25)*smoothstep(.015,.2,d.y)*(1.-smoothstep(.6,.95,h));
          vec3 lit=mix(vec3(.92,.93,.96),vec3(1.,.6,.34),golden)*(.55+1.1*pow(s,2.));
          vec3 shade=mix(zenith*.85+.06,vec3(.42,.3,.38),golden);
          vec3 cc=mix(shade,lit,smoothstep(.45,.9,n2+pow(s,3.)*.35));
          cc=mix(cc,zenith*.25,night);
          c=mix(c,cc,cov*.88);
        }
        c+=vec3(1.,.95,.86)*smoothstep(.99952,.99974,s)*7.*sunAmt;
        if(d.y<0.) c=mix(horizon*.7,horizon*.35,clamp(-d.y*5.,0.,1.));
        gl_FragColor=vec4(c*expComp,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat);
  m.frustumCulled = false; m.renderOrder = -3;
  return m;
}

/* the field: stubble rows and aerial haze, lit by the sun but blind to the room's lights */
function makeGround() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { snow: { value: 0 }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, haze: { value: new THREE.Color() }, expComp: { value: 1 }, sunAmt: { value: 1 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 sunDir,sunCol,sky,haze; uniform float expComp,sunAmt,snow; varying vec3 vW;
      ${NOISE}
      void main(){
        vec2 p=vW.xz;
        float rows=.5+.5*sin(p.y*2.4+noise(p*.05)*6.);              // harvested rows running away from the window
        float patchy=fbm(p*.035), fine=noise(p*.9);
        vec3 stubble=mix(vec3(.30,.25,.12),vec3(.48,.39,.2),patchy);
        stubble=mix(stubble,vec3(.2,.24,.12),smoothstep(.55,.8,fbm(p*.012+3.)));   // green where the rye came up
        float furrow=pow(rows,3.);                                   // low sun: every furrow throws a shadow
        stubble*=(.5+.62*furrow)*(.85+.3*fine);
        stubble=mix(stubble,vec3(.16,.11,.07),smoothstep(.6,.85,fbm(p*.02+9.))*.7);   // bare dark soil patches
        vec3 powder=mix(vec3(.66,.74,.82),vec3(.92,.94,.96),.4+.6*fine); stubble=mix(stubble,powder,snow);
        float lambert=max(sunDir.y,0.);
        vec3 c=stubble*(sky*.38+sunCol*lambert*1.1*sunAmt);
        float dist=length(vW.xz-vec2(-3.,0.));
        c=mix(c,haze*.85,(1.-exp(-dist*.0032))*.85);                 // aerial perspective: light, and only far off
        gl_FragColor=vec4(c*expComp,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(-400, -.25, 0); m.renderOrder = -2;
  return m;
}

/* a farm fence and a run of utility poles: scale and depth against the low sun */
function makeCountry() {
  const g = new THREE.Group(), r = rng(53);
  const wood = new THREE.MeshBasicMaterial({ color: '#2a2219' });
  const post = new THREE.CylinderGeometry(.06, .07, 1.3, 6), rail = new THREE.BoxGeometry(.04, .07, 2.6);
  for (let z = -34; z <= 34; z += 2.6) {
    const p = new THREE.Mesh(post, wood); p.position.set(-15 + (r() - .5) * .2, .4, z); p.rotation.z = (r() - .5) * .08; g.add(p);
    for (const y of [.55, .95]) { const rl = new THREE.Mesh(rail, wood); rl.position.set(-15, y + (r() - .5) * .04, z + 1.3); rl.rotation.x = (r() - .5) * .04; g.add(rl); }
  }
  const poleGeo = new THREE.CylinderGeometry(.13, .17, 11, 8), arm = new THREE.BoxGeometry(.12, .12, 2.4);
  const tops = [];
  for (let i = 0; i < 6; i++) {
    const z = -120 + i * 48 + (r() - .5) * 4, x = -58 - i * 1.5;
    const p = new THREE.Mesh(poleGeo, wood); p.position.set(x, 5.2, z); g.add(p);
    const a = new THREE.Mesh(arm, wood); a.position.set(x, 10.1, z); g.add(a);
    tops.push(new THREE.Vector3(x, 10.2, z));
  }
  // two sagging lines between the poles
  for (const off of [-1, 1]) {
    const pts = [];
    for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k <= 16; k++) {
      const t = k / 16, a = tops[i], b = tops[i + 1];
      pts.push(new THREE.Vector3(mix(a.x, b.x, t), mix(a.y, b.y, t) - Math.sin(Math.PI * t) * 1.1, mix(a.z, b.z, t) + off * 1.05));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#1a1611' })));
  }
  g.userData.wood = wood;
  return g;
}

/* a painted November tree line on a far ring: bare hardwoods, a few spruce, soft edges */
function makeTreeLine(radius = 170, seed = 31, height = 34) {
  const W = 4096, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rng(seed);
  g.lineCap = 'round';
  const branch = (x, y, len, ang, w, depth) => {
    if (depth === 0 || len < 3) return;
    const x2 = x + Math.cos(ang) * len, y2 = y - Math.sin(ang) * len;
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    const n = depth > 3 ? 2 : 3;
    for (let k = 0; k < n; k++) branch(x2, y2, len * (.62 + r() * .2), ang + (r() - .5) * 1.3, w * .62, depth - 1);
  };
  for (let layer = 0; layer < 2; layer++) {
    g.strokeStyle = g.fillStyle = layer ? 'rgba(26,30,24,1)' : 'rgba(48,52,48,.75)';
    for (let x = -40; x < W + 40; x += 14 + r() * 26) {
      const base = H - 4, h = (layer ? 150 : 110) + r() * (layer ? 190 : 120);
      if (r() < .06) { // the odd spruce, ragged
        g.beginPath(); g.moveTo(x, base - h * 1.05);
        for (let k = 0; k <= 14; k++) { const yy = base - h * 1.05 + k * h / 14, ww = k * h * .02 * (.6 + r() * .7); g.lineTo(x + ww, yy); }
        for (let k = 14; k >= 0; k--) { const yy = base - h * 1.05 + k * h / 14, ww = k * h * .02 * (.6 + r() * .7); g.lineTo(x - ww, yy); }
        g.fill();
      } else branch(x, base, h * .34, Math.PI / 2 + (r() - .5) * .2, 2.6 + r() * 2.5, 7);
    }
    g.fillRect(0, H - 14, W, 14);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.CylinderGeometry(radius, radius, height, 96, 1, true, Math.PI * 1.1, Math.PI * .8); // the window's half (centred on -x) of the horizon
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .02, side: THREE.BackSide, depthWrite: false, color: '#9aa08f', fog: false }));
  m.position.y = height / 2 - 1.5; m.renderOrder = -1;
  m.userData.tint = m.material.color;
  return m;
}


function material(color,roughness=.8,more={}){return new THREE.MeshStandardMaterial({color,roughness,...more});}
const mats={};
function mesh(g,m,x,y,z,parent=scene,shadow=true){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=shadow;parent.add(o);return o;}
function box(w,h,d,x,y,z,m,g=scene,r=0){
  let geo=new THREE.BoxGeometry(w,h,d,r?8:1,r?6:1,r?8:1);
  if(r){const pos=geo.attributes.position, c=new THREE.Vector3(),v=new THREE.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);c.set(clamp(v.x,-w/2+r,w/2-r),clamp(v.y,-h/2+r,h/2-r),clamp(v.z,-d/2+r,d/2-r));v.sub(c).normalize().multiplyScalar(r).add(c);pos.setXYZ(i,v.x,v.y,v.z);}pos.needsUpdate=true;geo.computeVertexNormals();}
  return mesh(geo,m,x,y,z,g);
}
const cyl=(top,bottom,h,x,y,z,m,g=scene,segments=24)=>mesh(new THREE.CylinderGeometry(top,bottom,h,segments),m,x,y,z,g);
function rod(a,b,r,m,g=scene){const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p),o=mesh(new THREE.CylinderGeometry(r,r,d.length(),10),m,...p.clone().add(q).multiplyScalar(.5).toArray(),g);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
function group(x,y,z,yaw=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;scene.add(g);return g;}
function weave(base,seed){return canvasTex(512,(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);let r=rng(seed);for(let i=0;i<s;i+=3){g.strokeStyle='rgba(255,255,255,.075)';g.beginPath();g.moveTo(i,0);g.lineTo(i,s);g.stroke();}for(let j=0;j<s;j+=3){g.strokeStyle='rgba(0,0,0,.13)';g.beginPath();g.moveTo(0,j);g.lineTo(s,j);g.stroke();}speckle(g,s,r,1500,['#fff','#000'],.3,1,.14);},{repeat:[2,2]});}
function sofa(){
  const g=group(-.55,0,2.01), fabric=material('#eae0cd',.91,{map:weave('#dcd0bf',66)}), seams=material('#857761'), leather=material('#895e47',.78), white=material('#d6cec0',.96,{map:weave('#e0dace',19)}), pillow=material('#827c50',.85,{map:weave('#bbb18b',12)}), leg=mats.M_Walnut;
  box(2.47,.27,.89,0,.28,0,fabric,g,.08);box(2.43,.60,.24,0,.67,.34,fabric,g,.10);
  for(const x of [-1.14,1.14]){box(.24,.47,.91,x,.48,0,fabric,g,.09);for(const z of [-.34,.34])cyl(.038,.025,.15,x*.93,.075,z,leg,g,12);}
  for(const x of [-.53,.53]){box(1.03,.22,.69,x,.465,-.055,fabric,g,.08);box(1.03,.43,.24,x,.78,.22,fabric,g,.09);}
  
  const p1=box(.39,.42,.15,-.7,.73,.025,pillow,g,.07);p1.rotation.z=-.17;p1.rotation.x=-.15;
  const p2=box(.34,.36,.14,.68,.72,.02,white,g,.065);p2.rotation.z=.17;p2.rotation.x=-.2;
  const throwMat=material('#ba9075',.94,{map:weave('#b9916e',45)});box(.44,.021,.48,.55,.585,-.10,throwMat,g,.009);box(.43,.215,.025,.55,.45,-.391,throwMat,g,.009);
  for(let i=0;i<17;i++)box(.012,.038,.012,.345+i*.025,.328,-.393,throwMat,g,.004);
}
function table(){
  const g=group(-.58,0,.69), wood=mats.M_Walnut, ceramic=material('#eee7dc',.78), black=mats.M_BlackSteel;
  const top=cyl(.46,.46,.065,0,.43,0,wood,g,48);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;rod([Math.cos(a)*.23,.4,Math.sin(a)*.23],[Math.cos(a)*.39,.045,Math.sin(a)*.39],.022,black,g);}
  for(let i=0;i<3;i++){let book=box(.28-i*.025,.035,.19-i*.012,-.13,.485+i*.04,.055,[material('#38464b'),material('#ad7352'),material('#eee3c9')][i],g,.005);book.rotation.y=.18*i;box(.24-i*.025,.017,.174-i*.012,-.13,.483+i*.04,.055,ceramic,g,.002).rotation.y=.18*i;}
  cyl(.055,.045,.12,.18,.515,-.095,ceramic,g,24);cyl(.047,.047,.004,.18,.576,-.095,material('#542d1d'),g,20);
  const handle=mesh(new THREE.TorusGeometry(.035,.009,8,18),ceramic,.236,.525,-.095,g);handle.rotation.y=0;
}
function plant(x,z,scale=1){
  const g=group(x,0,z);g.scale.setScalar(scale);
  const terracotta=material('#9c624b',.88), soil=material('#392d22'), stems=material('#58633c'), leaves=[material('#537548',.7,{side:THREE.DoubleSide}),material('#2c4f35',.65,{side:THREE.DoubleSide}),material('#72915d',.72,{side:THREE.DoubleSide})];
  cyl(.17,.12,.28,0,.14,0,terracotta,g,32);cyl(.154,.153,.013,0,.283,0,soil,g,32);mesh(new THREE.TorusGeometry(.165,.012,8,32),terracotta,0,.278,0,g).rotation.x=Math.PI/2;
  const rr=rng(93);for(let i=0;i<13;i++){const a=i*2.4,hh=.50+rr()*.67,r=.17+rr()*.21,tip=new THREE.Vector3(Math.cos(a)*r,hh,Math.sin(a)*r),base=new THREE.Vector3(0,.27,0);rod(base.toArray(),tip.toArray(),.008,stems,g);
    const l=.19+rr()*.18,w=.09+rr()*.06,geo=new THREE.BufferGeometry(),verts=[],inds=[];for(let j=0;j<=9;j++){const t=j/9,ww=w*Math.sin(Math.PI*t);for(let k=0;k<7;k++){const q=(k-3)/3;verts.push(q*ww,Math.sin(t*Math.PI)*.038- Math.abs(q)*.04+Math.sin(t*5)*.02,t*l);}if(j<9)for(let k=0;k<6;k++){let o=j*7+k;inds.push(o,o+7,o+1,o+1,o+7,o+8);}}geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(inds);geo.computeVertexNormals();
    const o=mesh(geo,leaves[i%3],...tip.toArray(),g);o.rotation.set(-.48+rr()*.8,a+Math.PI/2,0);
  }
}
function picture(x,y,z,w,h,wall='north',variant=0){
 const g=group(x,y,z,wall==='south'?Math.PI:wall==='east'?-Math.PI/2:0);
 box(w+.07,h+.07,.038,0,0,0,mats.M_Walnut,g,.006);box(w,h,.011,0,0,.025,material('#e8dfd1'),g,.002);
 const tex=canvasTex(512,(ctx,s)=>{const gr=ctx.createLinearGradient(0,0,s,s);gr.addColorStop(0,variant?'#7b8c8b':'#eec99b');gr.addColorStop(1,variant?'#e7bda0':'#3b4a45');ctx.fillStyle=gr;ctx.fillRect(0,0,s,s);ctx.fillStyle=variant?'#e5c291':'#d6be9e';ctx.beginPath();ctx.arc(variant?320:150,155,90,0,Math.PI*2);ctx.fill();ctx.fillStyle=variant?'#465954':'#64776f';ctx.beginPath();ctx.moveTo(0,360);ctx.lineTo(165,255);ctx.lineTo(350,404);ctx.lineTo(s,290);ctx.lineTo(s,s);ctx.lineTo(0,s);ctx.fill();ctx.strokeStyle='#e7dbb9';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(40,445);ctx.bezierCurveTo(223,362,375,482,500,397);ctx.stroke();});
 mesh(new THREE.PlaneGeometry(w*.83,h*.83),material('#fff',.9,{map:tex}),0,0,.033,g);
}
function deskDetails(){
 const g=group(-.6,.75,-2.22), black=mats.M_BlackSteel, screen=material('#172124',.55), alu=mats.M_Aluminium;
 box(.66,.4,.05,0,.38,.015,black,g,.015);box(.618,.352,.006,0,.38,.043,screen,g,.004);box(.07,.15,.035,0,.115,.02,alu,g,.007);box(.24,.024,.18,0,.018,.02,alu,g,.01);
 const kb=box(.42,.018,.13,-.02,.02,.29,black,g,.007);for(let r=0;r<4;r++)for(let c=0;c<13;c++)box(.024,.008,.021,-.19+c*.028,.034,.252+r*.026,material('#575c5d'),g,.002);
 box(.08,.035,.12,.35,.025,.28,black,g,.016);
 const paper=material('#f1e5d1');box(.26,.025,.19,-.70,.018,.14,paper,g,.004);box(.24,.025,.18,-.69,.044,.14,material('#946b4d'),g,.003);
 const chair=group(-.65,0,-1.50), seat=material('#403e3b',.8,{map:weave('#918e86',54)});cyl(.19,.24,.1,0,.43,0,seat,chair,24);rod([0,.12,0],[0,.40,0],.036,black,chair);for(let i=0;i<5;i++){const a=i*2*Math.PI/5;rod([0,.10,0],[Math.sin(a)*.28,.07,Math.cos(a)*.28],.021,black,chair);cyl(.031,.031,.06,Math.sin(a)*.28,.04,Math.cos(a)*.28,black,chair,12);}box(.42,.31,.085,0,.68,.19,seat,chair,.06);rod([.16,.43,.16],[.15,.63,.19],.018,black,chair);rod([-.16,.43,.16],[-.15,.63,.19],.018,black,chair);
 picture(-.62,1.77,-2.54,.8,.64,'north',0);picture(.39,1.77,-2.54,.57,.64,'north',1);
}
function studioSet(){
 const g=group(2.18,0,-.64,-Math.PI/2), white=material('#d4d1c5',.94), black=mats.M_BlackSteel, metal=mats.M_Aluminium;
 // Real continuously curved paper sweep, rather than a flat photo.
 const verts=[],idx=[];const width=1.62,depth=.62,n=28;for(let i=0;i<=n;i++){const t=i/n;let y,z;if(t<.68){y=2.45-(t/.68)*2.02;z=-.09;}else{const a=((t-.68)/.32)*Math.PI/2;y=.43*(1-Math.sin(a))+.014;z=-.09+depth*(1-Math.cos(a));}verts.push(-width/2,y,z,width/2,y,z);if(i<n)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();white.side=THREE.DoubleSide;mesh(geo,white,0,0,0,g);const roll=cyl(.055,.055,width+.08,0,2.47,-.1,white,g,32);roll.rotation.z=Math.PI/2;
 for(const x of [-.89,.89]){rod([x,.05,-.08],[x,2.48,-.09],.015,black,g);for(const a of [0,2.1,4.2])rod([x,.30,-.08],[x+Math.sin(a)*.17,.043,-.08+Math.cos(a)*.17],.012,black,g);}
 const seatMat=material('#a17c52');cyl(.22,.22,.045,0,.59,.27,seatMat,g,32);for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;rod([Math.cos(a)*.155,.55,.27+Math.sin(a)*.155],[Math.cos(a)*.23,.02,.27+Math.sin(a)*.23],.016,metal,g);}
 const soft=group(1.27,0,1.35);const sbase=[0,.05,0];rod(sbase,[0,1.98,0],.024,black,soft);for(let a of [0,2.094,4.188])rod([0,.34,0],[Math.cos(a)*.32,.05,Math.sin(a)*.32],.018,black,soft);
 const lightHead=new THREE.Group();lightHead.position.set(0,1.94,0);soft.add(lightHead);lightHead.lookAt(new THREE.Vector3(2.12,.82,-.64));const back=box(.22,.19,.22,0,0,-.13,black,lightHead,.016);const shell=mesh(new THREE.CylinderGeometry(.40,.12,.30,4),material('#353533',.95,{side:THREE.DoubleSide}),0,0,.05,lightHead);shell.rotation.set(Math.PI/2,Math.PI/4,0);softDiffuser=material('#f4e7d0',.8,{emissive:'#fff1d8',emissiveIntensity:0});box(.56,.56,.025,0,0,.19,softDiffuser,lightHead,.006);
}
function shelfDetails(){
 // Open side shelf beside the lounge; the previous solid cabinet is omitted.
 const g=group(1.42,0,2.26),w=.74,h=1.02,depth=.28,colors=['#334047','#b08c69','#d0c9b4','#68765c','#7c5d4a'];
 for(const x of [-w/2,w/2])box(.035,h,depth,x,.53,0,mats.M_Walnut,g,.005);
 for(const y of [.055,.37,.69,1.04])box(w,.035,depth,0,y,0,mats.M_Walnut,g,.005);
 for(let tier=0;tier<3;tier++){let y=.077+tier*.313;for(let i=0;i<5;i++){const h=.15+.025*(i%3);const m=material(colors[(i+tier)%colors.length]);box(.047,h,.16,-.23+i*.06,y+h/2,-.018,m,g,.003);box(.039,h-.012,.008,-.23+i*.06,y+h/2,-.101,material('#e1d2b9'),g,.002);}}
 cyl(.061,.055,.16,.17,1.135,-.04,material('#eee7d9'),g);box(.30,.033,.19,-.10,1.075,.02,material('#5e6f73'),g,.005);
}

function cinemaCamera(){
 const g=group(-2.03,0,1.61,-.58),black=material('#292b2c',.7), rubber=material('#141716',.96),silver=material('#636769',.48,{metalness:.8});
 cyl(.054,.039,.11,0,1.23,0,silver,g,20);rod([0,.63,0],[0,1.19,0],.023,black,g);
 for(let i=0;i<3;i++){const a=i*2*Math.PI/3,foot=[Math.sin(a)*.44,.06,Math.cos(a)*.44],upper=[Math.sin(a)*.045,1.175,Math.cos(a)*.045],mid=[Math.sin(a)*.24,.56,Math.cos(a)*.24];rod(upper,mid,.023,black,g);rod(mid,foot,.014,silver,g);cyl(.035,.038,.045,...foot,rubber,g,12);rod([0,.56,0],mid,.009,black,g);}
 box(.15,.105,.13,0,1.34,0,black,g,.012);
 const body=box(.27,.20,.23,0,1.48,-.055,black,g,.023);
 box(.13,.037,.16,-.035,1.60,-.08,black,g,.01);rod([-.10,1.60,-.12],[-.10,1.67,.03],.013,black,g);
 const parts=[[.067,.064,.08,0,1.47,.08,silver],[.075,.068,.08,0,1.47,.15,rubber],[.078,.074,.05,0,1.47,.217,black],[.064,.061,.009,0,1.47,.248,material('#37516b',.22,{metalness:.5})]];
 for(const [rt,rb,h,x,y,z,m] of parts)cyl(rt,rb,h,x,y,z,m,g,32).rotation.x=Math.PI/2;
 for(let i=0;i<20;i++){let a=i*Math.PI*2/20;rod([Math.cos(a)*.076,1.47+Math.sin(a)*.076,.113],[Math.cos(a)*.076,1.47+Math.sin(a)*.076,.168],.003,rubber,g);}
 box(.12,.075,.012,-.145,1.51,-.025,black,g,.006).rotation.y=Math.PI/2;
 box(.09,.05,.006,-.153,1.51,-.025,material('#27383d',.55),g,.004).rotation.y=Math.PI/2;
}

function outsideSnowTrees(){
 // Irregular radial branch silhouettes give real parallax without obvious stacked cones.
 const g=new THREE.Group(),r=rng(830),trunk=material('#594939'),green=material('#315044',.94),snow=material('#e6edf0',.96);
 treeSnow=new THREE.Group();g.add(treeSnow);const bark=new THREE.Group();g.add(bark);
 function bough(radius,height,seed,coat=false){
   const rr=rng(seed), verts=[], inds=[], seg=29, rings=5; const jag=Array.from({length:seg},()=>rr());
   for(let j=0;j<rings;j++){const t=j/(rings-1),fall=Math.pow(1-t,.9);for(let i=0;i<=seg;i++){const a=i*2*Math.PI/seg, rag=.80+.17*Math.sin(a*7+seed)+.14*jag[i%seg],rad=radius*fall*rag*(coat?.92:1), y=height*t+(j===0?(.12*height*Math.sin(a*5+seed)+.04*height*jag[i%seg]):0)+(coat?.12:0);verts.push(rad*Math.cos(a),y,rad*Math.sin(a));}}
   for(let j=0;j<rings-1;j++)for(let i=0;i<seg;i++){let k=j*(seg+1)+i;inds.push(k,k+seg+1,k+1,k+1,k+seg+1,k+seg+2);}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(inds);geo.computeVertexNormals();return geo;
 }
 for(let i=0;i<13;i++){const x=-23-r()*41,z=-38+r()*76,h=4.2+r()*5.8,rr=.55+h*.145;cyl(.09,.15,h,x,h/2-.28,z,trunk,bark,11);for(let j=0;j<7;j++){const t=j/7,y=.7+h*(.08+t*.76),radius=rr*(1-t*.85),ht=1.7*h/7;const b=mesh(bough(radius,ht,183+i*19+j),green,x,y,z,bark,false);b.rotation.y=i+j;const c=mesh(bough(radius*.90,ht*.88,183+i*19+j,true),snow,x,y+.04,z,treeSnow,false);c.rotation.y=i+j;}}
 scene.add(g);treeSnow.visible=state.snow;
}

function paintSun(){
 const d=instant(state.date,state.minute),{azimuth,elevation}=LaBSun.position(d,PLACE.lat,PLACE.lon),e=elevation,toSun=sunVector(azimuth,e);
 state.sun={azimuth,elevation};const ph=LaBSun.phaseAt(d,state.day).replace(/-/g,' ');$('clock').textContent=clockFmt.format(d);$('phase').textContent=ph.charAt(0).toUpperCase()+ph.slice(1);
 $('sunData').textContent=`${Math.round(e)}° up · ${LaBSun.direction?LaBSun.direction(azimuth):Math.round(azimuth)+'°'}`;
 $('scrub').setAttribute('aria-valuetext',`${clockFmt.format(d)}, ${ph}, sun ${Math.round(e)} degrees up`);
 if(!renderer||!sky||!sunLight||!room)return;
 const day=smooth(-2,3,e),gold=1-smooth(4,22,e),blue=smooth(-7,-1,e)*(1-smooth(-1,3,e));
 const ec=1/mix(1.10,1.58,1-smooth(-6,12,e));renderer.toneMappingExposure=1.16/ec;
 sunLight.position.copy(toSun).multiplyScalar(14).add(sunLight.target.position);
 sunLight.intensity=day*mix(5.0,3.7,gold)*(1-smooth(1.5,-1,e)*.68);
 sunLight.color.copy(C('#fff4e6')).lerp(C('#ffb46a'),gold).lerp(C('#ff8a4a'),smooth(5,0,e));
 const zen=C('#4f86c6').lerp(C('#6d83b4'),gold).lerp(C('#1d2a55'),1-day).lerp(C('#070a16'),1-smooth(-12,-5,e));
 const hor=C('#cfe0ec').lerp(C('#f2c08a'),gold*day).lerp(C('#6a5f88'),blue).lerp(C('#0d1020'),1-smooth(-12,-5,e));
 const u=sky.material.uniforms;u.zenith.value.copy(zen);u.horizon.value.copy(hor);u.glow.value.copy(C('#ffb26b')).multiplyScalar(day*(.3+gold*.9)+blue*.25);u.sunDir.value.copy(toSun);u.sunAmt.value=day;u.golden.value=day*gold;u.expComp.value=ec;u.night.value=1-smooth(-10,-2,e);
 const gu=ground.material.uniforms;gu.sunDir.value.copy(toSun);gu.sunCol.value.copy(sunLight.color).multiplyScalar(day);gu.sky.value.copy(zen).lerp(hor,.5).multiplyScalar(mix(.21,1.12,smooth(-8,10,e)));gu.haze.value.copy(hor).lerp(C('#ffb070'),gold*day*.35);gu.expComp.value=ec;gu.sunAmt.value=day;gu.snow.value=state.snow?1:0;
 treeLine.material.color.copy(hor).lerp(zen,.25).multiplyScalar(.5*ec);farTrees.material.color.copy(hor).lerp(zen,.15).multiplyScalar(.78*ec);
 country.userData.wood.color.copy(C('#2a2219')).lerp(hor,.12).multiplyScalar(ec);
 if(treeSnow)treeSnow.visible=state.snow;
 hemi.color.copy(zen).lerp(C('#ffffff'),.3);hemi.groundColor.copy(C(state.snow?'#bfc9d4':'#745743'));hemi.intensity=mix(.36,1.65,smooth(-8,18,e))*(state.snow?1.20:1);
 // Broad, directional bounce approximation. Solar shadows are real shadow maps.
 const patch=new THREE.Vector3(-3.2,1.7,0).addScaledVector(toSun.clone().negate(),Math.min(4.5,Math.max(0,e>1?1.65/Math.max(.24,toSun.y):4.5)));
 patch.y=.30;patch.x=clamp(patch.x,-2.85,2.75);patch.z=clamp(patch.z,-2.1,2.1);bounce.position.copy(patch);bounce.color.copy(sunLight.color).lerp(C(state.snow?'#d2e2f9':'#c98a5a'),.35);bounce.intensity=sunLight.intensity*(state.snow?1.85:1.55)*(toSun.x<-.05?1:.24);
 const prac=state.lamps==='on'?1:state.lamps==='off'?0:smooth(5,-3,e);practicals.forEach(l=>l.intensity=prac*l.userData.full);bulbMat.emissiveIntensity=prac*4;
 softLight.intensity=state.softbox?18:0;softDiffuser.emissiveIntensity=state.softbox?.58:0;
 needsFrame=true;
}
function pose(){
 const a=state.yaw, dir=new THREE.Vector3(Math.sin(a),Math.sin(state.pitch),-Math.cos(a));
 const pos=new THREE.Vector3(-Math.sin(a)*1.34,1.48,Math.cos(a)*1.34+.06);
 camera.position.copy(pos);camera.lookAt(pos.clone().add(dir));needsFrame=true;
}
function resize(){
 if(!renderer)return;const b=$('stage').getBoundingClientRect(),w=Math.max(1,Math.round(b.width)),h=Math.max(1,Math.round(b.height));
 const phone=w<600;renderer.setPixelRatio(Math.min(devicePixelRatio||1,phone?1.5:1.75));renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=phone?69:52;camera.updateProjectionMatrix();pose();
}
function setView(name,angle=views[name]?.yaw){
 if(!Number.isFinite(angle))return;
 state.view=name;motion=null;
 const delta=Math.atan2(Math.sin(angle-state.yaw),Math.cos(angle-state.yaw));
 if(!renderer||quiet.matches){state.yaw+=delta;state.pitch=-.08;if(camera)pose();}
 else{motion={from:state.yaw,to:state.yaw+delta,pitch:state.pitch,start:performance.now(),duration:430};needsFrame=true;}
 labelView();
}
function labelView(){
 const near=Object.entries(views).map(([k,v])=>[k,Math.abs(Math.atan2(Math.sin(state.yaw-v.yaw),Math.cos(state.yaw-v.yaw)))]).sort((a,b)=>a[1]-b[1])[0];
 const label=state.view&&views[state.view]?views[state.view].label:(near[1]<.30?views[near[0]].label:'Looking around');
 $('viewLabel').textContent=label;
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===state.view)));
}
function frame(now){
 if(motion){const t=clamp((now-motion.start)/motion.duration,0,1),f=t*t*(3-2*t);state.yaw=mix(motion.from,motion.to,f);state.pitch=mix(motion.pitch,-.08,f);pose();if(t>=1){motion=null;labelView();}}
 if(needsFrame){renderer.render(scene,camera);needsFrame=false;}
}
function fallback(err){document.body.dataset.webgl='false';document.body.dataset.ready='true';$('fallback').hidden=false;$('loader').hidden=true;$('scene').hidden=true;if(renderer){renderer.setAnimationLoop(null);renderer.dispose();renderer=null;}if(err)console.warn('Loft 3D unavailable:',err.message||String(err));paintSun();}
async function boot(){
 if(p.get('flat')==='1'){fallback();return;}
 try{
 renderer=new THREE.WebGLRenderer({canvas:$('scene'),antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.AgXToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(52,1,.035,850);
 sky=makeSky();ground=makeGround();farTrees=makeTreeLine(290,77,46);farTrees.renderOrder=-2;treeLine=makeTreeLine();country=makeCountry();scene.add(sky,ground,farTrees,treeLine,country);
 sunLight=new THREE.DirectionalLight('#fff',4);sunLight.castShadow=true;sunLight.shadow.mapSize.setScalar(innerWidth<600?1024:2048);Object.assign(sunLight.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:32});sunLight.shadow.bias=-.00025;sunLight.shadow.normalBias=.018;sunLight.target.position.set(0,1.2,0);scene.add(sunLight,sunLight.target);
 hemi=new THREE.HemisphereLight('#bcd','#543',.8);bounce=new THREE.PointLight('#f0b080',0,7,1.8);scene.add(hemi,bounce);
 for(const [pos,full] of [[B(1.25,2.24,1.1),2.8],[B(0,.2,2.3),6.4]]){let l=new THREE.PointLight('#ffb36b',0,8,1.8);l.position.copy(pos);l.userData.full=full;scene.add(l);practicals.push(l);}
 softLight=new THREE.SpotLight('#fff1dc',0,7,.65,.45,2);softLight.position.set(1.27,1.94,1.35);softLight.target.position.set(2.12,.82,-.64);softLight.castShadow=true;softLight.shadow.mapSize.setScalar(512);softLight.shadow.bias=-.0002;softLight.shadow.normalBias=.015;scene.add(softLight,softLight.target);
 Object.assign(mats,makeMaterials());bulbMat=mats.M_Bulb;
 const woodMap=mats.M_OakFloor.map.clone();woodMap.needsUpdate=true;woodMap.repeat.set(.6,.6);mats.M_Walnut.map=woodMap;mats.M_Walnut.color.set('#966b49');mats.M_Walnut.roughness=.72;
 const gltf=await new GLTFLoader().loadAsync('assets/loft.glb');room=gltf.scene;
 const remove=/^(Calendar_|Cork_|Flyer_|Fridge_|Projector_|Reel_|Cart_|Shelf_|Tripod_|Camera_|Shade_Fabric|Shade_Hem)/, gone=[];
 room.traverse(o=>{if(remove.test(o.name)){gone.push(o);return;}if(o.isMesh){const name=o.material?.name;if(mats[name])o.material=mats[name];o.castShadow=name!=='M_WindowGlass'&&name!=='M_Bulb';o.receiveShadow=name!=='M_WindowGlass';}});gone.forEach(o=>o.removeFromParent());
 scene.add(room);room.updateMatrixWorld(true);
 const aoLoader=new THREE.TextureLoader();const AO=['Floor','Ceiling','Wall_West_Below','Wall_West_Head','Wall_West_Left','Wall_West_Right','Rug','Desk_Top','WindowSeat','Shelf_Case'];
 for(const name of AO){const o=room.getObjectByName(name);if(!o)continue;const m=o.isMesh?o:o.children.find(c=>c.isMesh);if(!m)continue;const ch=['uv3','uv2','uv1'].map((k,i)=>m.geometry.attributes[k]?3-i:0).find(Boolean);if(!ch)continue;const tex=aoLoader.load(`assets/ao/${name}.jpg`,()=>{needsFrame=true});tex.flipY=false;tex.channel=ch;m.material=m.material.clone();m.material.aoMap=tex;m.material.aoMapIntensity=.85;}
 sofa();table();plant(-2.38,-1.78,1.16);plant(1.83,2.08,.85);deskDetails();studioSet();shelfDetails();cinemaCamera();picture(-.53,1.89,2.52,1.22,.72,'south',1);outsideSnowTrees();
 // Keep ambient reflections subtle and update only when the already-local texture finishes.
 new THREE.TextureLoader().load('assets/tex/art_studio_env.jpg',pano=>{pano.mapping=THREE.EquirectangularReflectionMapping;pano.colorSpace=THREE.SRGBColorSpace;const pm=new THREE.PMREMGenerator(renderer),env=pm.fromEquirectangular(pano).texture;for(let m of [mats.M_Chrome,mats.M_Aluminium,mats.M_BlackSteel,mats.M_OakFloor]){m.envMap=env;m.envMapIntensity=m===mats.M_OakFloor?.14:.45;m.needsUpdate=true;}pano.dispose();pm.dispose();needsFrame=true;});
 const origRender=renderer.render.bind(renderer);renderer.render=(...args)=>{renderer.shadowMap.needsUpdate=true;origRender(...args);};
 resize();paintSun();pose();renderer.setAnimationLoop(frame);animationStarted=true;
 document.body.dataset.ready='true';document.body.dataset.webgl='true';
 // Rerender on async textures (including reused CC0 scans and original AO).
 THREE.DefaultLoadingManager.onLoad=()=>{needsFrame=true;};
 new ResizeObserver(resize).observe($('stage'));
 $('scene').addEventListener('webglcontextlost',event=>{event.preventDefault();fallback(new Error('Graphics context lost'));},{once:true});
 // Expose only synthetic design/debug state, not user data, to isolated QA.
 if(p.get('debug')==='1')window.__loft={state,scene,camera,renderer,views,turn:setView,ready:()=>animationStarted,stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,meshes:scene.getObjectsByProperty('isMesh',true).length,snow:treeSnow.visible,sun:sunLight.intensity,softbox:softLight.intensity,lamps:practicals.map(l=>l.intensity)})};
 }catch(e){fallback(e);}
}
function buttonState(){
 $('clear').setAttribute('aria-pressed',String(!state.snow));$('snow').setAttribute('aria-pressed',String(state.snow));
 $('softbox').setAttribute('aria-pressed',String(state.softbox));$('softboxLabel').textContent=state.softbox?'On':'Off';
 document.querySelectorAll('[data-lamps]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lamps===state.lamps)));
}
$('scrub').addEventListener('input',()=>{state.minute=+$('scrub').value;paintSun();});
$('date').addEventListener('change',()=>{if(!dateValid($('date').value)){$('date').value=state.date;return;}state.date=$('date').value;const [l,h]=setDay();state.minute=clamp(state.minute,l,h);$('scrub').value=state.minute;paintSun();});
document.querySelectorAll('[data-light]').forEach(b=>b.addEventListener('click',()=>{const d=state.day,k=b.dataset.light;
 const m=k==='dawn'?minuteOf(d.sunrise)+8:k==='noon'?Math.round((minuteOf(d.sunrise)+minuteOf(d.sunset))/2):k==='gold'?minuteOf(d.eveningGoldenStart)+8:minuteOf(d.sunset)+15;
 state.minute=clamp(m,+$('scrub').min,+$('scrub').max);$('scrub').value=state.minute;paintSun();}));
$('clear').onclick=()=>{state.snow=false;buttonState();paintSun();};$('snow').onclick=()=>{state.snow=true;buttonState();paintSun();};
document.querySelectorAll('[data-lamps]').forEach(b=>b.onclick=()=>{state.lamps=b.dataset.lamps;buttonState();paintSun();});
$('softbox').onclick=()=>{state.softbox=!state.softbox;buttonState();paintSun();};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('turnLeft').onclick=()=>setView(null,state.yaw-Math.PI/4);$('turnRight').onclick=()=>setView(null,state.yaw+Math.PI/4);
let drag=null;
$('scene').addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;motion=null;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch};$('scene').setPointerCapture(e.pointerId);});
$('scene').addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id||!camera)return;const width=$('stage').clientWidth;state.view=null;state.yaw=drag.yaw+(drag.x-e.clientX)*Math.PI*1.35/Math.max(220,width);state.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.002,-.37,.30);pose();labelView();});
function end(e){if(drag&&e.pointerId===drag.id)drag=null;}
$('scene').addEventListener('pointerup',end);$('scene').addEventListener('pointercancel',end);$('scene').addEventListener('lostpointercapture',end);
quiet.addEventListener('change',()=>{if(quiet.matches&&motion){state.yaw=motion.to;motion=null;state.pitch=-.08;if(camera)pose();labelView();}});
buttonState();paintSun();boot();
