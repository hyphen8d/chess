// Chess With Old Tock: he remembers the games you've played and, now and then, says so. The words are Matthew's to change: he read every line before it went in.
// Only true things: a line is said when the saved games (chess:games), the wins and the notebook prove it. He never says "your first" or "ever", because games
// from before the notebook are only in the score. A mistake comes up only once it's fixed. Nothing here asks the engine or points at a move.
//   const memory = createMemory({ save, book })
//   memory.greet({ id, me })          a new game: a line to say instead of "Again? Splendid.", or null
//   memory.during(game, me, busy)     your move stands: a line, or null. busy: he has just said something useful, so only a lost queen can cut in
//   memory.ending(id, first)          the game is over and in the notebook: a line, or null
//   memory.pretend(7)                 ?recall=7: the next greeting is line 7, with made-up numbers
// Saved: chess:recall (save.js says what is in it).
import { Chess } from './lib/chess.js';
import { LADDER } from './levels.js';
import { WORTH } from './coach.js';
import { today } from './notebook.js';

export const EVERY = 2, RECENT = 8; // a line at every second new game at most (milestones and long gaps may jump in), and never one of the last eight he said
const HALF_HOUR = 18e5, GAP = 7, START = 'abcdefgh';

// ---- numbers in words, as he says them: 21 -> 'twenty-one'
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export const inWords = (n) => (n === 100 ? 'one hundred' : n > 100 ? String(n) : n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));
const Cap = (n) => { const w = inWords(n); return w[0].toUpperCase() + w.slice(1); };

// ---- what he says. The numbers go with his document, "What Old Tock Remembers"
export const LINES = {
  1: () => 'You took my queen last time. I have asked her to be more careful.', 2: () => 'Two games, two queens lost. I have told her to hold on to something.', 3: () => 'My queen came home safe last time. We are both very proud.',
  4: () => 'Beaten by a pawn last time. A pawn! I have told nobody.', 5: () => 'Your knight finished me last time. I never did trust the jumpy ones.', 6: () => 'Last time, your pawn became a queen. I would like to know who approved that.',
  7: (n = 19) => `You needed only ${inWords(n)} moves last time. I have wound clocks that took longer.`, 8: (n = 62) => `${Cap(n)} moves last time! My elbow is still warm.`, 9: () => 'A draw last time. You and I have business to finish.',
  10: () => 'You were ahead of me for a while last time. I did not enjoy it one bit.', 11: (n = 44) => `It took me ${inWords(n)} moves to win last time. You made me earn it.`, 12: () => 'I won the last one. The cat was not impressed.',
  13: () => 'You have beaten me twice in a row. I oiled everything this morning.', 14: () => 'Three wins in a row for you. The cuckoo is getting hoarse.', 15: () => 'Five in a row! I checked my springs. It is not me. It is you.', 16: () => 'You beat me with the Black pieces last time. Now try it with White.',
  17: (level = 1, n = 5) => `Level ${level} again? You have beaten me here ${inWords(n)} times. Be gentle.`, 18: (n = 4, level = 3) => `${Cap(n)} games it took you to beat Level ${level}. You kept coming back. I like that.`,
  19: () => 'Back already? My gears are still warm.', 20: () => 'Third game today! My key is getting dizzy.', 21: () => 'I was still thinking about yesterday\'s game. Sit, sit!',
  22: () => 'There you are! The cat kept your chair warm.', 23: () => 'I know that squeak in the door. Come in, sit down!', 24: () => 'Good to see you! I polished the board, just in case.',
  25: () => 'Three games now, and I have not had one free piece off you. I noticed.', 26: () => 'You used to walk right past a checkmate. Not the last three times.', 27: () => 'Forks used to hide from you. You found the last five on your own.', 28: () => 'Pins used to puzzle you. Five in a row now. I had to look twice.',
  29: () => 'Check used to rattle you. You got out of the last five nicely.', 30: () => 'Loose pieces used to get past you. Not lately. I must tidy up.', 31: (n = 7) => `${Cap(n)} puzzles yesterday, and all on your own. I kept count.`, 32: () => 'I read over our last game. I did not find one slip of yours.',
  33: (n = 50) => `${Cap(n - 1)} games finished. Here comes ${inWords(n)}. I count everything.`, 34: (n = 10) => `You have beaten me ${inWords(n)} times now. I keep the list somewhere safe.`, 35: (n = 8) => `${Cap(n)} wins for you, ${inWords(n)} for me. We are wound exactly the same.`,
  36: () => 'One hundred puzzles in my notebook, all solved on your own. I needed a new page.', 37: () => 'Ten trainings finished. That is a whole row of jewels on my machine.',
  38: () => 'I know this board. We have stood *right here* before.', 39: () => 'Not again! That is *three games in a row*. My poor queen.', 40: (n = 10) => `My notebook says that is *${inWords(n)} queens* you have had off me. ${Cap(n)}!`, 41: () => 'Tucked your king away again. *Four games* running. Good habit.',
  42: () => 'Checkmate! *Three in a row.* Somebody check my springs.', 43: (n = 21) => `Checkmate in *${n}* moves! That is the quickest in my notebook.`, 44: (n = 40, was = 25) => `Checkmate. ${Cap(n)} moves this time, and ${was} last time. You are getting *harder to beat*.`,
};

