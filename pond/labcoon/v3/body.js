/* LaBcoon V3's body for the pond and the den. The page still decides everything he does; this only gives those
   decisions a skeleton, a coat, a set of moves and the life between them (life.js).
   V2 is in ../v2 (?coon=v2 at the pond), the original body is labcoon_v07.glb (?coon=v1). */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadFur, makeFur} from './fur.js?v=1';
import {makeLife} from './life.js?v=1';

const HERE = '/pond/labcoon/v3/', SIZE = .5;                       // about 46 cm tall, sitting right beside the grass
export const V3 = {
  walk: .209, trot: .595,                                          // ground speed each clip is made for, metres a second
  find: .1425, float: .215 * SIZE - .055,                                 // how far ahead a find lies; how much of him is under water
  look: .235, head: .57, tap: .23,                                 // where the camera looks, where his words sit, where taps land
};
// every move the pond or his brain can name -> the V2 move that plays it
const SAME = ['idle', 'walk', 'swim', 'pick_up', 'set_down', 'hold_find', 'moon', 'sniff', 'beg', 'wash', 'fish', 'look_back', 'draw', 'nap_lie_down', 'settle_curl', 'settle_sprawl', 'sleep_sprawl', 'nap_ear_twitch', 'nap_yawn_roll', 'sleepy_yawn', 'wake', 'wake_grumble', 'wake_stretch', 'shake', 'sleep', 'turn', 'pole', 'ocarina', 'wave', 'dance', 'listen'];
const AS = {trot: 'scurry', sleep_curl: 'sleep', pry: 'pull', carry: 'walk', hand_paint: 'draw', paint_curl: 'draw', paint_sweep: 'draw', climb: 'beg', dive: 'swim', submerge: 'swim', underwater_swim: 'swim', pool_turn: 'swim', row: 'swim'};
const ENCODE = 'gl_FragColor.rgb=gl_FragColor.rgb*(2.51*gl_FragColor.rgb+.03)/(gl_FragColor.rgb*(2.43*gl_FragColor.rgb+.59)+.14); gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1./2.2));';

