// Material and full-screen shaders for the Light Loft.
import * as THREE from 'three';

export const U = {
  uJ:{value:0}, uTap:{value:1}, uSun:{value:new THREE.Vector3(-1,.3,0)}, uWinUp:{value:new THREE.Vector3()}, uWinDn:{value:new THREE.Vector3()},
  uPipe:{value:new THREE.Vector3()}, uSH:{value:null}, uAmb:{value:1}
};
const HEAD = `
varying vec3 vWP;
uniform float uJ,uTap,uAmb; uniform vec3 uSun,uWinUp,uWinDn,uPipe; uniform sampler2D uSH;
const vec3 B0=vec3(-3.2,0.,-3.),B1=vec3(3.6,3.3,3.),CAP=vec3(-.4,1.5,-.1),PIPE=vec3(.42,.99,-2.62);
vec3 boxed(vec3 r){vec3 a=(B1-vWP)/r,b=(B0-vWP)/r,m=max(a,b);return normalize(vWP+r*max(min(min(m.x,m.y),m.z),0.)-CAP);}
`;
const FUNCS = `
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float shade(sampler2D m,vec2 sz,float bias,float rad,vec4 c){
  if(c.w<=0.)return 1.; vec3 q=c.xyz/c.w; q.z+=bias;
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;
  float a=6.2831853*ign(gl_FragCoord.xy+uJ*5.588238),r=0.;
  for(int i=0;i<TAPS;i++){float t=a+float(i)*2.3999632;vec2 o=sqrt((float(i)+.5)/float(TAPS))*rad*uTap/sz*vec2(cos(t),sin(t));r+=step(q.z,unpackRGBAToDepth(texture2D(m,q.xy+o)));}
  return r/float(TAPS);
}
// does the ray from here to the sun leave through the window (both faces of the 30 cm reveal)?
float gate(vec3 p){
  if(uSun.x>-.001)return 0.; float g=1.;
  float t=(-3.2-p.x)/uSun.x; if(t>0.){vec2 h=p.zy+uSun.zy*t; g*=step(abs(h.x),1.9)*step(.5,h.y)*step(h.y,3.);}
  t=(-3.5-p.x)/uSun.x; if(t>0.){vec2 h=p.zy+uSun.zy*t; g*=step(abs(h.x),1.9)*step(.5,h.y)*step(h.y,3.);}
  return g;
}
vec3 roomLight(vec3 n){
  #define C(i) texelFetch(uSH,ivec2(i,0),0).rgb
  vec3 r=C(0)*.886227+2.*.511664*(C(1)*n.y+C(2)*n.z+C(3)*n.x)+2.*.429043*(C(4)*n.x*n.y+C(5)*n.y*n.z+C(7)*n.x*n.z)+C(6)*(.743125*n.z*n.z-.247708)+C(8)*.429043*(n.x*n.x-n.y*n.y);
  return max(r,vec3(0.));
}
`;
const LIGHTS = `
vec3 geometryPosition=-vViewPosition, geometryNormal=normal, geometryViewDir=normalize(vViewPosition), geometryClearcoatNormal=vec3(0.);
#ifdef USE_CLEARCOAT
geometryClearcoatNormal=clearcoatNormal;
#endif
IncidentLight directLight; directLight.visible=true;
vec3 wN=inverseTransformDirection(geometryNormal,viewMatrix), minus=vec3(0.), windowDiff=vec3(0.);
#if NUM_DIR_LIGHTS==1 && NUM_SPOT_LIGHTS==5 && defined(USE_SHADOWMAP)
#ifdef SKIN
  #define HIT RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);{float q=dot(geometryNormal,directLight.direction);reflectedLight.directDiffuse+=(max(vec3(0.),(q+vec3(.22,.08,.04))/vec3(1.22,1.08,1.04))-max(0.,q))*directLight.color*BRDF_Lambert(material.diffuseColor);}
#else
  #define HIT RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#endif
#define SH(i) shade(spotShadowMap[i],spotLightShadows[i].shadowMapSize,spotLightShadows[i].shadowBias,spotLightShadows[i].shadowRadius,vSpotLightCoord[i])
#define LIT(i) (spotLights[i].color.g+spotLights[i].color.r>1e-7)
  if(directionalLights[0].color.r>1e-6){float g=gate(vWP);if(g>0.&&dot(wN,uSun)>-.35){
    directLight.direction=directionalLights[0].direction;
    directLight.color=directionalLights[0].color*shade(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
    HIT }}
  vec3 lv;float d2,c;
  // 0: the window. Baked for the room (we only take away what the people and gear block), live for everything else.
  lv=spotLights[0].position-geometryPosition;d2=max(dot(lv,lv),.05);lv/=sqrt(d2);
  {vec3 w=inverseTransformDirection(lv,viewMatrix);c=-w.x;float cs=dot(geometryNormal,lv);
   if(c>0.&&cs>-.3&&LIT(0)){vec3 e=mix(uWinDn,uWinUp,smoothstep(-.1,.1,w.y))*spotLights[0].color*c/d2;float s=SH(0);
    #ifdef BAKED
     minus+=e*max(cs,0.)*(1.-s);
    #elif defined(SKIN)
     windowDiff=e*s*max(vec3(0.),(cs+vec3(.22,.08,.04))/vec3(1.22,1.08,1.04));
    #else
     windowDiff=e*s*max(cs,0.);
    #endif
   }}
  #define FILM(i,EMIT) if(LIT(i)){lv=spotLights[i].position-geometryPosition;d2=max(dot(lv,lv),.03);lv/=sqrt(d2);c=dot(lv,spotLights[i].direction);float g=smoothstep(spotLights[i].coneCos,spotLights[i].penumbraCos,c);if(g>0.&&dot(geometryNormal,lv)>-.35){directLight.direction=lv;directLight.color=spotLights[i].color*(EMIT)*g/d2*SH(i);HIT}}
  FILM(1,c)
  FILM(2,1.)
  FILM(3,c)
  // 4: the pendant. Baked for the room like the window.
  if(LIT(4)){lv=spotLights[4].position-geometryPosition;d2=max(dot(lv,lv),.05);lv/=sqrt(d2);c=dot(lv,spotLights[4].direction);float g=smoothstep(spotLights[4].coneCos,spotLights[4].penumbraCos,c);
   if(g>0.){vec3 e=spotLights[4].color*g/d2;float s=SH(4);
    #ifdef BAKED
     minus+=e*max(dot(geometryNormal,lv),0.)*(1.-s);
    #else
     directLight.direction=lv;directLight.color=e*s;HIT
    #endif
  }}
  #ifndef BAKED
  if(uPipe.r>1e-7){vec3 p=PIPE-vWP;float q=max(dot(p,p),.05);directLight.direction=normalize((viewMatrix*vec4(p,0.)).xyz);directLight.color=uPipe/q;HIT}
  #endif
#endif
vec3 iblIrradiance=vec3(0.),irradiance=vec3(0.),radiance=vec3(0.),clearcoatRadiance=vec3(0.);
`;
const MAPS = `
float occ=1.;
#ifdef BAKED
  vec3 base=texture2D(lightMap,vLightMapUv).rgb*3.14159265;
  irradiance=max(base-minus,base*.12);
  occ=clamp(sqrt(dot(irradiance,vec3(.333))/uAmb*.9),.12,1.);
#else
  irradiance=roomLight(wN)+windowDiff;
#endif
radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*occ;
#ifdef USE_CLEARCOAT
clearcoatRadiance+=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness)*occ;
#endif
`;
const ENV = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );','reflectVec = boxed( inverseTransformDirection( reflectVec, viewMatrix ) );');
export function patch(mat, kind, taps){
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `#define TAPS ${taps}\n${kind==='baked'?'#define BAKED\n':kind==='skin'?'#define SKIN\n':''}` + s.fragmentShader
      .replace('#include <common>','#include <common>\n'+HEAD).replace('#include <envmap_physical_pars_fragment>',ENV)
      .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+FUNCS)
      .replace('#include <lights_fragment_begin>',LIGHTS).replace('#include <lights_fragment_maps>',MAPS);
  };
  mat.customProgramCacheKey = () => kind+taps; return mat;
}