// ---- reading a kept game without the rules, which is quick enough for all 500: every move with its piece and what it took. at: the board after so many half moves
export function steps(moves, at = Infinity) {
  const on = {}, out = []; [...START].forEach((f, i) => { on[f + 1] = 'w' + 'rnbqkbnr'[i]; on[f + 2] = 'wp'; on[f + 7] = 'bp'; on[f + 8] = 'b' + 'rnbqkbnr'[i]; });
  for (const lan of moves.slice(0, at)) {
    const a = lan.slice(0, 2), b = lan.slice(2, 4), up = lan[4], who = on[a]; if (!who) break; let took = on[b]?.[1] || null, castled = false;
    if (who[1] === 'p' && a[0] !== b[0] && !took) { took = 'p'; delete on[b[0] + a[1]]; } // en passant
    if (who[1] === 'k' && Math.abs(START.indexOf(a[0]) - START.indexOf(b[0])) === 2) { castled = true; const [r, to] = b[0] === 'g' ? ['h', 'f'] : ['a', 'd']; on[to + b[1]] = on[r + b[1]]; delete on[r + b[1]]; }
    delete on[a]; on[b] = who[0] + (up || who[1]); out.push({ lan, color: who[0], piece: who[1], took, up: up || null, castled });
  }
  return { out, board: () => Object.keys(on).sort().map(s => s + on[s]).join() };
}
const list = (g) => g.moves.split(' '), sideOf = (g) => g.side || 'w', turns = (g) => Math.ceil(list(g).length / 2);
// one kept game, from your side of the board. ahead: the most you were up on pieces for a whole move of his, so not in the middle of a trade
export function story(g) {
  const me = sideOf(g), s = steps(list(g)).out, f = { queens: 0, queen: false, up: false, castled: false, ahead: 0, last: s.at(-1)?.piece }; let lead = 0, was = 0;
  s.forEach((m, i) => {
    const mine = m.color === me; lead += (mine ? 1 : -1) * ((m.took ? WORTH[m.took] : 0) + (m.up ? WORTH[m.up] - 1 : 0));
    if (!mine) { f.ahead = Math.max(f.ahead, Math.min(was, lead)); was = lead; return; }
    if (m.took === 'q') { f.queens++; if (s[i - 1]?.took !== 'q' && s[i + 1]?.took !== 'q') f.queen = true; } if (m.up === 'q') f.up = true; if (m.castled) f.castled = true;
  }); return f;
}
// did he get a piece (not a pawn) that you couldn't take back, and that wasn't paid for the move before? This one needs the rules
export function gaveAway(g) {
  const me = sideOf(g), game = new Chess(); let before = null;
  for (const lan of list(g)) {
    const m = game.move(lan); if (m.color !== me && m.captured && WORTH[m.captured] >= 3 && !(before?.captured && WORTH[before.captured] >= WORTH[m.captured]) && !game.moves({ verbose: true }).some(x => x.to === m.to)) return true; before = m;
  } return false;
}
// a skill that used to go wrong and no longer does: the last n answers all on your own, and an old miss before them. A whole day counts together, since two kinds of the same day can't be put in order
export function mended(lines, n) { const L = [...lines].sort((a, b) => a[0] - b[0]); if (L.length <= n) return false; const day = L.at(-n)[0], late = L.filter((l, i) => l[0] >= day || i >= L.length - n), old = L.slice(0, L.length - late.length); return late.every(l => l[1] === 2) && old.some(l => l[1] === 0); }

