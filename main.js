// Chess Quest: learn chess across the board from Old Tock, a clockwork coach. Seated, VR first, iPad and
// computer too. So far: the piece refresher, a Free Board and full games against Old Tock.
//
// Who does what: hall.js the hall (room.js, furnish.js, outside.js, ambience.js), pieces.js the chess set, board.js the board, tock.js the coach, voice.js how he talks,
// ui.js the card and speech bubble, control.js picking up and placing, lessons.js the refresher's steps,
// play.js the flow, match.js full games, quest.js the challenges (positions in puzzles.js), daily.js the Daily Puzzle and its streak, run.js Beat The Clock, engine.js Stockfish, save.js saved progress.
// notebook.js what Old Tock remembers: how every skill is going, and every finished game. train.js the gold Train button: a warm up, one skill, a game with one goal. skills.js My Skills, and machine.js the machine with its gears. celebrate.js what happens when you win (sparks.js, fanfare.js its sights and sounds) and trophies.js what you keep. shake.js the handshake when a game is over. reactions.js when Old Tock leans in, watches your hand, drums his fingers or grumbles. stories.js his twelve stories (the words in tales.js and tales2.js, Book Two's goals, riddle and chess game in booktwo.js, Mabel's postcard in postcard.js, the page and the headset's plate in storyboard.js). poke.js what he does when you poke him between games. jokes.js his joke machine, hidden behind his nose (the jokes in jokebook.js). games.js his secret games, hidden behind the key on his head (secret.js): four.js Four In A Row, checkers.js Checkers jack.js Blackjack (its cards in cards.js) cups.js Cups, chimes.js Chimes and colors.js Colors (its cards in colorcards.js, your hand on a screen in colorhand.js), their rules and his play in fourmind.js, checkersmind.js, jackmind.js and colorsmind.js. closer.js Look Closer: shrink and stand on the board. brass.js the look of the card: plates, number wheels, tips. icons.js the card's pictures and rank badges, clock.js the Hint and Take Back buttons on the table, tray.js captured pieces. screen.js the view and the panel on an iPad, phone or computer, front.js the start screen's words, flyby.js the camera behind it, then down into the seat. news.js the What's New card: add a line there with every change.
//
// Test flags (nothing is saved): ?lesson=knight opens one lesson, ?free=1 the Free Board, ?game=1 a new game (1 to 6: the level; add &side=black to play Black), ?quest=pawn (knight, bishop, rook, queen, king, or place for the placement round) a set of challenges, ?daily=5 the Daily Puzzle as if it were day 5 of a streak,
// ?run=1 Beat The Clock, ?train=1 a training, ?skills=1 the skill machine (?skills=fork one gear), ?engine=1 the engine speed test, ?time=night (day, auto) the time of day in the hall (add &sky=1 for a shooting star every few seconds at night), ?hour=21 what the clock says for Auto, ?set=marble (wood, robot, holo) a chess set, ?intro=1 the full swoop into the seat every time,
// ?win=3 one move from beating Level 3 for the first time (1 to 6; add &again=1 for a later win's shorter celebration), ?four=1 Four In A Row, ?checkers=1 Checkers, ?blackjack=1 Blackjack, ?cups=1 Cups, ?colors=1 Colors, ?chimes=1 Chimes, ?story=2 one of his stories (1 to 24: 13 is where Book Two begins), ?stories=5 the stories page with that many told, ?riddle=1 the riddle of the three gears, ?mabel=1 Mabel's game. ?recall=7 a new game that begins with one of his lines about past games (1 to 44, remember.js), ?scarf=1 Old Tock's holiday scarf on any date (0: without it), ?tree=1 the Christmas tree on any date (0: without it), ?lights=1 the holiday lights on any date (0: without them), ?help=1 How It Works (?help=trouble one page of it), ?pointers=1 the buttons he points out, as if you were new, ?jokes=1 his joke machine, starting with joke 1 (jokebook.js).
import * as THREE from 'three';
import { reflections } from './room.js';
import { createHall } from './hall.js';
import { createBoard } from './board.js';
import { createTock } from './tock.js';
import { createUI } from './ui.js';
import { createControl } from './control.js';
import { createClock } from './clock.js';
import { createPlay } from './play.js';
import { createSfx } from './sfx.js';
import { createVoice } from './voice.js';
import { createEngine } from './engine.js';
import { LESSONS, lessonCheck } from './lessons.js';
import { Save } from './save.js';
import { createScreen } from './screen.js';
import { createAround } from './around.js';
import { createFlyby } from './flyby.js';
import { createNews } from './news.js';
import { createFront } from './front.js';
import { createSecret } from './secret.js';
import { createPokes } from './poke.js';
import { createScarf } from './scarf.js';
import { createTree } from './tree.js';
import { createLights } from './lights.js';
import { createGuard } from './guard.js';
import { createPointers } from './pointers.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search);
if (['lesson', 'free', 'game', 'side', 'quest', 'daily', 'run', 'train', 'skills', 'engine', 'time', 'hour', 'set', 'sky', 'intro', 'win', 'four', 'checkers', 'blackjack', 'cups', 'colors', 'chimes', 'story', 'stories', 'scarf', 'tree', 'lights', 'recall', 'help', 'pointers', 'jokes', 'riddle', 'mabel'].some(f => Q.has(f))) Save.off();

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(0.5);
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.02, 60), dolly = new THREE.Group(); dolly.add(camera); scene.add(dolly);
scene.environment = reflections(renderer); scene.environmentIntensity = 0.55;
renderer.domElement.addEventListener('webglcontextrestored', () => { scene.environment = reflections(renderer); }); // the device took the graphics away for a while: these were drawn, not loaded, so draw them again

