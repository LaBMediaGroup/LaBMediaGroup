// Ballcap News set for the web. All light is baked from the Blender scene, so there are no live lights here.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '/light-loft/vendor/meshopt_decoder.module.js';
export {THREE};
const RANGE=6,POW=2.5,ENV=40;
export const V=(x,y,z)=>new THREE.Vector3(x,z,-y); // Blender metres to three
const DEC=`vec3 labDec(vec3 e){return pow(e,vec3(${POW.toFixed(1)}))*${RANGE.toFixed(1)};}`;
function patch(m,kind){
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+DEC+'\nvec3 labLight;')
      .replace('#include <map_fragment>',kind==='A'?'labLight=labDec(texture2D(map,vMapUv).rgb);':'#include <map_fragment>')
      .replace('#include <color_fragment>',kind==='A'?'':'labLight=labDec(vColor.rgb);')
      .replace('#include <aomap_fragment>',`
        float labOcc=clamp(dot(labLight,vec3(.3333))*${kind==='A'?'3.5':'2.2'},.03,1.);
        reflectedLight.indirectSpecular*=labOcc;
        reflectedLight.indirectDiffuse=labLight*${kind==='A'?'(1.-metalnessFactor)':kind==='T'?'diffuseColor.rgb':'(1.-metalnessFactor)'};`);
  };
  m.customProgramCacheKey=()=>'lab-'+kind;
  return m;
}
const load=(loader,url,on)=>new Promise((a,b)=>loader.load(url,a,on,b));
async function envMap(renderer,url){
  const t=await load(new THREE.TextureLoader(),url),im=t.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data,n=c.width*c.height,f=new Float32Array(n*4);
  for(let i=0;i<n;i++){const j=((c.height-1-Math.floor(i/c.width))*c.width+i%c.width)*4;for(let k=0;k<3;k++)f[i*4+k]=Math.pow(d[j+k]/255,POW)*ENV;f[i*4+3]=1}
  const e=new THREE.DataTexture(f,c.width,c.height,THREE.RGBAFormat,THREE.FloatType);e.mapping=THREE.EquirectangularReflectionMapping;e.colorSpace=THREE.LinearSRGBColorSpace;e.minFilter=e.magFilter=THREE.LinearFilter;e.needsUpdate=true;
  const g=new THREE.PMREMGenerator(renderer),r=g.fromEquirectangular(e);e.dispose();g.dispose();t.dispose();return r.texture;
}
export async function loadSet(renderer,base,{small=false,onProgress}={}){
  const [g,light,env]=await Promise.all([
    load(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),base+'.glb',e=>onProgress?.(e.loaded,e.total)),
    load(new THREE.TextureLoader(),base+(small?'-light-sm.webp':'-light.webp')).catch(()=>load(new THREE.TextureLoader(),base+'-light.webp')),
    envMap(renderer,base+'-env.webp')]);
  light.colorSpace=THREE.NoColorSpace;light.flipY=false;light.anisotropy=8;light.generateMipmaps=true;
  const done=new Map(),screens={};
  const conv=(m)=>{
    if(done.has(m))return done.get(m);const n=m.name,k=n[0];let r;
    if(n==='TV')r=new THREE.MeshBasicMaterial({color:0x05070a});
    else if(k==='S'){const st=parseFloat(n.split('_')[1]);r=new THREE.MeshBasicMaterial({map:m.map,color:m.map?new THREE.Color(st,st,st):0x0a0c10});if(m.map)m.map.anisotropy=8}
    else if(k==='E'){const [,a,b,c,s]=n.split('_').map(Number);r=new THREE.MeshBasicMaterial({color:new THREE.Color(a*s,b*s,c*s)})}
    else if(n==='G')r=new THREE.MeshStandardMaterial({color:0x0b0f10,roughness:.06,metalness:0,transparent:true,opacity:.1,depthWrite:false,envMapIntensity:1});
    else{
      r=new THREE.MeshStandardMaterial({color:m.color,roughness:m.roughness,metalness:m.metalness,map:k==='A'?light:m.map,vertexColors:k!=='A'});
      if(k==='T'&&/leaves|orbifolia/.test(n)){r.alphaTest=.45;r.side=THREE.DoubleSide}
      patch(r,k);
    }
    r.name=n;done.set(m,r);m.dispose();return r;
  };
  g.scene.updateMatrixWorld(true);let tris=0,meshes=0;
  g.scene.traverse(o=>{if(!o.isMesh)return;o.material=conv(o.material);meshes++;tris+=o.geometry.index.count/3;o.matrixAutoUpdate=false;
    const tv=(o.name.match(/NR_TV_\d\d_Screen/)||o.parent?.name.match(/NR_TV_\d\d_Screen/)||[])[0];if(tv)screens[tv]=o});
  return{root:g.scene,env,screens,tris,meshes,light,materials:[...done.values()],dispose(){g.scene.traverse(o=>{if(o.isMesh)o.geometry.dispose()});for(const m of done.values()){m.map?.dispose();m.dispose()}env.dispose();light.dispose()}};
}
export function makeRenderer(canvas,{small=false}={}){
  const r=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio,small?2:1.75));r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.AgXToneMapping;r.toneMappingExposure=1.15;return r;
}
