/* The small round door in the foot of the bur oak. It is the outside of the one in LaBcoon's den (labmedia.work/#playground):
   tap it, or pick it from the map, and you walk over, it opens, and you're inside. Nothing here touches him, his brain or the pond. */
export const DEN = '/#playground';

export function denDoor({THREE, W, ground, encode, me, blocked, reduce, sound}) {
  const R = .24, A = 1.955, out = new THREE.Vector3(Math.sin(A), 0, Math.cos(A));                      // between two roots, facing the field
  const at = d => new THREE.Vector3(W.oak.x + out.x * d, 0, W.oak.y + out.z * d);
  const group = new THREE.Group(), face = at(.49); face.y = ground(face.x, face.z) + R + .035; group.position.copy(face); group.rotation.y = A; group.name = 'Den door';
  const std = (color, roughness = .8, metalness = 0, extra = {}) => { const m = new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra}); encode(m); return m; };
  const add = (g, m, p = [0, 0, 0], to = group) => { const x = new THREE.Mesh(g, m); x.position.set(...p); to.add(x); return x; };
  const grainy = (base, dark, turn) => {                                                            // drawn wood: long soft streaks
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const k = c.getContext('2d'); k.fillStyle = base; k.fillRect(0, 0, 64, 256); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { k.strokeStyle = dark; k.globalAlpha = .08 + r() * .2; k.lineWidth = .6 + r() * 2.2; const x = r() * 64; k.beginPath(); k.moveTo(x, -5); k.bezierCurveTo(x + r() * 8 - 4, 80, x + r() * 8 - 4, 170, x + r() * 6 - 3, 260); k.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (turn) { t.rotation = Math.PI / 2; } return t;
  };
  const oak = std(0xffffff, .62, 0, {map: grainy('#94704a', '#4a2f1b', true)}), wood = std(0xffffff, .6, 0, {map: grainy('#7d5236', '#331c10')}), dark = std(0x2b1a10, .95, 0, {side: THREE.DoubleSide}), brass = std(0xd2a045, .34, .75), burnt = std(0x2c170c, .9);
  // the tree has grown round it: a collar of bark from the trunk to the frame, and a root over the top
  const barkT = grainy('#6a6055', '#1f1a15'), bark = std(0xffffff, .98, 0, {map: barkT, side: THREE.DoubleSide}), knot = (a, z) => .013 * Math.sin(a * 9 + z * 14) + .010 * Math.sin(a * 17 - z * 23 + 1) + .012 * Math.sin(a * 4 + 2);
  { const N = 90, M = 9, g = new THREE.PlaneGeometry(1, 1, N, M), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = (i % (N + 1)) / N * Math.PI * 2, t = Math.floor(i / (N + 1)) / M, z = .012 - t * .34, rr = R + .058 + .10 * t ** .7 + knot(a, z) * Math.min(1, t * 5); p.setXYZ(i, Math.cos(a) * rr, Math.sin(a) * rr, z); uv.setXY(i, a * .9, t * .5); } g.computeVertexNormals(); add(g, bark); }
  const root = (pts, rad) => { const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), N = 70, g = new THREE.TubeGeometry(c, N, 1, 14, false), p = g.attributes.position, uv = g.attributes.uv, m = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 15) / N, a = (i % 15) / 14 * Math.PI * 2, k = u * (rad.length - 1), e = Math.min(rad.length - 2, Math.floor(k)), w = (rad[e] + (rad[e + 1] - rad[e]) * (k - e)) * (1 + .13 * Math.sin(a * 5 + u * 9) + .07 * Math.sin(u * 40 + a)); c.getPointAt(u, m); q.fromBufferAttribute(p, i).sub(m).multiplyScalar(w).add(m); p.setXYZ(i, q.x, q.y, q.z); uv.setXY(i, uv.getY(i) * .5, uv.getX(i) * 3); } g.computeVertexNormals(); add(g, bark); };
  root([[-.50, -R - .12, .02], [-.375, -.12, -.02], [-.335, .09, -.03], [-.20, .285, -.03], [.02, .345, -.05], [.15, .46, -.13], [.17, .75, -.20]], [.03, .05, .052, .055, .058, .055, .02]);
  root([[.46, -R - .12, .03], [.365, -.14, -.03], [.335, .04, -.04], [.23, .24, -.05], [.10, .33, -.06]], [.026, .044, .044, .038, .022]);
  const frame = new THREE.TorusGeometry(R + .036, .042, 14, 72); { const uv = frame.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i)); } add(frame, oak);
  add(new THREE.CylinderGeometry(R + .006, R + .006, .10, 48, 1, true).rotateX(Math.PI / 2), dark, [0, 0, -.045]);
  // inside: the warm end of his room, so an open door has somewhere to go
  const inside = new THREE.MeshBasicMaterial({color: 0x3a2112}); add(new THREE.CircleGeometry(R + .01, 48), inside, [0, 0, -.012]);
  new THREE.TextureLoader().load('/a/playground/den/peek.webp?v=1', t => { t.colorSpace = THREE.NoColorSpace; inside.map = t; inside.color.set(0xffffff); inside.needsUpdate = true; });
  // the leaf hangs on its left edge from out here (the right edge from inside) and swings out to you
  const leaf = new THREE.Group(); leaf.position.set(-R, 0, .004); group.add(leaf);
  const n = 6, Ri = R - .028; for (let i = 0; i < n; i++) {
    const a = -Ri + 2 * Ri * i / n + .0014, b = -Ri + 2 * Ri * (i + 1) / n - .0014, h = x => Math.sqrt(Math.max(1e-6, Ri * Ri - x * x)), s = new THREE.Shape();
    for (let k = 0; k <= 6; k++) { const x = a + (b - a) * k / 6; k ? s.lineTo(x, -h(x)) : s.moveTo(x, -h(x)); } for (let k = 6; k >= 0; k--) { const x = a + (b - a) * k / 6; s.lineTo(x, h(x)); }
    const g = new THREE.ExtrudeGeometry(s, {depth: .018, bevelSize: .002, bevelThickness: .002, bevelSegments: 1, curveSegments: 1}); g.translate(R, 0, -.012); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 5 + i * .37, uv.getY(k) * 2 + i * .21);
    const m = wood.clone(); encode(m); m.color.setScalar([.94, 1.1, .84, 1.02, .9, 1.06][i]); add(g, m, [0, 0, 0], leaf);
  }
  add(new THREE.CircleGeometry(Ri + .006, 48), dark, [R, 0, -.004], leaf);
  { const rim = new THREE.TorusGeometry(R - .015, .013, 10, 64); const uv = rim.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i)); add(rim, oak, [R, 0, .002], leaf); }
  for (const s of [-1, 1]) {
    const z = s * R * .47, x0 = R - Math.sqrt(R * R - z * z) + .004, L = R * 1.1, q = new THREE.Shape([[x0, z - .015], [x0 + L - .04, z - .007], [x0 + L - .03, z - .015], [x0 + L - .014, z - .012], [x0 + L, z], [x0 + L - .014, z + .012], [x0 + L - .03, z + .015], [x0 + L - .04, z + .007], [x0, z + .015]].map(p => new THREE.Vector2(...p)));
    add(new THREE.ExtrudeGeometry(q, {depth: .003, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 2}), brass, [0, 0, .0145], leaf);
    for (const t of [.12, .42, .72]) add(new THREE.SphereGeometry(.0052, 12, 8), brass, [x0 + L * t, z, .019], leaf);
    add(new THREE.CylinderGeometry(.0085, .0085, .044, 16), brass, [x0 - .008, z, .018], leaf);
  }
  add(new THREE.CylinderGeometry(.023, .025, .005, 32).rotateX(Math.PI / 2), brass, [R + Ri * .8, 0, .012], leaf);
  add(new THREE.LatheGeometry([[.007, 0], [.0065, .012], [.014, .019], [.0185, .027], [.0185, .034], [.013, .042], [0, .045]].map(p => new THREE.Vector2(...p)), 32).rotateX(Math.PI / 2), brass, [R + Ri * .8, 0, .012], leaf);
  const paw = (x, y, a, b, r) => { const g = new THREE.CircleGeometry(1, 28); g.scale(a, b, 1); g.rotateZ(r); add(g, burnt, [R + x, y, .0095], leaf); }; paw(0, -.012, .031, .024, 0); for (const [t, d] of [[-.95, .052], [-.48, .061], [0, .064], [.48, .061], [.95, .052]]) paw(Math.sin(t) * d, -.012 + Math.cos(t) * d, .0082, .016, -t * .8);
  // a flat stone to stand on, and a little lamp so it can be found after dark
  { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + .06 * Math.sin(x * 4 + z * 3) + .04 * Math.sin(z * 7); p.setXYZ(i, x * .25 * k, Math.max(-.4, p.getY(i)) * .05, z * .15 * k); } g.computeVertexNormals(); add(g, std(0x57544d, .98), [.01, -R - .05, .20]); }
  const lamp = new THREE.Group(); lamp.position.set(R + .05, R - .015, .075); group.add(lamp); add(new THREE.CylinderGeometry(.004, .004, .09, 8).rotateX(Math.PI / 2), brass, [0, .055, -.045], lamp); add(new THREE.TorusGeometry(.011, .0022, 8, 20), brass, [0, .044, 0], lamp); add(new THREE.ConeGeometry(.026, .02, 20), brass, [0, .026, 0], lamp); add(new THREE.CylinderGeometry(.021, .021, .005, 20), brass, [0, -.026, 0], lamp);
  const flame = new THREE.MeshBasicMaterial({color: 0xffc873}); add(new THREE.CylinderGeometry(.015, .017, .042, 18), flame, [0, -.003, 0], lamp);
  const haloC = document.createElement('canvas'); haloC.width = haloC.height = 64; { const k = haloC.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,196,110,.9)'); g.addColorStop(.25, 'rgba(255,170,80,.3)'); g.addColorStop(1, 'rgba(255,150,60,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(haloC), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .3})); halo.scale.setScalar(.42); lamp.add(halo);
  const glow = new THREE.PointLight(0xffa856, 0, 1.9, 2); glow.position.set(0, -.01, .07); lamp.add(glow);

  // ---------- going in ----------
  const front = at(1.95), step = [[1.95, 0], [2.2, 0], [1.95, .35], [1.95, -.35], [2.4, .4]].map(([d, t]) => new THREE.Vector3(W.oak.x + Math.sin(A + t) * d, 0, W.oak.y + Math.cos(A + t) * d)).find(p => !blocked(p.x, p.z)) || front;
  const ball = new THREE.Sphere(face.clone(), R + .10), button = document.createElement('button'), veil = document.createElement('div');
  button.type = 'button'; button.className = 'den-in st-pill primary pe'; button.textContent = 'Go inside'; button.setAttribute('aria-label', 'Go inside LaBcoon’s den'); button.hidden = true;
  veil.className = 'den-veil'; veil.setAttribute('aria-hidden', 'true'); document.body.append(button, veil);
  let coming = false, open = 0, going = 0, sent = false;
  const near = () => Math.hypot(me.pos.x - face.x, me.pos.z - face.z);
  const gone = () => { try { sessionStorage.setItem('den-door', '1'); } catch {} location.assign(DEN); };
  function enter() { if (going) return; if (reduce) { sent = true; gone(); return; } going = .0001; coming = false; me.target = null; sound?.('pick'); }
  function stand() { me.pos.set(step.x, ground(step.x, step.z), step.z); me.target = null; look(1); }
  function look(k) { const yaw = Math.atan2(-(face.x - me.pos.x), -(face.z - me.pos.z)), d = Math.max(.6, near()), off = Math.atan2(Math.sin(yaw - me.yaw), Math.cos(yaw - me.yaw)); me.yaw += off * k; me.pitch += (-Math.atan2(1.55 - R, d) * .92 - me.pitch) * k; }
  button.addEventListener('click', enter);
  addEventListener('pageshow', e => { if (!e.persisted) return; going = 0; open = 0; sent = coming = false; leaf.rotation.y = 0; veil.classList.remove('on'); });      // the Back button brings you out to a shut door
  return {
    group, collider: [face.x, face.z, .42],
    /** the ray of a tap: true if it was meant for the door */
    tap(ray, limit = Infinity) { const hit = ray.intersectSphere(ball, new THREE.Vector3()); if (!hit || hit.distanceTo(ray.origin) > Math.min(limit, 26) || ray.direction.dot(out) > .05) return false; if (near() < 2.6) enter(); else { coming = true; me.target = new THREE.Vector2(step.x, step.z); } return true; },
    visit() { coming = false; stand(); setTimeout(() => { button.hidden = false; button.focus({preventScroll: true}); }, 60); },
    cancel() { coming = false; },
    update(dt, night = 0) {
      const d = near(), here = me.mode === 'walk' && d < 2.7 && !going; if (button.hidden === here) button.hidden = !here;
      if (coming && (me.mode !== 'walk' || !me.target)) { if (me.mode === 'walk' && d < 2.7) enter(); coming = false; }
      flame.color.setRGB(1, .72 + .2 * (1 - night), .38 + .3 * (1 - night)); halo.material.opacity = .10 + .5 * night; glow.intensity = .02 + .10 * night;
      if (!going) return; going += dt; look(1 - Math.exp(-dt * 5)); const k = Math.min(1, Math.max(0, (going - .15) / .85)); open = 1 - (1 - k) ** 3; leaf.rotation.y = -1.85 * open;
      if (going > .75) veil.classList.add('on'); if (going > 1.35 && !sent) { sent = true; gone(); }
    },
  };
}