const dayOf = (at) => Math.floor((at - new Date(at).getTimezoneOffset() * 6e4) / 864e5);
const streak = (games) => { let n = 0; while (n < games.length && games.at(-1 - n).result === 'won') n++; return n; };

export function createMemory({ save, book, now = () => Date.now(), day = today }) {
  let spoke = false, acted = null; // spoke: he has said his one line in this game
  const state = () => ({ last: [], quiet: EVERY, once: [], ...save.json('recall', {}) }), kept = () => book.games().filter(g => typeof g?.moves === 'string' && g.moves), wins = () => save.json('wins', {}) || {};
  const sum = (k) => LADDER.reduce((n, id) => n + (wins()[id]?.[k] || 0), 0), total = () => sum('won') + sum('lost') + sum('drawn');
  // the first line in the list that is true, and that he hasn't said lately. A test gives the words' numbers ([] when there are none), or null. once: a key, for a line said only once
  function choose(tests, S) {
    for (const [id, test, once] of tests) { const key = once?.(); if (S.last.includes(id) || (key && S.once.includes(key))) continue; let a = null; try { a = test(); } catch (e) {} if (a) return { id, key, words: LINES[id](...a) }; } return null; // a kept game he can't read is one he doesn't talk about
  }
  const said = (S, c) => ({ ...S, last: [...S.last, c.id].slice(-RECENT), once: c.key ? [...S.once, c.key] : S.once });
  const yes = (v) => (v ? [] : null);

  function greet({ id, me }) {
    spoke = false; if (acted) { const l = LINES[acted]?.() || null; acted = null; return l; } if (!save.writing) return null;
    const S = state(), games = kept(), last = games.at(-1), t = day(), w = wins()[id] || {}; if (!(w.won || w.lost || w.drawn)) return null; // the first game at a level keeps its own welcome
    let f = null; const how = () => (f ||= last ? story(last) : {}), won = last?.result === 'won', lost = last?.result === 'lost', log = (...kinds) => kinds.flatMap(k => book.log(k)), real = (k) => log(k).filter(l => l[2] === 'g'), read = !games.some(g => g.todo), run = streak(games);
    const seen = () => { const skills = Object.values(save.json('skills', {})?.log || {}).flat().map(l => l[0]), days = Object.keys(save.json('daily', {})?.days || {}).map(Number), trained = (save.json('train', {})?.last || []).map(l => l[0]); return Math.max(-Infinity, ...skills, ...days, ...trained, ...(last ? [dayOf(last.at)] : [])); }, away = t - seen(), gap = () => yes(isFinite(away) && away >= GAP);
    const beaten = () => { // a level that took three games or more, beaten for the first time in one of the last five
      for (const g of games.slice(-5).reverse()) { const v = wins()[g.robot], all = games.filter(x => x.robot === g.robot); if (g.result !== 'won' || !v || all.length !== v.won + v.lost + v.drawn) continue; const n = all.findIndex(x => x.result === 'won') + 1; if (all[n - 1] === g && n >= 3) return [n, LADDER.indexOf(g.robot) + 1]; } return null;
    };
    const yesterday = () => { const logs = Object.values(save.json('skills', {})?.log || {}); if (logs.some(l => l.length >= 30 && l[0][0] >= t - 1)) return null; const L = logs.flat().filter(l => l[0] === t - 1 && l[2] !== 'g'); return L.length >= 5 && L.every(l => l[1] === 2) ? [L.length] : null; };
    const finished = total(), wonAll = sum('won'), lostAll = sum('lost'), top = LADDER.findLastIndex((_, i) => !i || wins()[LADDER[i - 1]]?.won > 0);
    const special = [
      [33, () => ([10, 25, 50, 100].includes(finished + 1) ? [finished + 1] : null), () => `games${finished + 1}`], [34, () => ([10, 25, 50].includes(wonAll) ? [wonAll] : null), () => `wins${wonAll}`],
      [36, () => { const n = Object.values(save.json('skills', {})?.tally || {}).reduce((n, k) => n + (k.puzzles?.[0] || 0), 0); return yes(n >= 100 && n < 150); }, () => 'puzzles100'], [37, () => yes(save.json('train', {})?.n === 10), () => 'train10'],
      ...[22, 23, 24].map(n => [n, gap]).sort(() => Math.random() - 0.5),
    ];
    const usual = [
      [18, beaten, () => `level${beaten()?.[1]}`], [35, () => (wonAll >= 5 && wonAll === lostAll ? [wonAll] : null), () => 'even'], [15, () => yes(run === 5)], [14, () => yes(run === 3)],
      [4, () => yes(won && how().last === 'p')], [5, () => yes(won && how().last === 'n')], [6, () => yes(last && how().up)], [2, () => yes(games.length > 1 && how().queens && story(games.at(-2)).queens)], [1, () => yes(last && how().queen)],
      [26, () => yes(read && mended(real('mate'), 3))], [27, () => yes(read && mended(log('fork'), 5))], [28, () => yes(read && mended(log('pin', 'skewer'), 5))], [29, () => yes(read && mended(log('escape'), 5))], [30, () => yes(read && mended(real('free'), 3))],
      [31, yesterday], [32, () => yes(last && !last.todo && !lost && last.slips?.length === 0 && turns(last) >= 15)], [25, () => yes(games.length > 2 && games.slice(-3).every(g => turns(g) >= 10 && !gaveAway(g)))],
      [7, () => (won && turns(last) <= 25 ? [turns(last)] : null)], [10, () => yes(lost && how().ahead >= 5)], [11, () => (lost && turns(last) >= 40 ? [turns(last)] : null)], [8, () => (last && turns(last) >= 60 ? [turns(last)] : null)], [9, () => yes(last?.result === 'drawn')],
      [13, () => yes(run === 2)], [17, () => (last && last.robot !== id && LADDER.indexOf(id) < top && w.won >= 5 ? [LADDER.indexOf(id) + 1, w.won] : null)], [16, () => yes(won && sideOf(last) === 'b' && me === 'w')],
      [20, () => yes(games.filter(g => dayOf(g.at) === t).length === 2)], [19, () => yes(last && now() - last.at >= 0 && now() - last.at < HALF_HOUR)], [21, () => yes(last && dayOf(last.at) === t - 1)], [12, () => yes(lost)], [3, () => yes(last && !how().queens)],
    ];
    const c = choose(S.quiet + 1 >= EVERY ? [...special, ...usual] : special, S); save.set('recall', c ? { ...said(S, c), quiet: 0 } : { ...S, quiet: Math.min(EVERY, S.quiet + 1) }); return c?.words || null;
  }

  function during(game, me, busy = false) {
    if (spoke || !save.writing || game.isGameOver()) return null; const h = game.history({ verbose: true }), m = h.at(-1); if (!m || m.color !== me) return null;
    const queen = m.captured === 'q'; if (busy && !queen) return null; const S = state(), games = kept(), n = h.length, lans = h.map(x => x.lan);
    const queens = () => h.filter(x => x.color === me && x.captured === 'q').length + games.reduce((k, g) => k + story(g).queens, 0); let q = null;
    const c = choose([
      [40, () => ([10, 25, 50].includes(q ??= queens()) ? [q] : null), () => (queen ? `queens${q ??= queens()}` : null)], [39, () => yes(games.length > 1 && games.slice(-2).every(g => story(g).queens))],
    ].filter(() => queen).concat(queen ? [] : [
      [41, () => yes(/[kq]/.test(m.flags) && games.length > 2 && games.slice(-3).every(g => story(g).castled))],
      [38, () => { if (n < 10 || n > 24) return null; const here = steps(lans).board(); return yes(games.some(g => list(g).length > n && steps(list(g), n).board() === here)); }],
    ]), S); if (!c) return null; spoke = true; save.set('recall', said(S, c)); return c.words;
  }

  function ending(id, first) {
    if (first || !save.writing) return null; const S = state(), games = kept(), g = games.at(-1), prev = games.at(-2); if (!g) return null; const n = turns(g);
    const c = choose(g.result === 'won' ? [
      [43, () => { const old = games.slice(0, -1).filter(x => x.result === 'won').map(turns); return old.length >= 5 && n < Math.min(...old) ? [n] : null; }], [42, () => yes(streak(games) === 3)],
    ] : g.result === 'lost' ? [[44, () => (prev?.result === 'lost' && prev.robot === id && g.robot === id && n >= turns(prev) + 10 ? [n, turns(prev)] : null)]] : [], S); if (!c) return null; save.set('recall', said(S, c)); return c.words;
  }
  return { greet, during, ending, pretend(n) { acted = +n || 1; } };
}