export async function loadBody({coon, W, env, coarse, displayEncode, camera = null}) {
  const [gltf, fur] = await Promise.all([new GLTFLoader().loadAsync(HERE + 'labcoon-v3.glb?v=1'), loadFur(HERE + (coarse ? 'fur-phone.bin' : 'fur.bin'))]);
  const model = gltf.scene, root = new THREE.Group(), mesh = {}, glow = {value: 0}, day = {value: 1};
  model.scale.setScalar(SIZE); root.add(model);
  model.traverse(o => {
    if (!o.isMesh) return;
    mesh[o.name] = o; o.frustumCulled = false; const m = o.material; if (m.userData.done) return; m.userData.done = true;
    if (m.name === 'Skin') m.roughness = .72;
    if (m.name === 'Eye') {
      m.roughness = .12;
      m.onBeforeCompile = s => { s.uniforms.glow = glow; s.uniforms.day = day; s.fragmentShader = 'uniform float glow, day;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 nE=normalize(vNormal), vE=normalize(vViewPosition);                 // a soft catchlight, and the green-gold shine of a raccoon's eye at night
        float hi=smoothstep(.0135,.0085,distance(nE.xy-vE.xy*.5,vec2(-.20,.27))*.09), lo=smoothstep(.0062,.003,distance(nE.xy-vE.xy*.5,vec2(.17,-.20))*.05)*.35, edge=smoothstep(.0,.55,dot(nE,vE));
        float dark=1.-smoothstep(.008,.045,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
        outgoingLight=mix(outgoingLight*mix(.55,1.,edge),vec3(mix(.35,1.,day)),max(hi,lo))+vec3(.62,.78,.32)*glow*dark*edge;
        #include <opaque_fragment>`); };
    }
    if (m.name === 'Eye' || m.name === 'Nose') { m.envMap = env; coon.envMats.push(m); }
    displayEncode(m);
  });
  for (const n of ['Card', 'Cap', 'Block', 'Ocarina']) if (mesh[n]) mesh[n].visible = false;
  coon.mixer = new THREE.AnimationMixer(model);
  const by = Object.fromEntries(gltf.animations.map(c => [c.name, coon.mixer.clipAction(c)]));
  for (const n of SAME) coon.actions[n] = by[n];
  for (const [n, to] of Object.entries(AS)) coon.actions[n] = by[to];
  coon.bone = model.getObjectByName('Prop');
  const life = makeLife(model, coon.mixer, Object.values(by), {calm: matchMedia('(prefers-reduced-motion: reduce)').matches}), nameOf = n => AS[n] || n, watch = {yaw: 0, near: 0}, turn = {y: null, v: 0};

  const body = mesh.Body, coat = makeFur(fur, body, {segs: coarse ? 3 : 4, width: coarse ? 1.42 : 1, size: SIZE, encode: ENCODE}), u = coat.material.uniforms;
  W.scene.add(coat);
  const full = coarse ? .62 : .72, ratio0 = W.renderer.getPixelRatio(), at = new THREE.Vector3(), eye = new THREE.Vector3(), size = new THREE.Vector2();
  // Hair by distance, for each view he is drawn in: thick up close, sparse across the field, very sparse in the water's mirror.
  coat.onBeforeRender = (renderer, scene, camera) => {
    const d = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(at), target = renderer.getRenderTarget(), slow = renderer.getPixelRatio() < ratio0 * .8 ? .55 : 1;
    let f = full * slow * Math.min(1, Math.max(.06, 2.1 / d)); if (target) f = Math.min(f, .10);
    coat.geometry.instanceCount = coat.userData.count(f); u.wScale.value = (coarse ? 1.42 : 1) / Math.sqrt(f);
    const h = target ? target.height : renderer.getDrawingBufferSize(size).y; u.px.value = 2 / camera.projectionMatrix.elements[5] / h;
    coat.material.uniformsNeedUpdate = true;
  };
  const soft = new THREE.Color(), warm = c => { const l = c.r * .3 + c.g * .59 + c.b * .11; soft.setRGB(l * .97, l, l * .93).lerp(c, .4); };   // a blue sky on brown hair turns it pink: take most of the blue out
  let sink = 0, time = 0;
  return {
    root, coat,
    /** after the pond has placed him: float him, then hand this frame's pose and light to the coat */
    update(dt, {hemi, sun, night, facing}) {
      time += dt; sink += ((coon.swimming ? 1 : 0) - sink) * Math.min(1, dt * 5); model.position.y = -V3.float * sink;
      if (mesh.Ocarina) mesh.Ocarina.visible = coon.clip === 'ocarina';
      glow.value = coon.asleep ? 0 : night * facing ** 3 * 1.3; day.value = 1 - night;
      // his turn starts and ends softly, a hair behind where the page has him facing
      const want = root.rotation.y; if (turn.y === null || dt > .3) turn.y = want; let gap = (want - turn.y + Math.PI * 3) % (Math.PI * 2) - Math.PI; if (Math.abs(gap) > 1.6) { turn.y = want; turn.v = gap = 0; }
      { const w = 16, h = Math.min(dt, .05), a = w * w * gap - 2 * w * turn.v; turn.v += a * h; turn.y += turn.v * h; } root.rotation.y = turn.y;
      if (camera) { const dx = camera.position.x - root.position.x, dz = camera.position.z - root.position.z; watch.yaw = (Math.atan2(dx, dz) - turn.y + Math.PI * 5) % (Math.PI * 2) - Math.PI; watch.near = Math.abs(watch.yaw) < 1.4 ? Math.min(1, Math.max(0, (4.5 - Math.hypot(dx, dz)) / 1.5)) : 0; }
      life.update(dt, {yaw: turn.y, clip: nameOf(coon.clip), watch: camera && watch});
      root.updateMatrixWorld(true); body.skeleton.update(); coat.userData.update(Math.max(dt, 1e-4), time); at.copy(root.position);
      u.keyDir.value.copy(sun.position).sub(sun.target.position).normalize(); u.keyCol.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI * 1.08);
      warm(hemi.color); u.skyCol.value.copy(soft).multiplyScalar(hemi.intensity / Math.PI); u.gndCol.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity / Math.PI);
      u.rimDir.value.set(-u.keyDir.value.x, .45, -u.keyDir.value.z).normalize(); u.rimCol.value.copy(soft).multiplyScalar(hemi.intensity * .16);
    },
  };
}
