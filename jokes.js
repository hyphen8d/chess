// Chess With Old Tock: Old Tock's Dad Jokes, a secret of its own. Honk his nose three times on a menu (poke.js counts) and he brings out his joke
// machine: he turns the crank, a slip of paper climbs out with the question, and he reads it aloud. Then it's your turn to guess. The answer is
// printed when you ask for it, and nobody laughs harder than he does. The words are in jokebook.js. No joke comes back until all of them have been told.
// A joke worth keeping gets a star, and My Favorites lists those, to hear one again.
//   const jokes = createJokes({ ...play.js's parts, scene, sparks, voice, soon })   jokes.open()   jokes.stop()   jokes.update(dt)
//   jokes.open(37)   that joke first, for ?jokes=37      jokes.framed   what a screen has to show (screen.js)
//   jokes.ray, near, heat, press: the machine and its paper, for control.js, like the card (ui.js). Touching them does what the gold button does
import * as THREE from 'three';
import { TOP } from './room.js';
import { gear } from './carve.js';
import { plan, mumble } from './voice.js';
import { group, any, bake, rbox, tube, ball, matte, metal, canvasTexture, V } from './kit.js';
import { drawIcon } from './icons.js';
import { JOKES } from './jokebook.js';

const PW = 1024, PH = 1130, WIDE = 0.42, PX = WIDE / PW, EDGE = 14; // the paper: pixels, metres wide, and how deep its torn edge is
const HIGH = 0.115, DEEP = 0.13, LEAN = 0.2, CURL = 0.9, ROWS = 14, STEP = 0.0125; // the machine, how the paper leans back and curls, and how far one turn of its cogs feeds it
const CRANK = V(0.252, 0.062, 0), ARM = 0.042, KNOB = 0.045; // where the crank turns, how long it is, and how far its knob sticks out
const FACES = [[-0.3, TOP, 0.12], [0.3, TOP, 0.12], [-0.22, TOP + 0.55, 0], [0.22, TOP + 0.55, 0], [-0.24, 1.6, -0.84], [0.24, 1.6, -0.84]], SEAT = [[0, 1.75, 0.8], [0, 1.05, -0.3]];
const pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = THREE.MathUtils.clamp, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const SAY = {
  first: 'That does it. You have found my joke machine!', again: ['More jokes? My nose thanks you.', 'You honked? Jokes it is.', 'Stand back. These are terrible.'],
  star: ['A star! It goes in my good drawer.', 'Kept. Oiled. Ready to tell again.', 'You have excellent taste in terrible jokes.'], unstar: 'Back in the pile with it.', none: 'No stars yet. Give one to a joke you like!', list: 'Ah, the good ones! Which shall I tell?',
  after: ['I oiled that one myself.', 'I have been saving that one.', 'You may groan. I will wait.', 'That one is older than my mustache.', 'My gears are giggling.', 'Tell that one at dinner.', 'I crack myself up. Good thing I am brass.'],
};
// one joke as lines to print: { say, own } own = your part of a knock-knock joke, already on the paper. ask = what your button says before the next part. It keeps its place under your finger, so Menu is a short word
export function script(j) {
  if (j[0] === 'Knock') return { parts: [[{ say: 'Knock, knock!' }], [{ own: 'Who\'s there?' }, { say: j[1] + (/ (go|say)$/.test(j[1]) ? '...' : '.') }], [{ own: `${j[1]} who?` }, { say: j[2], end: true }]], ask: ['Who\'s There?', `${j[1].replace(/\b[a-z]/g, c => c.toUpperCase())} Who?`] };
  const w = /^(Why|What|How|Where)\b/.exec(j[0]); return { parts: [[{ say: j[0] }], [{ say: j[1], end: true }]], ask: [w ? `${w[1]}?` : 'Go On'] };
}
const titleOf = (j) => (j[0] === 'Knock' ? `Knock, knock! ${j[1]}.` : j[0]), PAGE = 5; // a favorite on the list, and how many fit on a page of it
const spoken = (part) => part.find(l => l.say).say;

