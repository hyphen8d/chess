// Chess With Old Tock: poke him. Between games (on the menus, never during one) every part of Old Tock answers a tap, a click, a point or a
// bare finger: the mustache twirls until he's had enough, the nose honks and he pretends it didn't, the clock in his chest chimes and he
// tells the time, and so on. The key on his head is not in here: that is secret.js, and it always wins over these.
//   const pokes = createPokes({ tock, ui, sfx, play, mug: () => camera, face, key: secret })   takes ray, near, heat and press like the card (ui.js)
//   pokes.update(dt, busy)   after tock.update(): it moves his parts a little on top of what he was doing      pokes.hush(3)   leave him alone for 3 seconds
import * as THREE from 'three';

const H = 0.13, ENOUGH = 4, HONKS = 3; // the head's middle above the neck (tock.js), how many quick tugs on his mustache he puts up with, and how many honks of his nose bring out his joke machine
const LINES = { // in turn, so he doesn't repeat himself
  mustache: ['Careful. I polished that this morning.', 'It curls all by itself, you know.', 'Twirl it gently. It is my only one.'],
  swat: ['Shoo! Hands off the whiskers!', 'Enough! A gentleman needs his mustache.', 'Away with you! It will come unwound!'], guard: ['Closed for repairs.', 'Not until you behave.'],
  nose: ['Hm? I heard nothing.', 'A goose, perhaps. They get in.', 'That was the floor. Old floors honk.', 'I do not honk. Nobody can prove it.'],
  clock: ['It is *{t}*. I am never late.', '*{t}*, on the dot.', 'My chest says *{t}*. My chest is always right.'], still: ['Still *{t}*. Time takes its time.', '*{t}*, same as before. Were you listening?'],
  eye: ['Ow! I look with that one.', 'I saw that coming. Too late, but I saw it.', 'Now there is a fingerprint on everything.'],
  ear: ['Ah, that is better. I can hear the clocks again.', 'Whirr! Say that once more?', 'Spin the other one too, or I shall lean.'],
  head: ['Solid brass. Mostly brains.', 'Nobody home but me.', 'Knock, knock. Still thinking.'],
  chest: ['Freshly polished, and now look at it.', 'Hollow? I prefer roomy.', 'Mind the gears. They bite.'],
  hand: ['Hello to you, too!', 'Good day! We have met, I think.'],
};
// where each part is: [name, side, bone, middle in that bone's space, how close a tap counts, how big it really is (for a fingertip)]
const spots = ({ mustache, eyes, ears, torso, neck }, arms) => [
  ...[0, 1].map(i => ['hand', arms[i].side, arms[i].hand, [0, 0, 0.02], 0.075, 0.045]), ['nose', 1, neck, [0, H - 0.041, 0.168], 0.036, 0.016], ...eyes.map(e => ['eye', e.s, neck, [e.s * 0.074, H + 0.026, 0.13], 0.054, 0.047]),
  ...mustache.flatMap((b, i) => [0.05, 0.095, 0.142].map(x => ['mustache', i ? 1 : -1, neck, [(i ? x : -x), H - 0.068, 0.155], 0.034, 0.02])), ...ears.map((e, i) => ['ear', i ? 1 : -1, e, [0, 0, 0], 0.066, 0.055]), ['clock', 1, torso, [0, 0.27, 0.17], 0.15, 0.15],
].map(([id, side, bone, c, r, true_]) => ({ id, side, bone, c: new THREE.Vector3(...c), r, true: true_ }));
const boxes = ({ neck, torso }) => [['head', neck, [0, H, 0], [0.19, 0.14, 0.145]], ['chest', torso, [0, 0.22, 0.01], [0.225, 0.26, 0.17]]].map(([id, bone, c, h]) => ({ id, side: 1, bone, box: new THREE.Box3(new THREE.Vector3(c[0] - h[0], c[1] - h[1], c[2] - h[2]), new THREE.Vector3(c[0] + h[0], c[1] + h[1], c[2] + h[2])) }));
const clamp = THREE.MathUtils.clamp, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// ---- the sounds: small, round and soft, nothing that startles
function createNoises(sfx) {
  const tone = (type, t, len, vol, f, to = f, low = 0, rise = 0.01) => { // one note that slides from f to `to`, through a filter that keeps it soft
    const kit = sfx.kit; if (!kit) return; const { ctx, out } = kit, o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + len);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + rise); g.gain.exponentialRampToValueAtTime(0.0001, s + len); if (low) { const k = ctx.createBiquadFilter(); k.type = 'lowpass'; k.frequency.value = low; k.Q.value = 2; o.connect(k).connect(g); } else o.connect(g); g.connect(out); o.start(s); o.stop(s + len + 0.02);
  };
  const puff = (t, len, vol, f, to = f, q = 2) => { // air, or the click of a cog
    const kit = sfx.kit; if (!kit) return; const { ctx, out, noise } = kit, n = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.currentTime + t; n.buffer = noise; n.loop = true; k.type = 'bandpass'; k.Q.value = q; k.frequency.setValueAtTime(f, s); k.frequency.exponentialRampToValueAtTime(to, s + len);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + Math.min(0.05, len * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, s + len); n.connect(k).connect(g).connect(out); n.start(s); n.stop(s + len + 0.02);
  };
  const bell = (t, f, vol) => { for (const [k, len, v] of [[1, 1.8, 1], [2, 1, 0.26], [3.01, 0.6, 0.14], [5.4, 0.2, 0.05]]) tone('sine', t, len, vol * v, f * k, f * k, 0, 0.006); };
  return {
    nose() { tone('sawtooth', 0, 0.2, 0.2, 262, 247, 900, 0.02); tone('triangle', 0, 0.2, 0.16, 262, 247, 0, 0.02); tone('sawtooth', 0.15, 0.17, 0.14, 330, 294, 1000, 0.02); }, // a rubber bulb horn, a small one
    mustache() { for (let i = 0; i < 7; i++) puff(i * 0.085, 0.025, 0.22, 1500 + i * 180, 1500 + i * 180, 6); tone('sine', 0, 0.62, 0.05, 420, 880, 0, 0.1); },
    clock() { bell(0, 659, 0.15); bell(0.42, 523, 0.17); },
    eye() { tone('sine', 0, 0.09, 0.11, 620, 380); puff(0.03, 0.04, 0.2, 1900, 1200, 3); puff(0.62, 0.03, 0.12, 2100, 2100, 4); },
    ear() { for (let i = 0, t = 0; i < 13; i++, t += 0.03 + i * 0.007) puff(t, 0.022, 0.2, 1900 - i * 60, 1900 - i * 60, 6); },
    head() { tone('sine', 0, 0.5, 0.15, 392); tone('sine', 0, 0.22, 0.05, 1050); puff(0, 0.03, 0.25, 900); }, chest() { tone('sine', 0, 0.6, 0.2, 165, 158); tone('sine', 0, 0.3, 0.06, 437); puff(0, 0.04, 0.3, 500); },
    swat() { puff(0.05, 0.2, 0.4, 500, 1300, 1.2); puff(0.42, 0.2, 0.4, 500, 1300, 1.2); }, guard() { puff(0, 0.05, 0.3, 420, 420, 1.5); }, hand() { for (const t of [0, 0.09, 0.18]) puff(t, 0.03, 0.18, 1300, 1300, 5); },
  };
}

