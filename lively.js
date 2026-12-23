// Chess With Old Tock: every kind of piece moves in its own way. The knight rears up and leaps, the rook slides and lands with a
// thud that makes its neighbours hop, the queen floats in on a trail of gold and the pieces around her bow, the bishop leans into its slope like a skater and ends with a bow, a pawn marches a step for
// each square, the king rocks from foot to foot, and a king in check trembles. board.js asks where a piece is on its way; this file only
// bends and lifts it, so a piece always ends exactly where the rules say. The table and the view never shake.
//   GAIT.n.secs   how long a move takes when you tap it (Old Tock's hand has its own time, HAND in tock.js)
//   const lively = createLively({ root, things, Y0, SQ, yaw });   lively.step(w, k)   lively.land(o, hard)   lively.perk(o)   lively.scare(game)   lively.update(dt)
import * as THREE from 'three';

const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, PI = Math.PI, sin = Math.sin;
// secs: a tapped move. at(k, n) -> [how far along 0..1, height in squares, lean forward, lean to its right], k: time 0..1, n: squares it goes. rock: how much it nods when it lands
export const GAIT = {
  p: { secs: 0.36, rock: 0.06, at: (k, n) => { const s = Math.min(3, Math.max(1, Math.round(n))), q = k * s, i = Math.min(s - 1, Math.floor(q)), f = q - i; return [(i + ease(f)) / s, sin(f * PI) * 0.24, 0, (i % 2 ? -1 : 1) * sin(f * PI) * 0.1]; } },
  n: { secs: 0.54, rock: 0.17, at: (k) => { const up = ease(k / 0.24), f = Math.min(1, Math.max(0, (k - 0.17) / 0.83)); return [f * (0.35 + 0.65 * ease(f)), 4 * f * (1 - f) * 1.75 + up * (1 - f) * 0.08, (-0.5 * up * (1 - ease((f - 0.15) / 0.6)) + 0.3 * sin(PI * Math.max(0, f - 0.45) / 0.55)), 0]; } },
  b: { secs: 0.52, rock: 0, at: (k) => [ease(k), 0.06 * sin(k * PI), 0.1 * sin(k * PI), 0.5 * sin(k * 2 * PI)] },
  r: { secs: 0.4, rock: 0.05, at: (k) => [k ** 2.3, 0, -0.1 * sin(Math.min(1, k * 1.25) * PI), 0] },
  q: { secs: 0.72, rock: 0, at: (k) => { const e = k * k * k * (k * (k * 6 - 15) + 10); return [e, 0.6 * ease(k / 0.25) * ease((1 - k) / 0.3), 0.26 * sin(k * 2 * PI), 0]; } },
  k: { secs: 0.46, rock: 0.04, at: (k) => [ease(k), Math.abs(sin(k * 2 * PI)) * 0.07, 0, 0.13 * sin(k * 2 * PI)] },
};
// the same in his hand: high enough to clear the pieces between, and no more lean than his fingers can follow
const CARRIED = {
  p: (k) => [ease(k), sin(k * PI) * 1.3, 0, 0], b: (k) => [ease(k), sin(k * PI) * 1.4, 0.05 * sin(k * PI), 0.12 * sin(k * PI)], k: (k) => [ease(k), sin(k * PI) * 1.3, 0, 0.07 * sin(k * 2 * PI)],
  n: (k) => [ease(k), sin(k * PI) ** 0.8 * 2.4, -0.26 * sin(Math.min(1, k * 2) * PI) + 0.2 * sin(Math.max(0, k * 2 - 1) * PI), 0],
  r: (k) => [ease(k / 0.82), ease(k / 0.35) * 1.45 * (1 - Math.max(0, (k - 0.72) / 0.28) ** 1.7), 0, 0], // up, over, and down hard
  q: (k) => [ease(k), 0.95 * ease(k / 0.3) * ease((1 - k) / 0.35), 0.1 * sin(k * 2 * PI), 0],
};
const PERK = { p: [0.16, 0, 0.1], n: [0.1, -0.34, 0], b: [0.05, 0.2, 0], r: [0.07, 0, 0], q: [0.2, 0, 0], k: [0.03, 0, 0.11] }; // a piece you choose: [hop, lean forward, lean sideways]