// ---- the slip of paper. Gives how far down each part ends, in pixels, so the machine knows how much to feed
const INK = '#2b1d16', RED = '#b0301c', FAINT = '#8a745c', PAPER = '#fbf1d9';
function print(g, parts, n, starred = false) {
  const fill = (t, w) => { const out = ['']; for (const x of t.split(' ')) { const s = out.at(-1); if (s && g.measureText(s + ' ' + x).width > w) out.push(x); else out[out.length - 1] = s ? s + ' ' + x : x; } return out; };
  const wrap = (t, w) => { let best = fill(t, w); const n = best.length; while (n > 1 && w > 200) { const next = fill(t, w -= 30); if (next.length > n) break; best = next; } return best; }; // lines of about the same length, so no word is left alone
  const font = (l, k) => (l.own ? `italic 600 ${50 * k}px Georgia, serif` : l.end ? `${100 * k}px "Lilita One", system-ui, sans-serif` : `700 ${84 * k}px Georgia, serif`);
  let k = 1, laid, ends; const lay = () => { let y = 196; laid = []; ends = parts.map((part, i) => { if (i) y += 26 * k; for (const l of part) { g.font = font(l, k); const h = (l.own ? 66 : l.end ? 110 : 98) * k; for (const text of wrap(l.say || l.own, PW - 130)) { laid.push({ text, l, y: y + h / 2 }); y += h; } } return y + 34; }); };
  lay(); while (ends.at(-1) > PH - 20 && k > 0.5) { k -= 0.04; lay(); }
  g.clearRect(0, 0, PW, PH); g.fillStyle = PAPER; g.beginPath(); g.moveTo(0, PH); g.lineTo(0, EDGE); for (let i = 0; i < 32; i++) { g.lineTo((i + 0.5) * PW / 32, i % 2 ? 2 : 5); g.lineTo((i + 1) * PW / 32, EDGE); } g.lineTo(PW, PH); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = FAINT; g.font = '46px "Lilita One", system-ui, sans-serif'; g.fillText('OLD TOCK\'S DAD JOKES', PW / 2, 74); g.font = 'italic 600 38px Georgia, serif'; g.fillText(`No. ${n}`, PW / 2, 126);
  g.strokeStyle = FAINT; g.lineWidth = 3; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(80, 164); g.lineTo(PW - 80, 164); g.stroke(); g.setLineDash([]);
  for (const { text, l, y } of laid) { g.font = font(l, k); g.fillStyle = l.own ? FAINT : l.end ? RED : INK; g.fillText(text, PW / 2, y); } if (starred) { drawIcon(g, 'star', PW - 112, 92, 104, '#a8701c', PAPER); drawIcon(g, 'star', PW - 112, 92, 84, '#f2b431', PAPER); } return ends;
}

// ---- its sounds: cogs, tearing paper, and the drums after a joke
function createNoises(sfx) {
  const hiss = (t, len, vol, type, f, to = f, q = 1) => { const kit = sfx.kit; if (!kit) return; const { ctx, out, noise } = kit, n = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.currentTime + t; n.buffer = noise; n.loop = true; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, s); k.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0001, s + len); n.connect(k).connect(g).connect(out); n.start(s); n.stop(s + len + 0.02); };
  const drum = (t, f, vol) => { const kit = sfx.kit; if (!kit) return; const { ctx, out } = kit, o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * 0.6, s + 0.16); g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.2); o.connect(g).connect(out); o.start(s); o.stop(s + 0.22); hiss(t, 0.07, vol * 0.5, 'bandpass', 1500, 900); };
  return { cog() { hiss(0, 0.022, 0.13, 'bandpass', 1900 + Math.random() * 500, 1500, 5); }, tear() { hiss(0, 0.22, 0.2, 'bandpass', 1600, 5200, 1.2); }, rim() { drum(0, 210, 0.5); drum(0.17, 150, 0.55); hiss(0.42, 0.75, 0.16, 'highpass', 5200, 7000, 0.7); hiss(0.42, 0.09, 0.2, 'bandpass', 2600); } }; // ba-dum, tss
}

