// Chess Quest: the chess engine (Stockfish, lib/stockfish/) running in its own worker, so it never holds up
// the picture. Loaded only when first asked for (about 1.2 MB over the network).
//   const e = createEngine(); const r = await e.think(fen, { depth: 10, lines: 1 });   // { best, lines: [{ move, cp, mate, pv }], ms }
// It never keeps anyone waiting for good. If it can't be fetched, or stops answering, think() fails within WAIT and the
// caller goes on without it (match.js plays a simple move). It is fetched again in the background, and used once it's there.
export const WAIT = { load: 8, answer: 20, giveUp: 40, retry: 15 }; // seconds: for the engine to arrive, for one answer, until a download is dropped, until the next try
// a timer that only counts while the page is awake, so an iPad that was asleep doesn't come back to a dead engine
function after(secs, fn) { let left = secs * 1000, was = performance.now(); const id = setInterval(() => { const now = performance.now(); left -= Math.min(now - was, 500); was = now; if (left <= 0) { clearInterval(id); fn(); } }, 250); return () => clearInterval(id); }

export function createEngine() {
  let w = null, ready = null, up = false, stuck = false, late = null, failed = -1e9, clocks = [], queue = Promise.resolve(), waiting = null, lines = [], loadMs = 0;
  const ask = (cmd, until) => new Promise((ok, no) => { waiting = { until, ok, no }; w.postMessage(cmd); });
  const quiet = (p) => { p.catch(() => {}); return p; }; // its failure is dealt with elsewhere
  function reset() { for (const stop of clocks) stop(); clocks = []; w?.terminate(); w = ready = late = waiting = null; up = false; }
  function down(e) { const q = waiting; reset(); stuck = true; failed = performance.now(); q?.no(e); } // it broke: whoever is waiting hears it now
  function start() {
    if (!ready && performance.now() - failed < WAIT.retry * 1000) return quiet(Promise.reject(new Error('engine failed a moment ago')));
    return ready ||= quiet((async () => {
      const t = performance.now(); w = new Worker(new URL('./lib/stockfish/stockfish-19-lite-single.js', import.meta.url));
      w.onmessage = (e) => { const s = String(e.data), m = s.match(/ multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/); if (m) lines[m[1] - 1] = { move: m[4].split(' ')[0], cp: m[2] === 'cp' ? +m[3] : null, mate: m[2] === 'mate' ? +m[3] : null, pv: m[4].split(' ') }; if (waiting && s.startsWith(waiting.until)) { const q = waiting; waiting = null; q.ok(s); } };
      w.onerror = (e) => down(new Error(e.message || 'engine failed to load'));
      late = quiet(new Promise((ok, no) => { const slow = () => { stuck = true; no(new Error('engine is not here yet')); }; if (stuck) slow(); else clocks.push(after(WAIT.load, slow)); })); // once it has failed, nobody waits for it again until it's there
      clocks.push(after(WAIT.giveUp, () => down(new Error('engine did not load'))));
      await ask('uci', 'uciok'); await ask('isready', 'readyok'); for (const stop of clocks) stop(); clocks = []; up = true; stuck = false; loadMs = performance.now() - t;
    })().catch((e) => { if (!up && ready) down(e); throw e; }));
  }
  return {
    start, get loadMs() { return loadMs; }, get stuck() { return stuck; }, // stuck: it can't be used right now
    think(fen, { depth = 10, lines: n = 1 } = {}) {
      const job = queue.then(async () => {
        if (!up) { const s = start(); await (late ? Promise.race([s, late]) : s); }
        w.postMessage(`setoption name MultiPV value ${n}`); w.postMessage(`position fen ${fen}`); lines = []; const t = performance.now(), stop = after(WAIT.answer, () => down(new Error('engine stopped answering')));
        try { const s = await ask(`go depth ${depth}`, 'bestmove'); return { best: s.split(' ')[1], lines: lines.slice(), ms: performance.now() - t }; } finally { stop(); }
      });
      queue = job.catch(() => {}); return job;
    },
    stop() { down(new Error('engine stopped')); stuck = false; failed = -1e9; },
  };
}

// ?engine=1: how fast is it here? Middlegame positions at three strengths, plus the slowest frame meanwhile.
const TEST = ['r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'r2q1rk1/ppp2ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPP2PPP/R2Q1RK1 w - - 0 8', '2r3k1/pp3ppp/4b3/3p4/3N4/4P3/PP3PPP/2R3K1 w - - 0 20'];
export async function speedTest(engine, onStep) {
  const out = []; await engine.start(); onStep(out);
  for (const depth of [8, 12, 14]) { let sum = 0, max = 0; for (const f of TEST) { const { ms } = await engine.think(f, { depth, lines: 3 }); sum += ms; max = Math.max(max, ms); } out.push({ depth, avg: sum / TEST.length, max }); onStep(out); }
  return out;
}
