// Chess Quest: the lessons. Seven on how the pieces move and one on winning (check, checkmate, stalemate), three to five steps each, all played on the board.
// Two kinds of step:
//   coins:  one white piece alone collects every coin. { at, coins, own?: pieces of yours in the way }
//   moves:  a real position (lib/chess.js rules) where one kind of move is the answer.
//           { fen, ok(move), hint, hide?: don't show legal squares, wrong?(from, to, game) -> what Tock says,
//             miss?(game) -> what he says after a legal move that isn't the answer }
// Progress is saved by lesson id and step number (chess:learn), so never add a step to a lesson that is out: it would take its tick away. Make a new lesson.
// lessonCheck() at the bottom proves every step can be solved; the smoke test runs it.
import { Chess } from './lib/chess.js';
import { FILES } from './board.js';

const MATE = (m) => m.san.endsWith('#');
const CHECKED = (g) => g.isStalemate() ? 'Stalemate! He can\'t move, but he is not in check. That is a draw. Try again.' : g.inCheck() ? 'Check, but he has a way out. Try again.' : 'He is not in check yet. Try again.';

export const LESSONS = [
  { id: 'rook', name: 'Rook', say: 'Rooks run in straight lines, as far as they like.', steps: [
    { at: 'a1', coins: ['a6', 'f6'], title: 'Straight Lines' },
    { at: 'd4', coins: ['d8', 'h8', 'h2', 'b2'], title: 'Round The Houses' },
    { at: 'h1', coins: ['e1', 'e5', 'b5', 'b8'], own: ['c1', 'h4', 'e7'], title: 'Mind Your Own Pawns', say: 'Your own pieces block the way. Rooks can\'t jump.' }] },
  { id: 'bishop', name: 'Bishop', say: 'Bishops slide on diagonals. This one stays on light squares for life.', steps: [
    { at: 'f1', coins: ['c4', 'g8'], title: 'Diagonals Only' },
    { at: 'b1', coins: ['e4', 'h7', 'c6', 'a4'], title: 'Zigzag' },
    { at: 'd3', coins: ['f5', 'c6', 'a4'], own: ['e4', 'b5'], title: 'The Long Way', say: 'Two pawns in the way. Find a path around them.' }] },
  { id: 'queen', name: 'Queen', say: 'Rook and bishop in one. Your strongest piece, so keep her safe.', steps: [
    { at: 'd1', coins: ['d7', 'h3'], title: 'Every Direction' },
    { at: 'a1', coins: ['h8', 'h2', 'b8', 'e5'], title: 'Four Corners' },
    { at: 'e4', coins: ['e8', 'a4', 'g6', 'c1', 'h1'], title: 'Clean Sweep' }] },
  { id: 'knight', name: 'Knight', say: 'Two squares, then one to the side. Knights hop over anything.', steps: [
    { at: 'b1', coins: ['c3', 'e4'], title: 'The L Shape' },
    { at: 'g1', coins: ['f3', 'g5', 'e6', 'c5'], own: ['f2', 'g2', 'h2', 'e2'], title: 'Hop The Wall', say: 'Boxed in? Not a knight.' },
    { at: 'd4', coins: ['d5', 'e4'], title: 'So Close, So Far', say: 'Right next door, but a knight needs *three* hops to get there.' }] },
  { id: 'king', name: 'King', say: 'One step in any direction, but never into danger.', steps: [
    { at: 'e1', coins: ['e2', 'f3', 'g2'], title: 'One Step' },
    { fen: '4k3/8/8/8/8/5b2/r7/4K3 w - - 0 1', title: 'Danger Squares', body: ['Step to the only safe square.'], hide: true, ok: () => true, hint: 'The rook covers the whole row above you. Which square does the bishop miss?', wrong: 'guard' },
    { fen: '4k3/8/8/8/7b/8/4P3/3QKB2 w - - 0 1', title: 'Check!', body: ['The bishop attacks your king.', 'Find the only escape.'], hide: true, ok: () => true, hint: 'You can move away, block, or capture. Blocking will not work here. Which square is empty and safe?', wrong: 'guard' }] },
  { id: 'pawn', name: 'Pawn', say: 'Forward one, or two from home. Pawns capture on the diagonal.', steps: [
    { at: 'e2', coins: ['d5', 'e6'], title: 'Walk And Grab', say: 'A pawn can\'t take what is straight ahead. Only diagonals.' },
    { at: 'c2', coins: ['d3', 'e4', 'd5', 'c6'], title: 'Staircase' },
    { fen: '8/3P1k2/8/8/8/8/8/4K3 w - - 0 1', title: 'Reach The End', body: ['A pawn that crosses the board becomes a new piece. Pick one.'], ok: (m) => m.flags.includes('p'), hint: 'Push the pawn to the last row.' }] },
  { id: 'mate', name: 'How To Win', icon: 'target', say: 'The goal of chess is to trap the enemy king. First, attack him. That is *check*.', steps: [
    { fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1', title: 'Say Check', body: ['Attack the black king with your rook.'], ok: (m) => m.san.endsWith('+'), hint: 'Rooks attack in straight lines. Which square lines up with the king?', done: 'Check! He must deal with it at once.' },
    { fen: '6k1/8/8/8/8/8/4BPPP/3r2K1 w - - 0 1', title: 'Get Out Of Check', body: ['Now *you* are in check, and your king has nowhere to go.', 'Block the rook, or take it.'], say: 'Three ways out of check: move away, block, or capture.', ok: () => true, hint: 'Your bishop can do both jobs.', wrong: 'guard', done: 'Safe again. If there is no way out, the game is over.' },
    { fen: '4k3/R7/8/8/8/8/8/1R4K1 w - - 0 1', title: 'Checkmate', body: ['Check, with no way out, is *checkmate*. You win!', 'Find it with your rooks.'], say: 'One rook already shuts him in. Bring the other.', ok: MATE, miss: CHECKED, hint: 'The rook on a7 guards the row in front of him. Attack him along his own row with the other one.', done: 'Checkmate! We never take the king. Trapping him wins the game.' },
    { fen: '5rk1/5pp1/8/7Q/8/3B4/8/6K1 w - - 0 1', title: 'Bring A Friend', body: ['Put your queen right next to the king, where he can\'t take her.', 'It is checkmate in one move.'], say: 'A queen beside the king needs a friend to guard her.', ok: MATE, miss: CHECKED, hint: 'Your bishop looks all the way to h7.', done: 'Checkmate! He can\'t take her, because your bishop is guarding.' },
    { fen: '7k/5K2/8/8/8/8/2Q5/8 w - - 0 1', title: 'Mind The Stalemate', body: ['No legal move, but *not* in check? That is stalemate: a draw.', 'Give checkmate instead.'], say: 'Careful when you are winning. A trapped king must also be in check.', ok: MATE, miss: CHECKED, hint: 'Your queen has to attack him, and he must have no way out. Try the h-file, or right beside him with your king as her guard.', done: 'Checkmate, not stalemate. Now you know how to win!' }] },
  { id: 'special', name: 'Special Moves', say: 'Three rules people forget. Let us wind them back up.', steps: [
    { fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', title: 'Castle Short', body: ['Tuck your king behind the pawns.', 'Move him two squares toward the near rook.'], ok: (m) => m.san.startsWith('O-O') && !m.san.startsWith('O-O-O'), hint: 'Pick up the king, not the rook. Two squares to the right.', done: 'The rook hops over. Neither piece may have moved before.' },
    { fen: '2kr3r/pppq1ppp/2n2n2/2b1p3/6b1/2NPBN2/PPPQPPBP/R3K2R w KQ - 0 1', title: 'Castle Long', body: ['Now go the other way.', 'Two squares toward the far rook.'], ok: (m) => m.san.startsWith('O-O-O'), hint: 'King again, two squares to the left.', done: 'You can\'t castle out of check, or through it.' },
    { fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', title: 'En Passant', body: ['Black\'s pawn just jumped two squares, right past yours. Catch it.'], ok: (m) => m.flags.includes('e'), hint: 'Your pawn on e5 captures diagonally, onto the square he skipped.', done: 'Only on the very next move, or the chance is gone.' }] },
];

const LETTER = { rook: 'R', bishop: 'B', queen: 'Q', knight: 'N', king: 'K', pawn: 'P' };
export const letterOf = (l) => LETTER[l.id];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], LINE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// where a lone white piece can go: coins stop it (it takes them), your own pieces block it
export function reach(ch, s, coins, own = []) {
  const f = FILES.indexOf(s[0]), r = +s[1], out = [], at = (x, y) => x >= 0 && x < 8 && y >= 1 && y <= 8 ? FILES[x] + y : null;
  const walk = (dirs, n) => { for (const [a, b] of dirs) for (let i = 1; i <= n; i++) { const t = at(f + a * i, r + b * i); if (!t || own.includes(t)) break; out.push(t); if (coins.includes(t)) break; } };
  if (ch === 'R') walk(LINE, 7); else if (ch === 'B') walk(DIAG, 7); else if (ch === 'Q') walk([...LINE, ...DIAG], 7); else if (ch === 'K') walk([...LINE, ...DIAG], 1);
  else if (ch === 'N') walk([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], 1);
  else { const a = at(f, r + 1), b = at(f, r + 2), free = (t) => t && !coins.includes(t) && !own.includes(t); if (free(a)) { out.push(a); if (r === 2 && free(b)) out.push(b); } for (const d of [-1, 1]) { const t = at(f + d, r + 1); if (t && coins.includes(t)) out.push(t); } }
  return out;
}
// fewest moves to collect every coin from here, or Infinity when it can't be done any more
export function fewest(ch, s, coins, own = []) {
  let edge = [[s, coins]], seen = new Set([s + coins.join()]);
  for (let n = 0; edge.length; n++) { const next = []; for (const [p, c] of edge) { if (!c.length) return n; for (const t of reach(ch, p, c, own)) { const d = c.filter(x => x !== t), k = t + d.join(); if (!seen.has(k)) { seen.add(k); next.push([t, d]); } } } edge = next; }
  return Infinity;
}
export const par = (l, st) => st.fen ? 1 : fewest(letterOf(l), st.at, st.coins, st.own);

export function lessonCheck() {
  const bad = [], pars = {};
  for (const l of LESSONS) pars[l.id] = l.steps.map((st, i) => {
    const n = par(l, st); if (!isFinite(n)) bad.push(`${l.id} ${i + 1}: can't be solved`);
    if (st.fen) { try { const ms = new Chess(st.fen).moves({ verbose: true }), good = ms.filter(st.ok); if (!good.length) bad.push(`${l.id} ${i + 1}: no right answer`); if (st.hide && new Set(ms.map(m => m.from + m.to)).size !== 1) bad.push(`${l.id} ${i + 1}: expected one legal move, found ${ms.map(m => m.san)}`); } catch (e) { bad.push(`${l.id} ${i + 1}: ${e.message}`); } }
    return n;
  });
  return { bad, pars };
}
