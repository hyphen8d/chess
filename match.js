// Chess Quest: a full game against Old Tock, as White or Black. He has six levels (levels.js), easiest first, and beating
// one opens the next. He picks his moves the way brain.js says. With the coach on, Old Tock also stops you before a big
// mistake and says why (coach.js). The game is kept (chess:game) until it ends, so taking the headset off is fine. Afterwards: review.js.
//   const match = createMatch({ ...the parts play.js has..., rulesFor, apply, enter, menu });   match.pick()   match.open(fresh, 'pip', 'b')   'pip' or 2: the level
import { Chess } from './lib/chess.js';
import { HAND } from './tock.js';
import { judge, NAME, WORTH } from './coach.js';
import { LEVELS, LADDER } from './levels.js';
import { pickMove } from './brain.js';
import { createReview, tell } from './review.js';
import { praise } from './celebrate.js';
import { plan } from './voice.js';
import { createBoast } from './boast.js';
import { winning, day } from './trophies.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], TOCK = LEVELS.tock.name;
// if the engine can't run on this device: take the best piece on offer, or play anything legal
export function simpleMove(game, rnd = Math.random) { const ms = game.moves({ verbose: true }); return ms.map(m => ({ m, v: (m.captured ? WORTH[m.captured] : 0) + rnd() })).sort((a, b) => b.v - a.v)[0].m.lan; }

// why a game is a draw, in his words
export const drawWhy = (game) => (game.isStalemate() ? 'Stalemate: no legal move, but no check.' : game.isThreefoldRepetition() ? 'The same position came up three times.' : game.isInsufficientMaterial() ? 'Nobody can win from here.' : 'Fifty moves each, with no capture and no pawn move.');

