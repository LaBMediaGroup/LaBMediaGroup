import {makeScene, focal} from './geometry.js';

import {measureRoute, railX, railY} from './route.js';
import {assemblePoints, firstEntrance} from './intro.js';

const vert = `
attribute vec3 position, normal, tint;
attribute vec2 uv;
attribute float material;
uniform vec3 eye;
uniform vec2 turn, projection;
uniform float intro, density;
varying vec3 vNormal, vTint, vPosition;
varying vec2 vUv;
varying float vMaterial, vDepth;
void main() {
  vec3 pos=position;
  if(material>3.5 && material<4.5){
    float delay=tint.x*.12;
    float gather=smoothstep(delay,.36+delay,intro);
    float release=smoothstep(.47+delay,.93+delay*.5,intro);
    vec3 scatter=(tint-.5)*vec3(5.1,3.8,3.);
    pos=mix(normal+scatter*(1.-gather),position,release);
    pos.y+=sin(release*3.14159)*(.25+tint.y*.3);
    gl_PointSize=density*(1.0+tint.z*1.15);
  }
  vec3 p=pos-eye;
  float c=cos(turn.x),s=sin(turn.x);
  p.xz=mat2(c,s,-s,c)*p.xz;
  c=cos(turn.y);s=sin(turn.y);
  p.yz=mat2(c,s,-s,c)*p.yz;
  float depth=-p.z;
  gl_Position=vec4(p.xy*projection,depth*1.001-.12,depth);
  vNormal=normal; vTint=tint; vUv=uv; vPosition=position;
  vMaterial=material; vDepth=depth;
}`;
const frag = `
precision highp float;
uniform sampler2D film, screens;
uniform float moving, intro;
uniform vec2 filmCrop;
uniform vec3 bayTint;
uniform vec3 eye;
varying vec3 vNormal, vTint, vPosition;
varying vec2 vUv;
varying float vMaterial, vDepth;
void main() {
  if(vMaterial>3.5 && vMaterial<4.5){
    float alpha=(1.-smoothstep(.24,.5,length(gl_PointCoord-.5)))*(1.-smoothstep(.79,1.,intro));
    gl_FragColor=vec4(mix(vec3(.74,.50,.23),vec3(1.,.96,.82),vTint.y),alpha);return;
  }
  if((vMaterial<-.5 || (vMaterial>.5 && vMaterial<1.5)) && intro<1.){
    float reveal=smoothstep(.72,.97,intro);
    float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,78.23)))*43.73);
    if(reveal<=grain)discard;
  }
  // Crossing a glyph releases its face into grain before it reaches the near plane.
  if((vMaterial<-.5 || (vMaterial>.5 && vMaterial<1.5)) && vDepth<2.45){
    float coverage=smoothstep(.85,2.45,vDepth);
    float grain=fract(sin(dot(floor(gl_FragCoord.xy*.66),vec2(.0671,.00584)))*437.1);
    if(coverage<=grain)discard;
  }
  if(vMaterial>4.5){
    vec2 local=vec2(fract(vUv.x*4.),vUv.y)*2.-1.;
    float iris=(1.-smoothstep(.45,3.65,vDepth))*1.52;
    if(length(local*vec2(.90,1.))<iris || vDepth<.42)discard;
    vec3 image=texture2D(screens,vUv).rgb;
    float edge=1.-smoothstep(0.,.045,abs(length(local*vec2(.90,1.))-iris));
    float transmission=1.-smoothstep(6.,19.,vDepth);
    image=mix(vec3(.076,.088,.085),image,transmission);
    gl_FragColor=vec4(mix(image,vTint,.38*edge*step(.02,iris)),1.);return;
  }
  vec3 n=normalize(vNormal);
  float light=.32+.68*max(0.,dot(n,normalize(vec3(-.55,.72,.60))));
  float skim=pow(max(0.,dot(n,normalize(vec3(.83,.32,.43)))),4.);
  vec3 color=vTint*light+vec3(.20,.14,.075)*skim;
  // Alternating pools of light break up the rails; grazing light traces the bevels.
  float bay = .5+.5*cos(vPosition.z*.53);
  vec3 toLamp=vec3(2.6*sin(vPosition.z*.14)-vPosition.x,2.9-vPosition.y,3.8);
  float lamp=max(0.,dot(n,normalize(toLamp)));
  vec3 viewDir=normalize(eye-vPosition);
  float spec=pow(max(0.,dot(n,normalize(normalize(toLamp)+viewDir))),18.);
  color*=.72+.43*bay;
  color+=vec3(.34,.37,.35)*(lamp*.27+spec*.65);
  if(vMaterial>.5 && vMaterial<1.5) {
    vec2 r=vUv-.5;
    vec2 q=.5+(r+r*dot(r,r)*moving*.11)*filmCrop;
    vec2 f=r*dot(r,r)*moving*.029;
    vec3 image=vec3(texture2D(film,q+f).r,texture2D(film,q).g,texture2D(film,q-f).b);
    color=vec3(.36,.34,.285)+image*.76;
  }
  if(vMaterial>1.5) color=mix(vTint,bayTint,.46);
  if(vMaterial<.5)color+=bayTint*lamp*.095;
  float haze=1.-exp(-max(vDepth-5.,0.)*.046);
  color=mix(color,vec3(.074,.092,.094),haze);
  gl_FragColor=vec4(color,1.);
}`;

