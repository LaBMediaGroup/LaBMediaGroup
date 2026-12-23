// Strand fur for three.js. One tiny ribbon, drawn tens of thousands of times by the graphics chip.
// Each strand is planted on the skin and follows the same bones, so nothing is simulated on the CPU.
import * as THREE from 'three';

export async function loadFur(url) {
  const res = await fetch(url); if (!res.ok) throw new Error('fur ' + res.status);
  const buf = await res.arrayBuffer(), dv = new DataView(buf), hl = dv.getUint32(4, true), count = dv.getUint32(8, true), stride = dv.getUint32(12, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 16, hl)));
  return { ...head, count, stride, data: buf.slice(16 + hl) };
}

const lighting = /* glsl */`
uniform vec3 keyDir, keyCol, skyCol, gndCol, rimDir, rimCol;
`;

export function makeFur(fur, body, { segs = 4, width = 1, size = 1, encode = '' } = {}) {
  const sk = body.skeleton, remap = fur.bones.map(n => Math.max(0, sk.bones.findIndex(b => b.name === n)));
  const bytes = new Uint8Array(fur.data);                       // the file lists bones by name; point them at this skeleton
  if (!fur.mapped) { for (let i = 0; i < fur.count; i++) for (let k = 0; k < 4; k++) { const o = i * fur.stride + 28 + k; bytes[o] = remap[bytes[o]]; } fur.mapped = true; }
  const g = new THREE.InstancedBufferGeometry(), v = [], ix = [];
  for (let s = 0; s < segs; s++) { v.push(s / segs, -1, 0, s / segs, 1, 0); if (s) { const a = 2 * s - 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  v.push(1, 0, 0); { const a = 2 * segs - 2; ix.push(a, a + 1, a + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.instanceCount = fur.count;
  const i16 = new THREE.InstancedInterleavedBuffer(new Int16Array(fur.data), fur.stride / 2), i8 = new THREE.InstancedInterleavedBuffer(new Int8Array(fur.data), fur.stride), u8 = new THREE.InstancedInterleavedBuffer(bytes, fur.stride);
  const at = (n, b, o, norm) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, 4, o, norm));
  at('iP', i16, 0, true); at('iM', i16, 4, true); at('iT', i16, 8, true); at('iN', i8, 24, true); at('iK', u8, 28, false); at('iX', u8, 32, true); at('iC', u8, 36, true);
  const lag = new Float32Array(sk.bones.length * 16), lagTex = new THREE.DataTexture(lag, 4, sk.bones.length, THREE.RGBAFormat, THREE.FloatType), nowTex = new THREE.DataTexture(new Float32Array(sk.bones.length * 16), 4, sk.bones.length, THREE.RGBAFormat, THREE.FloatType);
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      bones: { value: nowTex }, bonesLag: { value: lagTex }, time: { value: 0 }, wScale: { value: width }, px: { value: .001 }, sc: { value: size }, breeze: { value: 1 },
      keyDir: { value: new THREE.Vector3(-.5, .8, .7).normalize() }, keyCol: { value: new THREE.Color(1, 1, 1) }, skyCol: { value: new THREE.Color(1, 1, 1) }, gndCol: { value: new THREE.Color(.5, .5, .5) }, rimDir: { value: new THREE.Vector3(.6, .5, -.8).normalize() }, rimCol: { value: new THREE.Color(1, 1, 1) },
      shMap: { value: null }, shMat: { value: new THREE.Matrix4() }, shOn: { value: 0 }, shTexel: { value: 1 / 1024 },
    },
    vertexShader: /* glsl */`
#include <common>
#include <packing>
attribute vec4 iP, iM, iT, iN, iK, iX, iC;
uniform sampler2D bones, bonesLag, shMap; uniform mat4 shMat; uniform float time, wScale, px, sc, breeze, shOn, shTexel;
${lighting}
varying vec3 vC;
mat4 bone(sampler2D t, float i){ int y=int(i+.5); return mat4(texelFetch(t,ivec2(0,y),0),texelFetch(t,ivec2(1,y),0),texelFetch(t,ivec2(2,y),0),texelFetch(t,ivec2(3,y),0)); }
mat4 skin(sampler2D t){ mat4 m=bone(t,iK.x)*iX.x; if(iX.y>.004) m+=bone(t,iK.y)*iX.y; if(iX.z>.004) m+=bone(t,iK.z)*iX.z; if(iX.w>.004) m+=bone(t,iK.w)*iX.w; return m/m[3][3]; } // rounded weights never sum to exactly 1; far from the origin that would slide the coat off him
float tap(vec3 c, vec2 o){ return step(c.z, unpackRGBAToDepth(textureLod(shMap,c.xy+o*shTexel,0.))); }
void main(){
  float t=position.x, side=position.y, L=iP.w*.15*sc, kind=iM.w*3.2767, rnd=iT.w;
  mat4 M=skin(bones); vec3 p=iP.xyz, w0=(M*vec4(p,1.)).xyz; mat3 R=mat3(M);
  vec3 a=R*(iM.xyz*.15), b=R*(iT.xyz*.15), n=normalize(R*iN.xyz);
  vec3 tipB=p+iT.xyz*.15, drag=(skin(bonesLag)*vec4(tipB,1.)).xyz-(M*vec4(tipB,1.)).xyz; // hair tips trail the body
  float dl=length(drag), mx=L*(kind>.5?.75:.55); drag*=dl>1e-5?mx*(1.-exp(-dl/mx))/dl:0.;
  float ph=dot(w0,vec3(9.,5.,7.))-time*1.7; b+=drag+(vec3(sin(ph),.25*sin(ph*1.7+1.),cos(ph*.8))*.045+vec3(sin(ph*3.1+rnd*6.),0.,cos(ph*2.7+rnd*5.))*.02)*L*breeze;
  a+=drag*.3;
  vec3 wp=w0+2.*t*(1.-t)*a+t*t*b, T=normalize(2.*(1.-2.*t)*a+2.*t*b+1e-6);
  vec3 V=normalize(cameraPosition-wp), S=normalize(cross(T,V)+1e-6);
  float prof=t<.5?mix(1.,.86,t*2.):mix(.86,.0,(t-.5)*2.); float base=sc*(kind>1.5?.00062:.00060*clamp(L/sc/.022,.60,1.35)*wScale*(.8+.5*rnd));
  float dist=distance(cameraPosition,wp), minw=px*dist*.50; float ww=max(base*prof,minw*(1.-t*t)); wp+=S*side*ww;
  vec3 Ns=normalize(n*.80+normalize(V-T*dot(V,T)+1e-5)*.22+T*.16*t);
  float sh=1.; if(shOn>.5){ vec4 q=shMat*vec4(w0+n*(.012*sc+.5*L)+keyDir*.010*sc,1.); vec3 c=q.xyz/q.w; if(all(greaterThan(c.xy,vec2(0.)))&&all(lessThan(c.xy,vec2(1.)))){ sh=(tap(c,vec2(-1.2,-.5))+tap(c,vec2(.5,-1.2))+tap(c,vec2(1.2,.5))+tap(c,vec2(-.5,1.2))+tap(c,vec2(0.)))*.2; } }
  float ao=mix(.42,1.,iC.a), root=mix(kind>.5?.62:mix(.95,.54,smoothstep(.005,.018,L/sc)),1.08,smoothstep(0.,.75,t)); 
  float d=dot(Ns,keyDir), dif=smoothstep(-.35,1.,d)*(.35+.65*max(d,0.)+.12);
  vec3 col=pow(iC.rgb,vec3(2.2));
  vec3 lit=keyCol*dif*mix(.16,1.,sh)+mix(gndCol,skyCol,Ns.y*.5+.5)*ao;
  float tk=dot(T,normalize(keyDir+V)), spec=pow(max(0.,sqrt(max(0.,1.-tk*tk))),36.)*max(0.,d+.25)*sh;
  float ndv=max(0.,dot(n,V)), rim=pow(1.-ndv,2.6)*smoothstep(-.35,.6,dot(n,rimDir))*t;
  vC=col*lit*root*(.93+.14*rnd)+keyCol*spec*.045*t+rimCol*rim*(col*.75+.10);
  if(kind>1.5) vC=vec3(.90,.84,.78)*(.72+.28*t)*min(vec3(1.),keyCol*.55+mix(gndCol,skyCol,.6));
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`,
    fragmentShader: /* glsl */`
varying vec3 vC;
void main(){ gl_FragColor=vec4(vC,1.);
${encode || '#include <tonemapping_fragment>\n#include <colorspace_fragment>'}
}`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'Fur';
  let primed = false;
  mesh.userData.update = (dt, time) => { // copy this frame's bones, and let a second copy trail behind for follow-through
    const now = nowTex.image.data, src = sk.boneMatrices; now.set(src.length > now.length ? src.subarray(0, now.length) : src); const k = primed ? 1 - Math.exp(-dt / .055) : 1; primed = true;
    for (let i = 0; i < now.length; i++) lag[i] += (src[i] - lag[i]) * k; nowTex.needsUpdate = lagTex.needsUpdate = true; m.uniforms.time.value = time;
  };
  mesh.userData.snap = () => { primed = false; };
  mesh.userData.count = f => Math.max(fur.special, Math.round(fur.count * f)); mesh.userData.setAmount = f => { g.instanceCount = Math.max(fur.special, Math.round(fur.count * f)); m.uniforms.wScale.value = width / Math.sqrt(f); };
  return mesh;
}
