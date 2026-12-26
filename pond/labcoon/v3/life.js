/* What makes LaBcoon feel alive between and on top of his moves. It never chooses a move; it only
   - carries his momentum from one move into the next (no crossfade: the new move starts at once and the difference dies away),
   - lets head, spine and tail answer a turn, blinks, flicks an ear, never holds perfectly still.
   Everything is taken off again before the next frame, so nothing builds up. */
import * as THREE from 'three';

const D = Math.PI / 180, LIVELY = /^(walk|scurry|swim|sneak|turn|dance|shake)$/, ASLEEP = /^(sleep|nap_|settle_)/;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function makeLife(model, mixer, clips, {calm = false} = {}) {
  const bones = []; model.traverse(o => o.isBone && o.name !== 'Prop' && o.name !== 'root' && bones.push(o));
  const n = bones.length, at = Object.fromEntries(bones.map((b, i) => [b.name, i])), Q = () => bones.map(() => new THREE.Quaternion()), V = () => bones.map(() => new THREE.Vector3());
  // rest pose, and each joint's way round when he stands at rest, so a turn can be given in his own directions
  model.updateMatrixWorld(true); const inv = model.getWorldQuaternion(new THREE.Quaternion()).invert();
  const rest = bones.map(b => b.quaternion.clone()), frame = bones.map(b => inv.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())));
  const bq = Q(), bp = V(), oq = Q(), op = V(), pq = Q(), pp = V(), rv = V(), rd = V(), tv = V(), td = V();   // base, output, output before, offset and its speed
  const save = (q, p) => bones.forEach((b, i) => { q[i].copy(b.quaternion); p[i].copy(b.position); });
  const load = (q, p) => bones.forEach((b, i) => { b.quaternion.copy(q[i]); b.position.copy(p[i]); });
  let pending = false, fresh = false, frames = 0, last = 1 / 60, w = 12, busy = false;
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const toVec = (q, v) => { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z); return l < 1e-7 ? v.set(0, 0, 0) : v.set(q.x, q.y, q.z).multiplyScalar(s * 2 * Math.atan2(l, Math.abs(q.w)) / l); };
  const toQuat = (v, q) => { const a = v.length(); return a < 1e-7 ? q.set(v.x / 2, v.y / 2, v.z / 2, 1).normalize() : q.set(v.x / a * Math.sin(a / 2), v.y / a * Math.sin(a / 2), v.z / a * Math.sin(a / 2), Math.cos(a / 2)); };

  // a page still calls play/reset/crossFade as before; the fade itself is replaced
  for (const a of new Set(clips)) {
    const reset = a.reset; a.reset = function () { pending = true; return reset.call(this); };
    a.crossFadeFrom = function (from) { if (from !== this) from.stop(); this.setEffectiveWeight(1); pending = true; return this; };
    a.crossFadeTo = function (to) { if (to !== this) this.stop(); to.setEffectiveWeight(1); pending = true; return this; };
  }
  const run = mixer.update; mixer.update = function (dt) { if (busy) load(bq, bp); const r = run.call(this, dt); save(bq, bp); busy = true; if (pending) { pending = false; fresh = true; } return r; };

  const spin = {y: 0, was: null, v: 0, tail: 0, tv: 0, head: 0}, blink = {t: 1.4, k: -1, twice: false}, ear = {t: 3, k: -1, s: 'Left', a: 1};
  const add = (name, x, y = 0, z = 0) => { const i = at[name]; if (i === undefined) return; q1.setFromEuler(e1.set(x * D, y * D, z * D, 'YXZ')); bones[i].quaternion.multiply(q2.copy(frame[i]).invert().multiply(q1).multiply(frame[i])); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  return {
    snap() { frames = 0; },
    /** after the page has posed and placed him. yaw: which way he faces, clip: the move he is in */
    update(dt, {yaw = 0, clip = '', watch = null} = {}) {
      dt = clamp(dt, 1e-4, .1);
      if (fresh && frames > 2) {                                      // a new move: keep where he was, and how fast every part was going
        let far = 0;
        bones.forEach((b, i) => {
          q1.copy(oq[i]).multiply(q2.copy(b.quaternion).invert()); toVec(q1, rv[i]); far = Math.max(far, Math.min(rv[i].length(), 2.2));
          toVec(q1.copy(oq[i]).multiply(q2.copy(pq[i]).invert()), rd[i]).multiplyScalar(.6 / last).clampLength(0, 5);
          tv[i].subVectors(op[i], b.position); td[i].subVectors(op[i], pp[i]).multiplyScalar(.6 / last).clampLength(0, .6);
        });
        w = 13 - 2.6 * far;                                             // a big change of pose takes longer
      }
      fresh = false;                                                    // set only once the new move has posed him: pages often choose it after this frame's pose
      // offsets die away like a well damped spring, so a move never starts or stops with a jolt
      const k = Math.exp(-w * dt);
      const ease = (x, v) => { v1.copy(v).addScaledVector(x, w); x.addScaledVector(v1, dt).multiplyScalar(k); v.addScaledVector(v1, -w * dt).multiplyScalar(k); };
      pq.forEach((q, i) => { q.copy(oq[i]); pp[i].copy(op[i]); });
      bones.forEach((b, i) => { ease(rv[i], rd[i]); ease(tv[i], td[i]); b.quaternion.premultiply(toQuat(rv[i], q1)); b.position.add(tv[i]); oq[i].copy(b.quaternion); op[i].copy(b.position); });
      last = dt; frames++;

      const lively = LIVELY.test(clip), asleep = ASLEEP.test(clip), low = asleep || clip === 'swim';
      // turning: the head goes first, the shoulders lean in, the tail swings wide and catches up
      if (spin.was === null) spin.was = yaw; let dy = (yaw - spin.was + Math.PI * 3) % (Math.PI * 2) - Math.PI; spin.was = yaw; if (Math.abs(dy) > .5) dy = 0;
      spin.v += (clamp(dy / dt, -3, 3) - spin.v) * (1 - Math.exp(-dt * 9)); const s = clip === 'sneak' ? .5 : 1;
      for (let h = dt / 2, i = 0; i < 2; i++) { spin.tv += (95 * (-spin.v - spin.tail) - 6.5 * spin.tv) * h; spin.tail += spin.tv * h; }
      if (!low && Math.abs(spin.v) + Math.abs(spin.tail) > .002) {
        add('Neck', 0, spin.v * 3.2 * s); add('Head', 0, spin.v * 5.5 * s, spin.v * 1.2); add('Spine1', 0, spin.v * 2 * s, -spin.v * 2 * s);
        for (let i = 1; i < 8; i++) add('Tail' + i, 0, clamp(spin.tail, -3, 3) * (1.2 + .7 * i) * s);
      }
      if (calm) return;
      const t = performance.now() / 1000;
      if (!asleep) { const g = lively ? .3 : 1; add('Head', (Math.sin(t * .83) + Math.sin(t * 1.37 + 1)) * .45 * g, (Math.sin(t * .61 + 2) + Math.sin(t * 1.13)) * .6 * g, Math.sin(t * .47) * .5 * g); add('Tail5', 0, Math.sin(t * .9) * 2.2 * g); add('Tail6', 0, Math.sin(t * .9 - .5) * 3 * g); add('Tail7', 0, Math.sin(t * .9 - 1) * 4 * g); }
      if (watch) { // someone is close: his eyes find them first, then his head
        const on = clip === 'idle' ? 1 : 0; spin.head += (clamp(watch.yaw, -.62, .62) * on * watch.near - spin.head) * (1 - Math.exp(-dt * 3)); const y = spin.head / D; if (Math.abs(y) > .05) { add('Neck', 0, y * .22); add('Head', 0, y * .5); add('LeftEye', 0, y * .2); add('RightEye', 0, y * .2); }
      }
      // blinks: quick to close, slower to open, now and then two in a row
      if (blink.k < 0 && (blink.t -= dt) < 0) blink.k = 0;
      if (blink.k >= 0) { blink.k += dt; const c = blink.k < .07 ? blink.k / .07 : blink.k < .10 ? 1 : 1 - (blink.k - .10) / .15; if (c <= 0) { blink.k = -1; blink.twice = !blink.twice && Math.random() < .2; blink.t = blink.twice ? .1 : rnd(2.2, 6.5); } else if (!asleep) for (const l of ['LeftLidUp', 'RightLidUp', 'LeftLidLow', 'RightLidLow']) { const i = at[l]; bones[i]?.quaternion.slerp(rest[i], c * c * (3 - 2 * c)); } }
      // one ear at a time
      if (ear.k < 0 && (ear.t -= dt) < 0) { ear.k = 0; ear.s = Math.random() < .5 ? 'Left' : 'Right'; ear.a = rnd(.6, 1.1); }
      if (ear.k >= 0) { ear.k += dt; const f = Math.sin(ear.k * 30) * Math.exp(-ear.k / .11) * 24 * ear.a, x = ear.s === 'Left' ? 1 : -1; if (ear.k > .6) { ear.k = -1; ear.t = rnd(asleep ? 6 : 2.5, asleep ? 16 : 9); } else { add(ear.s + 'Ear1', f * .25, -f * .5 * x, -f * .4 * x); add(ear.s + 'Ear2', 0, -f * .6 * x, -f * .5 * x); } }
    },
  };
}