export function createPokes({ tock, ui, sfx, play, mug, face, key }) {
  const P = tock.parts, SPOTS = spots(P, tock.arms), BOXES = boxes(P), ALL = [...SPOTS, ...BOXES], noise = createNoises(sfx), age = {}, turn = {}, at = new THREE.Vector3(), ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), local = new THREE.Ray();
  let calm = 0, quiet = 0, time = 0, tugs = 0, tugged = -9, honks = 0, honked = -9, guard = -9, spoke = -9, last = '', told = '', queue = []; // age: seconds since each part was poked, by name and side
  const since = (id, side = 1) => age[id + side] ?? 99, open = () => calm > 0.3 && quiet <= 0 && play.resting, later = (t, fn, keep = false) => queue.push({ t, fn, keep, model: ui.model }); // dropped if he has moved on to another page
  const line = (id) => { const L = LINES[id], n = turn[id] = (turn[id] ?? -1) + 1; return L[n % L.length]; }, say = (words) => { spoke = time; ui.say(words); }, fresh = (id) => { const ok = id !== last || time - spoke > 1.6; last = id; return ok; }; // quick taps all get their sound and movement, but he finishes his sentence
  const clockSays = () => { const d = new Date(); return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };

  const DO = {
    mustache(side) {
      if (time < guard) { age['mustache' + side] = 99; noise.guard(); if (fresh('guard')) say(line('guard')); return; }
      tugs = time - tugged > 4 ? 1 : tugs + 1; tugged = time; noise.mustache();
      if (tugs >= ENOUGH) { tugs = 0; guard = time + 3.4; last = 'swat'; noise.swat(); tock.react('swat', side); say(line('swat')); } else if (fresh('mustache')) { tock.mood('wow', 0.9); say(line('mustache')); }
    },
    nose() { const talk = fresh('nose'); honks = time - honked > 4 ? 1 : honks + 1; honked = time; noise.nose(); tock.mood('wow', 0.55); if (honks >= HONKS) { honks = 0; tock.mood('wow', 1.4); say('Ha! Stop! That *tickles*!'); return later(1.5, () => play.jokes.open(), true); } // his secret joke machine (jokes.js)
      if (talk) { spoke = time; later(0.6, () => { tock.lookAt(at.set(1.5, 1.75, 0.3), 2.2); tock.mood('curious', 2.2); say(line('nose')); }); } }, // a moment of horror, then he looks at the ceiling. The old words stay until then: an empty bubble would make the buttons jump
    clock() { noise.clock(); tock.lookAt(P.torso.localToWorld(at.set(0, 0.2, 0.6)), 1); tock.mood('happy', 1.6); if (!fresh('clock')) return; const t = clockSays(); say(line(t === told ? 'still' : 'clock').replace('{t}', t)); told = t; },
    eye() { noise.eye(); tock.mood('worry', 1.2); if (fresh('eye')) say(line('eye')); }, ear() { noise.ear(); tock.mood('happy', 1.4); if (fresh('ear')) say(line('ear')); },
    head() { noise.head(); tock.mood('curious', 1.2); if (fresh('head')) say(line('head')); }, chest() { noise.chest(); tock.lookAt(P.torso.localToWorld(at.set(0, 0.1, 0.6)), 0.8); tock.mood('curious', 1.2); if (fresh('chest')) say(line('chest')); },
    hand(side) { if (time < guard) return; noise.hand(); tock.react('wave', side); if (fresh('hand')) say(line('hand')); },
  };
  const api = {
    ALL, since, get open() { return open(); }, hush(secs) { quiet = secs; queue = []; }, heat() {}, // nothing lights up: he's for finding out
    // once the joke machine is on its way, more honks only honk: a child who keeps going must not call it off
    press(i) { const s = ALL[i]; if (!s || !open() || since(s.id, s.side) < 0.1) return; if (queue.some(q => q.keep)) { if (s.id === 'nose') { age.nose1 = 0; noise.nose(); } return; } queue = []; age[s.id + s.side] = 0; DO[s.id](s.side); },
    ray(r) { // hands first (they're in front), then the part of his face you're closest to, then the clock, then plain brass
      if (!open() || key.ray(r)) return null; let best = null, rank = 9;
      SPOTS.forEach((s, i) => { const k = Math.sqrt(r.distanceSqToPoint(s.bone.localToWorld(at.copy(s.c)))) / s.r, q = k + (s.id === 'hand' ? 0 : s.id === 'clock' ? 4 : 2); if (k <= 1 && q < rank) { rank = q; best = { d: at.distanceTo(r.origin), i }; } }); if (best) return best;
      BOXES.forEach((s, i) => { inv.copy(s.bone.matrixWorld).invert(); local.copy(r).applyMatrix4(inv); if (!local.intersectBox(s.box, at)) return; const d = s.bone.localToWorld(at).distanceTo(r.origin); if (!best || d < best.d) best = { d, i: SPOTS.length + i }; }); return best;
    },
    near(p) { // how far a fingertip is from the nearest part
      if (!open()) return null; let best = null; const see = (d, i) => { if (d < 0.05 && d > -0.06 && (!best || d < best.d)) best = { d, i }; };
      ALL.forEach((s, i) => { s.bone.worldToLocal(at.copy(p)); if (s.box) { const inside = s.box.containsPoint(at); see(inside ? -Math.min(...['x', 'y', 'z'].map(k => Math.min(at[k] - s.box.min[k], s.box.max[k] - at[k]))) : s.box.distanceToPoint(at), i); } else if (s.id === 'clock') { if (Math.hypot(at.x - s.c.x, at.y - s.c.y) < s.true) see(at.z - 0.187, i); } else see(at.distanceTo(s.c) - s.true, i); }); return best; // the clock is flat glass, not a ball
    },
    update(dt, busy) {
      time += dt; quiet -= dt; calm = busy ? 0 : calm + dt; for (const k in age) age[k] += dt; for (const q of [...queue]) if ((q.t -= dt) <= 0) { queue.splice(queue.indexOf(q), 1); if (q.model === ui.model && open()) q.fn(); }
      const { neck, torso, nose, mustache, eyes, ears, hands } = P, fade = (t, k = 6) => Math.exp(-t * k), n = since('nose'), h = since('head'), c = since('chest'), g = since('clock'); // on top of tock.update(), which sets all of these afresh every frame
      const sq = fade(n, 4.5) * Math.cos(n * 20); nose.scale.set(1 + sq * 0.5, 1 + sq * 0.5, 1 - sq * 0.6); // squashed, and wobbling back
      neck.rotation.x -= 0.13 * (fade(n, 5) * Math.min(1, n * 14) + fade(h, 5) * Math.min(1, h * 14)); neck.rotation.z += Math.sin(h * 38) * 0.03 * fade(h); torso.rotation.x -= 0.035 * fade(c, 4) * Math.min(1, c * 12);
      for (const [i, s] of [[0, -1], [1, 1]]) {
        const m = since('mustache', s), e = since('eye', s), r = since('ear', s), up = ease(m / 0.15) * ease((0.85 - m) / 0.3);
        if (m < 0.85) { mustache[i].rotation.x = -ease(m / 0.8) * Math.PI * 4; mustache[i].rotation.z += s * up * 0.16; mustache[i].position.z = 0.158 + up * 0.035; } else { mustache[i].rotation.x = 0; mustache[i].position.z = 0.158; } // round twice about its own length, held clear of his cheek
        if (e < 0.75) { const k = ease(e / 0.05) * ease((0.75 - e) / 0.16); eyes[i].up.rotation.x += (0.34 - eyes[i].up.rotation.x) * k; eyes[i].lo.rotation.x += (0.3 - eyes[i].lo.rotation.x) * k; eyes[i].brow.position.y -= 0.012 * k; neck.rotation.y -= s * 0.1 * k; neck.rotation.x -= 0.07 * k; }
        ears[i].rotation.x += dt * 26 * fade(r, 2.2) * (i ? 1 : -1); neck.rotation.z -= s * 0.17 * ease(r / 0.2) * ease((1.3 - r) / 0.5);
      }
      hands.forEach((b, i) => { b.rotation.z += Math.sin(g * 34 + i) * 0.09 * fade(g, 3.2); }); // the clock's hands shiver with the chime
    },
  };
  face.addEventListener('pointerdown', (e) => { const b = face.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, mug()); const c = api.ray(ray.ray); if (c) api.press(c.i); });
  document.querySelector('#talk img').addEventListener('pointerdown', () => api.press(ALL.findIndex(s => s.id === 'nose'))); // a phone held upright has only his picture on the menu, so all of it is his nose
  return api;
}