const sfx = createSfx(), engine = createEngine();
const hall = createHall({ scene, renderer, time: Q.get('time'), often: Q.has('sky') }), board = createBoard(scene), tock = createTock(scene), scarf = createScarf({ scene, tock, wear: Q.get('scarf') }), tree = createTree({ scene, renderer, show: Q.get('tree') }), lights = createLights({ scene, renderer, show: Q.get('lights') });
const ui = createUI({ scene, card: $('card'), bubble: $('say'), onPress: (b) => { sfx.click(); pointers.pressed(b); }, onSay: (s) => voice.say(s), onLayout: () => screen?.layout(), swap: () => screen?.swap() });
const voice = createVoice({ sfx, tock, reveal: (n) => ui.reveal(n) }); // a tap or a pinch anywhere shows the rest of what he's saying
addEventListener('pointerdown', (e) => { play.stories.tap(e); voice.skip(); if (e.target === renderer.domElement) play.shake.press(); play.party.skip(); }, true); addEventListener('keydown', () => play.party.skip()); for (const i of [0, 1]) renderer.xr.getController(i).addEventListener('selectstart', () => { sfx.wake(); if (!(control.hands[i].over?.i >= 0)) play.stories.tap(); voice.skip(); play.party.skip(i); });
const control = createControl({ renderer, scene, camera, dolly, board, ui, sfx });
const clock = createClock({ scene, ui }); control.panels.push(clock); // its Hint and Take Back buttons can be pressed like the card's
let screen = null; const timers = [], later = (secs, fn) => timers.push({ t: secs, fn });
const play = createPlay({ board, ui, control, tock, sfx, voice, engine, hall, later, raise: (cm) => raise(cm), scene, camera, dolly, renderer, clock, home: () => mode === 'vr' ? seat() : screen.frame(), inVR: () => mode === 'vr', V: (x, y, z) => new THREE.Vector3(x, y, z) });

// ---------------------------------------------------------------- where you sit
const EYE = new THREE.Vector3(0, 1.22, 0.47); // where your eyes are in the headset, however tall you are or the chair is (lower = higher table; Colson found 1.34, 0.4 too low and too close)
let lift = THREE.MathUtils.clamp(+Save.json('table', 0) || 0, -20, 20); // the menu's Table Up and Table Down, in cm
addEventListener('resize', () => { if (!renderer.xr.isPresenting) { ui.redraw(); screen.frame(); } });