export function createMatch({ board, ui, control, tock, sfx, engine, later, save, rulesFor, apply, enter, menu, closer, reactions, inVR, practise, party, shake, trophies, book, train, stories, memory, goals }) {
  const boast = createBoast({ ui, tock, trophies, inVR }); let id = 'tock', robot = LEVELS.tock, me = 'w'; const seen = new Map(); // seen: what the engine said about each position of this game, for the review
  let game = null, turn = 0, note = null, rules = null, before = null, find = null, again = null, rewound = false; // rewound: Take Back was used in this game. find: the last of your moves the coach liked. again: ?win= only, false = play the first win's celebration, true = a later one's. turn: goes up whenever something changes, so a late answer can tell it is late
  const wins = (who = id) => ({ won: 0, lost: 0, drawn: 0, ...save.json('wins', {})[who] }), open_ = (i) => i <= 0 || !save.writing || wins(LADDER[i - 1]).won > 0; // beat one level to open the next (test links: all of them)
  const coaching = () => save.json('coach', true) !== false, DEPTH = 9; // how far the coach looks
  const saved = () => { const m = save.json('game', null)?.moves; return Array.isArray(m) && m.length ? m : null; }, savedRobot = () => { const r = save.json('game', null)?.robot; return saved() && LEVELS[r] ? r : null; }, savedSide = () => (save.json('game', null)?.side === 'b' ? 'b' : 'w');
  const keep = () => save.set('game', { robot: id, moves: game.history({ verbose: true }).map(m => m.lan), side: me, ...(rewound ? { back: true } : {}) }); // a finished game too, until over() has counted it: leave before that and Continue brings you to the win
  function settle() { // about to start another game: if the kept one was finished but never counted (you left right after the last move), count it now
    const old = save.writing && saved(), r = savedRobot(), g = new Chess(); if (!old || !r) return; try { for (const m of old) g.move(m); } catch (e) { return; } if (!g.isGameOver()) return;
    const side = savedSide(), won = g.isCheckmate() && g.turn() !== side, kind = won ? 'won' : g.isCheckmate() ? 'lost' : 'drawn', rec = { robot: r, moves: old, side, result: kind };
    goals().played(rec, !save.json('game', null)?.back); count(kind, 1, r); save.set('game', null); save.set('review', rec); book.finished(rec, new Map()); if (won) trophies.award(r, g.history({ verbose: true }).at(-1), Math.ceil(old.length / 2));
  }
  // the colour you like for a new game: 'w', 'b' or 'any'. sideRow: the choice, for a card
  let liked = save.json('side', 'w'); const like = (s) => { liked = s; save.set('side', s); }, other = () => (me === 'w' ? 'b' : 'w'), COLOUR = { w: 'White', b: 'Black' };
  const sideRow = (again) => ({ label: 'You Play', icon: 'king', options: [['w', 'White'], ['b', 'Black'], ['any', 'Surprise Me']].map(([s, label]) => ({ label, sel: s === liked, on: () => { like(s); again({ w: 'White moves first.', b: 'Black it is. I move first.', any: 'I shall toss a gear for it.' }[s]); } })) });
  const soon = (secs, fn) => { const t = turn; later(secs, () => { if (t === turn && game) fn(); }); };
  const points = () => { let n = 0; for (const r of game.board()) for (const q of r) if (q) n += q.color === me ? WORTH[q.type] : -WORTH[q.type]; return n; };
  const said = (who, m) => { const t = tell(m); return { icon: { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[m.piece], label: `${who} Moved`, text: t[0].toUpperCase() + t.slice(1) }; }; // the last move, as a tip on the card
  const VS = () => `${robot.name}: ${robot.label}`.toUpperCase();
  const kingOf = (c) => game.findPiece({ type: 'k', color: c })[0];
  function trail(more = []) { const m = game.history({ verbose: true }).at(-1), t = m ? [[m.from, 'last'], [m.to, 'last']] : []; if (game.inCheck()) t.push([kingOf(game.turn()), 'bad']); board.trail([...t, ...more]); }

  // Hint: first which piece, then where. Asked of the engine only when you want it.
  let tips = 0, asked = null, excused = false; // excused: he has told you this game that his engine is stuck
  function hint() {
    if (game?.turn() !== me) { ui.say('One moment. I am looking at your move.'); return; } // the card still shows Hint right after your move
    const t = turn; tock.react('think'); asked ||= before || look(game.fen());
    asked.then(a => { if (t !== turn || !game) return; const b = a?.r.best; if (!b) { asked = before = null; ui.say('Hmm. No idea just yet.'); return; } const nm = NAME[game.get(b.slice(0, 2)).type]; book.hinted(game.fen());
      if (++tips === 1) ui.say(`I like your ${nm} on *${b.slice(0, 2)}*. Where could it go?`); else ui.say(`Try your ${nm} to *${b.slice(2, 4)}*.`); trail([[b.slice(0, 2), 'good'], ...(tips > 1 ? [[b.slice(2, 4), 'good']] : [])]); if (tips === 1) card(); });
  }
  function card() {
    const goal = train().look(game, me), mine = game.turn() === me, p = points(), n = game.history().length, k = n - (me === 'b' ? 1 : 0); // k: moves since your first turn, so there is something of yours to take back
    ui.show({ kicker: goal.kicker || VS(), title: !mine ? `${robot.name} Is Thinking` : game.inCheck() ? 'You Are In Check' : 'Your Move', tone: mine ? null : 'him', icon: mine ? null : 'key', tips: note ? [note] : [], body: [...(note ? [] : [`You play ${COLOUR[me]}. White goes first.`]), ...(inVR() && !goal.goal ? [p > 0 ? `You are *${p} ahead* on pieces.` : p < 0 ? `He is *${-p} ahead* on pieces.` : 'Pieces are even.'] : [])], lead: p, goal: goal.goal,
      buttons: [...(mine && !game.isGameOver() ? [{ label: tips ? 'Show Me' : 'Hint', kind: 'gold', on: hint }] : []), ...(k > 1 || (k > 0 && mine) ? [{ label: 'Take Back', on: back }] : []), ...(!inVR() ? [] : [...(n ? [{ label: 'New Game', on: sure }] : []), { label: coaching() ? 'Coach Off' : 'Coach On', on: () => { save.set('coach', !coaching()); sfx.click(); ui.say(coaching() ? 'I will speak up before a big mistake.' : 'Not a word from me, then. Good luck.'); if (mine) { before = coaching() ? look(game.fen()) : null; } card(); } }]), { label: goal.goal ? 'Stop Here' : 'Menu', on: () => menu() }] });
  }
  function renew() { // New Game on the menu, on a screen
    const r = savedRobot(); if (!r) return ladder(); ui.show({ kicker: 'NEW GAME', title: 'Start Over?', body: [`Your ${LEVELS[r].label} game will be gone.`], rows: [sideRow(() => renew())], buttons: [{ label: 'Keep Playing', kind: 'gold', on: () => open(false, r) }, { label: 'Start Over', on: () => open(true, r) }, { label: 'Pick A Level', icon: 'tock', on: () => ladder() }, { label: 'Menu', on: () => menu() }] });
  }
  function sure() { // never throw a game away on one press
    const t = ++turn; control.use(null); ui.show({ kicker: 'NEW GAME', title: 'Start Over?', body: ['This game will be gone.'], rows: [sideRow(() => { if (t === turn) sure(); })], buttons: [{ label: 'Keep Playing', kind: 'gold', on: () => { if (t === turn) go(); } }, { label: 'Start Over', on: () => open(true, id) }] });
  }
  function back() { // his last move and yours
    turn++; rewound = true; if (game.turn() === me) game.undo(); game.undo(); board.sync(game); note = null; keep(); sfx.click(); ui.say(pick(['Rewinding. I am good at that.', 'Of course. Take another look.', 'Tick, tock, back we go.'])); go();
  }
  // whoever's turn it is, get them going
  function go() {
    turn++; tips = 0; asked = null; shake.stop(); trail(); reactions.thinking(false); reactions.read(game); if (game.isGameOver()) return over(); if (game.turn() === me && train().pause(game, me, () => { if (game) go(); })) { control.use(null); return; } card();
    if (game.turn() === me) { before = coaching() ? look(game.fen()) : null; control.use(rules); return; } // he studies your position while you do
    control.use(null); const t = turn, fen = game.fen(), at = performance.now(), n = game.moves().length, ply = game.history().length; reactions.thinking(true);
    engine.think(fen, { depth: robot.depth, lines: n }).then(r => pickMove(robot, fen, r.lines, { ply, last: game?.history({ verbose: true }).at(-1)?.lan })?.move).catch(() => null).then(move => {
      if (t !== turn) return; const wait = Math.max(0.05, 0.9 + Math.random() * 0.7 - (performance.now() - at) / 1000);
      soon(wait, () => { let m; try { m = apply(game, move || simpleMove(game), false, true); } catch (e) { m = apply(game, simpleMove(game), false, true); } note = said(robot.name, m); keep(); comment(m); if (engine.stuck && !excused && !game.isGameOver()) { excused = true; ui.say('*My thinking gears are stuck.* I will play simple moves until they turn again.'); } turn++; soon(HAND.done, go); });
    });
  }
  const look = (fen) => engine.think(fen, { depth: DEPTH, lines: 1 }).then(r => { seen.set(fen, r); return { fen, r }; }).catch(() => null);
  // your move is on the board: say something useful about it, or hold everything if it is a big mistake
  async function weigh(m) {
    const t = turn, seen = before, fen = game.fen(), on = (busy) => { if (t === turn && game) { turn++; const wait = reactions.moved(m, game), old = memory.during(game, me, busy); if (old) ui.say(old); soon(old ? 2.8 : wait, go); } }; // busy: he has just said why it was a good move
    if (!seen || game.isCheckmate()) return on();
    if (!game.isGameOver()) soon(0.6, card); // still waiting for the engine: say that he's thinking
    const [a, b] = await Promise.all([seen, game.isGameOver() ? { r: { lines: [] } } : look(fen)]); if (t !== turn || !game) return; if (!a || !b || a.fen !== m.before) return on();
    const j = judge(a.fen, m.lan, a.r, b.r); api.last = j;
    if (j.grade !== 'blunder') { if (j.why && (j.grade === 'best' || j.grade === 'good')) find = m; if ((j.grade === 'best' || j.grade === 'good') && j.why) { tock.react('nod'); ui.say(j.why); } else if (j.grade === 'best' && Math.random() < 0.25) ui.say(pick(['Precisely the move I feared.', 'Oh, that is a good one.', 'Tidy.'])); return on(!!j.why && j.grade !== 'ok' && j.grade !== 'slip'); }
    turn++; book.caught(a.fen, m, a.r, b.r, j.loss); tock.react('no'); sfx.no(); ui.say('Wait. Are you sure about that one?');
    ui.show({ kicker: `COACH ${TOCK.toUpperCase()}`, title: 'Look Again', body: [j.why], buttons: [{ label: 'Take Back', kind: 'gold', on: () => { rewound = true; game.undo(); board.sync(game); note = null; keep(); ui.say('Good. Take another look.'); go(); } }, { label: 'Keep It', on: () => { ui.say('As you wish.'); go(); } }] });
  }
  function comment(m) {
    const say = robot.say; if (game.isGameOver() || game.history().length < 2) return; if (game.inCheck()) ui.say(say.check);
    else if (m.captured) ui.say(pick(say.take).replace('{x}', NAME[m.captured]));
    else ui.say(Math.random() < 0.3 ? pick(say.idle) : '');
  }
  const count = (kind, by, who = id) => { const w = wins(who); w[kind] += by; save.set('wins', { ...save.json('wins', {}), [who]: w }); return w; };
  function over() {
    control.use(null); const mate = game.isCheckmate(), won = mate && game.turn() !== me, kind = won ? 'won' : mate ? 'lost' : 'drawn', first = won && (again == null ? !wins().won : !again), w = count(kind, 1), next = LADDER[LADDER.indexOf(id) + 1], say = robot.say; save.set('game', null);
    const moves = game.history({ verbose: true }).map(m => m.lan), rec = { robot: id, moves, side: me, result: kind }; save.set('review', rec); book.finished(rec, seen); goals().played(rec, !rewound); const old = memory.ending(id, first), trained = train().over(game, me), last = game.history({ verbose: true }).at(-1); if (won) trophies.award(id, last, Math.ceil(moves.length / 2));
    const why = drawWhy(game);
    const good = mate && !won ? praise(game, me, find) : ''; if (!won) { if (mate) party.lost(old || `${say.wins} ${good}`); else { tock.react('nod'); ui.say(say.draw); } }
    const card = () => { shake.offer(kind); ui.show({ kicker: VS(), title: won ? 'You Won!' : mate ? `${robot.name} Wins` : 'Draw', tone: won ? 'win' : mate ? 'him' : null, body: [mate ? `Checkmate in *${Math.ceil(moves.length / 2)}* moves.` : why, ...(good ? [`What you did well: ${good[0].toLowerCase()}${good.slice(1)}`] : []), first && next ? `*${LEVELS[next].label}* is open. He plays smarter there.` : first ? 'You have beaten every level!' : `Won ${w.won}, lost ${w.lost}, drawn ${w.drawn}.`],
      buttons: (trained ? (b) => b : stories().offer)([...(trained ? [trained] : []), { label: 'Review Game', kind: trained ? 'blue' : 'gold', icon: 'chat', on: () => review.open(rec, seen) }, ...(won && next ? [{ label: `Next: ${LEVELS[next].label}`, kind: first && !trained ? 'gold' : 'blue', on: () => open(true, next) }] : []), { label: 'Play Again', kind: trained || (won && first && next) ? 'blue' : 'gold', on: () => open(true, id) }, { label: `Play As ${COLOUR[other()]}`, icon: 'king', on: () => { like(other()); open(true, id); } }, ...(won ? boast.button(id, { move: winning(last), day: day() }) : []),
        ...(won ? [] : [{ label: 'Take Back', on: () => { count(kind, -1); save.set('review', null); book.undo(); if (!trained) stories().undo(); back(); } }]), { label: 'Menu', on: () => menu() }]) }); };
    if (!won) return card(); // a win is celebrated first, then the card comes
    party.win({ id, first, king: kingOf(game.turn()), line: old || pick(say.beaten), done: card }); ui.show({ kicker: VS(), title: 'Checkmate!', tone: 'win', body: [inVR() ? 'Pinch to skip.' : 'Tap to skip.'], buttons: [] });
  }
  // the ladder: every level, with the ones you have not reached yet greyed out
  function ladder(words = '') {
    enter('ladder'); const at = LADDER.findLastIndex((_, i) => open_(i)), going = savedRobot();
    const piece = (i) => { const p = trophies.icon(LADDER[i]); return p[0].toUpperCase() + p.slice(1); };
    ui.show({ kicker: 'PLAY A GAME', title: 'Pick A Level', ladder: true, // each level wears the trophy it gives
      tiles: LADDER.map((r, i) => { const R = LEVELS[r], ok = open_(i), w = wins(r), now = r === going || (!going && i === at); return { label: R.label, sub: !ok ? `Beat ${LEVELS[LADDER[i - 1]].label}` : r === going ? `Continue As ${COLOUR[savedSide()]}` : now && !w.won ? `${R.tag}. Win The ${piece(i)}.` : R.tag, icon: trophies.icon(r), tint: trophies.tint(r), end: w.won ? `Won ${w.won}` : ok ? '' : 'Locked', tick: w.won > 0, kind: now ? 'gold' : 'step', on: ok ? () => (going && r !== going ? swap(r, going) : open(false, r)) : null }; }),
      rows: [sideRow(ladder)], buttons: [...(trophies.any ? [{ label: 'Trophies', icon: 'cup', on: () => cups() }] : []), { label: 'Menu', on: () => menu() }] });
    ui.say(words || (going ? 'One game at a time. That is the rule of the hall.' : at ? 'How tightly shall I wind my springs?' : 'Start here. I will go easy.'));
  }
  // your trophies up close: they live over the fireplace, which is a long way to read an engraving from
  function cups() {
    enter('trophies'); board.clear(); ui.show({ kicker: 'YOUR TROPHIES', title: 'Over The Fireplace', body: ['Pick one to see it up close.'], tiles: LADDER.map((r, i) => { const got = trophies.has(r); return { label: LEVELS[r].label, sub: got ? trophies.note(r)?.move || 'Won' : `Beat ${LEVELS[r].label}`, icon: got ? trophies.icon(r) : 'lock', kind: 'gold', on: got ? () => cup(r) : null }; }), buttons: [{ label: 'All Levels', icon: 'list', on: () => ladder() }, { label: 'Menu', on: () => menu() }] });
    ui.say('They stand on the shelf over the fireplace, to your left.'); tock.react('point');
  }
  function cup(r) { enter('trophies'); board.clear(); trophies.show(r); sfx.coin(3); ui.show({ kicker: 'YOUR TROPHIES', title: `${LEVELS[r].label} Trophy`, body: trophies.words(r).length ? trophies.words(r) : ['Won before I kept a chisel. Beat this level again and I will engrave it.'], buttons: [{ label: 'All Trophies', icon: 'cup', kind: 'gold', on: () => cups() }, ...boast.button(r), { label: 'Menu', on: () => menu() }] }); ui.say('Polished it myself.'); tock.react('nod'); }
  function swap(r, going) { // never throw a game away on one press
    ui.show({ kicker: 'PLAY A GAME', title: 'Leave Your Game?', body: [`Your ${LEVELS[going].label} game will be gone.`], buttons: [{ label: `Continue ${LEVELS[going].label}`, kind: 'gold', on: () => open(false, going) }, { label: r === going ? 'Start Over' : `Play ${LEVELS[r].label}`, on: () => open(true, r) }, { label: 'Back', on: () => ladder() }] });
  }
  const greet = (k) => (me === 'b' && robot.say[k + 'Black']) || robot.say[k];
  function open(fresh = false, who = null, as = null, line = null) { // as: 'w' or 'b' for this game only, otherwise the colour you like. line: moves already played (test links)
    enter('game'); if (fresh && !line) settle(); game = new Chess(); const old = line || (fresh ? null : saved()); note = null; find = null; again = null; excused = false; rewound = !!old && !line && !!save.json('game', null)?.back; id = (!fresh && savedRobot()) || (LEVELS[who] ? who : LADDER[who - 1] || 'tock'); robot = LEVELS[id]; me = old && !line ? savedSide() : as || (liked === 'any' ? pick(['w', 'b']) : liked === 'b' ? 'b' : 'w'); seen.clear();
    if (old) try { for (const m of old) game.move(m); } catch (e) { game = new Chess(); }
    if (!game.history().length) { save.set('game', null); book.fresh(); }
    const m = game.history({ verbose: true }).at(-1); if (m) note = said(m.color === me ? 'You' : robot.name, m);
    train().ready(game); board.sit(me); board.clear(); board.sync(game); party.prepare(id); engine.start().catch(() => {});
    rules = rulesFor(game, { after(m) { control.use(null); keep(); note = said('You', m); ui.say(''); turn++; weigh(m); },
      wrong(a) { tock.react('no'); ui.say(game.inCheck() ? 'Your king is in check. Move him, block it, or take the attacker.' : game.moves({ square: a }).length ? `The ${NAME[game.get(a).type]} cannot go there. Try a glowing square.` : 'That one is stuck for now. Try another piece.'); } });
    if (old) { ui.say('Welcome back. I kept the board just as it was.'); return go(); }
    const hi = `${memory.greet({ id, me }) || greet(wins().won ? 'again' : 'hello')} *Good luck!*`; ui.say(hi); tock.react(me === 'w' ? 'nod' : 'luck'); // he bows his head to you: on the words themselves, or at once if the first move is his
    if (me === 'w') { go(); soon(Math.max(0.6, plan(hi).words.at(-2) - 0.15), () => tock.react('luck')); } else { card(); control.use(null); soon(1.3, go); }
  }
  const review = createReview({ board, ui, control, tock, sfx, engine, later, save, rulesFor, apply, enter, menu, closer, practise, goals, stories, again: (r) => { const going = savedRobot(); going ? swap(r, going) : open(true, r); } }); // an unfinished game is never thrown away without asking
  const api = { boast, last: null, open, pick: () => ladder(), renew, review, saved, savedRobot, wins, cups, cup, almost(who, later) { open(true, who, 'w', ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6']); again = later; ui.say('One move from beating me. Queen takes f7!'); }, next: () => LEVELS[LADDER.find(r => !wins(r).won)] || null, unlocked: () => LADDER.filter((_, i) => open_(i)), stop() { turn++; game = null; reactions.thinking(false); reactions.read(); review.stop(); }, get game() { return game; }, get robot() { return robot; }, get id() { return id; }, get side() { return me; } }; return api;
}
