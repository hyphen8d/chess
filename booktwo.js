// Chess With Old Tock: the goals of Book Two (its stories are in tales2.js). They count from the moment the first twelve stories are told, in any order,
// and never go down. The stories still open one after another, so a goal finished early waits its turn (stories.js).
// The other modules say what happened, in one short call each:
//   goals.train()   goals.played(rec, clean)   goals.daily(day)   goals.puzzle(kind, score)   goals.run(solved)   goals.fixed(fen)
//   goals.at(i) = { text, more, have, need, done, label, go }   the goal of story i, 0 to 11      goals.done(i)
// Two of them are played here: the riddle of the three gears (goals.riddle()) and Mabel's game (goals.mabel()), where you sit on Old Tock's side.
// Saved: chess:book2 (save.js says what is in it).
import { Chess } from './lib/chess.js';
import { NAME } from './coach.js';
import { LADDER } from './levels.js';
import { SKILLS, needOf } from './train.js';
import { MABEL, BOOK2 } from './tales2.js';

export const NEED = { fool: 2, daily: 3, gear: 8, level: 3, run: 12, fix: 3, top: 5 }; // how much each goal asks for, in one place
const RIDDLE = 7, LAST = 11, GEARS = ['E L', 'B', 'M A'], ANSWER = ['M A', 'B', 'E L']; // the stories that need them, and the gears in the order he found them
const pick = (a) => a[Math.floor(Math.random() * a.length)], place = (fen) => fen.split(' ').slice(0, 4).join(' ');

