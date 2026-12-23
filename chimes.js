// Chess With Old Tock: Chimes, the sixth of his secret games (games.js). He taps a tune on five brass bells and you play it back. Each
// time you do, it gets one note longer and a little faster. One slip a run is forgiven: he plays it again. The bells differ in
// place, size and color as well as in sound, and light up when they ring, so it can be played with the sound off.
//   const chimes = createChimes({ ...play.js's parts, scene, sparks, hall, store, enter, exit, soon })   chimes.open()   chimes.stop()   chimes.update(dt)
//   chimes.ray, near, heat, press: the five bells, for control.js, like the card (ui.js). On a computer the keys 1 to 5 ring them too
import * as THREE from 'three';
import { TOP } from './room.js';
import { group, any, bake, merge, matte, metal, canvasTexture, V } from './kit.js';

// low and big on the left, high and small on the right. The five notes are A, B, C sharp, E and F sharp: in any order they make a tune
const BELLS = [[0.056, 0xe0245e, 440], [0.052, 0xff7a1a, 493.9], [0.048, 0x2fbf6b, 554.4], [0.044, 0x2f8df0, 659.3], [0.04, 0xa45cf0, 740]].map(([r, color, hz]) => ({ r, color, hz })), GAP = 0.016;
const R = 0.7, Z = 0.02, BASE = 0.022, FOOT = 0.007, HOVER = 0.055, REST = [V(-0.31, TOP - 0.03, -0.41), V(0.31, TOP - 0.03, -0.41)]; // R: how round the row is. HOVER: how high his fingers wait above a bell
const FACES = [[-0.38, TOP, 0.2], [0.38, TOP, 0.2], [-0.24, 1.6, -0.84], [0.24, 1.6, -0.84]], SEAT = [[0, 1.8, 0.8], [0, 1.0, -0.3]]; // what a screen has to show, and from where
export const BEAT = (n) => Math.max(0.3, 0.7 * 0.945 ** (n - 2)); // seconds from note to note in a tune of n notes
const FIRST = 2, PARTY = 5; // how many notes the first tune has, and how often there's a bigger cheer
const pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (x) => Math.min(1, Math.max(0, x)), ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const SAY = {
  first: ['Two notes to begin. Listen.', 'We start small. Listen.'], right: ['Yes! One more note.', 'Perfect! And a little longer.', 'Just so! Listen again.', 'Lovely! Here comes one more.', 'What an ear! Next one.'], best: ['Your longest ever! On we go.'],
  slip: ['Almost! Listen once more.', 'Not quite. I will play it again.'], over: ['A fine tune while it lasted!', 'That one slipped away. Another?', 'My gears hum it still. Again?'], record: ['Your longest tune ever! Bravo!'],
};