const FS = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const pass = (uniforms, frag, extra={}) => new THREE.ShaderMaterial({uniforms, vertexShader:FS, fragmentShader:'varying vec2 vUv;\n'+frag, depthTest:false, depthWrite:false, blending:THREE.NoBlending, toneMapped:false, ...extra});

export const mixMat = () => pass({t:{value:null},k:{value:new THREE.Vector3()}}, `uniform sampler2D t;uniform vec3 k;void main(){vec3 c=texture2D(t,vUv).rgb*k;gl_FragColor=vec4(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.72),1.);}`,
  {blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendEquation:THREE.AddEquation});

// nine spherical-harmonic coefficients of the room (alpha marks real surfaces; the window itself is lit separately)
export const shMat = () => pass({c:{value:null}}, `uniform samplerCube c;
void main(){int k=int(gl_FragCoord.x);vec3 s=vec3(0.);const int N=512;
for(int i=0;i<N;i++){float y=1.-(float(i)+.5)*2./float(N),r=sqrt(1.-y*y),p=float(i)*2.3999632;vec3 d=vec3(cos(p)*r,y,sin(p)*r);vec4 v=textureLod(c,d,3.);
float b=k==0?.282095:k==1?.488603*d.y:k==2?.488603*d.z:k==3?.488603*d.x:k==4?1.092548*d.x*d.y:k==5?1.092548*d.y*d.z:k==6?.315392*(3.*d.z*d.z-1.):k==7?1.092548*d.x*d.z:.546274*(d.x*d.x-d.y*d.y);
s+=min(v.rgb,vec3(40.))*v.a*b;}
gl_FragColor=vec4(s*4.*3.14159265/float(N),1.);}`);

