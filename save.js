// Chess Quest: the one door to saved progress.
//   Save.json('learn', {})   Save.set('learn', {...})
// Rules: add new keys to KEYS. Never change what an existing key holds in place: bump SCHEMA and add a step
// to MIGRATE (everything is copied to 'chess:backup' first; a step has to be safe to run on settings that already had it, since Bring It Back can repeat it). Test flags (?lesson, ?free, ?game, ?quest, ?daily, ?run, ?train, ?skills, ?story, ?stories, ?riddle, ?mabel, ?recall, ?help, ?pointers, ?jokes, ?engine, ?time, ?hour, ?intro) call Save.off().
export const KEYS = {
  learn: 'chess:learn', // { rook: [2, 4, null], ... } fewest moves used on each step of each lesson (lessons.js); null = not done yet
  game: 'chess:game',   // { robot: 'tock' (the level, by its key in levels.js), moves: ['e2e4', ...], side: 'b', back: true } the full game being played, or null. back = Take Back was used in it. side = your colour; games kept before you could play Black have none, and were White
  wins: 'chess:wins',   // { tock: { won, lost, drawn }, pip: {...} } for each level played, by its key in levels.js; a level opens once the one before it is beaten
  review: 'chess:review', // { robot, moves, side, result: 'won' | 'lost' | 'drawn' } the last finished game, for Old Tock's review (review.js), or null
  trophies: 'chess:trophies', // { tock: { move: 'Queen takes f7', moves, day } } what is engraved on each level's trophy (trophies.js). day is missing on games won before there were trophies. Which trophies you have comes from wins
  skills: 'chess:skills', // { log: { fork: [[day, 2 alone | 1 helped | 0 missed, from, rating or loss], ...] }, tally: { fork: { puzzles: [right, all], games: [right, all] } }, aided: [...] } how every skill is going (notebook.js). from: q challenge, p practice, d daily, r Beat The Clock, g a real game. aided: help given in the game being played
  train: 'chess:train', // { n: trainings finished, last: [[day, skill], ...], on: { day, skill, warm: [marks], drill: [marks], goal, had: moves made } | null } Train (train.js). on = one left halfway today
  games: 'chess:games', // [{ at, robot, moves: 'e2e4 e7e5 ...', side, result, slips: [[ply, skill, loss, piece]] }, ...] every finished game, oldest first (notebook.js). todo (and aided) = not read yet
  recall: 'chess:recall', // { last: [line numbers, the latest eight], quiet: new games begun since he last remembered one, once: ['wins10', ...] } what Old Tock has said about past games (remember.js)
  side: 'chess:side',   // 'w', 'b' or 'any' (Surprise Me): the colour you like to play in a new full game (match.js)
  coach: 'chess:coach', // false = Old Tock says nothing before a big mistake in a full game
  voice: 'chess:voice', // false = Old Tock's words appear without a sound (voice.js)
  quest: 'chess:quest', // { skill, best: { pawn: 7 }, seen: [ids], set: { rank, ids, marks } | null, miss: { id: [found, day due] }, start: 'rook' } challenges (quest.js)
  daily: 'chess:daily', // { days: { 20444: 2 } } every Daily Puzzle solved, by day number: 2 = alone, 1 = with a hint or a second try (daily.js). The streak is counted from it, and the chess tile on the games hub (hyphen8d/xr) reads it
  run: 'chess:run',     // { best, runs, seen: [ids] } Beat The Clock: most solved in one run, runs finished, positions had lately (run.js)
  set: 'chess:set',     // 'wood', 'marble', 'robot' or 'holo': the pieces on the board (pieces.js)
  table: 'chess:table', // -20..20: how many cm higher (or lower) than usual this player likes the table in VR
  view: 'chess:view',   // 'big' or 'table': the Big Board or the seat across from the robot, on a screen (screen.js)
  intro: 'chess:intro', // the day number of the last full swoop into the seat on a screen: only a short glide for the rest of that day (flyby.js)
  secret: 'chess:secret', // { found: true, four: { won, lost, drawn, level } } the game behind Old Tock's key, once it's found, and how it stands (four.js); liars: from Liar's Dice, taken out in December 2026, left alone; jack: { taught, gears, best, won, lost, tied, bet } Blackjack (jack.js); cups: { best, plays } Cups (cups.js); colors: { taught, won, lost, level } Colors (colors.js); chimes: { best: notes in the longest tune played back, plays } Chimes (chimes.js). level: how tightly he is wound for it
  checkers: 'chess:checkers', // { score: { won, lost, drawn, level }, game: { g: 64 numbers, who, opener, quiet } | null, opener } Checkers, and the game being played (checkers.js)
  news: 'chess:news',   // ['voice', ...] the ids of the What's New lines already seen, for the dot on the start screen (news.js)
  shown: 'chess:shown', // { move: 1, hint: 1, ... } the buttons Old Tock has pointed out, or that you found by yourself (pointers.js)
  stories: 'chess:stories', // { told: how many of Old Tock's stories he has heard to the end, in order (12 is the whole first book, 13 to 24 are Book Two), since: games and trainings finished since the last one } (stories.js)
  book2: 'chess:book2', // { train, fool: most pieces taken with bishops in one game, daily: [days], gear: { id: a skill (train.js), n } | null, clean, run: best Beat The Clock since, riddle, white, black, fix: [positions], top, mabel } how far the goals of Book Two are, counted from the end of the first book (booktwo.js). 1 = done
  jokes: 'chess:jokes', // { told: jokes told so far, heard: [places in jokebook.js, the latest last], stars: [favorites, by the same places, the newest last; missing in saves from the first day] } Old Tock's Dad Jokes, once they're found (jokes.js)
  hall: 'chess:hall',   // { time: 'auto' | 'day' | 'night', clocks, music: 0..4 } the hall's look and background volumes (hall.js). Older saves also hold fire and rain, which nothing reads now
};
export const SCHEMA = 2;
const SETTINGS = ['coach', 'voice', 'set', 'table', 'view', 'hall']; // Start Fresh leaves these alone; every other key counts as progress
const SCHEMA_KEY = 'chess:schema', BACKUP_KEY = 'chess:backup', WRITER_KEY = 'chess:writer'; // writer: which open page saved last, so an older one can tell it has been overtaken
const KEPT_KEYS = ['chess:kept', 'chess:kept2', 'chess:kept3']; // progress put aside by Start Fresh, Load A Copy or Bring It Back, { schema, at, data } each. With all three full, the one with the least in it makes room
const MIGRATE = {
  1: () => {}, // the first layout: nothing to convert
  2: () => { // the hall's time was 'sunset' (the old default), 'night' or 'rain'. Night stays, the others become 'auto'
    const s = ls.getItem(KEYS.hall), v = s && JSON.parse(s); if (v && typeof v === 'object' && v.time !== 'night') ls.setItem(KEYS.hall, JSON.stringify({ ...v, time: 'auto' }));
  },
};

