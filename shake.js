// Chess With Old Tock: a handshake when a game is over, win, lose or draw. It's good chess manners. He holds out his hand while the
// result is already on the card, so it never keeps you waiting: tap anywhere on the hall to shake it, or press a button and move on.
// On a screen your own hand, in its purple glove, comes in and shakes his. In the headset you reach out and take it, and he goes
// along with yours. Every shake winds the key on his head a little. After a win in the headset he offers a fist instead (celebrate.js).
//   const shake = createShake({ ...play.js's parts });   shake.offer('won' | 'lost' | 'drawn')   shake.press()   shake.stop()   shake.update(dt)
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const MEET = V(-0.01, 1.09, 0.04), LONG = 14, SHUT = 0.55, OPEN = 2.05, END = 2.6, PUMPS = 3; // where the hands meet; how long he waits; the shake: hands close, let go, over (seconds)
const LINES = { won: ['Good game! You earned that.', 'Good game! I will be ready next time.'], lost: ['Good game! You made me think.', 'Good game! Same time tomorrow?'], drawn: ['Good game! Neither of us rusted.', 'Good game! So close.'] };

export function createShake({ camera, tock, ui, sfx, voice, control, steps, sparks, inVR, home, stage }) {
  let on = false, t = 0, held = 0, kind = 'won', wait = 0, asked = false, turn = 0, pump = 0; const palm = { p: MEET.clone(), grip: 0, quick: false }, at = new THREE.Object3D(), tip = V(0, 0, 0), glove = () => control.hands[1].fingers;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), CLOSE = V(0, 1.47, 0.52), LOOK = V(-0.01, 1.09, -0.3), q = new THREE.Quaternion(), m = new THREE.Matrix4(); // a screen leans in to see it. The headset's view is never moved
  function lean(k) { if (inVR() || still.matches) return; home(); camera.position.lerp(CLOSE, k); m.lookAt(CLOSE, LOOK, camera.up); camera.quaternion.slerp(q.setFromRotationMatrix(m), k); camera.updateMatrixWorld(true); }
  function end() { if (!on) return; on = false; held = 0; tock.palm = null; palm.quick = false; if (!inVR()) { glove().hide(); stage(false); home(); } }
  function clasp() { steps.clasp(); control.buzz(0.6, 50); tock.mood('happy', 3); ui.say(LINES[kind][turn++ % 2]); }
  const api = {
    get on() { return on; }, get held() { return held > 0; }, palm,
    offer(how) { if (inVR() && (how === 'won' || tock.fist)) return; on = true; t = held = pump = 0; asked = false; kind = how; wait = how === 'won' ? 0.3 : 2.5; if (!inVR()) { stage(true); glove().dress(); } }, // after a loss he tips his key to you first
    press() { if (on && !held && !inVR() && tock.palm && t > wait + 0.35) held = 1e-4; },
    stop: end,
    update(dt) {
      if (!on) return; t += dt; if (t < wait) return; tock.palm = palm; lean(ease((t - wait) / 1.3));
      if (!held) {
        palm.grip = 0; palm.quick = false; palm.p.copy(MEET); palm.p.y += Math.sin((t - wait) * 3.4) * 0.006; if (!asked && t > wait + 0.5 && !voice.talking) { asked = true; ui.say('Shake on it?'); }
        if (inVR()) for (const h of control.hands) if (h.src && h.tip.distanceTo(palm.p) < 0.09) { held = SHUT; api.hand = h; clasp(); break; }
        if (t > wait + LONG) end(); return;
      }
      const was = held; held += dt; const k = (held - SHUT) / (OPEN - SHUT), shut = ease((held - SHUT + 0.12) / 0.14) * ease((OPEN + 0.12 - held) / 0.14); palm.grip = shut; palm.quick = held > SHUT && held < OPEN + 0.2; palm.p.copy(MEET);
      if (inVR()) { const h = api.hand; tip.copy(h.tip).sub(MEET); if (held < OPEN && tip.length() < 0.2) palm.p.add(tip.clampLength(0, 0.12)); else if (held < OPEN) held = OPEN; } else {
        if (was < SHUT && held >= SHUT) clasp(); if (k > 0 && k < 1) palm.p.y += Math.sin(k * PUMPS * Math.PI * 2) * 0.042 * ease(k * 6) * ease((1 - k) * 6);
        const away = 1 - ease(held / SHUT) + ease((held - OPEN - 0.08) / (END - OPEN - 0.08)); at.position.copy(palm.p).add(tip.set(0.05 * away, -0.2 * away, 0.62 * away)).add(api.sit); at.rotation.copy(api.turn); glove().hold(at, -1.05 + shut * 1.35, false);
      }
      const n = Math.floor(Math.max(0, k) * PUMPS + 0.25); if (k > 0 && k < 1 && n !== pump) { pump = n; steps.wind(); tock.whirl(0.55); tock.squeeze(1); control.buzz(0.3, 25); }
      if (held > END) end();
    },
    sit: V(-0.045, 0.03, -0.02), turn: new THREE.Euler(-0.15, 0.0, -Math.PI / 2, 'XYZ'), // how your glove sits in his hand
  };
  return api;
}
