// Chess With Old Tock: the way in. Behind the start screen the camera sways slowly near the table, with Old Tock beside the logo (or
// under it on an upright page). He looks at the board, and now and then at you. On an iPad, phone or computer, pressing a button glides
// from there into the seat: about two seconds the first time each day, then a short glide. A tap or any key skips it.
// Moving the camera for you can make you queasy in the headset, so there is no glide in VR. The sway and the glide are both off on the
// Quest's own browser page and on a device that asks for less motion. Those keep a still view.
//   const fly = createFlyby({ renderer, camera, save, start, always, onArrive });
//   fly.update(secs, mode)   each frame, before drawing      fly.swoop()   off to the seat      fly.stop()   be there now
//   fly.aim()   screen.js has just put the camera in the seat: that's where a swoop ends      fly.gaze()   where Old Tock looks, or null
import * as THREE from 'three';

const VIEW = { wide: { pos: [0.35, 1.55, 1.75], spot: [-0.08, 1.2, -0.6] }, tall: { pos: [0, 1.5, 1.95], spot: [0, 1.13, -0.5] } }, SWAY = [0.22, 0.05, 0.1]; // where the camera is and what it looks at; how far it sways each way, in metres
const LONG = 2, SHORT = 1.2, NEAR = [[0.55, 2.15, 2.3], [0, 1.25, -0.7]]; // NEAR: where the short glide sets off
const FACE = new THREE.Vector3(0, 1.3, -0.8), BOARD = new THREE.Vector3(0, 0.8, -0.1), UP = new THREE.Vector3(0, 1, 0);
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * k * (k * (k * 6 - 15) + 10); }, mix = THREE.MathUtils.lerp;
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5); // the Daily Puzzle's days (quest.js)

export function createFlyby({ renderer, camera, save, start, always = false, onArrive }) {
  const body = document.body.classList, col = start.querySelector('.col'), still = matchMedia('(prefers-reduced-motion: reduce)'), quest = /OculusBrowser/.test(navigator.userAgent);
  const pos = new THREE.Vector3(), spot = new THREE.Vector3(), from = { pos: new THREE.Vector3(), spot: new THREE.Vector3() }, q = new THREE.Quaternion(), m = new THREE.Matrix4();
  const seat = { pos: new THREE.Vector3(), q: new THREE.Quaternion(), lens: null }; let t = 0, k = -1, secs = LONG, lens = null, met = false;
  const on = () => !quest && !still.matches;

  // a lens: how wide it sees, and which part of a bigger picture the page shows (that slides him out from behind the logo)
  function openLens() { const w = innerWidth, h = innerHeight, a = w / h, tan = Math.tan(20 * Math.PI / 180); return a < 0.95 ? [THREE.MathUtils.clamp(58 - a * 17, 44, 52), w, h, 0, 0] : [2 * Math.atan(tan * Math.max(1, 1.44 / a)) * 180 / Math.PI, w, h, -col.getBoundingClientRect().right / 2, 0]; }
  function use(l) { camera.fov = l[0]; camera.aspect = l[1] / l[2]; camera.setViewOffset(l[1], l[2], l[3], l[4], innerWidth, innerHeight); }
  function look() { camera.position.copy(pos); camera.quaternion.setFromRotationMatrix(m.lookAt(pos, spot, UP)); }

  function drift(dt) { if (on()) t += dt; const v = VIEW[innerWidth / innerHeight < 0.95 ? 'tall' : 'wide']; pos.set(...v.pos); pos.x += Math.sin(t * 0.19) * SWAY[0]; pos.y += Math.sin(t * 0.13) * SWAY[1]; pos.z += Math.sin(t * 0.11) * SWAY[2]; spot.set(...v.spot); look(); use(lens = openLens()); }
  function fly() {
    const a = Math.atan2(from.pos.x, from.pos.z), r = Math.hypot(from.pos.x, from.pos.z), e = ease(k), turn = a * (1 - ease(k / 0.85)), out = mix(r, seat.pos.z, ease((k - 0.12) / 0.88)); // round the table first, then in: never through Old Tock
    pos.set(Math.sin(turn) * out, mix(from.pos.y, seat.pos.y, e), Math.cos(turn) * out); spot.lerpVectors(from.spot, FACE, ease(k / 0.6)); look();
    camera.quaternion.slerp(seat.q, ease((k - 0.45) / 0.55)); use(from.lens.map((n, i) => mix(n, seat.lens[i], e)));
  }
  function land(settle = true) { if (k < 0) return; k = -1; body.remove('flying'); if (settle) api.settle?.(); if (!met) onArrive?.(); }
  addEventListener('pointerdown', () => land(), true); addEventListener('keydown', (e) => { if (!e.repeat) land(); }, true);

  const api = {
    settle: null, // main.js: put the camera in the seat
    get flying() { return k >= 0; }, get long() { return secs === LONG; },
    aim() { const v = camera.view; seat.pos.copy(camera.position); seat.q.copy(camera.quaternion); seat.lens = v?.enabled ? [camera.fov, v.fullWidth, v.fullHeight, v.offsetX, v.offsetY] : [camera.fov, innerWidth, innerHeight, 0, 0]; },
    swoop() {
      if (!on()) return; const first = always || save.json('intro') !== today(); save.set('intro', today()); secs = first ? LONG : SHORT; from.lens = lens || openLens();
      if (first && lens) { from.pos.copy(pos); from.spot.copy(spot); } else { from.pos.set(...NEAR[0]); from.spot.set(...NEAR[1]); } k = 0; met = false; body.add('flying');
    },
    stop() { land(false); lens = null; t = 0; },
    update(dt, mode) {
      const touring = mode === 'menu' && !renderer.xr.isPresenting; if (touring !== body.contains('tour')) { body.toggle('tour', touring); if (!touring && mode === 'menu') api.settle?.(); }
      if (touring) return drift(Math.min(dt, 0.1)); if (k < 0) return;
      k += Math.min(dt, 0.1) / secs; if (k >= 1) return land(); if (k > 0.72 && !met) { met = true; if (!body.contains('faced')) body.remove('flying'); onArrive?.(); } fly(); // the panel fades in for the last stretch. With a window for his face in it, it waits until he's drawn there
    },
    gaze: () => (body.contains('tour') && t % 16 > 9) || (k >= 0 && k < 0.4) ? BOARD : null, // he looks at you, then studies the board for a while
  };
  return api;
}