const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })();
let writes = true, seen = ls?.getItem(WRITER_KEY) ?? null, stale = false, onTrouble = null; const me = Math.random().toString(36).slice(2); // seen: the last page to save, as far as this one knows
function mine() { // may this page save? Not once another page has saved since: what this one remembers is older, and would wipe that out
  if (!ls || !writes) return false; const now = ls.getItem(WRITER_KEY); if (now != null && now !== seen) stale = true; if (stale) { onTrouble?.('stale'); return false; }
  if (now !== me) { ls.setItem(WRITER_KEY, me); seen = me; } return true;
}
const full = (name) => { const k = KEYS[name]; if (!k) console.error(`chess save.js: unknown save key "${name}" (add it to KEYS)`); return k; };
export const Save = {
  json(name, fallback = null) { const k = full(name); if (!k || !ls) return fallback; try { const v = ls.getItem(k); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
  set(name, value) { const k = full(name); if (!k || !writes) return; if (!ls) return onTrouble?.('blocked'); try { if (mine()) ls.setItem(k, JSON.stringify(value)); } catch (e) { onTrouble?.('blocked'); } },
  off() { writes = false; },
  // is saving still all right? null, 'blocked' (no storage, or no room) or 'stale' (another page has saved since). guard.js asks, and listens
  check() { if (!writes) return null; if (!ls) return 'blocked'; try { const now = ls.getItem(WRITER_KEY); if (stale || (now != null && now !== seen)) return 'stale'; ls.setItem('chess:probe', '1'); ls.removeItem('chess:probe'); return null; } catch (e) { return 'blocked'; } },
  set onTrouble(f) { onTrouble = f; },
  // Save A Copy and Load A Copy (copy.js): all progress as one object, and back again. fault(): what is wrong with a copy, or null
  copy() { return { app: APP, schema: SCHEMA, at: new Date().toISOString(), data: progress() }; },
  fault(c) {
    if (c?.app !== APP || !Number.isInteger(c.schema) || c.schema < 0 || !c.data || typeof c.data !== 'object' || isNaN(Date.parse(c.at))) return 'other'; if (c.schema > SCHEMA) return 'newer';
    const known = Object.entries(c.data).filter(([k]) => progressKeys().includes(k)); if (!known.length) return 'empty';
    return known.every(([k, v]) => { try { const x = JSON.parse(v); return typeof v === 'string' && (x === null || (k === KEYS.games ? Array.isArray(x) && x.every(g => typeof g?.moves === 'string') : k === KEYS.news ? Array.isArray(x) : k === KEYS.side ? typeof x === 'string' : k === KEYS.intro ? typeof x === 'number' : typeof x === 'object' && !Array.isArray(x))); } catch (e) { return false; } }) ? null : 'other';
  },
  load(c) { return !Save.fault(c) && swap(c.data, c.schema); },
  // Start Fresh (fresh.js). These change only this game's keys (its neighbours share the storage), and then stop all saving, so what is
  // still in memory can't come back: reload the page right after. false = nothing was changed
  get kept() { return KEPT_KEYS.map(slot => { try { const k = JSON.parse(ls.getItem(slot)); return k?.data ? { ...k, slot } : null; } catch (e) { return null; } }).filter(Boolean).sort((a, b) => (a.at < b.at ? 1 : -1)); }, // newest first
  fresh() { return swap({}, SCHEMA); },
  unfresh(slot = Save.kept[0]?.slot) { const k = Save.kept.find(c => c.slot === slot); return !!k && swap(k.data, k.schema, slot); }, // what you have now is kept instead, so this can be undone too
  get writing() { return writes; },
};

const APP = 'chess-with-old-tock', progressKeys = () => Object.keys(KEYS).filter(n => !SETTINGS.includes(n)).map(n => KEYS[n]);
const progress = () => { const was = {}; for (const k of progressKeys()) { const v = ls?.getItem(k); if (v != null) was[k] = v; } return was; };
const played = (d) => Object.keys(d).some(k => d[k] !== 'null' && ![KEYS.intro, KEYS.news, KEYS.side, KEYS.shown].includes(k)); // is there anything in it worth keeping?
const size = (k) => JSON.stringify(k.data).length;
function swap(data, schema, from = null) { // keep a copy of the progress there is now, then put data in its place. from: the slot data came out of, which the copy may have
  let was = null, slot = null, before = null;
  const put = (d) => { for (const k of progressKeys()) ls.removeItem(k); for (const k of progressKeys()) if (d[k] != null) ls.setItem(k, d[k]); };
  try {
    if (!mine()) return false; const now = progress(), kept = Save.kept;
    if (played(now)) slot = from || KEPT_KEYS.find(s => !kept.some(k => k.slot === s)) || kept.sort((a, b) => size(a) - size(b))[0].slot;
    was = now; if (slot) { before = ls.getItem(slot); ls.setItem(slot, JSON.stringify({ schema: SCHEMA, at: new Date().toISOString(), data: was })); } // first the copy: with no room for it, nothing is erased
    put(data); ls.setItem(SCHEMA_KEY, String(schema)); if (from && !slot) ls.removeItem(from); writes = false; return true; // an older copy goes through MIGRATE on the reload
  } catch (e) { try { if (was) put(was); if (slot) { if (before == null) ls.removeItem(slot); else ls.setItem(slot, before); } } catch (e2) {} return false; }
}

(function migrate() {
  if (!ls) return;
  try {
    const from = +ls.getItem(SCHEMA_KEY) || 0; if (from >= SCHEMA) return;
    const data = {}; for (const k of Object.values(KEYS)) { const v = ls.getItem(k); if (v != null) data[k] = v; }
    if (Object.keys(data).length) ls.setItem(BACKUP_KEY, JSON.stringify({ schema: from, at: new Date().toISOString(), data }));
    for (let n = from + 1; n <= SCHEMA; n++) MIGRATE[n]?.();
    ls.setItem(SCHEMA_KEY, String(SCHEMA)); ls.setItem(WRITER_KEY, me); seen = me; // a page still open with the old layout must not save over this
  } catch (e) { console.error('chess save.js: migration failed, old save left as it was', e); }
})();