async function start() {
  const canvas=document.querySelector('#edition-world'), hero=document.querySelector('#open');
  const pin=hero.querySelector('.pin'), viewer=document.querySelector('#viewer');
  if(!canvas || window.editionMotionOff() || navigator.connection?.saveData) return;
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:false});
  if(!gl) return;
  let active=false, lost=false, tick=0, inRange=true, filmFrame=0;
  let lastTime=0,lastY=scrollY,slow=0,qualityLevel=0;
  const video=document.createElement('video');
  video.muted=true;video.playsInline=true;video.loop=true;video.preload='none';
  const doorsImage=new Image();doorsImage.src='/edition/world/doors.webp';
  const poster=new Image();poster.src='/title-sequence/previews/sweetbabe.webp';
  const stopVideo=()=>{ if(!video.paused)video.pause(); };
  function flat() {
    active=false; document.documentElement.classList.remove('world-on');
    cancelAnimationFrame(tick);tick=0;stopVideo();
    if(filmFrame)video.cancelVideoFrameCallback(filmFrame);filmFrame=0;
    window.dispatchEvent(new Event('edition:world'));
  }
  canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault();lost=true;flat(); });
  function shader(type,source) {
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const response=await fetch(new URL('./title-mesh.json',import.meta.url));
  if(!response.ok)throw Error('Title mesh unavailable');
  const glyphs=await response.json();await Promise.all([poster.decode(),doorsImage.decode()]);
  let mark=null;
  if(firstEntrance()){
    try {
      const res=await fetch(new URL('./beaker-points.bin',import.meta.url));
      if(res.ok)mark=new Uint8Array(await res.arrayBuffer());
    }catch{}
  }
  let introStart=0,introProgress=mark?.length?0:1;
  if(lost)return;
  const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  const layout=[['position',3],['normal',3],['tint',3],['uv',2],['material',1]];
  let offset=0;
  for(const [name,width] of layout) {
    const loc=gl.getAttribLocation(program,name);
    if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,width,gl.FLOAT,false,48,offset*4);}
    offset+=width;
  }
  const uniforms=Object.fromEntries(['eye','turn','projection','film','moving','filmCrop','intro','density','screens','bayTint'].map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.enable(gl.DEPTH_TEST);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const [key,val] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val);
  const upload=source=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,source);
  upload(poster);
  const screenTexture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,screenTexture);
  for(const [param,val] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,param,val);
  upload(doorsImage);gl.uniform1i(uniforms.screens,1);gl.activeTexture(gl.TEXTURE0);
  const cases=[...document.querySelectorAll('.site-case')],siteSection=document.querySelector('#sites');
  let route;
  function measure(){route=measureRoute(hero,cases,document.querySelector('.mast').offsetHeight);}
  let count=0,pointCount=0,w=0,h=0,startY=0,heroTravel=1,textureTime=-1;
  function resolution() {
    const ceiling=[1.5,1,.72][qualityLevel], dpr=Math.min(devicePixelRatio||1,ceiling);
    canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
    gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(uniforms.density,dpr);
  }
  function layoutScene() {
    const box=canvas.getBoundingClientRect(); w=box.width;h=box.height;
    if(!w||!h)return;
    resolution();
    const data=makeScene(glyphs,w/h);
    count=data.length/12;pointCount=0;
    if(mark && introProgress<1){
      const points=assemblePoints(data,mark,w/h);
      pointCount=points.length/12;
      gl.bufferData(gl.ARRAY_BUFFER,data.byteLength+points.byteLength,gl.STATIC_DRAW);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data);gl.bufferSubData(gl.ARRAY_BUFFER,data.byteLength,points);
    }else gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    gl.uniform2f(uniforms.projection,focal*h/w,focal);
    const ratio=(w/h)/(poster.width/poster.height);
    gl.uniform2f(uniforms.filmCrop,Math.min(ratio,1),Math.min(1/ratio,1));
    const rect=hero.getBoundingClientRect();startY=rect.top+scrollY;
    heroTravel=Math.max(1,hero.offsetHeight-pin.offsetHeight);measure();
  }
  function schedule(){if(active && inRange && !document.hidden && !viewer.open && !tick)tick=requestAnimationFrame(draw);}
  function onFilm(){filmFrame=0;schedule();}
  function filmPlayback(show) {
    if(!show) {
      stopVideo();if(filmFrame)video.cancelVideoFrameCallback(filmFrame);filmFrame=0;return;
    }
    if(!video.getAttribute('src'))video.src='/title-sequence/previews/sweetbabe.mp4';
    if(video.paused && !video.error)video.play().catch(()=>{});
    if(video.readyState>=2 && textureTime!==video.currentTime){
      upload(video);textureTime=video.currentTime;
    }
    if(video.requestVideoFrameCallback){if(!filmFrame)filmFrame=video.requestVideoFrameCallback(onFilm);}
    else if(!video.paused)schedule();
  }
  function draw(now) {
    tick=0;
    if(!active||!inRange||document.hidden||viewer.open)return;
    const y=scrollY,p=Math.max(0,Math.min(1,(y-startY+hero.offsetTop)/heroTravel));
    const dt=now-lastTime;
    if(y!==lastY && lastTime && dt<110) {
      slow=Math.max(0,slow+(dt>23?1:-.5));
      if(slow>9 && qualityLevel<2){qualityLevel++;resolution();slow=0;}
    }
    lastTime=now;lastY=y;
    if(introProgress<1){
      introStart ||= now;
      introProgress=p>.008?1:Math.min(1,(now-introStart)/1410);
      if(introProgress<1)schedule();else mark=null;
    }
    gl.uniform1f(uniforms.intro,introProgress);
    filmPlayback(p<.98);
    const travel=route(y);
    const entrance=Math.min(1,travel/5);
    const blend=entrance*entrance*(3-2*entrance);
    const x=railX(travel)*blend, cy=railY(travel)*blend;
    const lead=4.0, yaw=Math.atan((x-railX(travel+lead))/lead), pitch=Math.atan((cy-railY(travel+lead))/lead);
    gl.uniform3f(uniforms.eye,x,cy,-travel);
    gl.uniform2f(uniforms.turn,yaw*blend,pitch*blend);
    const palettes=[[.79,.50,.24],[.93,.78,.25],[.65,.84,.38],[.39,.75,.86],[.96,.51,.28]];
    const chapter=Math.min(4,Math.max(0,(travel+6)/22)), lo=Math.floor(chapter), hi=Math.min(4,lo+1);
    const t=chapter-lo;
    gl.uniform3fv(uniforms.bayTint,palettes[lo].map((v,i)=>v+(palettes[hi][i]-v)*t));
    gl.uniform1f(uniforms.moving,window.editionFilmFinish.strength);
    gl.clearColor(.072,.088,.090,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES,0,count);
    if(introProgress<1 && pointCount){
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      gl.drawArrays(gl.POINTS,count,pointCount);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    pin.style.setProperty('--world-copy',String(1-Math.min(1,p*2.2)));
  }
  function sync() {
    if(lost || window.editionMotionOff()){if(active)flat();return;}
    if(!active){active=true;document.documentElement.classList.add('world-on');layoutScene();window.dispatchEvent(new Event('edition:world'));}
    if(!inRange||document.hidden||viewer.open){stopVideo();cancelAnimationFrame(tick);tick=0;return;}
    schedule();
  }
  window.editionWorld={get active(){return active;}};
  const visibleSections=new Set([hero]);
  const rangeObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting)visibleSections.add(entry.target);else visibleSections.delete(entry.target);
    }
    inRange=visibleSections.size>0;sync();
  });
  rangeObserver.observe(hero);rangeObserver.observe(siteSection);
  new ResizeObserver(()=>{if(active){measure();schedule();}}).observe(siteSection);
  new ResizeObserver(()=>{if(active){layoutScene();schedule();}}).observe(canvas);
  function interrupt(){if(introProgress<1){introProgress=1;mark=null;schedule();}}
  for(const event of ['pointerdown','wheel','keydown'])addEventListener(event,interrupt,{passive:true});
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('edition:media',sync);
  document.addEventListener('visibilitychange',sync);
  video.addEventListener('loadeddata',schedule);
  addEventListener('pagehide',()=>{stopVideo();cancelAnimationFrame(tick);tick=0;});
  addEventListener('pageshow',sync);
  sync();
}
// Give the HTML, image-backed lettering and controls a first paint before allocating a context.
requestAnimationFrame(()=>requestAnimationFrame(()=>start().catch(error=>console.warn("3D gallery unavailable:",error.message))));