export function createJokes({ scene, board, ui, tock, sfx, sparks, save, voice, enter, menu, soon, inVR }) {
  const noise = createNoises(sfx), at = V(0, 0, 0), box = new THREE.Box3(), wait = (secs, fn) => { const t = turn; soon(secs, () => { if (on && t === turn) fn(); }); };
  let kept = { told: 0, heard: [], stars: [], ...save.json('jokes', {}) }, root = null, paper = null, crank = null, tex = null, g2 = null, on = false, turn = 0, phase = 'off', joke = -1, S = null, ends = [], step = 0, hot = -1, hands = [];
  let out = 0, from = 0, goal = 0, secs = 1, fed = 1, torn = -1, idle = 9, spin = 0; // out: metres of paper showing. fed: seconds into feeding the next piece. torn: seconds since the old slip was torn off

  function build() { // made the first time it's needed
    root = group(0, TOP, 0); scene.add(root); const m = group(), walnut = matte(0x4a2817), brass = metal(0xe0ab4c), copper = metal(0xb8683c), dark = matte(0x17100c);
    rbox(0.48, 0.016, DEEP + 0.03, 0.006, brass, 0, 0.008, 0, m); rbox(0.45, HIGH - 0.026, DEEP, 0.012, walnut, 0, HIGH / 2, 0, m, 2); rbox(0.47, 0.014, DEEP + 0.016, 0.006, brass, 0, HIGH - 0.007, 0, m); rbox(WIDE + 0.02, 0.006, 0.02, 0.002, dark, 0, HIGH + 0.0005, 0, m); for (const z of [-1, 1]) rbox(WIDE + 0.034, 0.012, 0.008, 0.003, copper, 0, HIGH + 0.004, z * 0.013, m); // the slot, between two copper lips
    for (const s of [-1, 1]) { any(gear(0.024, 12, 0.006, { spokes: 5 }), s < 0 ? copper : brass, s * 0.176, 0.056, DEEP / 2 + 0.005, m); ball(0.006, brass, s * 0.176, 0.056, DEEP / 2 + 0.01, m, 10); } any(new THREE.CylinderGeometry(0.013, 0.013, 0.03, 14).rotateZ(Math.PI / 2), copper, 0.236, CRANK.y, 0, m); root.add(bake(m));
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.0625), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.35, map: canvasTexture(512, 128, (g) => { const f = g.createLinearGradient(0, 0, 0, 128); for (const [k, c] of [[0, '#f9dd93'], [0.5, '#e0ab4c'], [1, '#b57c2b']]) f.addColorStop(k, c); g.fillStyle = f; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#5e3a14'; g.lineWidth = 5; g.strokeRect(9, 9, 494, 110); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '66px "Lilita One", system-ui, sans-serif'; for (const [c, o] of [['rgba(255,244,210,.8)', 2], ['#3a2008', 0]]) { g.fillStyle = c; g.fillText('DAD JOKES', 256 + o, 68 + o); } }) })); plate.position.set(0, 0.057, DEEP / 2 + 0.001); root.add(plate);
    const c = group(); tube(0.012, 0.012, 0.012, brass, 0, 0, 0, c, 14); rbox(0.007, ARM + 0.012, 0.014, 0.003, brass, 0.004, ARM / 2, 0, c); any(new THREE.CylinderGeometry(0.004, 0.004, KNOB, 8).rotateZ(-Math.PI / 2), brass, KNOB / 2, ARM, 0, c); ball(0.014, matte(0xb3202c), KNOB, ARM, 0, c, 14); crank = bake(c); crank.position.copy(CRANK); root.add(crank);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTexture(128, 64, (g) => { g.filter = 'none'; for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(0,0,0,.055)'; const k = i * 1.5; g.beginPath(); g.roundRect(3 + k, 2 + k, 122 - k * 2, 60 - k * 2, 14); g.fill(); } }) })); shade.position.y = 0.0012; shade.renderOrder = 1; root.add(shade);
    tex = canvasTexture(PW, PH, (g) => { g2 = g; }); tex.anisotropy = 8; paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, ROWS), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false })); paper.frustumCulled = false; paper.position.y = HIGH - 0.004; paper.visible = false; root.add(paper);
  }
  function shape() { // the paper as far as it's out: its foot in the slot, leaning back and curling over a little
    paper.visible = out > 0.002; const P = paper.geometry.attributes.position, U = paper.geometry.attributes.uv; for (let i = 0; i <= ROWS; i++) { const s = out * (1 - i / ROWS), a = LEAN + CURL * s * s; for (const j of [0, 1]) { P.setXYZ(i * 2 + j, (j - 0.5) * WIDE, s * Math.cos(a), -s * Math.sin(a)); U.setXY(i * 2 + j, j, 1 - (out - s) / (PH * PX)); } } P.needsUpdate = U.needsUpdate = true;
  }

  // ---- the flow
  const starred = () => kept.stars.includes(joke), mine = () => kept.stars.filter(i => JOKES[i]), keep = (more) => { kept = { ...kept, ...more }; save.set('jokes', kept); };
  const fave = { label: 'My Favorites', icon: 'list', on: () => favorites() }, buttons = (label, icon) => [{ label, icon, kind: 'gold', on: go }, { label: starred() ? 'Starred' : 'Star It', icon: 'star', kind: starred() ? 'teal' : 'blue', on: star }, fave, { label: 'Menu', on: () => menu() }]; // always the same four, so none moves under a quick finger
  function star() { // a gold star on the slip, and the joke is on the list
    const on_ = !starred(); keep({ stars: on_ ? [...kept.stars, joke] : kept.stars.filter(i => i !== joke) }); print(g2, S.parts, joke + 1, on_); tex.needsUpdate = true; ui.show({ ...ui.model, buttons: buttons(ui.model.buttons[0].label, ui.model.buttons[0].icon) });
    if (on_) { sfx.coin(2); sparks.burst(at.set(0.16, HIGH + out * 0.9, 0.02).multiplyScalar(root.scale.x).add(root.position), 16, 0.4, { life: 0.6, g: 0.5 }); } if (phase !== 'ask') ui.say(on_ ? pick(SAY.star) : SAY.unstar); // while he waits for your guess, the question stays in his bubble
  }
  function favorites(page = 0) { // the newest star first
    const all = mine().reverse(), pages = Math.ceil(all.length / PAGE); if (!all.length) { if (phase === 'ready') return open(); return ui.say(SAY.none); }
    turn++; phase = 'list'; fed = secs; out = from = goal = 0; torn = -1; shape(); ui.say(SAY.list);
    ui.show({ kicker: 'DAD JOKES', title: 'My Favorites', icon: 'star', counts: [{ n: all.length, label: all.length === 1 ? 'Star' : 'Stars' }], buttons: [...all.slice(page * PAGE, page * PAGE + PAGE).map(i => ({ label: titleOf(JOKES[i]), long: true, on: () => next(i) })), ...(pages > 1 ? [{ label: 'More', icon: 'next', on: () => favorites((page + 1) % pages) }] : []), { label: 'New Joke', icon: 'chat', kind: 'gold', on: () => next() }, { label: 'Menu', on: () => menu() }] });
  }
  const show = (body, more = {}, label = null, icon = 'chat') => ui.show({ kicker: 'A SECRET', title: 'Old Tock\'s Dad Jokes', icon: 'chat', body, buttons: label ? buttons(label, icon) : [...(mine().length ? [fave] : []), { label: 'Menu', on: () => menu() }], ...more });
  function open(n = 0) {
    enter('jokes'); if (!root) build(); on = true; turn++; phase = 'ready'; board.root.visible = false; root.visible = true; out = goal = from = 0; torn = -1; fed = secs = 1; idle = 9; hot = -1; shape(); place(inVR());
    const first = !kept.told; ui.say(first ? SAY.first : pick(SAY.again)); tock.mood('happy', 3); show(['I turn the crank, the paper tells the joke. You guess the answer!']); wait(first ? 2.6 : 1.7, () => next(n - 1));
  }
  function place(vr) { root.scale.setScalar(vr ? 0.85 : 1); root.position.set(0, TOP, vr ? -0.13 : 0); root.updateMatrixWorld(true); } // in the headset it stands further off, so you can see his face over the paper
  function choose() { // one he hasn't told yet. Once he's told them all he starts over, but not with the latest ones
    const all = JOKES.map((j, i) => (j ? i : -1)).filter(i => i >= 0); let left = all.filter(i => !kept.heard.includes(i)); if (!left.length) { kept.heard = kept.heard.slice(-30); left = all.filter(i => !kept.heard.includes(i)); } return pick(left);
  }
  function next(n = -1) {
    turn++; phase = 'tear'; if (out > 0) { torn = 0; noise.tear(); } joke = JOKES[n] ? n : choose(); S = script(JOKES[joke]); step = 0;
    wait(out > 0 ? 0.5 : 0, () => { torn = -1; out = goal = 0; ends = print(g2, S.parts, joke + 1, starred()); tex.needsUpdate = true; tell(); });
  }
  function tell() { // the next part: he says it while it's printed
    const words = spoken(S.parts[step]), last = step === S.parts.length - 1; turn++; phase = last ? 'last' : 'ask'; from = out; goal = ends[step] * PX; fed = 0; secs = Math.max(0.9, plan(words).end); if (!tock.both) hands = tock.arms.map(a => ({ p: a.p.clone().add(tock.root.position), grip: 0, over: 0 })); tock.both = hands; idle = 0;
    tock.mood(last ? 'happy' : 'sly', secs + 1); ui.say(words); if (!last) return show([step ? '' : 'Can you guess it?'].filter(Boolean), {}, S.ask[step]);
    keep({ told: kept.told + 1, heard: [...kept.heard.filter(i => i !== joke), joke] }); show([], { counts: [{ n: kept.told, label: kept.told === 1 ? 'Joke Told' : 'Jokes Told' }] }, 'Another One', 'next');
  }
  function go() { if (!on) return; if (phase === 'ask') { out = goal; fed = secs; step++; tell(); } else if (phase === 'last' || phase === 'laugh') next(); }
  function laugh() { // drums, and then he can't help himself
    phase = 'laugh'; noise.rim(); const big = kept.told % 5 === 0; wait(0.5, () => { tock.react(big ? 'cheer' : pick(['nod', 'cheer', 'bow'])); tock.mood('happy', 3); if (big) sparks.gears(14, 0.8); const n = 5 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) wait(i * 0.15, () => { tock.syllable(1); const kit = sfx.kit; if (voice.on && kit?.ctx.state === 'running') mumble(kit, kit.out, kit.ctx.currentTime + 0.01, { v: i % 2 ? 'a' : 'o', hard: true, up: 5 - i * 1.3 }); }); });
    if (Math.random() < 0.4) wait(2.3, () => ui.say(pick(SAY.after)));
  }
  function stop() { if (!on) return; turn++; on = false; phase = 'off'; tock.both = null; root.visible = false; board.root.visible = true; }

  const knob = (p) => p.set(CRANK.x + KNOB, CRANK.y + Math.cos(spin) * ARM, Math.sin(spin) * ARM).multiplyScalar(root.scale.x).add(root.position);
  function update(dt) {
    if (!on) return; const feeding = fed < secs;
    if (feeding) { // tooth by tooth
      fed = Math.min(secs, fed + dt); const teeth = Math.max(1, Math.round((goal - from) / STEP)), k = fed / secs * teeth, i = Math.min(teeth, Math.floor(k)), was = Math.floor((out - from) / (goal - from) * teeth + 1e-6); out = from + (goal - from) * Math.min(1, (i + ease((k - i) * 1.8)) / teeth); if (i > was) noise.cog(); spin += dt * 7.5; tock.lookAt(at.set(0, HIGH + out * 0.8, 0).multiplyScalar(root.scale.x).add(root.position), 0.25); shape(); }
    else if (phase === 'last' && !voice.talking) laugh();
    if (tock.both === hands) { // his left hand (on your right) on the crank, the other on the table beside the machine
      idle = feeding ? 0 : idle + dt; const k = 1 - Math.exp(-dt * 14); knob(at).y += 0.012; hands[1].p.lerp(at, k); hands[1].grip = 1; hands[0].p.lerp(at.set(-0.31, TOP - 0.03, -0.41), k); if (idle > 0.25) tock.both = null;
    }
    crank.rotation.x = spin; paper.rotation.set(0, 0, 0); paper.position.set(0, HIGH - 0.004, 0); paper.scale.setScalar(1); if (torn >= 0) { torn += dt; const k = clamp(torn / 0.45, 0, 1), e = k * k; paper.position.set(-e * 0.55, HIGH + ease(k * 2) * 0.05 + e * 0.1, e * 0.1); paper.rotation.set(-e * 0.9, e * 0.8, e * 1.3); paper.scale.setScalar(1 - e * 0.98); if (k >= 1) paper.visible = false; } // the old slip flutters off
  }

  // ---- touching the machine or its paper
  const live = () => on && fed > 0.4 && (phase === 'ask' || phase === 'laugh'), solid = () => { const k = root.scale.x, p = root.position; box.min.set(-0.24 * k, TOP, p.z - 0.11 * k); box.max.set(0.24 * k, TOP + (HIGH + out) * k, p.z + 0.075 * k); return box; };
  return {
    open, stop, update, press: () => { if (live()) go(); }, heat(i) { hot = i; }, get on() { return on; }, get framed() { return on ? { FACES, SEAT } : null; }, favorites, get state() { return { phase, joke, step, parts: S?.parts, ask: S?.ask, out, goal, ends, kept, hands, paper, root, hot }; },
    fits: () => { const g = document.createElement('canvas').getContext('2d'); return JOKES.flatMap((j, i) => (j && print(g, script(j).parts, i + 1).at(-1) > PH ? [i + 1] : [])); }, // the jokes that are too long for the paper
    ray(r) { if (!live() || !r.intersectBox(solid(), at)) return null; return { d: at.distanceTo(r.origin), i: 0 }; }, near(v) { if (!live()) return null; const d = solid().distanceToPoint(v); return d > 0.04 ? null : { d: d || -0.001, i: 0 }; },
  };
}