export const accMat = () => pass({a:{value:null},b:{value:null},k:{value:1}}, `uniform sampler2D a,b;uniform float k;void main(){vec3 n=min(texture2D(b,vUv).rgb,vec3(120.));gl_FragColor=vec4(k>=1.?n:mix(texture2D(a,vUv).rgb,n,k),1.);}`);
export const downMat = () => pass({t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}}, `uniform sampler2D t;uniform vec2 px;uniform float first;
vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;return first>0.?c/(1.+first*.05*max(c.r,max(c.g,c.b))):c;}
void main(){gl_FragColor=vec4((s(vec2(0.))*4.+s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))/8.,1.);}`);
export const upMat = () => pass({t:{value:null},u:{value:null},px:{value:new THREE.Vector2()}}, `uniform sampler2D t,u;uniform vec2 px;
void main(){vec3 c=texture2D(t,vUv+px*vec2(-2.,0.)).rgb+texture2D(t,vUv+px*vec2(2.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,2.)).rgb+texture2D(t,vUv+px*vec2(0.,-2.)).rgb+2.*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb);
gl_FragColor=vec4(texture2D(u,vUv).rgb*.55+c/12.*.8,1.);}`);

export const lookMat = () => pass({t:{value:null},bl:{value:null},ex:{value:1},wb:{value:new THREE.Vector3(1,1,1)},bloom:{value:.05},grain:{value:.02},seed:{value:0},fc:{value:0},vig:{value:.25},px:{value:new THREE.Vector2(1,1)},frame:{value:new THREE.Vector4(0,0,1,1)},dim:{value:0},con:{value:1.18},eye:{value:0}}, `
uniform sampler2D t,bl;uniform float ex,bloom,grain,seed,fc,vig,dim,con,eye;uniform vec3 wb;uniform vec2 px;uniform vec4 frame;
vec3 agxC(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
vec3 agx(vec3 c){
 const mat3 I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
 const mat3 O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
 const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),S=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
 c=I*(R*max(c,vec3(0.)));c=clamp((log2(max(c,vec3(1e-10)))+12.47393)/16.5,0.,1.);c=agxC(c);
 c=pow(max(c,vec3(0.)),vec3(con));float l=dot(c,vec3(.2126,.7152,.0722));c=l+1.12*(c-l);c=O*c;c=pow(max(vec3(0.),c),vec3(2.2));return clamp(S*c,0.,1.);}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 vec3 c=mix(texture2D(t,vUv).rgb,texture2D(bl,vUv).rgb,bloom)*ex*wb;
 if(eye>0.){float y=max(dot(c,vec3(.2126,.7152,.0722)),1e-6);c*=pow((y+.004)/.30,-eye);}
 vec2 f=(vUv-frame.xy)/frame.zw,g=f-.5;c*=1.-vig*smoothstep(.15,.75,dot(g,g)*1.6);
 vec3 o;
 if(fc>.5){float s=log2(max(dot(c,vec3(.2126,.7152,.0722)),1e-5)/.18);float y=clamp((s+6.)/11.,0.,1.);
  o=s<-4.5?vec3(.18,.05,.32):s<-3.?vec3(.05,.16,.5):s<-.35?vec3(y*.62):s<.25?vec3(.18,.62,.28):s<.8?vec3(y*.8):s<1.35?vec3(.95,.62,.62):s<3.2?vec3(y):s<4.3?vec3(.96,.86,.2):vec3(.88,.12,.08);o=pow(o,vec3(1.));}
 else{o=agx(c);o=mix(o*12.92,1.055*pow(max(o,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,o));
  float n=h(gl_FragCoord.xy+seed*17.)+h(gl_FragCoord.xy*1.37+seed*31.+9.)-1.;o+=n*grain*(1.-abs(2.*dot(o,vec3(.333))-1.)*.6);}
 if(dim>0.&&(f.x<0.||f.y<0.||f.x>1.||f.y>1.))o*=1.-dim;
 gl_FragColor=vec4(o,1.);}`);