export function createChimes({ scene, board, ui, tock, sfx, sparks, hall, store, enter, exit, soon, inVR }) {
  let root = null, on = false, turn = 0, phase = 'off', tune = [], step = 0, spare = true, was = 0, hot = -1, glows = -1, time = 0; // spare: the slip he forgives. was: the best before this run. glows: the bell that was the right one
  let at = 0, beat = 0.7, notes = [], hands = [], from = [], home = 9, halo = null, tops = null; // his playing: at = seconds since the first note, notes = [{ i, t, hand }]
  const score = () => ({ best: 0, plays: 0, ...store.data.chimes }), keep = (more) => store.keep({ chimes: { ...score(), ...more } }), wait = (secs, fn) => { const t = turn; soon(secs, () => { if (on && t === turn) fn(); }); };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(1, 1, 1), E = new THREE.Euler(), p = V(0, 0, 0), C = new THREE.Color();
  const wide = BELLS.reduce((n, b) => n + b.r * 2 + GAP, -GAP); let run = -wide / 2; for (const b of BELLS) { b.a = (run + b.r) / R; run += b.r * 2 + GAP; b.p = V(R * Math.sin(b.a), TOP + BASE + FOOT, Z + R - R * Math.cos(b.a)); b.high = b.r * 0.92; b.top = b.p.clone(); b.top.y += b.high + 0.018; b.lit = 0; b.age = 9; b.at = b.p.clone(); b.tip = b.top.clone(); } // a gentle curve, its ends toward you. at and tip: where the bell and its button really are, once the row has its size

  let size = 1; // the row is bigger on a screen, where fingers cover more and the chess clock isn't on the table
  function fit(k) { size = k; root.scale.setScalar(k); root.position.y = TOP * (1 - k); for (const b of BELLS) { b.at.copy(b.p).multiplyScalar(k).add(root.position); b.tip.copy(b.top).multiplyScalar(k).add(root.position); } }

  function build() { // made the first time it's needed
    root = new THREE.Group(); scene.add(root); const g = group(), brass = metal(0xd9a24a), A = [BELLS[0].a, BELLS[4].a];
    const slab = (w, h, m, y) => { const pts = [], add = (r, a, cx = 0, cy = 0) => pts.push(new THREE.Vector2(cx + r * Math.sin(a), cy + r * Math.cos(a))), end = (k, a0) => { for (let i = 1; i < 10; i++) add(w, a0 + i / 10 * Math.PI, R * Math.sin(A[k]), R * Math.cos(A[k])); }; for (let i = 0; i <= 36; i++) add(R + w, A[0] + (A[1] - A[0]) * i / 36); end(1, A[1]); for (let i = 0; i <= 36; i++) add(R - w, A[1] + (A[0] - A[1]) * i / 36); end(0, A[0] + Math.PI); any(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h - 0.004, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }).rotateX(-Math.PI / 2), m, 0, y + 0.002, Z + R, g); };
    slab(0.068, 0.007, brass, TOP); slab(0.064, BASE - 0.006, matte(0x4a2817), TOP + 0.006); for (const b of BELLS) { any(new THREE.CylinderGeometry(b.r + 0.001, b.r + 0.004, FOOT, 32), matte(b.color), b.p.x, b.p.y - FOOT / 2, b.p.z, g); } root.add(bake(g)); // walnut on a brass foot, and a colored ring under each bell
    const lathe = (r, pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * r, y * r)), 32), dome = [[0.97, 0], [1, 0.03], [0.985, 0.09], [0.92, 0.16], [0.885, 0.3], [0.8, 0.5], [0.65, 0.69], [0.44, 0.83], [0.2, 0.905], [0, 0.92]], band = [[0.9, 0.2], [0.93, 0.225], [0.905, 0.355], [0.865, 0.38]];
    for (const b of BELLS) { b.o = new THREE.Mesh(merge([{ g: lathe(b.r, dome), color: 0xe6b04e }, { g: lathe(b.r, band), color: b.color }]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.72, emissive: b.color, emissiveIntensity: 0 })); b.o.position.copy(b.p); root.add(b.o); }
    const knob = merge([{ g: new THREE.CylinderGeometry(0.004, 0.004, 0.02, 8).translate(0, -0.012, 0), color: 0xffffff }, { g: new THREE.SphereGeometry(0.0125, 16, 10).scale(1, 0.62, 1).translate(0, -0.0077, 0), color: 0xffffff }]); tops = new THREE.InstancedMesh(knob, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), 5); tops.frustumCulled = false; BELLS.forEach((b, i) => tops.setColorAt(i, C.set(b.color))); root.add(tops);
    const ring = canvasTexture(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 10, 64, 64, 64); k.addColorStop(0, 'rgba(255,255,255,.75)'); k.addColorStop(0.6, 'rgba(255,255,255,.35)'); k.addColorStop(0.82, 'rgba(255,255,255,.5)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
    halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ring, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 5); halo.frustumCulled = false; halo.renderOrder = 1; BELLS.forEach((b, i) => halo.setColorAt(i, C.set(0))); root.add(halo); // light round a bell that rings, spreading as it fades
  }

  // ---- the sound of a bell: a round, warm note with a little shimmer, soft enough to hear a hundred times. dull = a hand on the bell, for a slip
  function ring(i, dull = false) {
    const kit = sfx.kit; if (!kit) return; const { ctx, out, noise } = kit, s = ctx.currentTime, { hz, p: { x } } = BELLS[i], to = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (to.pan) to.pan.value = x * 1.6; to.connect(out);
    for (const [k, len, vol] of dull ? [[1, 0.16, 0.2], [2.4, 0.07, 0.06]] : [[1, 1.9, 0.21], [1.003, 1.7, 0.09], [2, 1.1, 0.055], [3.01, 0.7, 0.035], [5.42, 0.22, 0.014]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz * k; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, s + len); o.connect(g).connect(to); o.start(s); o.stop(s + len + 0.02); }
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noise; f.type = 'bandpass'; f.frequency.value = dull ? 500 : 2600; f.Q.value = 3; g.gain.setValueAtTime(dull ? 0.3 : 0.1, s); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.03); n.connect(f).connect(g).connect(to); n.start(s); n.stop(s + 0.04); // the tap itself
  }
  function strike(i, dull = false) { const b = BELLS[i]; b.lit = dull ? 0.35 : 1; b.age = 0; ring(i, dull); }

  // ---- the flow of a run
  const other = { label: 'Other Games', icon: 'list', on: () => exit() }, show = (title, body, buttons = [], more = {}) => ui.show({ kicker: 'CHIMES', title, body, buttons: [...buttons, other], ...more }), wheels = () => [{ n: tune.length, label: 'Notes' }, { n: score().best, label: 'Your Best' }];
  function open() {
    enter('chimes'); if (!root) build(); fit(inVR() ? 1 : 1.25); on = true; board.root.visible = false; root.visible = true; turn++; phase = 'ready'; tune = []; notes = []; glows = hot = -1; hall.sound.duck(0.12, 0.5); // the music box would be a second tune
    ui.say(score().plays ? 'My bells are polished. Is your ear?' : 'I tap a tune, and you tap it back. Try the bells first!'); show('Play It Back', ['Listen to my tune, then tap the same bells in the same order.', score().best ? `Your longest tune is *${score().best} notes*.` : 'It gets one note longer every time.'], [{ label: 'Start', kind: 'gold', icon: 'next', on: start }]);
  }
  function start() { turn++; tune = []; spare = true; was = score().best; glows = -1; while (tune.length < FIRST - 1) tune.push(next()); ui.say(pick(SAY.first)); grow(1.7); }
  function next() { // wanders up and down like a tune does, and never sits on one bell for three notes
    const a = tune.at(-1), b = tune.at(-2); if (a == null) return Math.floor(Math.random() * 5); let i; do { i = Math.random() < 0.7 ? a + pick([-2, -1, -1, 0, 1, 1, 2]) : Math.floor(Math.random() * 5); } while (i < 0 || i > 4 || (i === a && a === b)); return i;
  }
  function grow(lead) { tune.push(next()); perform(lead); }
  function perform(lead) { // he plays it: lead = seconds until the first note
    turn++; phase = 'his'; step = 0; glows = -1; beat = BEAT(tune.length); at = -lead; let hand = 0; notes = tune.map((i, k) => { hand = i < 2 ? 0 : i > 2 ? 1 : k && tune[k - 1] !== 2 ? 1 - hand : hand; return { i, t: k * beat, hand }; }); // the bell in the middle goes to the hand that is free
    if (!tock.both) hands = tock.arms.map(a => ({ p: a.p.clone().add(tock.root.position), grip: 0, over: 0 })); from = hands.map(h => h.p.clone()); home = 9; tock.both = hands; show('Listen', [], [], { tone: 'him', counts: wheels() });
  }
  function yours() { turn++; phase = 'yours'; step = 0; from = hands.map(h => h.p.clone()); home = 0; ui.say(pick(['Your turn.', 'Now you.'])); show('Your Turn', [spare ? 'One slip is fine. I will play it again.' : 'No more slips now. You can do it!'], [], { counts: wheels() }); }
  function press(i) {
    if (!live() || !BELLS[i]) return; if (phase !== 'yours') { glows = -1; strike(i); return; } tock.lookAt(BELLS[i].tip, 0.8);
    if (i !== tune[step]) return slip(i); strike(i); if (++step < tune.length) return;
    turn++; phase = 'open'; const n = tune.length, record = n > score().best, first = record && was && n === was + 1; if (record) keep({ best: n });
    wait(0.45, () => { const big = n % PARTY === 0; tock.react(big ? 'cheer' : 'nod'); if (big) { sfx.win(); sparks.gears(14, 0.8); tock.whirl(1.5); } for (const b of BELLS) sparks.burst(p.copy(b.tip), big ? 16 : 5, 0.45, { life: 0.7, g: 0.6 }); ui.say(pick(SAY[first ? 'best' : 'right'])); show(big ? `${n} Notes!` : 'Just Right!', [], [], { tone: 'win', counts: wheels() }); });
    wait(n % PARTY ? 1.3 : 2.2, () => grow(1.3));
  }
  function slip(i) {
    turn++; phase = 'open'; strike(i, true); const need = tune[step], n = tune.length - 1; wait(0.35, () => { glows = need; }); // it glows: that was the one
    if (spare) { spare = false; tock.react('no'); wait(0.4, () => { ui.say(pick(SAY.slip)); show('Almost!', ['The bell that glows was next. Listen once more.'], [], { counts: wheels() }); }); return wait(2.2, () => perform(1)); }
    const best = n >= FIRST && n > was; keep({ plays: score().plays + 1 }); wait(0.8, () => { phase = 'over'; tock.react(best ? 'cheer' : 'bow'); if (best) { sfx.win(); sparks.gears(16, 0.8); } ui.say(pick(SAY[best ? 'record' : 'over'])); show(best ? 'Your Best Ever!' : 'What A Tune!', [n >= FIRST ? `You played *${n} notes* in a row.` : 'That was a tricky start.', 'The bell that glows was next.'], [{ label: 'Play Again', kind: 'gold', on: start }], { tone: best ? 'win' : null, counts: [{ n: n >= FIRST ? n : 0, label: 'Notes' }, { n: score().best, label: 'Your Best' }] }); });
  }
  function stop() { if (!on) return; turn++; on = false; phase = 'off'; tock.both = null; root.visible = false; board.root.visible = true; hall.sound.duck(1, 0.8); for (const b of BELLS) b.lit = 0; }

  // ---- his hands: each glides to its own next bell in good time, dips to strike it, and comes up again
  function play(dt) {
    const old = at; at += dt; for (const n of notes) if (n.t > old && n.t <= at) { strike(n.i); tock.lookAt(BELLS[n.i].tip, 0.6); }
    hands.forEach((h, k) => {
      const mine = notes.filter(n => n.hand === k), b = mine.find(n => n.t > at), a = mine.filter(n => n.t <= at).at(-1), A = a ? BELLS[a.i].tip : from[k]; if (!a && !b) return; // nothing to do in this tune
      const t1 = b ? b.t - 0.09 : 0, t0 = b ? Math.max(a ? a.t + 0.06 : -9, t1 - 0.5) : 0, u = b ? ease((at - t0) / Math.max(0.05, t1 - t0)) : 0; h.p.copy(A); if (b) h.p.lerp(BELLS[b.i].tip, u);
      const down = Math.max(a ? 1 - ease((at - a.t) / 0.15) : 0, b ? 1 - ease((b.t - at) / 0.12) : 0); h.p.y += (a ? 1 : u) * HOVER * (1 - down) + Math.sin(u * Math.PI) * (a ? 0.02 : 0.07) - 0.006 * down; h.grip = 0.75;
    });
    if (at > notes.at(-1).t + Math.max(0.4, beat * 0.8)) yours();
  }
  function rest(dt) { home += dt; const k = ease(home / 0.55); hands.forEach((h, i) => { h.p.lerpVectors(from[i], REST[i], k); h.p.y += Math.sin(k * Math.PI) * 0.07 * clamp(from[i].distanceTo(REST[i]) * 4); h.grip = 0.75 * (1 - k); }); if (home >= 0.55) tock.both = null; }

  function update(dt) {
    if (!on) return; time += dt; if (phase === 'his') play(dt); else if (tock.both === hands && home < 9) rest(dt);
    BELLS.forEach((b, i) => {
      b.age += dt; b.lit *= Math.exp(-dt * (b.age < 0.1 ? 1 : 6.5)); const glow = Math.max(b.lit, glows === i ? 0.45 + Math.sin(time * 6) * 0.25 : 0, hot === i && live() ? 0.16 : 0), w = Math.exp(-b.age * 6), sink = b.age < 0.14 ? 1 - ease(b.age / 0.14) : 0;
      b.o.material.emissiveIntensity = glow * 1.1; b.o.rotation.set(Math.sin(b.age * 42) * 0.05 * w, 0, Math.cos(b.age * 37) * 0.035 * w * clamp(b.age * 20)); tops.setMatrixAt(i, M.compose(p.copy(b.top).setY(b.top.y - sink * 0.007), Q.setFromEuler(E.set(b.o.rotation.x, 0, b.o.rotation.z)), S.setScalar(b.r / 0.048)));
      const w2 = b.r * (1.5 + clamp(b.age / 0.5) * 0.9 * (b.lit > 0.02 ? 1 : 0)); halo.setMatrixAt(i, M.makeScale(w2, 1, w2).setPosition(b.p.x, b.p.y + 0.001, b.p.z)); halo.setColorAt(i, C.set(b.color).multiplyScalar(glow * 1.3));
    }); tops.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = halo.instanceColor.needsUpdate = true;
  }

  // ---- pointing at a bell. Near: how far a fingertip is from the dome or its button, from any side
  const live = () => on && (phase === 'yours' || phase === 'ready' || phase === 'over'), ball = new THREE.Sphere(), hit = V(0, 0, 0);
  addEventListener('keydown', (e) => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !/^[1-5]$/.test(e.key)) return; press(e.key - 1); });
  return {
    open, stop, update, press, FACES, SEAT, get on() { return on; }, get sub() { return score().best ? `Best: ${score().best} Notes` : 'Play It Back'; }, get state() { return { phase, tune, step, spare, beat, at, best: score().best, bells: BELLS, hands, notes }; }, set tune(t) { tune = [...t]; }, perform,
    ray(r) { if (!live()) return null; let out = null; BELLS.forEach((b, i) => { ball.center.copy(b.at).y += b.high * size * 0.5; ball.radius = b.r * size + 0.008; if (r.intersectSphere(ball, hit)) { const d = hit.distanceTo(r.origin); if (!out || d < out.d) out = { d, i }; } }); return out; },
    near(v) { if (!live()) return null; let out = null; BELLS.forEach((b, i) => { const y = Math.max(0, v.y - b.at.y), d = Math.min(Math.hypot(v.x - b.at.x, y, v.z - b.at.z) - b.r * size * 0.92, v.distanceTo(b.tip) - 0.008); if (v.y > TOP && d < 0.04 && (!out || d < out.d)) out = { d, i }; }); return out; },
    heat(i) { hot = i; },
  };
}
