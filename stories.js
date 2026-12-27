// Chess With Old Tock: he tells you a story. After a game or a training there's a Hear A Story button beside the others, the first after one of them, then after every
// second one, in order (tales.js has the words). A story he hasn't heard waits for him; they don't pile up. The hall goes dim and the fire warm, he leans in, and a tap or a pinch brings each line. On a screen the
// view drifts to the thing he's talking about, with his face in a round window by the bubble. In the headset the view is never moved: he looks and points.
// Told stories hang on the stories page, to hear again. The last one waits for a Level 6 win, and asks who you are.
// Then comes Book Two (tales2.js): twelve more. Each waits for its own goal (booktwo.js) instead of a number of games, and they have their own page.
//   const stories = createStories({ ...the parts play.js has..., page, plate });   buttons: stories.offer([...])   his card's buttons, with Hear A Story in front when there is one
//   stories.also([...])   the same for any other card, once Book Two is open: nothing is counted
//   stories.open()   the page      stories.button()   its button for the menu, once there's something on it      stories.stop()   play.js calls it whenever the view changes
//   stories.tap(e)   any tap or pinch (main.js, before voice.skip())      stories.update(dt)   before tock.update()      stories.draw()   screen.js: the whole picture, while a story is told on a screen
import * as THREE from 'three';
import { TALES as ONE, HIM } from './tales.js';
import { BOOK2 } from './tales2.js';
import { near } from './board.js';
import { Chess } from './lib/chess.js';

const V = (a) => new THREE.Vector3(...a), UP = V([0, 1, 0]), ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'], TALES = [...ONE, ...BOOK2], ALL = TALES.length, HALF = ONE.length, LAST = HALF - 1, BOOKS = ["Old Tock's Stories", 'The Three Spare Gears'], DIM = 0.5, WARM = 0.4, EVERY = 2; // EVERY: games or trainings between two stories. On a test link the next one is always ready, the last one too