export function createLively({ root, things, Y0, SQ, yaw }) {
  const busy = new Map(), dir = new THREE.Vector3(), axis = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), all = [];
  let king = null, fear = 0, wait = 0, clock = 0;
  const thud = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe3a8, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); thud.visible = false; thud.renderOrder = 2; root.add(thud); let ring = 9; // what a rook does to the dust on the board
  const known = (o) => !!GAIT[o?.userData.type], stand = (o) => o.rotation.set(0, yaw(), 0);
  // bend a piece: forward along (x, z) and to its side
  function bend(o, x, z, fwd, side) { const l = Math.hypot(x, z) || 1; axis.set(z / l, 0, -x / l); q.setFromAxisAngle(axis, fwd); axis.set(-x / l, 0, -z / l); r.setFromAxisAngle(axis, side); q.multiply(r); o.quaternion.copy(q).multiply(r.setFromAxisAngle(UP, yaw())); return Math.sin(Math.min(1, Math.abs(fwd) + Math.abs(side))) * 0.3 * SQ; } // and how far to lift it, so its foot doesn't sink into the board
  const say = (o, more) => { const b = busy.get(o) || { y: 0 }; Object.assign(b, more); busy.set(o, b); };
  const api = {
    known, onThud: null,
    // where a piece is on its way: w = { o, a, b, by } from board.js, k 0..1
    step(w, k) {
      const { o, a, b } = w, G = w.by ? CARRIED[o.userData.shown || o.userData.type] : GAIT[o.userData.shown || o.userData.type].at; dir.subVectors(b, a); const n = dir.length() / SQ, [e, y, f, s] = k < 1 ? G(k, n) : [1, 0, 0, 0];
      busy.delete(o); o.position.lerpVectors(a, b, e); o.position.y += y * SQ + bend(o, dir.x, dir.z, f, s); if (k >= 1) stand(o);
    },
    secs: (o) => GAIT[o.userData.type].secs,
    land(o, a, b, hard = 1) { // it is down: a nod to settle, and a rook shakes its neighbours
      const t = o.userData.type; if (!known(o)) return; dir.subVectors(b, a); if (dir.lengthSq() < 1e-5) return; say(o, { rock: GAIT[t].rock * hard, t: 0, x: dir.x, z: dir.z }); if (t === 'b') say(o, { bow: 0, deep: 0.5 });
      if (t === 'q') { for (const s in things) { const p = things[s], x = b.x - p.position.x, z = b.z - p.position.z, d = Math.hypot(x, z) / SQ; if (p !== o && d < 2.3 && known(p) && p !== king) say(p, { bow: -d * 0.16, deep: 0.42 / Math.max(1, d * 0.8), x, z }); } api.onQueen?.(b); }
      if (t !== 'r') return;
      ring = 0; thud.position.set(b.x, Y0 + 0.0012, b.z); for (const s in things) { const p = things[s], d = Math.hypot(p.position.x - b.x, p.position.z - b.z) / SQ; if (p !== o && d < 2.4 && known(p)) say(p, { jolt: 0.13 * hard / Math.max(1, d), j: -d * 0.035 }); }
    },
    perk(o) { if (known(o) && !o.userData.held) say(o, { perk: 0 }); },
    drop(o) { busy.delete(o); if (known(o)) stand(o); }, // you have it in your hand: it hangs still
    clear() { busy.clear(); king = null; thud.visible = false; ring = 9; },
    // is somebody's king in check? He shivers at once, and then now and again until it is over
    scare(game, secs = 0) {
      const at = game?.inCheck() && !game.isGameOver() ? game.findPiece({ type: 'k', color: game.turn() })[0] : null, o = at && things[at]; if (king && king !== o && busy.has(king)) { stand(king); king.position.y = Y0; busy.delete(king); }
      if (!o) { king = null; return; } const by = things[game.attackers(at, game.turn() === 'w' ? 'b' : 'w')[0]]; if (king !== o) { fear = 0; wait = secs; } king = o; king.userData.from = by || null;
    },
    get scared() { return king; },
    update(dt, moving) {
      clock += dt; if (king && !king.userData.held && !moving(king)) { if ((wait -= dt) <= 0) { if (!fear) api.onFear?.(); fear += dt; say(king, { fear }); } }
      if (ring < 1) { ring += dt / 0.42; const e = 1 - (1 - Math.min(1, ring)) ** 2.4; thud.visible = ring < 1; thud.scale.setScalar(SQ * (0.42 + e * 1.05)); thud.material.opacity = 0.6 * (1 - ring); }
      for (const [o, b] of busy) {
        if (o.userData.held || !o.parent || moving(o)) { busy.delete(o); continue; } let y = 0, f = 0, s = 0, x = b.x ?? 0, z = b.z ?? -yawDir(), on = false;
        if (b.rock) { b.t += dt; const e = Math.exp(-b.t * 9); f += b.rock * sin(b.t * 24) * e; if (b.t > 0.5) b.rock = 0; else on = true; }
        if (b.jolt) { b.j += dt; const k = b.j / 0.17; if (k > 0 && k < 1) { y += sin(k * PI) * b.jolt; s += sin(k * PI) * b.jolt * 0.35; } if (k >= 1) b.jolt = 0; else on = true; }
        if (b.bow != null) { b.bow += dt / 0.62; const k = Math.min(1, b.bow); f += b.deep * ease(k / 0.35) * ease((1 - k) / 0.45); if (k >= 1) b.bow = null; else on = true; } // down, a moment, and up again
        if (b.perk != null) { b.perk += dt / 0.34; const [h, a, c] = PERK[o.userData.type], k = Math.min(1, b.perk), e = sin(k * PI); y += e * h; f += e * a; s += sin(k * 2 * PI) * c; if (k >= 1) b.perk = null; else on = true; }
        if (b.fear != null && o === king) { // a shrug away from whoever threatens him, with a shiver on top: long at first, then a short one every three seconds
          const T = b.fear, c = T < 1.1 ? ease(T / 0.12) * ease((1.1 - T) / 0.4) : 0.6 * ease(((T - 1.1) % 3 - 2.3) / 0.1) * ease((3 - (T - 1.1) % 3) / 0.25), by = o.userData.from; if (by) { x = o.position.x - by.position.x; z = o.position.z - by.position.z; } f += 0.07 * ease(T / 0.2) + c * 0.05 * sin(clock * 71); s += c * 0.085 * sin(clock * 83); on = true;
        }
        o.position.y = Y0 + y * SQ + (f || s ? bend(o, x, z, f, s) : 0); if (!on) { busy.delete(o); stand(o); o.position.y = Y0; }
      }
    },
  };
  const yawDir = () => (yaw() ? -1 : 1);
  return api;
}