// sky dome, tree line and the dark set around the loft, all only visible through the window opening
export const skyMat = () => new THREE.ShaderMaterial({side:THREE.BackSide, depthWrite:false, blending:THREE.NoBlending, toneMapped:false,
  uniforms:{view:{value:null},up:{value:new THREE.Vector3()},hor:{value:new THREE.Vector3()},glow:{value:new THREE.Vector3()},sunC:{value:new THREE.Vector3()},sun:{value:new THREE.Vector3(-1,.2,0)},land:{value:new THREE.Vector3()},haze:{value:0},soft:{value:0},night:{value:0},dark:{value:0},town:{value:0},voidC:{value:new THREE.Vector3(.01,.009,.008)}},
  vertexShader:`varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);gl_Position.z=gl_Position.w*.99999;}`,
  fragmentShader:`varying vec3 vP;uniform sampler2D view;uniform vec3 up,hor,glow,sunC,sun,land,voidC;uniform float haze,soft,night,dark,town;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 d=normalize(vP-cameraPosition);
 float t=(-3.35-cameraPosition.x)/d.x;vec2 w=cameraPosition.zy+d.zy*t;
 bool seen=cameraPosition.x>-3.36&&d.x<0.&&abs(w.x)<2.1&&w.y>.3&&w.y<3.2;
 if(!seen){gl_FragColor=vec4(voidC,0.);return;}
 float e=max(d.y,0.),g=max(dot(d,sun),0.);
 vec3 c=mix(hor,up,1.-exp(-e*3.2))+glow*(pow(g,6.)*.5+pow(g,48.)*1.6)*(1.-.6*e)+sunC*(pow(g,900.)*.12+smoothstep(.99985,.99997,g)*6.);
 const vec3 LU=vec3(.2126,.7152,.0722);c=mix(c,dot(c,LU)*vec3(.075,.12,.215),dark);
 if(night>0.){vec2 q=vec2(atan(d.z,-d.x),d.y)*210.;vec2 f=floor(q);float r=h1(f);if(r>.985&&d.y>.12){float m=smoothstep(.42,.0,length(fract(q)-.5));c+=night*m*(r-.985)*vec3(.09,.1,.13);}}
 float az=atan(d.z,-d.x),el=asin(clamp(d.y,-1.,1.));vec2 uv=vec2(.5-az/2.6179939,(el+.4886922)/1.0471976);
 if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){vec4 v=texture2D(view,uv);vec3 k=v.rgb*land;k=mix(k,hor*.8,haze*smoothstep(-.12,.12,el)*.55);
  if(dark>0.){ // the photograph was shot in daylight: drop its colour, let trees go to silhouette and snow hold the moonlight
   float y=mix(v.g*2.6,v.b,town);vec3 m=dot(land,LU)*vec3(.66,.96,1.42)*(y*y*.30+y*.012);
   if(town>0.){for(int i=0;i<7;i++){float s=float(i);vec2 p=vec2(.4545+s*.0118+.004*sin(s*5.1),.4808+.0016*sin(s*3.7)),o=(uv-p)*vec2(2.5,1.);float r=dot(o,o);m+=(vec3(1.,.55,.20)*exp(-r*1.6e6)*.020+vec3(1.,.50,.18)*exp(-r*2.2e4)*.00045)*(.6+.4*sin(s*2.3));}}
   k=mix(k,m,dark);}
  c=mix(c,k,smoothstep(.35,.65,v.a));}
 else if(d.y<0.)c=land*.18;
 gl_FragColor=vec4(c,0.);}`});

export const glassMat = () => new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor, toneMapped:false, uniforms:{c:{value:null},blur:{value:0}},
  vertexShader:`varying vec3 vWP;void main(){vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
  fragmentShader:`varying vec3 vWP;uniform samplerCube c;uniform float blur;const vec3 B0=vec3(-3.2,0.,-3.),B1=vec3(3.6,3.3,3.),CAP=vec3(-.4,1.5,-.1);
void main(){vec3 d=normalize(vWP-cameraPosition);if(d.x>0.)discard;vec3 r=vec3(-d.x,d.yz),a=(B1-vWP)/r,b=(B0-vWP)/r,m=max(a,b);r=vWP+r*min(min(m.x,m.y),m.z)-CAP;
float f=.07+.9*pow(1.-abs(d.x),5.);vec4 v=textureLod(c,r,0.);vec3 q=min(v.rgb,vec3(30.))*v.a;
if(blur>0.){vec3 n=normalize(r),x=normalize(cross(n,vec3(0.,1.,0.))),y=cross(n,x),s=vec3(0.);float W=0.;for(int i=0;i<24;i++){float k=(float(i)+.5)/24.,a=float(i)*2.3999632,w=exp(-2.5*k);vec4 t=textureLod(c,n+(x*cos(a)+y*sin(a))*sqrt(k)*.075,1.5);s+=min(t.rgb,vec3(30.))*t.a*w;W+=w;}q=mix(q,s/W*.6,blur);} // lamps in dark glass: a soft glow, not cube-map pixels
gl_FragColor=vec4(q*f,0.);}`});
