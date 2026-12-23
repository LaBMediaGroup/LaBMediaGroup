/* Meeting Labcoon: the pond's way in. While things load there is only the dark and a pair of eyes; when he is
   ready those eyes turn out to be his, the field comes up around him, and he notices you.
   This file moves the camera and the words. What he is doing, and where, is always whatever he was already doing. */
import * as THREE from 'three';

export function createMeet({coon, me, W, ground, dry, blocked, clearShot, faceTo, fishing, taskDone, reduce, takeMeTo, headAt}) {
  const page = document.documentElement, el = document.getElementById('loading'), eyes = document.getElementById('eyes');
  let angle = null, since = 0, greeted = false, rise = 0, open = false, closing = 0;
  const wide = () => innerWidth > innerHeight * 1.05, p = new THREE.Vector3(), gaze = new THREE.Vector3(), ahead = new THREE.Vector3(), right = new THREE.Vector3();
  const spot = (a, d, h) => { const x = coon.pos.x + Math.sin(a) * d, z = coon.pos.z + Math.cos(a) * d; return p.set(x, Math.max(Math.max(0, ground(x, z)) + .13, coon.pos.y + h), z); };
  function pick() {                                     // low in the grass in front of him, wherever there is a clear view of his face
    for (const a of [.35, -.35, 0, .75, -.75, 1.15, -1.15, 1.6, -1.6, 2.2, -2.2, Math.PI]) if (clearShot(spot(coon.yaw + a, 1, .24))) return coon.yaw + a;
    return coon.yaw + .35;
  }
  function eyesToHim(camera) {                          // slide the two lights onto his real eyes
    const pts = ['RightEye', 'LeftEye'].map(n => coon.root?.getObjectByName(n)); if (!eyes || pts.some(o => !o) || coon.asleep) return;
    camera.updateMatrixWorld(); const s = pts.map(o => { const v = o.getWorldPosition(new THREE.Vector3()).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
    if (s.flat().some(v => !Number.isFinite(v))) return;
    const gap = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
    eyes.style.left = (s[0][0] + s[1][0]) / 2 + 'px'; eyes.style.top = (s[0][1] + s[1][1]) / 2 + 'px'; eyes.style.setProperty('--size', Math.max(.3, gap / 62));
  }
  return {
    start() { me.mode = 'meet'; angle = pick(); since = 0; },
    get on() { return me.mode === 'meet'; },
    get glow() { return me.mode === 'meet' ? 1 : Math.max(0, rise / 2.4); },
    /** how quickly the walking camera catches up: slow just after the meeting, so you seem to stand up from the grass */
    pace(dt) { if (rise <= 0) return 0; rise -= dt; return 1.5 + 6 * Math.max(0, 1 - rise / 2.2) ** 2; },
    /** and keep him in sight on the way up, handing over bit by bit to wherever you are looking */
    hold(from, camPos, look) {
      if (rise <= 0) return; let k = Math.min(1, Math.max(0, 1 - rise / 2.4)); k = k * k * (3 - 2 * k);
      ahead.copy(look).sub(camPos).setLength(from.distanceTo(gaze)).add(from); look.lerpVectors(gaze, ahead, k);
    },
    camera(camPos, look, dt) {
      since += dt; if (closing > 0) { closing -= dt; eyesToHim(W.camera); if (closing < 1.1) eyes.style.transition = 'opacity .9s .1s'; }
      const walking = coon.task?.walk;
      if (walking) angle += ((coon.yaw + .5 - angle + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * .9);
      const push = reduce ? 1 : 1 - Math.exp(-since / 3.2), d = (wide() ? 1.02 : 1.3) + (1 - push) * .55;
      camPos.copy(spot(angle + (reduce ? 0 : .05 * Math.sin(since * .22)), d, .22)); right.set(Math.cos(angle), 0, -Math.sin(angle));
      look.copy(coon.pos); look.y += wide() ? headAt * .42 : headAt * -.12; if (wide()) look.addScaledVector(right, -.27); gaze.copy(look);
      const t = coon.task;                              // standing about? then he hears you, looks, and waves. Busy or asleep, he is left to it
      if (open && !greeted && since > .5 && t?.type === 'idle' && !coon.asleep && !coon.swimming && !fishing.on && coon.actions.wave) {
        greeted = true; const cam = camPos.clone();
        coon.queue.unshift({type: 'face', yaw: () => faceTo(cam.x, cam.z)}, {type: 'clip', name: 'listen'}, {type: 'clip', name: 'wave'}, {type: 'idle', secs: 4}); taskDone();
      }
    },
    /** he is here: lights onto his eyes, then the field */
    reveal() { closing = 1.8; setTimeout(() => { open = true; since = Math.min(since, .2); page.classList.add('met'); }, reduce ? 50 : 750); },
    enter() {                                           // stand up a couple of steps from him, on dry ground
      let ok = false;
      for (const a of [0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2]) {
        const x = coon.pos.x + Math.sin(angle + a) * 2.1, z = coon.pos.z + Math.cos(angle + a) * 2.1; if (blocked(x, z) || !dry(x, z, .06)) continue;
        me.pos.set(x, ground(x, z), z); me.yaw = Math.atan2(-(coon.pos.x - x), -(coon.pos.z - z)); me.pitch = -.42; me.mode = 'walk'; ok = true; break;
      }
      if (!ok) { me.mode = 'walk'; takeMeTo('labcoon'); }
      rise = 2.4; page.classList.remove('meeting'); el?.classList.add('gone'); setTimeout(() => el?.remove(), 900);
    },
  };
}