export function createGoals({ board, ui, control, tock, sfx, engine, later, save, rulesFor, apply, enter, menu, book, quest, stories, start, go }) {
  const load = () => ({ train: 0, fool: 0, daily: [], gear: null, clean: 0, run: 0, riddle: 0, white: 0, black: 0, fix: [], top: 0, mabel: 0, ...save.json('book2', {}) });
  let S = load(), turn = 0, game = null, hints = 0; const live = () => !save.writing || stories().S.told >= 12;
  const put = (o) => { S = { ...S, ...o }; save.set('book2', S); }, soon = (secs, fn) => { const t = turn; later(secs, () => { if (t === turn) fn(); }); };
  // the skill that needs it most, picked once, when the book begins
  function skill() {
    if (!S.gear) { const day = quest().today(), lines = (s) => s.kinds.flatMap(k => book.log(k)).sort((a, b) => a[0] - b[0]), s = SKILLS.map((s, i) => [needOf(lines(s), day, quest().solved(s.kinds)) - i * 0.001, s]).sort((a, b) => b[0] - a[0])[0][1]; if (!live()) return s; put({ gear: { id: s.id, n: 0 } }); }
    return SKILLS.find(s => s.id === S.gear.id) || SKILLS[0];
  }
  const own = () => Math.min(NEED.gear, S.gear?.n || 0), kindOf = (s) => pick(s.kinds);

  const LIST = [
    () => ({ text: 'Finish the first book', have: 1, need: 1 }),
    () => ({ text: 'Finish one Train', more: 'The gold button on the menu. About ten minutes.', have: S.train, need: 1, label: 'Train', icon: 'key', go: go.train }),
    () => ({ text: `Take ${NEED.fool === 2 ? 'two' : NEED.fool} of my pieces with your bishops in one game`, more: 'Pawns count, too.', have: S.fool, need: NEED.fool, label: 'Play', icon: 'tock', go: go.play }),
    () => ({ text: `Solve the Daily Puzzle on ${NEED.daily} days`, more: 'They don\'t have to be in a row.', have: S.daily.length, need: NEED.daily, label: 'Daily Puzzle', icon: 'calendar', go: go.daily }),
    () => { const s = skill(); return { text: `Solve ${NEED.gear} puzzles without help: ${s.name}`, more: 'That is the skill that needs it most.', have: own(), need: NEED.gear, label: 'Practice', icon: s.icon, go: () => go.practise(kindOf(s), s.name) }; },
    () => ({ text: `Win at Level ${NEED.level} or higher without Take Back`, more: 'Take Back counts when the coach offers it, too.', have: S.clean, need: 1, label: 'Play', icon: 'tock', go: go.play }),
    () => ({ text: `Solve ${NEED.run} in one Beat The Clock`, more: S.run ? `Your best so far: *${S.run}*.` : 'Three minutes, and three misses.', have: S.run, need: NEED.run, label: 'Beat The Clock', icon: 'clock', go: go.run }),
    () => ({ text: 'Put the three gears in order', more: 'They spell a name.', have: S.riddle, need: 1, label: 'Solve The Riddle', icon: 'gear', wait: stories().S.told < 12 + RIDDLE && save.writing, go: () => api.riddle() }),
    () => ({ text: 'Win one game as White and one as Black', more: `White: ${S.white ? '*won*' : 'not yet'}. Black: ${S.black ? '*won*' : 'not yet'}.`, have: S.white + S.black, need: 2, label: 'Play', icon: 'tock', go: go.play }),
    () => ({ text: `Fix ${NEED.fix === 3 ? 'three' : NEED.fix} of your own mistakes`, more: 'After a game, press Review Game, then Fix It.', have: S.fix.length, need: NEED.fix, label: go.reviewing() ? 'Review Last Game' : 'Play', icon: go.reviewing() ? 'chat' : 'tock', go: go.review }),
    () => ({ text: `Win at Level ${NEED.top} or 6`, more: '', have: S.top, need: 1, label: 'Play', icon: 'tock', go: go.play }),
    () => ({ text: 'Find Old Tock\'s move in Mabel\'s game', more: 'No clock, and as many tries as you like.', have: S.mabel, need: 1, label: 'Sit On His Side', icon: 'bishop', wait: stories().S.told < 12 + LAST && save.writing, go: () => api.mabel() }),
  ];
  const at = (i) => { const g = LIST[i](); return { ...g, have: Math.min(g.need, g.have), done: g.have >= g.need }; };

  // ---- the riddle: three gears, tapped in the order that spells her name
  function riddle(got = [], words = 'Three gears, five letters. What do they spell?') {
    enter('quest'); board.set(start()); const left = GEARS.filter(g => !got.includes(g));
    ui.show({ kicker: 'THE THREE SPARE GEARS', title: got.length ? got.join(' ') : 'Put Them In Order', icon: 'gear', body: [got.length ? 'Which one comes next?' : 'Tap the gear that comes first.'], tiles: GEARS.map(g => ({ label: g, icon: 'gear', kind: 'gold', on: left.includes(g) ? () => add([...got, g]) : null })), buttons: [...(got.length ? [{ label: 'Start Over', icon: 'again', on: () => riddle() }] : []), { label: 'Hint', icon: 'hint', on: () => { ui.say(got.length ? 'Try them backward. The last one I found comes first.' : 'I found M A last. Now try it first.'); tock.react('think'); } }, { label: 'Stories', icon: 'back', on: () => stories().open() }] });
    if (words) ui.say(words);
  }
  function add(got) {
    sfx.coin(got.length); if (got.length < GEARS.length) return riddle(got, '');
    if (got.join() !== ANSWER.join()) { const w = got.join('').replace(/ /g, ''); sfx.no(); tock.react('no'); return riddle([], `${w[0]}${w.slice(1).toLowerCase()}? I have never met anybody called that.`); }
    enter('quest'); board.set(start()); put({ riddle: 1 }); sfx.win(); tock.react('cheer'); ui.show({ kicker: 'THE THREE SPARE GEARS', title: 'MABEL', tone: 'win', icon: 'gear', body: ['The three gears spell a name.'], buttons: stories().also([{ label: 'Menu', on: () => menu() }]) }); ui.say('Mabel. *Mabel!* Oh. I remember her.');
  }

  // ---- Mabel's game. Black's side is yours, because it is his
  const K = 'MABEL\'S GAME', best = MABEL.line[0], out = { label: 'Stories', icon: 'back', on: () => stories().open() };
  function light() { const [a, b] = MABEL.last, t = [[a, 'last'], [b, 'last']]; if (hints > 1) t.push([best.slice(0, 2), 'good']); if (hints > 2) t.push([best.slice(2, 4), 'good']); board.trail(t); }
  function card() { ui.show({ kicker: K, title: 'Old Tock\'s Move', icon: 'bishop', body: ['Today you are on his side. You have the *Black* pieces.', 'Mabel\'s queen just took a pawn on g7.'], buttons: [...(hints < 3 ? [{ label: ['Hint', 'Which Piece?', 'Show Me'][hints], icon: 'hint', kind: 'gold', on: hint }] : []), out] }); }
  function hint() { hints++; tock.react('think'); ui.say(hints === 1 ? 'Her queen is a long way from home. Can we bother her?' : hints === 2 ? 'Le fou! It is the *bishop*.' : 'Put him on the glowing square. Yes, right in front of her.'); light(); card(); }
  function ready() { turn++; game = new Chess(MABEL.fen); board.clear(); board.sync(game); light(); card(); control.use(rulesFor(game, { after: answer, wrong: () => { tock.react('no'); ui.say('It cannot go there. Try a glowing square.'); } })); }
  function mabel() { enter('ask'); board.sit('b'); hints = 0; ready(); ui.say('Welcome to my side. Mind the oil. Now, what do I play?'); }
  function answer(m) {
    control.use(null); turn++; board.trail([[m.from, 'last'], [m.to, 'last']]); if (m.lan === best) return found(m);
    ui.show({ kicker: K, title: 'Old Tock\'s Move', body: ['Watch what Mabel does.'], buttons: [] }); ui.say('Hmm. What would Mabel do?'); const t = turn;
    engine.think(game.fen(), { depth: 9 }).then(r => r.best).catch(() => null).then(b => { if (t !== turn) return; soon(0.8, () => {
      let r = null; try { r = b ? apply(game, b) : null; } catch (e) {} if (r) board.trail([[r.from, 'last'], [r.to, 'last']]);
      soon(1.1, () => { sfx.no(); ui.say(pick(['I tried that one on Tuesday.', 'Mabel would like that. We should not.', 'Never mind. I have had nine nights at it.'])); ui.show({ kicker: K, title: 'Not Yet', body: [r?.captured ? `Her ${NAME[r.piece]} takes our ${NAME[r.captured]}.` : 'That lets her get away.'], buttons: [{ label: 'Try Again', icon: 'again', kind: 'gold', on: ready }, out] }); });
    }); });
  }
  function found(m) { // then what happens if she takes him
    put({ mabel: 1 }); board.trail([[m.from, 'good'], [m.to, 'good']]); sfx.win(); tock.react('nod'); tock.mood('wow', 2.4); ui.say('The bishop! The *fool*! Right in front of her queen!'); ui.show({ kicker: K, title: 'That Is The Move!', tone: 'win', icon: 'bishop', body: ['If her queen takes him, watch.'], buttons: [] });
    soon(2.6, () => { apply(game, MABEL.line[1]); soon(1.3, () => { const k = apply(game, MABEL.line[2]); board.trail([[k.from, 'good'], [k.to, 'good']]); tock.react('cheer'); ui.say('And our knight takes her queen. Quick, a stamp!'); ui.show({ kicker: K, title: 'That Is The Move!', tone: 'win', icon: 'bishop', body: ['A bishop for a queen. If she runs instead, something else falls.', 'Old Tock is writing the postcard.'], buttons: stories().also([{ label: 'Look Again', icon: 'again', on: () => mabel() }, { label: 'Menu', on: () => menu() }]) }); }); });
  }

  const api = {
    at, done: (i) => at(i).done, riddle, mabel, BOOK2, get S() { return S; }, stop() { turn++; game = null; }, get game() { return game; }, answer: ANSWER, best,
    begin() { if (save.writing) S = load(); if (live()) skill(); }, // the book is open: he picks the skill
    pretend(o) { S = { ...S, ...o }; }, // for pictures and tests: nothing is saved
    train() { if (live()) put({ train: 1 }); },
    daily(day) { if (live() && !S.daily.includes(day) && S.daily.length < NEED.daily) put({ daily: [...S.daily, day] }); },
    puzzle(kind, score) { if (live() && score === 2 && own() < NEED.gear && skill().kinds.includes(kind)) put({ gear: { ...S.gear, n: S.gear.n + 1 } }); },
    run(n) { if (live() && n > S.run) put({ run: n }); },
    fixed(fen) { const p = place(fen); if (live() && !S.fix.includes(p) && S.fix.length < NEED.fix) put({ fix: [...S.fix, p] }); }, // the same mistake counts once
    played(rec, clean) { // a finished game: { robot, moves, side, result }. clean: no Take Back in it
      if (!live()) return; const g = new Chess(), me = rec.side === 'b' ? 'b' : 'w', o = {}, level = LADDER.indexOf(rec.robot) + 1; let n = 0;
      try { for (const x of rec.moves) { const m = g.move(x); if (m.color === me && m.piece === 'b' && m.captured) n++; } } catch (e) { return; }
      if (n > S.fool) o.fool = Math.min(n, NEED.fool); if (rec.result === 'won') { o[me === 'w' ? 'white' : 'black'] = 1; if (level >= NEED.top) o.top = 1; if (level >= NEED.level && clean) o.clean = 1; } if (Object.keys(o).some(k => o[k] !== S[k])) put(o);
    },
  };
  return api;
}