// ---------------------------------------------------------------- starting and stopping
const fly = createFlyby({ renderer, camera, save: Save, start: $('start'), always: Q.has('intro'), onArrive: () => tock.react('nod') });
const secret = createSecret({ tock, mug: () => screen.mug, face: $('face'), onKnock: () => { pokes.hush(3); play.knock(); } }); const pokes = createPokes({ tock, ui, sfx, play, mug: () => screen.mug, face: $('face'), key: secret }); control.panels.push(...play.games.panels, secret, pokes);
let mode = 'menu', placed = false; screen = createScreen({ renderer, scene, camera, dolly, tock, clock, play, ui, save: Save, mode: () => mode, fly, low: () => scarf.on ? 0.075 : 0 }); fly.settle = () => screen.frame(); const around = createAround({ renderer, camera, screen, play, mode: () => mode });
function begin(m, then = null) { // then: where to go instead of the menu
  mode = m; if (m === 'vr') fly.stop(); sfx.start(); hall.sound.start(sfx.ctx); document.body.classList.toggle('playing', m === 'screen'); $('start').style.display = 'none'; ui.setVR(m === 'vr'); control.setMode(m); placed = false; if (m === 'screen') screen.frame(); else screen.tidy();
  const l = LESSONS.findIndex(x => x.id === Q.get('lesson')); if (Q.has('engine')) play.engineTest(); else if (Q.has('help')) play.help.page(Q.get('help')); else if (Q.has('free')) play.free(); else if (Q.has('recall')) { play.memory.pretend(Q.get('recall')); play.match.open(true); } else if (Q.has('game')) play.match.open(true, Q.get('game'), { black: 'b', white: 'w' }[Q.get('side')]); else if (Q.has('win')) play.match.almost(Q.get('win') || 1, Q.has('again')); else if (Q.has('quest')) play.quest.begin(Q.get('quest')); else if (Q.has('daily')) { play.daily.pretend(+Q.get('daily') || 1); play.daily.open(); } else if (Q.has('run')) play.run.open(); else if (Q.has('train')) play.train.open(); else if (Q.has('skills')) play.skills.open(Q.get('skills')); else if (Q.has('four')) play.games.four.open(); else if (Q.has('checkers')) play.games.checkers.open(); else if (Q.has('blackjack')) play.games.jack.open(); else if (Q.has('cups')) play.games.cups.open(); else if (Q.has('colors')) play.games.colors.open(); else if (Q.has('chimes')) play.games.chimes.open(); else if (Q.has('jokes')) play.jokes.open(+Q.get('jokes')); else if (Q.has('riddle')) play.goals.riddle(); else if (Q.has('mabel')) play.goals.mabel(); else if (Q.has('story') || Q.has('stories')) play.storytime(Q.get('story'), Q.get('stories')); else if (l >= 0) play.lesson(l); else { if (then) { then(); screen.frame(); } else play.menu(true); if (m === 'screen') fly.swoop(); }
}
function leave() { mode = 'menu'; fly.stop(); hall.sound.stop(); timers.length = 0; document.body.classList.remove('playing'); play.leave(); control.setMode('off'); ui.setVR(false); $('start').style.display = ''; screen.frame(); front.show(); guard.look(); }
// sit the player at the table: head at EYE, facing Old Tock (at the start, and when they recentre)
const p = new THREE.Vector3(), f = new THREE.Vector3();
function seat() { camera.getWorldDirection(f); const yaw = Math.atan2(-f.x, -f.z) - dolly.rotation.y; dolly.rotation.y = -yaw; p.copy(camera.position).applyAxisAngle(dolly.up, -yaw); dolly.position.copy(EYE).sub(p); dolly.position.y -= lift / 100; }
function raise(cm) { const was = lift; lift = THREE.MathUtils.clamp(lift + cm, -20, 20); dolly.position.y -= (lift - was) / 100; if (cm) Save.set('table', lift); return lift; }
async function enterVR() {
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
    session.addEventListener('end', leave); camera.clearViewOffset(); await renderer.xr.setSession(session);
    renderer.xr.getReferenceSpace()?.addEventListener?.('reset', () => { placed = false; }); begin('vr');
  } catch (e) { $('xrnote').textContent = 'Could not start VR: ' + e.message; }
}
$('btnVR').onclick = enterVR; $('btnScreen').onclick = () => begin('screen'); $('btnMenu').onclick = leave;
const pointers = createPointers({ save: Save, ui, voice, control, play, screen, fly, around, inVR: () => mode === 'vr', test: Q.has('pointers') });
const news = createNews({ save: Save, button: $('btnNews'), card: $('news'), start: $('start') });
const front = createFront({ save: Save, play, begin }); front.show();
const guard = createGuard({ save: Save, ui, play, note: $('savenote'), mode: () => mode });
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (ok) { document.body.classList.remove('novr'); $('btnVR').disabled = false; front.show(); } }).catch(() => {});

// ---------------------------------------------------------------- loop
const you = new THREE.Vector3(); let last = 0, time = 0, since = 0;
renderer.setAnimationLoop((now) => {
  const raw = now - last; last = now; const dt = Math.min(raw / 1000, 0.05); time += dt; play.frame?.(raw);
  clock.update(dt); play.tray.update(dt); play.closer.update(dt); play.run.update(dt); play.games.update(dt); play.jokes.update(dt); secret.update(dt, fly.flying); play.skills.machine.update(dt);
  if (mode === 'vr' && !placed && camera.position.lengthSq() > 0.01 && ++since > 3) { since = 0; placed = true; play.closer.on ? play.closer.recentre() : seat(); }
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
  dolly.updateMatrixWorld(); control.update(); board.update(dt, time); camera.getWorldPosition(you); voice.update(now); play.reactions.update(dt); play.party.update(dt); play.shake.update(dt); play.stories.update(dt); tock.update(dt, play.stories.gaze() || fly.gaze() || screen.gaze() || you); pokes.update(dt, fly.flying); scarf.update(dt); tree.update(dt); lights.update(dt); fly.update(raw / 1000, mode); around.update(raw / 1000); pointers.update(dt); hall.update(dt, camera);
  if (screen.face()) renderer.render(scene, camera);
});
screen.frame(); board.set({ a1: 'R', b1: 'N', c1: 'B', d1: 'Q', e1: 'K', f1: 'B', g1: 'N', h1: 'R', a2: 'P', b2: 'P', c2: 'P', d2: 'P', e2: 'P', f2: 'P', g2: 'P', h2: 'P', a8: 'r', b8: 'n', c8: 'b', d8: 'q', e8: 'k', f8: 'b', g8: 'n', h8: 'r', a7: 'p', b7: 'p', c7: 'p', d7: 'p', e7: 'p', f7: 'p', g7: 'p', h7: 'p' });

window.__chess = { around, pointers, pokes, scarf, renderer, scene, camera, dolly, board, tock, hall, ui, voice, control, play, screen, fly, news, engine, LESSONS, lessonCheck, begin, leave, seat, get lift() { return lift; }, get mode() { return mode; } };
Object.assign(window.__chess, { tree, lights });
window.loading?.done(); // the start screen's own watch (index.html)