export function createStories({ scene, camera, renderer, board, tock, ui, voice, sfx, hall, party, shake, save, inVR, home, enter, menu, start, match, stage, page, plate, goals, postcard }) {
  let S = { told: 0, since: 0, ...save.json('stories', {}) }, on = false, tale = null, lines = [], n = 0, asking = false, over = null, there = false, dim = 0, nudge = 0, bird = -1, hushed = false, age = 0, book = 0, table = null; // book: the page that is open, 0 or 1. table: what stood on the board before a story put its own pieces there
  const champion = () => match().wins('zenith').won > 0 || !save.writing, next = () => (S.told < LAST || (S.told === LAST && champion()) || (S.told >= HALF && S.told < ALL && (test || goals().done(S.told - HALF))) ? S.told : -1);
  const test = !save.writing, need = () => (test || S.told >= HALF ? 0 : S.told ? EVERY : 1), left = () => need() - S.since, fresh = () => (left() > 0 ? -1 : next()), keep = (o) => { S = { ...S, ...o }; save.set('stories', S); settle(); };
  function settle() { tock.spare = [2, 4, 7].filter(n => S.told >= HALF + n).length; postcard.stand(S.told >= ALL); if (S.told >= HALF) goals().begin(); } // what Book Two leaves in the hall: the spare gears in his chest, and the postcard

  // ---- on a screen: the page over the hall. His bubble is the card's own, borrowed, so his words and voice work as they always do
  const body = document.body.classList, still = matchMedia('(prefers-reduced-motion: reduce)'), say = document.getElementById('say'), seat = say.parentElement;
  const el = document.createElement('div'); el.id = 'story'; el.innerHTML = '<b class="name"></b><button class="out">Back To The Table</button><div class="tell"><i class="mug"></i><div class="talk"><div class="foot"><span></span><em></em></div><div class="ask"></div></div></div>'; document.body.append(el);
  const $ = (s) => el.querySelector(s), mug = $('.mug'), talk = $('.talk'), ask = $('.ask'); $('.out').onclick = () => { sfx.click(); end(false); };
  const face = new THREE.PerspectiveCamera(38, 1, 0.1, 60), hole = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => new THREE.Vector2(...p))); hole.holes.push(new THREE.Path().absarc(0, 0, 0.98, 0, Math.PI * 2, true));
  const mask = new THREE.Mesh(new THREE.ShapeGeometry(hole, 32), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); mask.position.z = -0.12; mask.scale.setScalar(0.12 * Math.tan(19 * Math.PI / 180)); mask.renderOrder = -1e3; mask.visible = false; // it only fills the depth of the corners, so his face is drawn round
  face.position.set(0, 1.36, 0.1); face.lookAt(0, 1.3, -0.7); face.add(mask); scene.add(face);

  // ---- the view, on a screen: from where it was, over to him, and to and fro with the story
  const from = { p: V([0, 0, 0]), q: new THREE.Quaternion(), lens: 50, low: 0 }, goal = { p: V([0, 0, 0]), q: new THREE.Quaternion(), lens: 50, low: 0 }, m4 = new THREE.Matrix4(); let k = 1, secs = 1, lens = 50, low = 0; // low: how far below the middle the page's own middle is, to leave room for the bubble
  function drift(view, down) {
    from.p.copy(camera.position); from.q.copy(camera.quaternion); from.lens = lens; from.low = low; goal.p.set(...view.there[0]); goal.q.setFromRotationMatrix(m4.lookAt(goal.p, V(view.there[1]), UP)); goal.lens = view.lens; goal.low = down; k = still.matches ? 1 : 0; secs = 1.2 + from.p.distanceTo(goal.p) * 0.32;
  }
  function look(dt) {
    k = Math.min(1, k + dt / secs); const e = ease(k), a = innerWidth / innerHeight; camera.position.lerpVectors(from.p, goal.p, e); camera.position.y += Math.sin(e * Math.PI) * Math.min(0.35, from.p.distanceTo(goal.p) * 0.08); camera.quaternion.slerpQuaternions(from.q, goal.q, e); lens = from.lens + (goal.lens - from.lens) * e; low = from.low + (goal.low - from.low) * e;
    camera.aspect = a; camera.fov = 2 * Math.atan(Math.tan(lens * Math.PI / 360) * Math.min(1.7, Math.max(1, 1.25 / a))) * 180 / Math.PI; camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * low, innerWidth, innerHeight); camera.updateProjectionMatrix(); // an upright page sees a taller piece of the hall
  }

  // ---- the pieces and the postcard a story needs
  const letter = ({ type, color }) => (color === 'w' ? type.toUpperCase() : type);
  function setting(t) { if (t.board) board.set(t.board === 'start' ? start() : Object.fromEntries(new Chess(t.board).board().flat().filter(Boolean).map(q => [q.square, letter(q)]))); postcard.hold(!!t.card); }

  // ---- telling one. done(told) runs when it's over: told = he got to the end
  function tell(i, done) {
    party.stop(); shake.stop(); tale = TALES[i]; lines = tale.say.map((s, j) => (tale.earned && j === tale.say.length - 1 && champion() ? tale.earned : s)); over = done; n = -1; age = 0; asking = there = false; lens = Math.min(75, Math.max(20, camera.fov)); low = 0; const p = camera.position.clone(), q = camera.quaternion.clone();
    if (tale.board) { table = { near, had: Object.fromEntries(Object.entries(board.things).map(([s, o]) => [s, letter(o.userData)])) }; board.sit('w'); }
    setting(tale); stage(true); on = true; nudge = 0; hall.sound.duck(0.45, 1.2); tock.react('nod'); ui.hide();
    if (!inVR()) { document.getElementById('card').classList.remove('long'); document.activeElement?.blur?.(); body.add('telling'); talk.prepend(say); ask.replaceChildren(); $('.name').textContent = tale.title; home(); camera.position.copy(p); camera.quaternion.copy(q); drift(HIM, 0.02); look(0); }
    step();
  }
  function step() {
    n++; const last = n === lines.length - 1, W = tale.while, was = there; there = !!W && n >= W[0] && n <= W[1]; ui.say(lines[n]);
    if (there && !was) { tock.lookAt(V(tale.there[1]), 3.2); tock.react('point', tale.side); } if (there !== was && !inVR()) { there ? drift(tale, 0.1) : drift(HIM, 0.02); } el.classList.toggle('there', there); if (last && !there) tock.mood('happy', 4);
    const quiet = !!tale.hush && n >= tale.hush[0]; if (quiet !== hushed) { hushed = quiet; hall.sound.duck(quiet ? 0 : 0.45, 1.5); } if (tale.pop === n) { bird = 0; party.fan.cuckoo(hall.cuckoo, 1); }
    asking = last && !!tale.ask && lines.length === tale.say.length; if (last && !asking && TALES.indexOf(tale) === S.told) keep({ told: S.told + 1, since: 0 }); // he's on the last line: this one is yours now, however you leave
    const total = tale.say.length + (tale.ask ? tale.ask[0][1].length : 0); $('.foot span').innerHTML = Array.from({ length: total }, (_, j) => `<i${j <= n ? ' class="d"' : ''}></i>`).join(''); $('.foot em').textContent = asking ? '' : last ? 'Tap To Finish' : 'Tap For More';
    if (inVR()) plate.show(tale.title, n + 1, total, !asking && (last ? 'The End' : 'Pinch For More')); if (asking) question();
  }
  function question() { // who are you? The answer isn't kept, so it can be asked again
    const buttons = tale.ask.map(([label, rest], i) => ({ label, icon: i ? 'chat' : 'check', kind: i ? 'blue' : 'gold', on: () => { asking = false; ask.replaceChildren(); if (inVR()) ui.show(null); tock.react(i ? 'nod' : 'cheer'); lines = [...lines, ...rest]; step(); } }));
    if (inVR()) return ui.show({ kicker: tale.q?.[0] || 'THE LAST PAGE', title: tale.q?.[1] || 'Is That You?', buttons }); ask.replaceChildren(...buttons.map(b => { const e = document.createElement('button'); e.className = b.kind; e.textContent = b.label; e.onclick = () => { sfx.click(); b.on(); }; return e; }));
  }
  function put() { // everything on the page back where it was
    on = asking = there = hushed = false; tock.tense = 0; postcard.hold(false); el.classList.remove('there'); plate.hide(); hall.sound.duck(1, 1); if (bird >= 0) { bird = -1; hall.pop(0); } if (body.contains('telling')) { body.remove('telling'); seat.append(say); }
  }
  function end(told) { if (!on) return; const done = over; over = null; put(); if (table) { board.sit(table.near); board.set(table.had); table = null; } stage(false); if (!inVR()) home(); tock.react('nod'); done?.(told); }
  function stop() { nudge = 0; page.hide(); if (on) { over = null; put(); table = null; } if (dim) { dim = 0; hall.stage(0, 0, 0); } }
  const onward = () => { if (on && !asking && age > 0.4 && !voice.talking) n < lines.length - 1 ? step() : end(true); }; // while he's talking, a tap only shows the rest of the line (voice.js)
  plate.onPress = (i) => { if (!i) { onward(); voice.skip(); } else end(false); };
  addEventListener('keydown', (e) => { if (!on || inVR() || e.metaKey || e.ctrlKey || e.altKey) return; const press = e.target.closest?.('#story button'); if (e.key === 'Escape') end(false); else if ((e.key === ' ' || e.key === 'Enter') && !press) { e.preventDefault(); onward(); voice.skip(); } else return; e.stopPropagation(); }, true);

  // ---- the button after a game or a training
  function offer(buttons) { // call it once for each game or training that is finished: it counts them, too
    keep({ since: Math.min(need(), S.since + 1) }); return hear(buttons);
  }
  const also = (buttons) => (S.told < HALF ? buttons : hear(buttons));
  function hear(buttons) {
    const i = fresh(); if (i < 0) return buttons; nudge = 3.2;
    return [{ label: 'Hear A Story', icon: 'fire', kind: 'gold', story: true, on: () => { const m = ui.model, first = !S.told; tell(i, (told) => { if (!told) { ui.show(m); ui.say('Another time, then. It will keep.'); return; } ui.show({ ...m, buttons }); ui.say(i === ALL - 1 ? 'Both books, to the very last page. Shall we play?' : i > LAST ? (fresh() < 0 ? 'The next one is waiting for something. Look at *Stories*.' : 'And I have one more, if you like.') : i === LAST ? 'That was the last page. The next story is yours.' : first ? 'That one is yours now. Look for *Stories* on the menu.' : i === LAST - 1 && !champion() ? 'Level 6. Then the last page.' : 'Play me again, and I may think of another.'); }); } }, ...buttons.map(b => ({ ...b, kind: b.kind === 'gold' ? 'blue' : b.kind }))];
  }

  // ---- the page with twelve pictures, one for each book
  function open(words = 'Which one shall I tell again?', b = S.told >= HALF ? 1 : 0) {
    enter('stories'); board.set(start()); board.root.visible = false; book = b; const got = Math.min(HALF, Math.max(0, S.told - b * HALF)), more = HALF - got, ready = more > 0 && fresh() >= 0, touch = inVR() ? 'Touch' : 'Tap';
    page.show(got, inVR(), b, BOOKS[b], b ? BOOK2.map((_, i) => goals().at(i)) : null); const g = b && more ? goals().at(got) : null;
    const body = !more ? [`${touch} a picture to hear it again.`] : b ? (ready ? ['The next one is ready!'] : [`Next: ${g.text}.${g.need > 1 ? ` *${g.have}* of ${g.need}.` : ''}`, `${touch} any story to see its goal.`])
      : [`*${more}* more to come.`, `${touch} a picture to hear it again.`, S.told === LAST && !champion() ? 'Beat *Level 6* to hear the last page.' : ready ? 'The next one is ready!' : `*${left()}* more ${left() === 1 ? 'game or training' : 'games or trainings'} until the next one.`];
    const first = ready ? { label: 'Hear A Story', icon: 'fire', kind: 'gold', on: () => again(S.told) } : g ? { label: g.label, icon: g.icon, kind: 'gold', on: g.go } : null;
    ui.show({ kicker: b ? 'BOOK TWO' : 'STORIES', title: more ? `${NUM[got]} Told` : 'All Twelve Told', icon: 'fire', body, buttons: [...(first ? [first] : []), ...(S.told >= HALF ? [{ label: b ? 'The First Book' : 'The Second Book', icon: 'book', on: () => open(undefined, 1 - b) }] : []), { label: 'Menu', kind: first ? 'blue' : 'gold', on: () => menu() }] });
    ui.say(words);
  }
  function wants(i) { // what a story in Book Two is waiting for
    const g = goals().at(i), go = !g.done && !g.wait && g.go;
    ui.show({ kicker: `BOOK TWO: STORY ${i + 1}`, title: g.done ? 'Goal Done!' : 'To Hear This One', icon: g.done ? 'check' : 'lock', body: [`${g.text}.`, ...(g.done ? ['It opens when the ones before it are told.'] : g.wait ? ['Hear the stories before it first.'] : [g.need > 1 ? `*${g.have}* of ${g.need} so far.` : '', g.more].filter(Boolean))], buttons: [...(go ? [{ label: g.label, icon: g.icon, kind: 'gold', on: go }] : []), { label: 'Back', icon: 'back', on: () => open('', 1) }, { label: 'Menu', on: () => menu() }] });
    ui.say(g.done ? 'You have earned that one. In good time.' : g.wait ? 'One at a time. I have to remember them first.' : 'I would tell you, but I need a little help first.');
  }
  const again = (i) => { page.hide(); board.root.visible = true; tell(i, () => open('Shall I tell another?', i >= HALF || (i === LAST && S.told === HALF) ? 1 : 0)); };
  page.onPress = (k) => { const i = k + book * HALF; if (i < S.told || i === fresh()) again(i); else if (book) wants(k); else ui.say(i === S.told ? 'That one comes next. Patience.' : 'One at a time. I have to remember them first.'); };
  const FACES = (() => { const w = 0.35, x = [-w, w]; return [...x.flatMap(a => [[a, 0.79, 0.12], [a, 1.29, -0.16]]), [-0.2, 1.5, -0.7], [0.2, 1.5, -0.7]]; })(); // what screen.js has to fit on the page: the board of pictures, and his face over it

  return {
    offer, also, settle, setting, open, again, tell, stop, page, get on() { return on; }, get S() { return S; }, get line() { return n; }, get there() { return there; }, get asking() { return asking; }, end,
    button: () => (S.told ? [{ label: S.told >= HALF && fresh() >= 0 ? 'New Story' : 'Stories', icon: 'fire', on: () => open() }] : []),
    pretend(told) { S = { told: Math.min(ALL, Math.max(0, told)), since: 0 }; settle(); }, undo() { if (S.since) keep({ since: S.since - 1 }); }, // pretend: ?story and ?stories. undo: a lost game was taken back
    get framed() { return page.on ? { SEAT: [[0, 1.62, 0.74], [0, 1.06, -0.2]], FACES } : null; },
    tap(e) { if (e?.target?.closest?.('#story button')) return; onward(); }, // e: a tap on the page. In the headset, a pinch
    gaze: () => (on && !inVR() ? (there ? face.position : camera.position) : null),
    update(dt) {
      age += dt; if (nudge > 0 && !shake.on && ui.model?.buttons?.[0]?.story && !voice.talking && (nudge -= dt) <= 0) ui.say('Do you know, that reminds me of something.');
      if (bird >= 0) { bird += dt; const c = bird / 1.6; hall.pop(c < 1 ? ease(c * 6) * ease((1 - c) * 5) : 0); if (c >= 1) bird = -1; }
      if (!on && !dim) return; dim += ((on ? 1 : 0) - dim) * (1 - Math.exp(-dt * (on ? 1.6 : 3))); if (!on && dim < 0.01) dim = 0; if (!party.on || on) hall.stage(dim * DIM, 0, dim * WARM);
      if (!on) return; tock.tense = there ? 0.55 : 1; if (!inVR()) look(dt);
    },
    draw() { // the hall, and then his face in its round window
      renderer.setScissorTest(false); renderer.render(scene, camera); if (!there || k < 0.25) return; const r = mug.getBoundingClientRect(); if (r.width < 4) return; const y = innerHeight - r.bottom;
      renderer.setViewport(r.left, y, r.width, r.height); renderer.setScissor(r.left, y, r.width, r.height); renderer.setScissorTest(true); renderer.autoClearColor = false; mask.visible = true; renderer.render(scene, face); mask.visible = false; renderer.autoClearColor = true; renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
    },
  };
}