// ---- the sounds: wood, felt and one soft shimmer. sfx.place() and sfx.take() are still the sound of every move; these go under it
export function createSteps(sfx) {
  const { tone, knock } = sfx;
  return {
    go(t, secs) { // as it sets off
      if (t === 'n') { knock(900, 0, 0.05, 0.3, 3); knock(720, 0.075, 0.05, 0.3, 3); } // two hooves
      if (t === 'q') { [659, 880, 1319].forEach((f, i) => tone(f, i * secs * 0.26, 0.55, 0.035)); }
      if (t === 'r') knock(170, 0, secs, 0.22, 1.2); if (t === 'b') knock(1900, 0, secs * 0.8, 0.05, 0.8);
      if (t === 'k') knock(420, secs * 0.45, 0.06, 0.35, 2);
    },
    march(n, secs) { for (let i = 1; i < n; i++) knock(620, secs * i / n, 0.05, 0.4, 2.5); },
    land(t) { if (t === 'n') { knock(520, 0.05, 0.07, 0.5, 2); } if (t === 'r') { tone(92, 0, 0.26, 0.6, 'sine', 48); knock(150, 0, 0.16, 0.8, 1); for (let i = 0; i < 4; i++) knock(1200 + i * 170, 0.07 + i * 0.022, 0.025, 0.1, 4); } },
    fear() { for (let i = 0; i < 9; i++) knock(1350 + (i % 2) * 260, i * 0.062, 0.022, 0.13 * (1 - i / 12), 5); }, // his foot rattles on the wood
    clasp() { knock(330, 0, 0.09, 0.55, 1.2); knock(760, 0.01, 0.05, 0.2, 2); tone(140, 0, 0.1, 0.16, 'triangle', 100); },
    wind() { for (let i = 0; i < 4; i++) knock(1700 + i * 130, i * 0.045, 0.02, 0.16, 6); }, // his key, a few clicks
  };
}
