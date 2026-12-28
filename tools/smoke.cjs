// Smoke test + perf budget for Chess With Old Tock. Runs headless (no headset, no GPU) in a few minutes, locally or on every pull request (.github/workflows/check.yml).
//
//   node tools/smoke.cjs            (needs Playwright: npm i playwright && npx playwright install chromium)
//   node tools/smoke.cjs 3/4        only part 3 of the 4 in PARTS below. The pull request check runs all the parts side by side
//
// Fails when:
//   - any page throws a JavaScript error or logs a console error
//   - a module is loaded twice under two different URLs
//   - a source file carries a hand-written ?v= number (tools/stamp.cjs adds those on deploy)
//   - saved progress isn't kept, or isn't backed up before a migration
//   - triangles or draw calls per view go over BUDGET below (the Quest 3S draws every view twice)
// If a change needs more, raise BUDGET in the same PR and say why.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const BUDGET = { tris: 177500, calls: 85 }; // per view. 170k without the Christmas tree (tree.js, 5.9k) and the holiday lights (lights.js, 1.3k), both through 26 December 2026: put it back when they go. 2026-12-21: 95k/75 before the furnished hall. Shared out: hall 57k/13, pieces and Old Tock 100k/55, cards and hands the rest
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
// Who tests what when the check is split over several machines. Sized to finish together: software drawing makes each page
// take 10 to 60 s there. A page that isn't listed runs in the last part, so a new one is never skipped.
// Change the number of parts here and in .github/workflows/check.yml together (a mismatch fails).
const PARTS = [
  ['game'],
  ['secret', 'scarf', 'tree', 'lights', 'trouble', 'front', 'progress guard', 'help', 'jokes'],
  ['colors', 'chimes', 'engine', 'saved progress', 'stories'],
  ['notebook', 'train', 'skills', 'pokes', 'lessons', 'recall', 'book two'],
];
const PART = process.argv[2];
if (PART && !PARTS.some((_, i) => PART === `${i + 1}/${PARTS.length}`)) { console.error(`unknown part ${PART}: there are ${PARTS.length} (see PARTS)`); process.exit(1); }
const mine = (name) => { if (!PART) return true; const i = PARTS.findIndex(p => p.includes(name)); return parseInt(PART) === (i < 0 ? PARTS.length : i + 1); };
const fails = [];
const fail = (msg) => { fails.push(msg); console.log('  FAIL ' + msg); };
const ok = (msg) => console.log('  ok   ' + msg);

// 1. no hand-written ?v= numbers in source
function lintVersions() {
  console.log('source: no hand-written ?v= numbers');
  const bad = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (['.git', 'node_modules', 'lib', 'tools', '.github'].includes(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(js|html)$/.test(e.name)) fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (/\.js\?v=/.test(l)) bad.push(`${path.relative(ROOT, p)}:${i + 1}`); });
    }
  })(ROOT);
  if (bad.length) fail(`remove ?v= (the deploy adds it): ${bad.join(', ')}`); else ok('none');
}

function serve() {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    let p = path.join(ROOT, u);
    if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

async function open(browser, base, url, { seed, block } = {}) { // block: files that never arrive, as [pattern, what to do with the request]
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [], seen = new Map();
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('request', r => { const [p, q = ''] = r.url().split('?'); if (!seen.has(p)) seen.set(p, new Set()); seen.get(p).add(q); });
  if (seed) await page.addInitScript(s => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); } }, seed);
  else await page.addInitScript(() => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.clear(); } });
  if (block) await page.route(...block);
  await page.goto(base + url);
  return { page, errs, dups: () => [...seen].filter(([, q]) => q.size > 1).map(([p]) => p.replace(base, '')) };
}
const settle = (page, ms) => page.waitForTimeout(ms);
function check(name, t) {
  for (const e of t.errs) fail(`${name}: ${e}`);
  for (const d of t.dups()) fail(`${name}: ${d} loaded twice with different ?v=`);
}

(async () => {
  lintVersions();
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    if (mine('game')) {
      // a lesson by tapping, dragging with a mouse, VR hands, a whole game by the rules, saves
      const name = 'game';
      console.log(name);
      const t = await open(browser, base, name === 'game' ? '' : name);
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        // the way in on a screen: the camera sways near the table, stays in the room and under the budget, swoops into the seat, and a tap skips it. Short after the first time that day, never in VR
        const wy = await t.page.evaluate(() => {
          const C = window.__chess, F = C.fly, c = C.camera, I = C.renderer.info.render, at = () => c.position.toArray().map(x => +x.toFixed(2)).join(), out = { tour: document.body.classList.contains('tour'), tris: 0, calls: 0, far: 0, near: 9 };
          const room = () => { out.far = Math.max(out.far, Math.hypot(c.position.x, c.position.z)); out.near = Math.min(out.near, Math.hypot(c.position.x, c.position.y - 1.3, c.position.z + 0.84)); };
          for (let i = 0; i < 90; i++) { for (let j = 0; j < 9; j++) { F.update(0.1, 'menu'); room(); } if (i % 10 === 0) { C.renderer.render(C.scene, c); out.tris = Math.max(out.tris, I.triangles); out.calls = Math.max(out.calls, I.calls); } }
          C.begin('screen'); out.long = F.flying && F.long; for (let i = 0; i < 40; i++) { F.update(0.1, 'screen'); room(); } out.sat = !F.flying && at(); out.kept = +localStorage.getItem('chess:intro') > 20000;
          C.leave(); F.update(0.1, 'menu'); C.begin('screen'); out.short = F.flying && !F.long; F.update(0.1, 'screen'); dispatchEvent(new PointerEvent('pointerdown')); out.skip = !F.flying && at() === out.sat && !document.body.classList.contains('flying'); C.leave(); C.begin('vr'); out.vr = !F.flying; C.leave(); return out;
        });
        const wl = `the way in: ${Math.round(wy.tris / 1000)}k tris, ${wy.calls} draws at most`; wy.tour && wy.long && wy.sat === '0,1.62,0.74' && wy.kept && wy.short && wy.skip && wy.vr && wy.far < 5.5 && wy.near > 1.2 && wy.tris <= BUDGET.tris && wy.calls <= BUDGET.calls ? ok(wl) : fail(`${name}: the way in ${JSON.stringify(wy)}`);
        await t.page.click('#btnScreen'); await t.page.keyboard.press('Shift'); await settle(t.page, 500);
        const s = await t.page.evaluate(() => { const i = window.__chess.renderer.info.render; return { tris: i.triangles, calls: i.calls }; });
        const line = `full board: ${Math.round(s.tris / 1000)}k tris, ${s.calls} draws (budget ${BUDGET.tris / 1000}k, ${BUDGET.calls})`;
        if (s.tris > BUDGET.tris || s.calls > BUDGET.calls) fail(line); else ok(line);
        // the hall: time of day and volumes are kept, odd values are ignored, the sounds start and stop
        const hl = await t.page.evaluate(() => { const H = window.__chess.hall; H.setTime('night'); H.setTime('noon'); H.setVolume('music', 9); H.setVolume('clocks', 0); H.setVolume('drums', 2); return [localStorage.getItem('chess:hall'), H.sound.playing, H.sound.levels.clocks === 0 && H.sound.levels.music > 0].join(' '); });
        hl === '{"time":"night","clocks":0,"music":4} true true' ? ok('hall: time of day and volumes saved, sound playing') : fail(`${name}: hall ${hl}`);
        const ver = await t.page.evaluate(() => [document.querySelector('[data-version]').textContent, window.VERSION]); ver[0] && ver[0] === ver[1] ? ok(`shows its own version, ${ver[0]}`) : fail(`${name}: version label ${ver}`);
        // What's New: a dot until it's opened, the newest version open and the rest folded, lines have their own ids, the last finished version is the one on the label, and what he has seen is kept
        const nw = await t.page.evaluate(() => { const C = window.__chess, N = C.news, b = document.getElementById('btnNews'), q = (s) => document.querySelectorAll('#news ' + s), out = { dot: b.classList.contains('fresh') }; C.leave(); b.click(); const ids = N.NEWS.flatMap(v => [...(v.new || []), ...(v.better || []), ...(v.fixed || [])].map(l => l[0]));
          out.open = N.on && q('details[open]').length === 1 && q('details')[0].open && q('.list li').length === ids.length; out.ids = new Set(ids).size === ids.length; out.label = N.NEWS.find(v => !v.building).version === window.VERSION; out.pics = N.NEWS.filter(v => v.pic).map(v => v.pic).join(); out.seen = JSON.parse(localStorage.getItem('chess:news')).length === ids.length && !b.classList.contains('fresh');
          dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); out.shut = !N.on; localStorage.setItem('chess:news', JSON.stringify(ids.slice(1))); N.open(); out.marked = q('li.fresh').length === 1; q('button')[0].click(); out.back = !N.on && getComputedStyle(b).visibility === 'visible'; C.begin('screen'); C.fly.stop(); C.screen.frame(); return out; });
        for (const p of nw.pics.split(',').filter(Boolean)) if (!fs.existsSync(path.join(ROOT, p))) nw.pics = null;
        nw.dot && nw.open && nw.ids && nw.label && nw.pics !== null && nw.seen && nw.shut && nw.marked && nw.back ? ok("What's New opens from the version, marks what he hasn't seen and remembers it") : fail(`${name}: What's New ${JSON.stringify(nw)}`);
        // the sky: a shooting star starts, and ends by itself
        const sk = await t.page.evaluate(() => { const H = window.__chess.hall, c = window.__chess.camera, out = []; for (const k of ['star']) { H.sky.now(k); H.update(0.05, c); out.push(H.sky.busy); for (let i = 0; i < 60; i++) H.update(0.05, c); out.push(H.sky.busy); } return out.join(); });
        sk === 'true,false' ? ok('hall: a shooting star comes and goes') : fail(`${name}: hall sky ${sk}`);
      // *stars* color a word or two on the card and in the bubble, and are never shown
      const key = await t.page.evaluate(() => { const C = window.__chess, was = C.ui.model, q = (s) => [...document.querySelectorAll(s)].map(e => e.textContent).join('|'); C.ui.show({ title: 'Test', body: ['You have *35* brass gears.', 'Not *two words*, one.'], buttons: [] }); C.ui.say('Try your *knight to e4*. Go on!');
        const out = [q('#main p'), q('#main .key'), document.getElementById('say').textContent.trim(), q('#say .key'), document.querySelectorAll('#say > span').length].join(' / '); C.ui.say(''); if (was) C.ui.show(was); return out; });
      key === 'You have 35 brass gears.|Not two words, one. / 35|two words / Try your knight to e4. Go on! / knight|to|e4 / 7' ? ok('words worth noticing are colored, stars hidden') : fail(`${name}: colored words ${key}`);
        const brass = await t.page.evaluate(() => { const C = window.__chess, was = C.ui.model, q = (s) => [...document.querySelectorAll('#main ' + s)].map(e => e.textContent).join('|'); C.ui.show({ kicker: 'COLORS', title: 'Your Turn', tone: 'win', match: ['Teal', '#12877f', '4'], counts: [{ n: 12, label: 'You' }, { n: 0, label: 'Him' }], bank: [{ n: 0, label: 'Bet' }], tips: [{ icon: 'bell', label: 'One left?', text: 'Ring it' }], buttons: [] });
          const out = [q('.plate.win h2'), q('.match'), q('.counts'), q('.bank'), q('.tip')].join(' / '), top = () => { const c = C.ui.card.material.map.image, d = c.getContext('2d').getImageData(600, 0, 1, c.height).data; for (let y = 0; y < c.height; y++) if (d[y * 4 + 3]) return y; return -1; }; C.ui.setVR(true); const tall = top(); C.ui.show({ title: 'Short', buttons: [] }); const short = top(); C.ui.setVR(false); if (was) C.ui.show(was); return `${out} / ${tall > 0 && short > tall + 300}`; });
        brass === 'Your Turn / Tealor4 / 12You0Him / 0Bet / One left?Ring it / true' ? ok('brass panels: plate, number wheels, gears and tips, on a screen and on the headset sign') : fail(`${name}: brass panels ${brass}`);
        // Old Tock's voice: words one at a time, a tap shows the rest, the whole line is on the page from the start, and the switch is kept
        const vo = await t.page.evaluate(() => { const C = window.__chess, V = C.voice, seen = () => [...document.querySelectorAll('#say span')].filter(e => e.style.opacity === '1').length, out = [], real = V.update; V.update = () => {}; // this test owns his clock
          C.ui.say('Good evening. I am a smoke test.'); out.push(seen(), document.getElementById('say').innerText.trim()); real(0); out.push(seen()); V.skip(); out.push(seen()); real(900); out.push(seen() > 1 && seen() < 7); dispatchEvent(new Event('pointerdown')); out.push(seen(), V.talking);
          C.ui.say('Short one.'); real(0); real(5000); out.push(seen(), V.talking); V.on = false; out.push(localStorage.getItem('chess:voice')); V.on = true; V.update = real; return out.join('|'); });
        vo === '0|Good evening. I am a smoke test.|1|1|true|7|false|2|false|false' ? ok('Old Tock talks a word at a time, a tap shows the rest, the switch is saved') : fail(`${name}: voice ${vo}`);
        const lc = await t.page.evaluate(() => window.__chess.lessonCheck());
        lc.bad.length ? fail('lessons: ' + lc.bad.join('; ')) : ok('every lesson step can be solved');
        const quick = () => t.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); // the picture was measured above; without it the game's clock runs at full speed here
        await quick();
        // first rook step: tap to a6, then drag to f6
        const spot = (sq) => t.page.evaluate((sq) => { const C = window.__chess, v = C.camera.position.clone().set(('abcdefgh'.indexOf(sq[0]) - 3.5) * 0.06, 0.82, (4.5 - sq[1]) * 0.06).project(C.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, sq);
        await t.page.click('#card button >> text=Lessons'); await t.page.click('#card button >> text=Rook'); await settle(t.page, 200);
        await t.page.mouse.click(...await spot('a1')); await t.page.mouse.click(...await spot('a6')); await settle(t.page, 700);
        await t.page.mouse.move(...await spot('a6')); await t.page.mouse.down(); await t.page.mouse.move(...await spot('d6'), { steps: 4 }); await t.page.mouse.move(...await spot('f6'), { steps: 4 }); await t.page.mouse.up();
        await t.page.waitForFunction(() => /Got It/.test(document.getElementById('card').innerText), null, { timeout: 8000 });
        const sv = await t.page.evaluate(() => localStorage.getItem('chess:learn'));
        sv === '{"rook":[2,null,null]}' ? ok('tap and drag finish a step, saved') : fail(`${name}: chess:learn is ${sv}`);
        await t.page.reload(); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        (await t.page.evaluate(() => window.__chess.hall.time === 'night' && window.__chess.play.learn.rook?.[0])) === 2 ? ok('progress kept after reload') : fail(`${name}: progress lost on reload`);
        // a full game: your move, Old Tock's answer, Take Back, kept over a reload, and a win that counts once
        await quick(); await t.page.click('#btnScreen'); for (const b of ['Settings', 'Off', 'Menu']) await t.page.click(`#card button >> text=${b}`);
        // Settings and its Sounds page: two short lists, every sound there, a change is kept, and the way back works
        const press = (b) => t.page.click(`#card button >> text="${b}"`), rowsNow = () => t.page.evaluate(() => window.__chess.ui.model.rows.map(r => r.label).join());
        await press('Settings'); const r1 = await rowsNow(); await press('Sounds'); const r2 = await rowsNow(); await t.page.click('#card button[aria-label="Clocks up"]'); const vol = await t.page.evaluate(() => JSON.parse(localStorage.getItem('chess:hall')).clocks === window.__chess.hall.volume('clocks')); await press('Settings'); const r3 = await rowsNow(); await press('Menu');
        r1 === 'Coach,Chess Set,Time Of Day' && r3 === r1 && /^Robot Voice,Clocks,Music(,Rain)?$/.test(r2) && vol ? ok('settings: sounds have their own page') : fail(`${name}: settings ${r1} | ${r2} | ${r3} | ${vol}`);
        await t.page.click('#card button >> text=Six Levels');
        const locked = await t.page.evaluate(() => [...document.querySelectorAll('#card button')].filter(b => /^Level [26]/.test(b.innerText.trim())).map(b => b.disabled).join()); await t.page.click('#card button >> text=Level 1');
        const tap2 = (a, b) => t.page.evaluate(([a, b]) => { window.__chess.control.tap(a); window.__chess.control.tap(b); }, [a, b]), yours = (n) => t.page.waitForFunction((n) => { const m = window.__chess.play.match, g = m.game; return g?.history().length === n && window.__chess.control.game; }, n, { timeout: 20000 });
        await yours(0);
        // on a screen: the Big Board fills most of the space beside the panel, his face is in the panel, and Table View is one tap away and remembered
        const wide = async () => (await spot('h1'))[0] - (await spot('a1'))[0], bigW = await wide(), face = await t.page.evaluate(() => document.getElementById('face').offsetHeight > 60 && !!window.__chess.screen.gaze()); await t.page.keyboard.press('v'); const tableW = await wide(), kept_ = await t.page.evaluate(() => localStorage.getItem('chess:view') + window.__chess.screen.big); await t.page.click('#card button >> text=Big Board');
        bigW > tableW * 1.5 && face && kept_ === '"table"false' && await wide() === bigW ? ok('Big Board and Table View swap, and the choice is saved') : fail(`${name}: Big Board ${[bigW, tableW, face, kept_]}`);
        // Look Around: the head turns, a drag never reaches the board, and the way back gives the same board view
        const viewNow = () => t.page.evaluate(() => [...window.__chess.camera.position.toArray(), window.__chess.camera.fov].map(v => v.toFixed(3)).join()), view0 = await viewNow(); await t.page.click('#btnAround'); await t.page.waitForFunction(() => window.__chess.camera.fov > 60, null, { timeout: 20000 });
        const yaw0 = await t.page.evaluate(() => window.__chess.around.want.yaw); await t.page.mouse.move(300, 300); await t.page.mouse.down(); await t.page.mouse.move(500, 320, { steps: 3 }); await t.page.mouse.up(); await t.page.keyboard.press('h');
        const seen = await t.page.evaluate(y => [window.__chess.around.want.yaw > y + 0.05, window.__chess.play.match.game.history().length, document.getElementById('card').offsetHeight].join(), yaw0); await t.page.click('#around button');
        seen === 'true,0,0' && await viewNow() === view0 && await t.page.evaluate(() => !window.__chess.around.on) ? ok('Look Around: turns the view, leaves the game alone, and comes back to the board') : fail(`${name}: Look Around ${seen} ${view0} ${await viewNow()}`);
        await tap2('e2', 'e4'); await yours(2); await tap2('d2', 'd4'); await yours(4);
        await t.page.click('#card button >> text=Take Back'); await yours(2);
        const kept = await t.page.evaluate(() => JSON.parse(localStorage.getItem('chess:game')).moves.length);
        await t.page.evaluate(() => localStorage.setItem('chess:game', JSON.stringify({ robot: 'tock', moves: ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'] })));
        await t.page.reload(); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await quick(); await t.page.click('#btnScreen'); await t.page.click('#card button >> text=Continue');
        await yours(6); await tap2('h5', 'f7');
        // the celebration (celebrate.js): everything is saved before it starts, the first win gets a trophy, and the card comes when it's over
        await t.page.waitForFunction(() => window.__chess.play.party.busy, null, { timeout: 20000 }); const cb = await t.page.evaluate(() => [JSON.parse(localStorage.getItem('chess:wins')).tock.won, JSON.parse(localStorage.getItem('chess:trophies')).tock.move, window.__chess.play.trophies.made.tock.visible, /Checkmate/.test(document.getElementById('card').innerText)].join());
        await t.page.waitForFunction(() => /You Won/.test(document.getElementById('card').innerText), null, { timeout: 20000 });
        // then he holds out his hand: a tap on the hall shakes it, and the board comes back
        const shook = await t.page.evaluate(async () => { const C = window.__chess, S = C.play.shake, until = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); }, out = [await until(() => S.on && C.tock.palm)]; await until(() => { S.press(); return S.held; }); out.push(await until(() => C.tock.palm?.grip > 0.9), await until(() => /Good game/.test(document.getElementById('say').textContent)), C.control.hands[1].fingers.mesh.visible, await until(() => !S.on), C.control.hands[1].fingers.mesh.visible); return out.join(); });
        shook === 'true,true,true,true,true,false' ? ok('a handshake after the game, and the glove is put away again') : fail(`${name}: handshake ${shook}`);
        const cb2 = await t.page.evaluate(() => { const C = window.__chess, m = C.play.trophies.made.tock; return [C.play.party.busy, m.visible, m.position.x < -5, C.screen.big].join(); }); cb === '1,Queen takes f7,false,true' && cb2 === 'false,true,true,true' ? ok('a first win: saved, then celebrated, and its trophy lands over the fireplace') : fail(`${name}: celebration ${cb} | ${cb2}`);
        const end = await t.page.evaluate(() => [localStorage.getItem('chess:game'), localStorage.getItem('chess:wins'), localStorage.getItem('chess:learn')].join(' '));
        // the ladder and the review: the win opens the next level, still Old Tock, and he walks back through the game
        const lad = await t.page.evaluate(async () => {
          const C = window.__chess, M = C.play.match, card = () => document.getElementById('card').innerText, out = { next: /Level 2 is open/.test(card()), open: M.unlocked().join() };
          [...document.querySelectorAll('#card button')].find(b => /Review Game/.test(b.innerText)).click(); for (let i = 0; i < 400 && !/How It Went/.test(card()); i++) await new Promise(r => setTimeout(r, 50));
          out.sum = /You beat Old Tock on Level 1 in 4 moves/.test(card()); M.review.at?.show(0); out.mate = /Move 4: Checkmate!/.test(card()); out.kept = JSON.parse(localStorage.getItem('chess:review')).moves.length;
          M.open(true, '2'); out.two = M.id + M.robot.name + C.tock.worn + /OLD TOCK: LEVEL 2/.test(card()); C.play.menu(); out.back = C.tock.worn + localStorage.getItem('chess:game'); return out;
        });
        locked === 'true,true' && lad.next && lad.open === 'tock,pip' && lad.sum && lad.mate && lad.kept === 7 && lad.two === 'pipOld Tocktocktrue' && lad.back === 'tocknull' ? ok('levels: the next one opens after a win; review walks back through the game') : fail(`${name}: ladder ${locked} ${JSON.stringify(lad)}`);
        // with every level beaten (all six trophies up) a game still opens
        const all6 = await t.page.evaluate(() => {
          const C = window.__chess, M = C.play.match, was = localStorage.getItem('chess:wins'); localStorage.setItem('chess:wins', JSON.stringify(Object.fromEntries(['tock', 'pip', 'dot', 'rivet', 'vane', 'zenith'].map(k => [k, { ...JSON.parse(was)[k], won: 1 }]))));
          try { M.open(true, '6'); return M.id + /OLD TOCK: LEVEL 6/.test(document.getElementById('card').innerText); } catch (e) { return e.message; } finally { localStorage.setItem('chess:wins', was); C.play.menu(); }
        });
        all6 === 'zenithtrue' ? ok('levels: a game still opens once all six are beaten') : fail(`${name}: all six beaten: ${all6}`);
        // fix your mistakes: the position before a mistake comes back, the same slip is turned down, the better move counts, then practice of the same kind that leaves your challenge set alone
        const fx = await t.page.evaluate(async () => {
          const C = window.__chess, R = C.play.match.review, card = () => document.getElementById('card').innerText, out = {}, until = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); };
          const tap = (m) => { C.control.tap(m.slice(0, 2)); C.control.tap(m.slice(2, 4)); }, press = (s) => [...document.querySelectorAll('#card button')].find(b => b.innerText.includes(s)).click(), was = localStorage.getItem('chess:quest'), mine = { rank: 'pawn', ids: ['AATfX', '0olA8'], marks: [1] }; localStorage.setItem('chess:quest', JSON.stringify({ set: mine }));
          R.open({ robot: 'pip', side: 'b', result: 'lost', moves: 'e2e4 e7e5 g1f3 d8f6 b1c3 f6g6 f3e5 g6g2 f1g2 f8c5 d2d4 c5d4 d1d4 b8c6 e5c6 d7c6'.split(' ') }); await until(() => /How It Went/.test(card()));
          const k = R.at.moments.list.findIndex(x => x.m.lan === 'g6g2'); R.at.show(k); press('Fix It'); tap('g6g2'); out.same = await until(() => /Not Yet/.test(card())); press('Try Again'); tap(R.at.retry.at.best); out.fixed = await until(() => /Fixed!/.test(card())); out.kind = R.at.drill;
          R.at.done(); out.tally = /You fixed 1 of/.test(card()); press('Practice'); for (let i = 0; i < 3; i++) { await until(() => C.control.game); const Q = C.play.quest.question; out.kinds = (out.kinds || '') + (Q.kind === out.kind ? 1 : 0); for (;;) { const a = C.play.quest.question.ans; tap(a); await until(() => C.control.game || /Got It|Solved/.test(card())); if (/Got It|Solved/.test(card())) break; } press(i < 2 ? 'Next' : 'See How'); }
          out.end = /3 of 3 on your own/.test(card()); out.kept = JSON.stringify(JSON.parse(localStorage.getItem('chess:quest')).set) === JSON.stringify(mine); was ? localStorage.setItem('chess:quest', was) : localStorage.removeItem('chess:quest'); C.play.menu(); return out;
        });
        fx.same && fx.fixed && fx.tally && fx.kinds === '111' && fx.end && fx.kept ? ok(`review: a mistake is fixed by hand, then three "${fx.kind}" puzzles; the challenge set is left alone`) : fail(`${name}: fix your mistakes ${JSON.stringify(fx)}`);
        // how he picks: he takes a free queen he can see, and on a level where he overlooks things, not always
        const br = await t.page.evaluate(async () => {
          const base = performance.getEntriesByType('resource').find(r => /\/match\.js/.test(r.name)).name, at = (f) => base.replace('match.js', f), { pickMove } = await import(at('brain.js')), { LEVELS, LADDER } = await import(at('levels.js'));
          const fen = 'rnb1kbnr/pppp1ppp/8/4p1q1/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1', r = await window.__chess.engine.think(fen, { depth: 6, lines: 40 }); let s = 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, n = (id) => { let k = 0; for (let i = 0; i < 60; i++) if (pickMove(LEVELS[id], fen, r.lines, { ply: 20, last: 'd8g5', rnd }).move === 'f3g5') k++; return k; };
          return { top: n(LADDER.at(-1)), low: n(LADDER[0]), lines: r.lines.length };
        });
        br.top === 60 && br.low > 5 && br.low < 60 ? ok(`levels: the top one always takes a free queen, Level 1 ${br.low} times in 60`) : fail(`${name}: level brains ${JSON.stringify(br)}`);
        // the coach: stops a hung queen, says why, and takes it back
        await t.page.evaluate(() => { localStorage.setItem('chess:coach', 'true'); localStorage.setItem('chess:game', JSON.stringify({ robot: 'tock', moves: ['e2e4', 'e7e5', 'a2a3', 'd7d5'] })); window.__chess.play.match.open(); });
        await yours(4); await tap2('d1', 'g4'); await t.page.waitForFunction(() => /Look Again/.test(document.getElementById('card').innerText), null, { timeout: 20000 });
        const said = await t.page.evaluate(() => document.getElementById('card').innerText); await t.page.click('#card button >> text=Take Back'); await yours(4);
        /bishop can take your queen on g4/.test(said) ? ok('coach warns before a big mistake and says why') : fail(`${name}: coach said ${said}`);
        await t.page.click('#card button >> text=Menu');
        kept === 2 && end === 'null {"tock":{"won":1,"lost":0,"drawn":0}} {"rook":[2,null,null]}' ? ok('full game: Old Tock answers, take back, kept after reload, win counted') : fail(`${name}: full game kept ${kept}, then ${end}`);
        // playing Black: chosen on the ladder card, the board turned round, Old Tock opens, the colour kept over a reload, a win and a review from Black's side
        const mirror = (sq) => spot('hgfedcba'['abcdefgh'.indexOf(sq[0])] + (9 - sq[1])), text = () => t.page.evaluate(() => document.getElementById('card').innerText), said2 = (re) => t.page.waitForFunction((re) => new RegExp(re).test(document.getElementById('card').innerText), re, { timeout: 20000 });
        const wonBefore = await t.page.evaluate(() => { localStorage.setItem('chess:game', 'null'); window.__chess.play.match.pick(); return window.__chess.play.match.wins('tock').won; });
        await t.page.click('#card .opts button >> text=Black'); await t.page.click('#card button >> text=Level 1'); await yours(1); const first = await text();
        await t.page.mouse.click(...await mirror('g8')); await t.page.mouse.click(...await mirror('f6')); await yours(3); await t.page.click('#card button >> text=Take Back'); await yours(1);
        const bk = await t.page.evaluate(() => { const C = window.__chess, T = C.board.things; return [T.e8.position.z > 0, T.a8.position.x > 0, C.play.match.side, JSON.parse(localStorage.getItem('chess:game')).side].join(); });
        await t.page.evaluate(() => { localStorage.setItem('chess:game', JSON.stringify({ robot: 'tock', moves: ['e2e4', 'e7e5', 'd2d3', 'd7d6', 'a2a3'], side: 'b' })); window.__chess.play.match.open(); });
        await yours(5); await tap2('d8', 'g5'); await said2('Look Again'); const warn = await text(); await t.page.click('#card button >> text=Take Back'); await yours(5);
        await t.page.evaluate(() => localStorage.setItem('chess:game', JSON.stringify({ robot: 'tock', moves: ['f2f3', 'e7e5', 'g2g4'], side: 'b' })));
        await t.page.reload(); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await quick(); await t.page.click('#btnScreen'); await t.page.click('#card button >> text=Continue'); await yours(3); await tap2('d8', 'h4'); await said2('You Won');
        const wonAfter = await t.page.evaluate(() => window.__chess.play.match.wins('tock').won); await t.page.click('#card button >> text=Review Game'); await said2('How It Went'); const rv = await t.page.evaluate(() => { const C = window.__chess, M = C.play.match, card = () => document.getElementById('card').innerText, out = [/You beat Old Tock on Level 1 in 2 moves/.test(card())]; M.review.at.show(M.review.at.moments.list.length - 1); out.push(/Move 2: Checkmate!/.test(card()), C.board.things.e8.position.z > 0); C.play.menu(); out.push(C.board.things.e1.position.z > 0); localStorage.setItem('chess:side', '"w"'); return out.join(); });
        !/Take Back/.test(first) && bk === 'true,true,b,b' && /White's bishop can take your queen on g5/.test(warn) && wonAfter === wonBefore + 1 && rv === 'true,true,true,true' ? ok('playing Black: board turned, Old Tock opens, coach, win, review and saves') : fail(`${name}: playing Black ${JSON.stringify({ first, bk, warn, wonBefore, wonAfter, rv })}`);
        // a later win in the headset: shorter, a pinch skips it, his fist waits for yours, and leaving puts everything back. A loss gets a kind word that is true
        const pt = await t.page.evaluate(async () => {
          const C = window.__chess, M = C.play.match, P = C.play.party, K = C.control, h = K.hands[1], out = {}, until = async (f) => { for (let i = 0; i < 300 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); }, kept = localStorage.getItem('chess:wins'), note = localStorage.getItem('chess:trophies'), review = localStorage.getItem('chess:review');
          C.begin('vr'); M.almost('tock', true); K.tap('h5'); K.tap('f7'); await until(() => P.busy); await new Promise(r => setTimeout(r, 900)); P.skip(1); out.skipped = await until(() => !P.busy && /You Won/.test(C.ui.model.title)); out.fist = await until(() => P.offering && C.tock.ready);
          h.src = { handedness: 'right' }; const real = K.knuckles; K.knuckles = (x, v) => (x === h ? [v.copy(C.tock.knuckles)] : []); out.bumped = await until(() => !P.offering); K.knuckles = real; const king = C.board.things.e8; out.fell = Math.abs(king.quaternion.x) + Math.abs(king.quaternion.z) > 0.3; const S = C.play.shake, noShake = !S.on; h.tip.copy(S.palm.p); C.play.shake.offer('lost'); out.palm = noShake && await until(() => { h.tip.copy(S.palm.p); return S.held; }) && await until(() => !S.on) && !C.tock.palm; S.offer('drawn'); C.play.menu(); out.left = !S.on && !C.tock.palm; h.src = null; C.play.menu(); out.rest = !P.on && !C.tock.fist && !C.play.sparks.busy;
          const { Chess } = await import(performance.getEntriesByType('resource').find(r => /\/lib\/chess\.js/.test(r.name)).name), said = (moves, me) => { const g = new Chess(); for (const m of moves) g.move(m); return P.praise(g, me); }; out.kind = [said(['f3', 'e5', 'g4', 'Qh4#'], 'w'), said(['e4', 'e5', 'Nf3', 'Qg5', 'Nxg5', 'd6'], 'w'), said(['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qxg2', 'Bxg2'], 'w')].join('|');
          localStorage.setItem('chess:wins', kept); localStorage.setItem('chess:trophies', note); localStorage.setItem('chess:review', review); C.begin('screen'); return out; });
        pt.skipped && pt.fist && pt.bumped && pt.palm && pt.left && pt.fell && pt.rest && pt.kind === 'You played right to the end.|You took my queen!|You took my queen!' ? ok('a later win: a pinch skips it, the fist bump and the handshake work, all put back; a loss gets a true kind word') : fail(`${name}: celebrating ${JSON.stringify(pt)}`);
        // the chess clock: a fingertip pushes Take Back, once per push; captured pieces stand beside the board and go back with an undo
        const clk = await t.page.evaluate(() => {
          const C = window.__chess, K = C.control, T = C.play.tray, h = K.hands[1], clock = K.panels[1], key = clock.keys[1], G = () => C.play.game.history().length; C.begin('vr'); C.play.free(); for (const m of ['e2e4', 'd7d5', 'e4d5', 'd8d5']) { K.tap(m.slice(0, 2)); K.tap(m.slice(2)); }
          const out = { lined: T.sides.w.map(p => p.type).join('') + '/' + T.sides.b.map(p => p.type).join('') }; clock.update(1); C.scene.updateMatrixWorld(true); h.src = { hand: {}, handedness: 'right' }; const real = h.fingers.update; h.fingers.update = () => true; h.aimAt.visible = false;
          const push = (y) => { h.fingers.point.set(key.m.position.x, 0.116 + y, 0); clock.root.localToWorld(h.fingers.point); K.update(); }; push(0.04); push(0.015); push(-0.002); push(-0.004); out.once = G(); push(0.03); push(-0.004); out.twice = G(); push(0.2); out.after = T.sides.w.length + T.sides.b.length;
          h.fingers.update = real; h.src = null; C.begin('screen'); return out;
        });
        clk.lined === 'p/p' && clk.once === 3 && clk.twice === 2 && clk.after === 0 ? ok('chess clock: a finger push takes back once; captured pieces line up and go back') : fail(`${name}: chess clock ${JSON.stringify(clk)}`);
        // the Hologram set: a flicker when a piece is picked up, sparks only while a taken piece breaks up
        const hs = await t.page.evaluate(async () => { const at = (n) => import(performance.getEntriesByType('resource').find(r => r.name.includes(`/${n}.js`)).name), { SETS } = await at('pieces'), { LIVE } = await at('holo'), B = window.__chess.board, run = (n) => { for (let i = 0; i < n; i++) B.update(1 / 60, i / 60); }, out = []; const had = Object.fromEntries(Object.entries(B.things).map(([s, o]) => [s, o.userData.color === 'w' ? o.userData.type.toUpperCase() : o.userData.type]));
          SETS.use('holo'); B.set({ d4: 'N', e5: 'p' }); run(1); out.push(B.sparks.mesh.visible); B.mark('d4', 'from'); run(3); out.push(LIVE.flicker > 0); run(60); out.push(LIVE.flicker > 0); B.unmark(); B.take('e5'); run(3); out.push(B.sparks.mesh.visible); run(90); out.push(B.sparks.mesh.visible); SETS.use('wood'); B.set(had); return out.join(); });
        hs === 'false,true,false,true,false' ? ok('holograms flicker when picked up and break into sparks when taken') : fail(`${name}: holograms ${hs}`);
        // the captured pieces' trays: whole on the round table (0.52 across the middle, less its rim), and there on the Big Board too
        const ty = await t.page.evaluate(() => { const C = window.__chess, T = C.play.tray; C.play.free(); C.screen.frame(); let far = 0; T.base.traverse(o => { const P = o.geometry?.attributes.position; if (P) for (let i = 0; i < P.count; i++) far = Math.max(far, Math.hypot(P.getX(i), P.getZ(i))); }); const seen = C.screen.big && T.base.visible; C.play.menu(); return { far, seen }; });
        ty.far > 0.4 && ty.far < 0.5 && ty.seen ? ok('captured trays stand on the table, on the Big Board too') : fail(`${name}: trays ${JSON.stringify(ty)}`);
        // chess sets: switch live and keep the choice; Old Tock's hand holds the piece he moves
        const cs = await t.page.evaluate(async () => { const { SETS } = await import(performance.getEntriesByType('resource').find(r => /\/pieces\.js/.test(r.name)).name), C = window.__chess, out = []; for (const [id] of SETS.LIST) { SETS.use(id); C.board.update(0.01, 0); out.push(id + C.board.flock.kinds.wn.count + (C.board.flock.kinds.wn.geometry.index.count > 0) + JSON.parse(localStorage.getItem('chess:set'))); } SETS.use('wood');
          const o = C.board.things.e7; C.board.move('e7', 'e5', { wait: 0.5, secs: 0.6 }); C.tock.carry(o, 0.5, 0.6); for (let i = 0; i < 48; i++) { C.board.update(1 / 60, 0); C.tock.update(1 / 60, null); } const a = C.tock.arms.find(a => a.job); return [out.join(), a ? Math.hypot(a.p.x - o.position.x, a.p.z - 0.84 - o.position.z) < 0.001 : 'no hand'].join(' '); });
        cs === 'wood2truewood,marble2truemarble,robot2truerobot,holo2trueholo true' ? ok('chess sets switch and are saved; Old Tock carries his piece') : fail(`${name}: sets ${cs}`);
        // his wrist never folds back on itself: up to his chin, straight on to a piece, and home again
        const wrist = await t.page.evaluate(() => { const C = window.__chess, K = C.tock, a = K.arms[1], V = C.camera.position.constructor; let worst = 0; K.react('think'); for (let i = 0; i < 460; i++) { if (i === 340) K.react('think'); if (i === 370) K.carry(C.board.things.e8, 0.5, 0.6); K.update(1 / 60, null); K.root.updateMatrixWorld(true); const elbow = new V().setFromMatrixPosition(K.mesh.skeleton.bones[a.hand.userData.n - 3].matrixWorld), arm = new V(0, 0.02, -0.045).applyMatrix4(a.hand.matrixWorld).sub(elbow); worst = Math.max(worst, new V(0, 0, 1).applyQuaternion(a.hand.quaternion).angleTo(arm) * 57.3); } return Math.round(worst); });
        wrist < 70 ? ok(`his wrist bends ${wrist} degrees at most`) : fail(`${name}: a wrist bends ${wrist} degrees`);
        // he reacts (reactions.js): watches the piece you pick up, leans in at a check, drums while he thinks, grumbles for his queen, and the game goes on
        const re = await t.page.evaluate(async () => {
          const C = window.__chess, K = C.tock, X = C.play.reactions, M = C.play.match, wait = (ms) => new Promise(r => setTimeout(r, ms)), until = async (f) => { for (let i = 0; i < 300 && !f(); i++) await wait(50); return !!f(); }, hands = [], was = K.onHand; K.onHand = (w) => { hands.push(w); was(w); };
          const kept = localStorage.getItem('chess:game'), start = (moves) => { localStorage.setItem('chess:game', JSON.stringify({ robot: 'tock', moves })); M.open(); }, out = {};
          start(['e2e4', 'f7f6', 'd2d4', 'g7g5']); out.calm = K.tense; C.control.tap('b1'); await until(() => K.feeling === 'curious'); out.look = K.feeling; C.control.tap('b1');
          start(['e2e4', 'e7e5', 'f2f4', 'd8h4']); out.tense = K.tense; start(['e2e4', 'e7e5', 'g1f3', 'd8h4']); C.control.tap('f3'); C.control.tap('h4');
          out.grump = await until(() => K.feeling === 'grump') && /queen/.test(document.getElementById('say').textContent); out.on = await until(() => M.game?.history().length === 6); out.hands = hands.includes('slap') && hands.includes('tap');
          C.play.menu(); out.rest = K.tense + '' + K.pondering; K.onHand = was; kept == null ? localStorage.removeItem('chess:game') : localStorage.setItem('chess:game', kept); return out; });
        re.calm === 0 && re.look === 'curious' && re.tense === 1 && re.grump && re.on && re.hands && re.rest === '0false' ? ok('Old Tock watches your hand, leans in at a check, drums while he thinks and grumbles for his queen') : fail(`${name}: reactions ${JSON.stringify(re)}`);
        // challenges: every position checked, a slip shown and retried, hints, a whole set to earn the rank, all saved
        const qc = await t.page.evaluate(() => window.__chess.play.questCheck()); qc.bad.length ? fail('challenges: ' + qc.bad.slice(0, 5).join('; ')) : ok(`${qc.n} challenge positions are sound`);
        await t.page.click('#card button >> text=Challenges'); await t.page.click('#card button >> text=Pawn');
        const card = (re) => t.page.waitForFunction((re) => new RegExp(re).test(document.getElementById('card').innerText), re, { timeout: 20000 }), ready = () => t.page.waitForFunction(() => window.__chess.control.game, null, { timeout: 20000 });
        const solve = (right) => t.page.evaluate((right) => { const C = window.__chess, Q = C.play.quest, a = Q.question.ans, m = right ? { from: a.slice(0, 2), to: a.slice(2, 4) } : Q.game.moves({ verbose: true }).find(m => m.lan !== a && !m.promotion); C.control.tap(m.from); C.control.tap(m.to); }, right);
        for (let i = 0; i < 8; i++) {
          await ready(); if (i === 0) { await solve(false); await card('Try Again'); await t.page.click('#card button >> text=Try Again'); await ready(); } if (i === 1) for (const b of ['Hint', 'Which Piece', 'Show Me']) await t.page.click(`#card button >> text=${b}`);
          await solve(true); await card(i < 7 ? 'Next' : 'See How'); await t.page.click('#card button.gold');
        }
        await card('Rank Earned'); const qs = await t.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('chess:quest')); return [s.best.pawn, s.seen.length, s.set, s.skill].join(); });
        /^6,8,,\d+$/.test(qs) ? ok('a set of eight: slip and retry, hints, 6 on your own earns the rank, saved') : fail(`${name}: challenges saved ${qs}`);
        // the Daily Puzzle: a slip and a hint still count, the set in progress is left alone, the streak grows, breaks after a missed day
        const dl = await t.page.evaluate(() => { const C = window.__chess, Q = C.play.quest, d = Q.today(); localStorage.setItem('chess:daily', JSON.stringify({ days: { [d - 1]: 2, [d - 2]: 1, [d - 5]: 2 } })); Q.begin('pawn'); const out = { bad: C.play.dailyCheck(d).slice(0, 3).join(), set: JSON.stringify(Q.state.set) }; C.play.menu(); C.play.daily.open(); return out; });
        await ready(); await solve(false); await card('Try Again'); await t.page.click('#card button >> text=Try Again'); await ready(); await t.page.click('#card button >> text=Hint'); while (await t.page.evaluate(() => { const Q = window.__chess.play.quest.question; return Q.step + 1 < Q.line.length; })) { await solve(true); await card('Watch what Black does'); await ready(); } await solve(true); await card('3 Days In A Row');
        const da = await t.page.evaluate((set) => { const C = window.__chess, Q = C.play.quest, D = C.play.daily, d = Q.today(), saved = JSON.parse(localStorage.getItem('chess:daily')).days, out = [Object.keys(saved).length, saved[d], D.done, D.streak, JSON.stringify(JSON.parse(localStorage.getItem('chess:quest')).set) === set]; Q.day = d + 1; out.push(D.done, D.streak); Q.day = d + 2; out.push(D.streak, D.best); Q.day = null; return out.join(); }, dl.set);
        !dl.bad && da === '4,1,true,3,true,false,3,0,3' ? ok('daily puzzle: help still counts, the streak grows and breaks, your set is left alone') : fail(`${name}: daily puzzle ${dl.bad} ${da}`);
        // the harder ranks: a question of two moves, a miss that comes back the next day, placement, and Look Closer there and back
        await t.page.evaluate(() => window.__chess.play.quest.begin('rook')); await ready(); await t.page.click('#card button >> text=Hint'); await solve(true); await card('Watch what Black does'); await ready(); const two = await t.page.evaluate(() => window.__chess.play.quest.question.step); await solve(true); await card('Solved');
        const back = await t.page.evaluate(() => { const Q = window.__chess.play.quest, id = Q.question.id, now = Q.due.length; Q.day = Math.floor(Date.now() / 864e5) + 2; const later = Q.due.includes(id); Q.begin('rook'); const mixed = Q.state.set.ids.includes(id); Q.day = null; return [now, later, mixed].join(); });
        two === 2 && back === '0,true,true' ? ok('harder ranks: two-move questions, and a miss comes back the next day') : fail(`${name}: harder ranks step ${two}, miss ${back}`);
        await t.page.evaluate(() => window.__chess.play.quest.begin('place')); await ready(); await solve(false); await card('Look At This[^]*Next'); const pl = await t.page.evaluate(() => { const C = window.__chess, S = C.play.quest.state, up = S.skill; S.set.marks = Array(11).fill(1); S.set.ids.length = 11; C.ui.press(0); return up < 700; }); await ready(); await t.page.click('#card button >> text=Not Sure'); await card('See How'); await t.page.click('#card button.gold'); await card('Start At');
        pl && await t.page.evaluate(() => !!JSON.parse(localStorage.getItem('chess:quest')).start) ? ok('placement: one try each, then a rank to start at') : fail(`${name}: placement`);
        // Beat The Clock: the clock waits while Black moves, solving scores, three misses end it, the best is kept at once, and time runs out
        const turn = () => t.page.waitForFunction(() => window.__chess.play.run.now.ticking, null, { timeout: 20000 }), move = (right) => t.page.evaluate((right) => { const C = window.__chess, R = C.play.run, a = R.now.ans, m = right ? { from: a.slice(0, 2), to: a.slice(2, 4) } : R.game.moves({ verbose: true }).find(m => m.lan !== a && !m.promotion && !/#/.test(m.san)); C.control.tap(m.from); C.control.tap(m.to); if (right && a[4]) C.ui.press('qrbn'.indexOf(a[4])); return R.now.ticking; }, right);
        await t.page.evaluate(() => window.__chess.play.quest.open()); await t.page.click('#card button >> text=Beat The Clock'); await t.page.click('#card button >> text=Start'); const held = await t.page.evaluate(() => { const R = window.__chess.play.run; R.update(5); return R.now.left; });
        let paused = true; while (await turn(), (await t.page.evaluate(() => window.__chess.play.run.now.solved)) < 2) paused = !(await move(true)) && paused;
        const early = await t.page.evaluate(() => JSON.parse(localStorage.getItem('chess:run')).best); for (let i = 0; i < 3; i++) { await turn(); await move(false); } await card('New Best');
        const rn = await t.page.evaluate(() => { const r = JSON.parse(localStorage.getItem('chess:run')), miss = JSON.parse(localStorage.getItem('chess:quest')).miss; return [r.best, r.runs, new Set(r.seen).size, r.seen.slice(0, 3).every(id => miss[id]?.[0] === 0)].join(); });
        await t.page.click('#card button >> text=Go Again'); await turn(); await t.page.evaluate(() => { window.__chess.play.run.left = 0.2; }); await card('Time Is Up'); const same = await t.page.evaluate(() => { const r = JSON.parse(localStorage.getItem('chess:run')); return [r.best, r.runs].join(); });
        held === 180 && paused && early === 2 && rn === '2,1,5,true' && same === '2,2' ? ok('Beat The Clock: runs on your turn only, three misses or no time ends it, best saved, misses come back') : fail(`${name}: Beat The Clock ${JSON.stringify([held, paused, early, rn, same])}`);
        const small = await t.page.evaluate(() => {
          const C = window.__chess, X = C.play.closer, P = C.camera.position.constructor, at = () => C.camera.getWorldPosition(new P()).toArray().map(x => x.toFixed(2)).join(), go = () => { for (let i = 0; i < 12; i++) X.update(0.05); }, out = []; C.begin('vr'); C.play.free(); C.camera.position.set(0.1, 1.2, 0.2); C.camera.updateMatrixWorld(); C.seat(); const was = at();
          C.ui.press(C.ui.model.buttons.findIndex(b => b.label === 'Look Closer')); go(); out.push(X.on && C.dolly.scale.x < 0.1); C.control.tap('b8'); go(); out.push(C.ui.model.title, C.play.game.history().length); C.ui.press(0); go(); out.push(!X.on && C.dolly.scale.x === 1 && at() === was, !!C.control.game); C.control.tap('e2'); C.control.tap('e4'); out.push(C.play.game.history().join()); C.begin('screen'); return out.join();
        });
        small === 'true,Black Knight,0,true,true,e4' ? ok('Look Closer: shrink, stand behind a piece, and back to the same seat') : fail(`${name}: Look Closer ${small}`);
        // VR hands: reach for the knight, squeeze, carry it, let go (controllers faked)
        const vr = await t.page.evaluate(() => {
          const C = window.__chess, K = C.control, h = K.hands[1], V = C.camera.position.constructor; C.renderer.setAnimationLoop(null);
          C.begin('vr'); C.play.free(); C.dolly.position.set(0, 0, 0); C.dolly.rotation.set(0, 0, 0); h.aimAt.dispatchEvent({ type: 'connected', data: { handedness: 'right' } }); h.aimAt.visible = h.grip.visible = true;
          const at = (x, y, z) => { for (const o of [h.aimAt, h.grip]) { o.matrix.makeTranslation(x, y, z + 0.075); o.matrixWorldNeedsUpdate = true; } K.update(); }, X = (s) => ('abcdefgh'.indexOf(s[0]) - 3.5) * 0.06, Z = (s) => (4.5 - s[1]) * 0.06;
          at(X('g1'), 0.86, Z('g1')); const near = h.near; h.aimAt.dispatchEvent({ type: 'squeezestart' }); at(X('f2'), 0.95, Z('f2')); const held = K.held?.from; at(X('f3'), 0.88, Z('f3')); h.aimAt.dispatchEvent({ type: 'squeezeend' });
          const moved = C.play.game.get('f3')?.type, glove = h.fingers.mesh.visible && !!h.fingers.mesh.material.map; h.aimAt.dispatchEvent({ type: 'selectstart' }); h.aimAt.dispatchEvent({ type: 'selectend' });
          // point at the card's last button (All Lessons) and pull the trigger
          const i = C.ui.model.buttons.length - 1, p = new V(); let hit = false;
          for (let u = -0.29; u < 0.3 && !hit; u += 0.02) for (let v = -0.28; v < 0.29; v += 0.02) { p.set(u, v, 0); C.ui.card.localToWorld(p); const o = new V(0.1, 1.1, 0.2), m = h.aimAt.matrix; m.lookAt(o, p, C.camera.up); m.setPosition(o); h.grip.matrix.copy(m); h.aimAt.matrixWorldNeedsUpdate = h.grip.matrixWorldNeedsUpdate = true; K.update(); if (h.over?.i === i) { hit = true; break; } }
          h.aimAt.dispatchEvent({ type: 'selectstart' }); return { near, held, moved, glove, hit, view: C.play.view };
        });
        vr.near === 'g1' && vr.held === 'g1' && vr.moved === 'n' && vr.glove && vr.hit && vr.view === 'menu' ? ok('VR hands: grab, carry, drop, press a button') : fail(`${name}: VR hands ${JSON.stringify(vr)}`);
        // bare hands: the glove follows the tracked joints (faked), a piece is picked up where thumb and finger meet; the seat and Table Height
        const bare = await t.page.evaluate(() => {
          const C = window.__chess, K = C.control, h = K.hands[1], F = h.fingers, J = F.hand.joints, Group = C.dolly.constructor; C.play.free(); h.src = { hand: {}, handedness: 'right' }; F.hand.visible = true; h.aimAt.visible = false;
          const names = ['wrist', ...['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'].map(n => 'thumb-' + n), ...['index', 'middle', 'ring', 'pinky'].flatMap(f => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(n => `${f}-finger-${n}`))];
          const at = (x, y, z) => { names.forEach((n, i) => { const j = J[n] ||= F.hand.add(new Group()).children.at(-1); j.matrixAutoUpdate = false; j.visible = true; j.jointRadius = 0.0098; const tip = n === 'thumb-tip' ? -0.004 : n === 'index-finger-tip' ? 0.004 : 0.02 + i * 0.002; j.matrix.makeTranslation(x + tip, y, z); }); F.hand.updateMatrixWorld(true); K.update(); }, X = (s) => ('abcdefgh'.indexOf(s[0]) - 3.5) * 0.06, Z = (s) => (4.5 - s[1]) * 0.06;
          at(X('b1'), 0.86, Z('b1')); h.aimAt.dispatchEvent({ type: 'selectstart' }); at(X('c3'), 0.88, Z('c3')); const bones = F.mesh.skeleton.bones, wrist = Math.abs(bones[0].matrixWorld.elements[12] - X('c3') - 0.02) < 1e-6; h.aimAt.dispatchEvent({ type: 'selectend' });
          const out = { moved: C.play.game.get('c3')?.type, glove: F.mesh.visible && !h.glove.visible, joints: bones.length, wrist };
          C.play.settings(); C.camera.position.set(0.2, 0.7, 0.1); C.camera.updateMatrixWorld(); C.seat(); C.dolly.updateMatrixWorld(true); const y = () => C.camera.getWorldPosition(C.camera.position.clone()).y; const a = y(); C.ui.press(C.ui.model.buttons.length + 1); C.dolly.updateMatrixWorld(true);
          out.up = Math.round((a - y()) * 100); C.seat(); C.dolly.updateMatrixWorld(true); out.kept = Math.round((a - y()) * 100); out.saved = localStorage.getItem('chess:table'); return out;
        });
        bare.moved === 'n' && bare.glove && bare.joints === 25 && bare.wrist && bare.up === 3 && bare.kept === 3 && bare.saved === '3' ? ok('bare hands: pinch and carry, glove follows the joints; Table Height kept after recentring') : fail(`${name}: bare hands ${JSON.stringify(bare)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t);
      await t.page.close();
    }
    if (mine('engine')) {
      // Chess Quest rules on the Free Board (castling, en passant, promotion, checkmate), and the engine
      const name = '?engine=1';
      console.log(name);
      const t = await open(browser, base, name === 'game' ? '' : name);
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        await t.page.click('#btnScreen');
        const e = await t.page.evaluate(async () => { const r = await window.__chess.engine.think('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', { depth: 6 }); return [r.best, r.lines[0].mate]; });
        e[0] === 'd1d8' && e[1] === 1 ? ok('engine finds mate in one') : fail(`${name}: engine said ${JSON.stringify(e)}`);
        const g = await t.page.evaluate(async () => {
          const C = window.__chess, wait = (ms) => new Promise(r => setTimeout(r, ms)), go = async (list) => { for (const m of list.split(' ')) { C.control.tap(m.slice(0, 2)); C.control.tap(m.slice(2, 4)); if (m[4]) { C.ui.press('qrbn'.indexOf(m[4])); await wait(50); } } };
          const same = () => { const G = C.play.game, a = {}; for (const r of G.board()) for (const q of r) if (q) a[q.square] = q.color + q.type; const b = {}; for (const s in C.board.things) b[s] = C.board.things[s].userData.color + C.board.things[s].userData.type; return Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k]); };
          const out = {}; C.play.free(); await go('e2e4 a7a6 e4e5 d7d5 e5d6 a6a5 g1f3 a5a4 f1c4 a4a3 e1g1 a3b2 d6c7 b2a1n c7b8q'); out.ep = !C.play.game.get('d5'); out.castled = C.play.game.get('g1')?.type === 'k' && C.play.game.get('f1')?.type === 'r'; out.promo = C.play.game.get('b8')?.type === 'q' && C.play.game.get('a1')?.type === 'n'; out.same = same();
          C.play.free(); await go('f2f3 e7e5 g2g4 d8h4'); out.mate = C.ui.model.title; out.same2 = same(); out.saves = Object.keys(localStorage).filter(k => k === 'chess:learn').length; return out;
        });
        g.ep && g.castled && g.promo && g.same && g.same2 && g.mate === 'Checkmate!' && !g.saves ? ok('en passant, castling, promotion and checkmate') : fail(`${name}: rules ${JSON.stringify(g)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t);
      await t.page.close();
    }

    if (mine('notebook')) {
      // Old Tock's notebook: everything saved before it stays byte for byte, the last game is read, then puzzles and a new game are written down
      const name = 'notebook', old = { 'chess:schema': '2', 'chess:quest': '{"skill":812,"best":{"pawn":7},"seen":["AATfX"],"set":null,"miss":{"0olA8":[1,99999]},"start":"pawn"}', 'chess:wins': '{"tock":{"won":2,"lost":1,"drawn":0}}', 'chess:learn': '{"rook":[2,4,4]}', 'chess:daily': '{"days":{"20000":2}}', 'chess:run': '{"best":9,"runs":3,"seen":["AATfX"]}', 'chess:review': '{"robot":"tock","moves":["e2e4","e7e5","d1h5","b8c6","h5e5","c6e5"],"side":"w","result":"lost"}' };
      console.log(name); const t = await open(browser, base, '', { seed: old });
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); await t.page.click('#btnScreen');
        const read = (n) => t.page.waitForFunction((n) => { const g = JSON.parse(localStorage.getItem('chess:games') || '[]'); return g.length === n && g.every(x => !x.todo) && !window.__chess.play.book.busy; }, n, { timeout: 60000 }); await read(1);
        const a = await t.page.evaluate((old) => ({ kept: Object.keys(old).filter(k => localStorage.getItem(k) !== old[k]).join(), slip: JSON.parse(localStorage.getItem('chess:games'))[0].slips[0], save: window.__chess.play.book.tally('bait').games.join() + window.__chess.play.book.tally('save').games.join() }), old);
        a.kept === '' ? ok('everything saved before the notebook is unchanged') : fail(`${name}: changed ${a.kept}`); a.slip?.[0] === 4 && a.slip[3] === 'q' ? ok('the last game is read: it found the lost queen') : fail(`${name}: read ${JSON.stringify(a)}`);
        const b = await t.page.evaluate(async () => {
          const C = window.__chess, P = C.play, B = P.book, wait = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); }, out = {}, tap = (m) => { C.control.tap(m.slice(0, 2)); C.control.tap(m.slice(2, 4)); }, moves = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'];
          P.quest.begin('pawn'); await wait(() => C.control.game); tap(P.quest.question.ans); const kind = P.quest.question.kind; out.alone = B.log(kind).at(-1)?.slice(1, 3).join(); P.quest.practise('mate', 'Checkmates'); await wait(() => C.control.game); C.ui.press(0); tap(P.quest.question.ans); out.helped = B.log('mate').at(-1)?.slice(1, 3).join();
          const was = B.tally('mate').games.join(); localStorage.setItem('chess:game', JSON.stringify({ robot: 'tock', moves })); P.match.open(); await wait(() => C.control.game); C.ui.press(0); await wait(() => C.board && JSON.parse(localStorage.getItem('chess:skills')).aided.length); tap('h5f7'); await wait(() => B.games().length === 2);
          const g = B.games()[1]; out.game = [g.todo, g.result, g.aided.length, g.moves.split(' ').length].join(); B.undo(); out.undone = B.games().length + '' + JSON.parse(localStorage.getItem('chess:skills')).aided.length; B.finished({ robot: 'tock', moves: [...moves, 'h5f7'], side: 'w', result: 'won' }, new Map()); P.menu(); out.was = was; return out;
        });
        await read(2); const c = await t.page.evaluate(() => [window.__chess.play.book.tally('mate').games.join(), window.__chess.play.book.log('mate').at(-1).slice(1, 3).join()].join(' '));
        b.alone === '2,q' && b.helped === '1,p' && b.game === '1,won,1,7' && b.undone === '11' && b.was === '0,0' && c === '0,1 1,g' ? ok('puzzles and games are written down, with help marked, and a taken-back game is not') : fail(`${name}: ${JSON.stringify(b)} ${c}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }

    if (mine('recall')) {
      // Old Tock brings up past games: only from kept ones, at most every second new game, about a queen you take again, and never on a test link
      const name = 'recall', g = (moves, result, n) => ({ at: Date.now() - n * 864e5, robot: 'tock', moves, side: 'w', result, slips: [[0, 'move', 200, null]] }), q = 'e2e4 e7e5 g1f3 d8h4 f3h4 b8c6 f1c4', seed = { 'chess:schema': '2', 'chess:wins': '{"tock":{"won":2,"lost":1,"drawn":0}}', 'chess:games': JSON.stringify([g('f2f3 e7e5 g2g4 d8h4', 'lost', 5), g(q, 'won', 4), g(q, 'won', 3)]) };
      console.log(name); const t = await open(browser, base, '', { seed });
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); await t.page.click('#btnScreen');
        const a = await t.page.evaluate(async () => {
          const C = window.__chess, M = C.play.match, heard = []; const say = C.ui.say; C.ui.say = (s) => { if (s) heard.push(s); return say(s); };
          const wait = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); }, out = {}; localStorage.setItem('chess:coach', 'false');
          M.open(true, 'tock', 'w'); out.first = heard.at(-1); M.open(true, 'tock', 'w'); out.second = heard.at(-1);
          M.open(true, 'tock', 'w', ['e2e4', 'e7e5', 'g1f3', 'd8h4']); await wait(() => C.control.game); C.control.tap('f3'); C.control.tap('h4'); await wait(() => heard.some(s => s.startsWith('Not again!'))); out.queen = heard.filter(s => s.startsWith('Not again!')).length; out.kept = JSON.parse(localStorage.getItem('chess:recall')); return out;
        });
        a.first.startsWith('Two games, two queens lost.') && a.first.endsWith('*Good luck!*') && a.second.startsWith('Again?') && a.queen === 1 && a.kept.last.join() === '2,39' ? ok('he remembers the last games, not every time, and his queen when you take her again') : fail(`${name}: ${JSON.stringify(a)}`);
        const l = await open(browser, base, '?recall=5'); await l.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await l.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); await l.page.click('#btnScreen');
        const b = await l.page.evaluate(() => [document.getElementById('say').textContent, localStorage.getItem('chess:recall')]); check('?recall=5', l); await l.page.close(); b[0].includes('jumpy ones') && b[1] === null ? ok('?recall=5 says line 5 and saves nothing') : fail(`${name}: ${JSON.stringify(b)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }
    if (mine('train')) {
      // the gold Train button: the rusty skill is picked, the two missed puzzles come first, and it counts once, after ten moves or when the game ends
      const name = 'train', day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), good = [day - 1, 2, 'q', 700], log = { free: [good, good], escape: [good, good], save: [good, good], mate: [good, good], fork: [[day - 9, 0, 'q', 700], [day - 9, 1, 'q', 700]] }, mate4 = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'];
      console.log(name); const t = await open(browser, base, '', { seed: { 'chess:skills': JSON.stringify({ log, tally: {}, aided: [] }), 'chess:quest': JSON.stringify({ skill: 760, best: { pawn: 7 }, miss: { A0Pr8: [0, day - 1], '1Pkgx': [0, day - 1] } }), 'chess:games': JSON.stringify([{ at: 1, moves: 'e2e4', side: 'w', result: 'lost', slips: [[5, 'save', 900, 'q']] }]), 'chess:game': JSON.stringify({ robot: 'tock', moves: mate4, side: 'w' }) } });
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); await t.page.click('#btnScreen'); await t.page.click('#card .hero');
        const press = (label) => t.page.click(`#card button >> text=${label}`), ready = () => t.page.waitForFunction(() => window.__chess.control.game, null, { timeout: 20000 }), train = () => t.page.evaluate(() => JSON.parse(localStorage.getItem('chess:train'))), title = () => t.page.evaluate(() => window.__chess.ui.model.title);
        const solve = async () => { for (let k = 0; k < 3; k++) { await ready(); if (await t.page.evaluate(() => { const C = window.__chess, a = C.play.quest.question.ans; C.control.tap(a.slice(0, 2)); C.control.tap(a.slice(2, 4)); if (a[4]) C.ui.press('qrbn'.indexOf(a[4])); return /Got It|Solved/.test(C.ui.model.title); })) break; } const id = await t.page.evaluate(() => window.__chess.play.quest.question.id); await press('Next'); return id; };
        const plan = await t.page.evaluate(() => window.__chess.ui.model.plan.map(p => p.label).join()); await press('Start Training'); const warm = [await solve(), await solve()].sort().join(); await ready(); await press('Stop Here'); await t.page.click('#card .hero'); const kept = await title() + await t.page.evaluate(() => window.__chess.ui.model.plan[0].state); await press('Carry On');
        for (let i = 0; i < 3; i++) await solve(); const goal = await t.page.evaluate(() => window.__chess.ui.model.goal.label); await press('Let Us Play'); await ready(); await t.page.evaluate(() => { const C = window.__chess; C.control.tap('h5'); C.control.tap('f7'); setTimeout(() => C.play.party.skip(), 500); }); await t.page.waitForFunction(() => { window.__chess.play.party.skip(); return window.__chess.ui.model.buttons.some(b => b.label === 'Finish Training'); }, null, { timeout: 20000 }); await press('Finish Training'); const end = await title(), one = await train();
        plan === 'Warm Up,Forks,A Game With One Goal' && warm === '1Pkgx,A0Pr8' && kept === 'Today With Old Tockdone' && goal === 'Is My Queen Safe?' && end === 'Well Trained' && one.n === 1 && !one.on && one.last[0][1] === 'fork' ? ok('a whole training: missed puzzles, the rusty skill, one goal, and it carries on after Stop Here') : fail(`${name}: ${[plan, warm, kept, goal, end, JSON.stringify(one)].join(' | ')}`);
        await t.page.evaluate((day) => { localStorage.setItem('chess:train', JSON.stringify({ n: 1, last: [], on: { day, skill: 'pin', warm: [1, 0], drill: [1, 1, 0], had: 9, goal: 'all' } })); window.__chess.play.menu(); }, day); await t.page.click('#card .hero'); await press('Carry On'); await press('Let Us Play'); await ready(); await t.page.evaluate(() => { const C = window.__chess; C.control.tap('e2'); C.control.tap('e4'); }); await t.page.waitForFunction(() => window.__chess.ui.model.title === 'Well Trained', null, { timeout: 20000 }); await press('Keep Playing'); await ready(); const two = await train(), on = await t.page.evaluate(() => window.__chess.play.match.game.history().length + window.__chess.ui.model.title);
        two.n === 2 && !two.on && on === '2Your Move' ? ok('ten moves finish it, and the game goes on') : fail(`${name}: ${on} ${JSON.stringify(two)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }

    if (mine('skills')) {
      // My Skills: each gear says how its skill is going, lamps never go down, a tap on a gear opens its card, and the machine fits the headset's budget
      const name = 'skills', day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), L = (a, ago) => a.map(s => [day - ago, s, 'q', 700]);
      console.log(name); const t = await open(browser, base, '', { seed: { 'chess:skills': JSON.stringify({ log: { mate: L([2, 2, 2, 2, 2, 2], 1), fork: L([2, 2, 2], 20), save: L([0, 0, 1], 1), pin: L([2, 1, 2], 1) }, tally: { mate: { puzzles: [28, 30], games: [2, 2] }, fork: { puzzles: [6, 9] } }, aided: [] }), 'chess:quest': JSON.stringify({ skill: 700, best: { pawn: 8 } }), 'chess:train': JSON.stringify({ n: 12, last: [], on: null }) } });
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.click('#btnScreen'); await t.page.evaluate(() => window.__chess.fly.stop()); await t.page.click('#card button >> text=My Skills');
        const got = await t.page.evaluate(() => { const C = window.__chess, M = C.play.skills.machine, S = () => M.list.filter(Boolean).map(s => s.id + ' ' + s.state + ' ' + s.lamps).join(), out = { list: S() }; C.screen.frame(); C.renderer.render(C.scene, C.camera); const i = C.renderer.info.render; Object.assign(out, { tris: i.triangles, calls: i.calls, board: C.board.root.visible });
          C.play.book.puzzle('fork', 2, 'p'); C.play.book.puzzle('fork', 2, 'p'); C.play.book.puzzle('mate', 0, 'p'); C.play.book.puzzle('mate', 0, 'p'); C.play.skills.open(); out.after = S(); C.camera.updateMatrixWorld(true); const v = M.spot(3).project(C.camera), r = document.querySelector('canvas').getBoundingClientRect(); return Object.assign(out, { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }); });
        await t.page.mouse.click(got.x, got.y); const card = await t.page.evaluate(() => window.__chess.ui.model.title), back = await t.page.evaluate(() => { const C = window.__chess, M = C.play.skills.machine; let hit = false; const V = C.camera.position.constructor, p = M.spot(1), n = new V(0, 1, 0); hit = M.near(p.clone())?.i === 1 && M.near(p.clone().addScaledVector(n, 0.3)) === null; C.play.menu(); return hit + '' + M.on + C.board.root.visible; });
        got.list === 'free slow 2,escape slow 1,save rusty 0,fork rusty 2,mate humming 4,pin good 0,trick new 0' && got.after === 'free slow 2,escape slow 1,save rusty 0,fork good 2,mate good 4,pin good 0,trick new 0' && !got.board && card === 'Forks' && back === 'truefalsetrue' ? ok('gears follow the notebook, practice cleans the rust, lamps stay lit, a tap opens a gear') : fail(`${name}: ${JSON.stringify(got)} ${card} ${back}`);
        got.tris <= BUDGET.tris && got.calls <= BUDGET.calls ? ok(`with the machine: ${got.tris} triangles, ${got.calls} draws`) : fail(`${name}: over budget, ${got.tris} triangles, ${got.calls} draws`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }

    if (mine('colors')) {
      // Colors, his card game: the rules, the practice game by mouse, a big hand on every page, the bell for both, a win kept, and the stand in the headset
      const name = 'colors'; console.log(name); const t = await open(browser, base, '', { seed: { 'chess:schema': '1', 'chess:secret': '{"found":true,"cups":{"best":4,"plays":2}}' } });
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.setViewportSize({ width: 1180, height: 820 });
        await t.page.evaluate(() => { const C = window.__chess; C.draw = C.renderer.render.bind(C.renderer); C.renderer.render = () => {}; C.begin('screen'); C.fly.stop(); C.screen.frame(); window.G = C.play.games.colors; window.until = async (f) => { for (let i = 0; i < 600 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return !!f(); }; window.press = async (re) => { const at = () => C.ui.model.buttons.findIndex(b => re.test(b.label)); await window.until(() => at() >= 0); C.ui.press(at()); }; C.play.games.pick(); C.ui.press(C.ui.model.tiles.findIndex(t => t.label === 'Colors') + 1); });
        const rules = await t.page.evaluate(async () => { const M = await import(performance.getEntriesByType('resource').find(r => /\/colorsmind\.js/.test(r.name)).name), d = M.pack(), c = (c, v) => ({ c, v }); let bad = 0; for (let i = 0; i < 3000; i++) { const s = M.shuffle(M.pack()), top = s.pop(), h = s.splice(0, 5), want = top.c < 4 ? top.c : 1, k = M.choose(h, top, want, i % 7 + 1, i % 4), any = h.some(x => M.fits(x, top, want)); if (k < 0 ? any : !M.fits(h[k], top, want)) bad++; }
          return [d.length, bad, M.fits(c(0, 5), c(1, 5), 1), M.fits(c(0, 5), c(1, 6), 1), M.fits(c(2, 'jam'), c(0, 'jam'), 0), M.fits(c(4, 'any'), c(0, 1), 0), M.fits(c(4, 'any'), c(3, 'any'), 3), M.fits(c(2, 4), c(3, 'any'), 3)].join(); });
        rules === '96,0,true,false,true,true,true,false' ? ok('Colors rules: 96 cards, what goes on what, he never plays a wrong card') : fail(`${name}: rules ${rules}`);
        const yours = () => t.page.waitForFunction(() => window.G.state.phase === 'yours' && !window.G.hand.busy, null, { timeout: 20000 }), click = async (c, v) => { await yours(); const at = await t.page.evaluate(([c, v]) => { const H = window.G.hand, d = H.cards.find(d => d.c === c && d.v === v); return [d.x + H.box.gap / 2, H.box.top + 60]; }, [c, v]); await t.page.mouse.move(...at); await t.page.mouse.click(...at); await t.page.mouse.move(400, 60); };
        await click(1, 8); const held = await t.page.evaluate(() => window.G.state.you.length); await click(2, 7); await click(0, 5); await click(2, 'jam'); await click(4, 'any'); await t.page.click('#card button >> text=Teal'); await t.page.click('#card button >> text=Ring The Bell'); await click(1, 8);
        const taught = await t.page.evaluate(async () => { await window.until(() => /Game/.test(window.__chess.ui.model.title)); const s = JSON.parse(localStorage.getItem('chess:secret')); return [s.colors.taught, s.colors.won, s.cups.best, s.found].join(); }); held === 5 && taught === 'true,0,4,true' ? ok('Colors: the practice game by mouse, a wrong card stays in the hand') : fail(`${name}: practice ${held} ${taught}`);
        // rigged games. deal() takes the pack with the last card first: yours and his in turn, and the first card of the pile on the very end
        const game = await t.page.evaluate(async () => {
          const C = window.__chess, G = window.G, { until, press } = window, S = () => G.state, c = (c, v) => ({ c, v }), out = {}, saved = () => JSON.parse(localStorage.getItem('chess:secret')).colors, mine = () => until(() => S().phase === 'yours' && !G.hand.busy), set = async (you, him) => { await mine(); const s = S(); for (const d of him) d.o = s.him[0].o; s.you.splice(0, 99, ...you); s.him.splice(him.length); him.forEach((d, i) => { s.him[i].c = d.c; s.him[i].v = d.v; }); G.settle(); C.ui.redraw?.(); };
          const pack = () => Array.from({ length: 40 }, (_, i) => c(3, i % 10)), go = () => G.deal([...pack(), ...Array.from({ length: 14 }, (_, i) => c(3, i % 10)), c(2, 3)]);
          go(); await mine(); C.scene.updateMatrixWorld(); C.draw(C.scene, C.camera); const r = C.renderer.info.render; out.draw = [r.triangles, r.calls];
          await set([c(2, 1), c(0, 1)], [c(1, 1), c(1, 2), c(1, 3)]); G.play(S().you[0]); await until(() => S().phase === 'bell'); await until(() => S().you.length === 3); out.forgot = S().you.length; await mine(); // no bell: two more
          await set([c(0, 9), c(1, 'take'), c(1, 9)], [c(1, 5)]); G.slip = true; G.ring(); await until(() => S().him.length === 3); await mine(); out.caught = S().him.length; const n = S().him.length; S().you[1].c = S().want; const tk = S().you[1]; G.play(tk); await until(() => S().him.length === n + 2); out.take = true; await mine();
          await set([{ c: S().want, v: 'jam' }, c(0, 1), c(1, 1)], [c(1, 2), c(1, 3)]); G.play(S().you[0]); await until(() => S().phase === 'yours' && S().you.length === 2); out.jam = S().him.length; await set([{ c: S().want, v: 4 }], [c(1, 2), c(1, 3)]); G.play(S().you[0]); await until(() => S().phase === 'over'); out.won = [C.ui.model.title, saved().won, saved().lost, saved().level].join(); return out; });
        game.forgot === 3 && game.caught === 3 && game.take && game.jam === 2 && game.won === 'You Won!,1,0,1' && game.draw[0] <= BUDGET.tris && game.draw[1] <= BUDGET.calls ? ok(`Colors: the bell for both, Take Two, Jam, a win kept (${Math.round(game.draw[0] / 1000)}k tris, ${game.draw[1]} draws)`) : fail(`${name}: game ${JSON.stringify(game)}`);
        // fifteen cards: every strip answers to its own card, whichever is lifted, and none is too thin for a finger
        const wide = []; for (const [w, h] of [[1180, 820], [820, 1180], [744, 1133], [390, 760], [1440, 800]]) { await t.page.setViewportSize({ width: w, height: h }); wide.push(await t.page.evaluate(async () => { const G = window.G, H = G.hand; if (G.state.phase === 'over') { window.press(/^Play Again/); } await window.until(() => G.state.phase === 'yours' && !H.busy); while (G.state.you.length < 15) G.give('you'); await window.until(() => !H.busy); await new Promise(r => setTimeout(r, 100)); let bad = 0; const B = H.box; H.cards.forEach((d, i) => { const y = d.at[1] + 30; if (H.at(d.x + B.gap / 2, y) !== d) bad++; }); return [Math.floor(B.gap), B.rows, bad, H.root.offsetWidth === Math.round(document.getElementById('card').offsetWidth === innerWidth ? innerWidth : innerWidth - document.getElementById('card').offsetWidth)].join(); })); }
        wide.every(s => { const [gap, , bad, fit] = s.split(','); return +gap >= 38 && bad === '0' && fit === 'true'; }) && wide[1].split(',')[1] === '1' && wide[3].split(',')[1] === '2' ? ok(`Colors: 15 cards fit on an iPad, a phone and a laptop (strips ${wide.map(s => s.split(',')[0]).join(', ')} px)`) : fail(`${name}: big hand ${wide.join(' | ')}`);
        // no two cards standing side by side cut through each other, his or yours in the headset, few or many: each stays on one side of the next wherever they overlap
        const apart = `(cs) => { for (let k = 0; k + 1 < cs.length; k++) { const a = cs[k].o.to, b = cs[k + 1].o.to, w = 0.139 * (a.size ?? 1), h = 0.197 * (a.size ?? 1), un = a.q.clone().invert(); let lo = 9, hi = -9; for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) { const v = b.p.clone().set(x / 20 * w, y / 20 * h, 0).applyQuaternion(b.q).add(b.p).sub(a.p).applyQuaternion(un); if (Math.abs(v.x) < w / 2 && Math.abs(v.y) < h / 2) { lo = Math.min(lo, v.z); hi = Math.max(hi, v.z); } } if (lo < 0.0003 && hi > -0.0003) return false; } return true; }`;
        const his = await t.page.evaluate(async (f) => { const G = window.G, S = G.state, un = (0, eval)(f), bad = []; for (let n = S.him.length; n <= 15; n++) { if (S.him.length < n) G.give('him'); if (!un(S.him)) bad.push(n); } return [S.him.length, bad.join(' ')].join(); }, apart); his === '15,' ? ok('Colors: his cards stand clear of each other, up to fifteen') : fail(`${name}: his cards cut through each other ${his}`);
        // the score on the Pick A Game page: one line on an iPad, and on a small page a big score never leaves a number alone on its line
        const lines = []; for (const [w, won, lost] of [[1180, 0, 1], [1180, 12, 10], [1024, 12, 10]]) { await t.page.setViewportSize({ width: w, height: w === 1024 ? 768 : 820 }); lines.push(await t.page.evaluate(async ([won, lost]) => { const C = window.__chess, k = 'chess:secret', s = JSON.parse(localStorage.getItem(k)), was = { ...s.colors }; localStorage.setItem(k, JSON.stringify({ ...s, colors: { ...was, won, lost } })); C.play.games.pick(); await new Promise(r => setTimeout(r, 100)); const e = [...document.querySelectorAll('.tile')].find(e => /Colors/.test(e.innerText)).querySelector('small'), n = e.firstChild, r = document.createRange(), y = (i) => { r.setStart(n, i); r.setEnd(n, i + 1); return Math.round(r.getBoundingClientRect().top); }, at = n.data.indexOf('Him'), out = [y(0) === y(n.length - 1), y(at) === y(n.length - 1)].join(); localStorage.setItem(k, JSON.stringify(s)); return out; }, [won, lost])); }
        lines[0] === 'true,true' && lines[1] === 'true,true' && /,true$/.test(lines[2]) ? ok('Colors: its score stays in one piece on the Pick A Game page') : fail(`${name}: score lines ${lines.join(' | ')}`);
        // the headset: a finger pushes a card out of the stand, and a pinch from further away plays one
        const vr = await t.page.evaluate(async (f) => {
          const C = window.__chess, G = window.G, { until } = window, K = C.control, h = K.hands[1], V = C.camera.position.constructor, real = K.update, S = () => G.state, out = {}, c = (c, v) => ({ c, v }), top = c(2, 3); C.leave(); C.begin('vr'); K.update = () => {}; G.open(); G.deal([...Array.from({ length: 40 }, (_, i) => c(i % 4, 9)), ...Array.from({ length: 14 }, (_, i) => c(2, i % 10)), top]); await until(() => S().phase === 'yours'); await new Promise(r => setTimeout(r, 900)); out.hidden = G.hand.root.hidden && !G.hand.cards.length; C.dolly.position.set(0, 0, 0); C.dolly.rotation.set(0, 0, 0); C.dolly.updateMatrixWorld();
          h.aimAt.visible = h.grip.visible = true; h.src = { handedness: 'right', gamepad: { buttons: [] } }; const o = new V(0.05, 1.15, 0.45), d = S().you[2], to = d.o.p.clone().add(new V(-0.025, 0, 0).applyQuaternion(d.o.q)), m = h.aimAt.matrix; m.lookAt(o, to, C.camera.up); m.setPosition(o); h.grip.matrix.copy(m); h.aimAt.matrixWorldNeedsUpdate = h.grip.matrixWorldNeedsUpdate = true; real(); out.aim = h.over?.i; h.aimAt.dispatchEvent({ type: 'selectstart' }); h.aimAt.dispatchEvent({ type: 'selectend' }); out.pinched = !S().you.includes(d) && S().top === d; await until(() => S().phase === 'yours'); await new Promise(r => setTimeout(r, 900));
          h.src.hand = {}; const was = h.fingers.update; h.fingers.update = () => true; h.aimAt.visible = false; const e = S().you.find(x => x.v === S().top.v || x.c === S().want), n = new V(0, 0, 1).applyQuaternion(e.o.q), at = e.o.p.clone().add(new V(-0.025, 0, 0).applyQuaternion(e.o.q)), push = (z) => { h.fingers.point.copy(at).addScaledVector(n, z); real(); }; push(0.03); push(0.012); push(-0.004); out.pushed = !S().you.includes(e); const bell = C.play.games.colors.near(new V(0.24, 0.83, 0)); out.bell = bell?.i; while (S().you.length < 15) G.give('you'); out.apart = (0, eval)(f)(S().you);
          h.fingers.update = was; h.src = null; K.update = real; C.play.menu(); out.back = C.board.root.visible && !G.on; C.leave(); return out; }, apart);
        vr.hidden && vr.aim === 4 && vr.pinched && vr.pushed && vr.bell === 1 && vr.apart && vr.back ? ok('Colors in the headset: point and pinch a card, push one with a finger, fifteen stand clear of each other') : fail(`${name}: headset ${JSON.stringify(vr)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }

    if (mine('chimes')) {
      // Chimes: he plays and a real tap answers, it grows, one slip is forgiven, the next ends the run, the best is kept beside the other games, and a finger rings a bell in the headset
      const name = 'chimes'; console.log(name); const t = await open(browser, base, '', { seed: { 'chess:schema': '1', 'chess:secret': '{"found":true,"cups":{"best":4,"plays":2}}' } });
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        const a = await t.page.evaluate(async () => {
          const C = window.__chess, G = window.G = C.play.games.chimes; C.draw = C.renderer.render.bind(C.renderer); C.renderer.render = () => {}; window.until = async (f) => { for (let i = 0; i < 800 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return !!f(); }; window.phase = (p) => until(() => G.state.phase === p); window.kept = () => JSON.parse(localStorage.getItem('chess:secret'));
          C.begin('screen'); C.fly.stop(); C.play.games.pick(); C.ui.press(C.ui.model.tiles.findIndex(t => t.label === 'Chimes') + 1); G.press(1); const out = { free: G.state.phase === 'ready' && G.state.bells[1].lit > 0 }; C.ui.press(C.ui.model.buttons.findIndex(b => b.label === 'Start'));
          const heard = [], was = G.state.bells.map(b => b.age); await until(() => { G.state.bells.forEach((b, i) => { if (b.age < was[i] && G.state.phase === 'his') heard.push(i); was[i] = b.age; }); return G.state.phase === 'yours'; }); out.heard = new Set(heard).size === new Set(G.state.tune).size && G.state.tune.length === 2;
          C.scene.updateMatrixWorld(); C.draw(C.scene, C.camera); const r = C.renderer.info.render; out.draw = [r.triangles, r.calls]; out.at = G.state.tune.map(i => { const v = G.state.bells[i].at.clone(); v.y += 0.02; v.project(C.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); return out; });
        for (const at of a.at) await t.page.mouse.click(...at);
        const b = await t.page.evaluate(async () => {
          const C = window.__chess, out = {}; await until(() => G.state.tune.length === 3); await phase('yours'); out.grew = [G.state.tune.length, kept().chimes.best].join(); G.press((G.state.tune[0] + 1) % 5); await phase('his'); await phase('yours'); out.again = [G.state.tune.length, G.state.spare].join(); const tune = G.state.tune.slice(); dispatchEvent(new KeyboardEvent('keydown', { key: String(tune[0] + 1) })); out.key = G.state.step; G.press((tune[1] + 1) % 5); await phase('over'); out.over = [C.ui.model.title, kept().chimes.best, kept().chimes.plays, kept().cups.best].join(); C.play.menu(); out.back = C.board.root.visible && !C.tock.both; return out; });
        const good = a.free && a.heard && b.grew === '3,2' && b.again === '3,false' && b.key === 1 && b.over === 'Your Best Ever!,2,1,4' && b.back && a.draw[0] <= BUDGET.tris && a.draw[1] <= BUDGET.calls;
        good ? ok(`Chimes: a tune by tap, one note longer, a slip forgiven once, the best kept (${Math.round(a.draw[0] / 1000)}k tris, ${a.draw[1]} draws)`) : fail(`${name}: ${JSON.stringify([a, b])}`);
        // the headset: a fingertip comes down on a bell from above, and has to lift before it rings again
        const vr = await t.page.evaluate(async () => {
          const C = window.__chess, K = C.control, h = K.hands[1], real = K.update, was = h.fingers.update, out = {}; C.leave(); C.begin('vr'); K.update = () => {}; G.open(); C.dolly.position.set(0, 0, 0); C.dolly.rotation.set(0, 0, 0); C.dolly.updateMatrixWorld(); h.aimAt.visible = false; h.src = { handedness: 'right', hand: {} }; h.fingers.update = () => true;
          const S = G.state, rings = S.bells.map(() => 0), to = (i, y) => { const b = S.bells[i]; b.age = 5; h.fingers.point.copy(b.tip); h.fingers.point.y += y; real(); if (b.age === 0) rings[i]++; }; for (const y of [0.04, 0.02, 0.005, 0.002]) to(3, y); to(3, 0.004); to(3, 0.001); for (const y of [0.035, 0.02, 0.004]) to(3, y); to(4, 0.035); to(4, 0.005); out.rings = rings.join('');
          h.fingers.update = was; h.src = null; K.update = real; C.play.menu(); C.leave(); return out; });
        vr.rings === '00021' ? ok('Chimes in the headset: a fingertip rings a bell once each time it comes down') : fail(`${name}: headset ${JSON.stringify(vr)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }

    if (mine('pokes')) {
      // poking Old Tock on the menu: a real tap reaches every part, too many on his mustache get a swat, a bare fingertip works, and nothing happens during a game
      const name = 'pokes'; console.log(name); const t = await open(browser, base, '');
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        const begin = async (w, h) => { await t.page.setViewportSize({ width: w, height: h }); await t.page.evaluate(() => { const C = window.__chess; C.draw ||= C.renderer.render.bind(C.renderer); C.renderer.render = () => {}; C.leave(); C.begin('screen'); C.fly.stop(); C.screen.frame(); }); await settle(t.page, 700); };
        const tap = async (id, side, n = 0) => { const at = await t.page.evaluate(([id, side, n]) => { const C = window.__chess, up = document.body.classList.contains('faced'), r = up ? document.getElementById('face').getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight }, cam = up ? C.screen.mug : C.camera, s = C.pokes.ALL.filter(s => s.id === id && s.side === side)[n], v = C.camera.position.clone(); C.scene.updateMatrixWorld(true); cam.updateMatrixWorld(true); s.bone.localToWorld(s.box ? s.box.getCenter(v) : v.copy(s.c)); if (s.box) v.x += id === 'head' ? 0.15 : 0.19, v.y += id === 'head' ? 0.1 : -0.1; v.project(cam); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, [id, side, n]); await t.page.mouse.click(...at); return t.page.evaluate(([id, side]) => window.__chess.pokes.since(id, side) < 0.5, [id, side]); };
        const missed = [], said = () => t.page.evaluate(() => document.getElementById('say').textContent.trim()); await begin(1180, 820);
        for (const [id, side, n] of [['nose', 1], ['eye', -1], ['eye', 1], ['ear', -1], ['ear', 1], ['mustache', -1, 1], ['mustache', 1, 1], ['hand', -1], ['hand', 1], ['clock', 1], ['head', 1], ['chest', 1]]) { if (!await tap(id, side, n)) missed.push(id + side); await settle(t.page, 900); }
        await t.page.evaluate(() => { window.__chess.play.menu(); }); await settle(t.page, 4200); await tap('clock', 1); const time = await said(); for (let i = 0; i < 4; i++) { await tap('mustache', 1, 1); await settle(t.page, 200); } const swat = await said(), acted = await t.page.evaluate(() => window.__chess.tock.acting('swat'));
        await begin(768, 1024); const small = await t.page.evaluate(() => document.body.classList.contains('faced')) && await tap('nose', 1); // in the panel's little window, on an iPad held upright
        // a game: a tap on his nose in the panel's window does nothing. The headset: point and pull the trigger, then push with a bare fingertip, on the menu only
        await begin(1180, 820); await t.page.evaluate(() => window.__chess.play.match.open(true, '1')); await settle(t.page, 900); const busy = await tap('nose', 1);
        const vr = await t.page.evaluate(async () => {
          const C = window.__chess, P = C.pokes, K = C.control, h = K.hands[1], V = C.camera.position.constructor, wait = (ms) => new Promise(r => setTimeout(r, ms)), real = K.update, nose = P.ALL.find(s => s.id === 'nose'), at = () => { C.scene.updateMatrixWorld(true); return nose.bone.localToWorld(nose.c.clone()); }, out = {};
          C.leave(); C.begin('vr'); await wait(700); K.update = () => {}; C.dolly.position.set(0, 0, 0); C.dolly.rotation.set(0, 0, 0); h.aimAt.visible = h.grip.visible = true; h.src = { handedness: 'right', gamepad: { buttons: [] } };
          const point = () => { const o = new V(0.1, 1.2, 0.2), m = h.aimAt.matrix; m.lookAt(o, at(), C.camera.up); m.setPosition(o); h.grip.matrix.copy(m); h.aimAt.matrixWorldNeedsUpdate = h.grip.matrixWorldNeedsUpdate = true; real(); h.aimAt.dispatchEvent({ type: 'selectstart' }); h.aimAt.dispatchEvent({ type: 'selectend' }); };
          const push = () => { for (const d of [0.05, 0.03, 0.005]) { h.fingers.point.copy(at()); h.fingers.point.z += d; real(); } h.fingers.point.set(0, 1.2, 0.3); real(); }, hit = () => P.since('nose') < 0.4;
          point(); out.point = hit(); await wait(900); h.src.hand = {}; const was = h.fingers.update; h.fingers.update = () => true; h.aimAt.visible = false; out.before = hit(); push(); out.push = hit(); await wait(900); C.play.free(); push(); out.game = hit(); h.fingers.update = was; h.src = null; K.update = real; C.leave(); return out; });
        !missed.length && /\d:\d\d/.test(time) && /whiskers|mustache|unwound/.test(swat) && acted && small && !busy && vr.point && !vr.before && vr.push && !vr.game ? ok('poking Old Tock: every part answers a tap, he swats, pointing and a fingertip work in the headset, never during a game') : fail(`${name}: ${JSON.stringify([missed, time, swat, acted, small, busy, vr])}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }
    if (mine('lessons')) {
      // a newcomer's gold button is Lessons; finished lessons keep their ticks beside the How To Win lesson, which plays through; a stalemate is explained
      const name = 'lessons', old = { rook: [2, 4, 4], bishop: [2, 4, 4], queen: [2, 4, 5], knight: [2, 4, 5], king: [3, 1, 1], pawn: [3, 4, 1], special: [1, 1, 1] }, hero = () => { window.__chess.play.menu(); return window.__chess.ui.model.hero.label; };
      console.log(name); const still = async (o) => { await o.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await o.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); return o; }; // the first page stops drawing before the second opens, or a slow machine can't load it in time
      const n = await still(await open(browser, base, '')), t = await open(browser, base, '', { seed: { 'chess:schema': '2', 'chess:learn': JSON.stringify(old), 'chess:wins': '{"tock":{"won":1,"lost":0,"drawn":0}}' } });
      try {
        await still(t); for (const p of [n.page, t.page]) await p.click('#btnScreen');
        const first = [await n.page.evaluate(hero), await n.page.evaluate(() => window.__chess.ui.model.tiles.map(x => x.label).join()), await t.page.evaluate(hero)].join(' ');
        first === 'Lessons Play,Challenges,Daily Puzzle,Train Train' ? ok('Lessons is the gold button for a newcomer, Train for everyone else') : fail(`${name}: first menu ${first}`);
        const ticks = await t.page.evaluate(() => { window.__chess.play.lessons(); return window.__chess.ui.model.tiles.filter(x => !x.tick).map(x => x.label).join(); });
        ticks === 'How To Win' ? ok('finished lessons keep their ticks') : fail(`${name}: without a tick: ${ticks}`);
        const go = async (a, b) => { await t.page.waitForFunction(() => window.__chess.control.game, null, { timeout: 20000 }); await t.page.evaluate(([a, b]) => { window.__chess.control.tap(a); window.__chess.control.tap(b); }, [a, b]); }, press = (b) => t.page.click(`#card button >> text="${b}"`), won = (s) => t.page.waitForFunction((s) => window.__chess.ui.model.title === s, s, { timeout: 20000 }), said = () => t.page.evaluate(() => document.getElementById('say').textContent);
        await press('How To Win'); for (const [a, b] of [['a1', 'a8'], ['e2', 'd1'], ['b1', 'b8'], ['h5', 'h7']]) { await go(a, b); await won('Got It'); await press('Next'); }
        await go('c2', 'g6'); const stale = await said(); await t.page.waitForFunction(() => window.__chess.board.things.c2, null, { timeout: 20000 }); await go('c2', 'h2'); await won('Lesson Done');
        const kept = await t.page.evaluate(() => localStorage.getItem('chess:learn'));
        /^Stalemate!/.test(stale) && kept === JSON.stringify({ ...old, mate: [1, 1, 1, 1, 1] }) ? ok('the How To Win lesson plays through, explains a stalemate and is saved beside the rest') : fail(`${name}: ${stale} ${kept}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, n); check(name, t); await n.page.close(); await t.page.close();
    }
    if (mine('scarf')) {
      // Old Tock's holiday scarf: on through his last day, off the moment the next one starts, and light enough for the headset
      const name = 'scarf'; console.log(name); const t = await open(browser, base, '');
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        const r = await t.page.evaluate(() => { const C = window.__chess, real = Date.now, on = (...d) => { Date.now = () => new Date(...d).getTime(); C.scarf.update(0.016); return !!C.scarf.mesh?.visible; }; try { return { eve: on(2026, 11, 24, 12), last: on(2026, 11, 26, 23, 59, 59), after: on(2026, 11, 27), tris: C.scarf.mesh.geometry.index.count / 3 }; } finally { Date.now = real; } });
        r.eve && r.last && !r.after && r.tris < 1300 ? ok(`the scarf comes off after December 26 (${r.tris} tris)`) : fail(`${name}: ${JSON.stringify(r)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }
    if (mine('tree')) {
      // the Christmas tree: there through its last day, gone the moment the next one starts, never built on another day, and light enough for the headset
      const name = 'tree'; console.log(name); let t = await open(browser, base, '?tree=0');
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); const none = await t.page.evaluate(() => !window.__chess.tree.root); check(name, t); await t.page.close();
        t = await open(browser, base, ''); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); const r = await t.page.evaluate(() => { const C = window.__chess, real = Date.now, on = (...d) => { Date.now = () => new Date(...d).getTime(); C.tree.update(0.016); return !!C.tree.root?.visible; }; try { const out = { eve: on(2026, 11, 24, 12), last: on(2026, 11, 26, 23, 59, 59), after: on(2026, 11, 27), tris: 0 }; C.tree.root.traverse(o => { if (o.isMesh) out.tris += o.geometry.index.count / 3; }); return out; } finally { Date.now = real; } });
        none && r.eve && r.last && !r.after && r.tris < 6000 ? ok(`the tree is gone after December 26 (${r.tris} tris)`) : fail(`${name}: ${none} ${JSON.stringify(r)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }
    if (mine('lights')) {
      // the holiday lights: up through their last day, gone the moment the next one starts, never built on another day, and light enough for the headset
      const name = 'lights'; console.log(name); let t = await open(browser, base, '?lights=0');
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); const none = await t.page.evaluate(() => !window.__chess.lights.root); check(name, t); await t.page.close();
        t = await open(browser, base, ''); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); const r = await t.page.evaluate(() => { const C = window.__chess, real = Date.now, on = (...d) => { Date.now = () => new Date(...d).getTime(); C.lights.update(0.016); return !!C.lights.root?.visible; }; try { const out = { eve: on(2026, 11, 24, 12), last: on(2026, 11, 26, 23, 59, 59), after: on(2026, 11, 27), tris: 0 }; C.lights.root.traverse(o => { if (o.isMesh) out.tris += o.geometry.index.count / 3; }); return out; } finally { Date.now = real; } });
        none && r.eve && r.last && !r.after && r.tris < 1500 ? ok(`the lights are gone after December 26 (${r.tris} tris)`) : fail(`${name}: ${none} ${JSON.stringify(r)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }
    if (mine('stories')) {
      // Old Tock's stories: offered after the first game and then every second one, a tap for each line, the hall in view and under the budget, kept, told again from the page, the last one after Level 6, and the headset's view left alone
      const name = 'stories'; console.log(name); const t = await open(browser, base, '');
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.setViewportSize({ width: 1180, height: 820 });
        await t.page.evaluate(() => { const C = window.__chess; C.draw = C.renderer.render.bind(C.renderer); C.renderer.render = () => {}; C.begin('screen'); C.fly.stop(); C.screen.frame(); window.T = C.play.stories; window.saved = () => localStorage.getItem('chess:stories'); window.labels = () => (C.ui.model?.buttons || []).map(b => b.label); window.hush = () => { for (let i = 0; i < 30; i++) { C.voice.update(performance.now() + i * 400); C.play.stories.update(0.1); } };
          window.until = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return !!f(); }; window.win = async (id) => { C.play.match.almost(id, true); C.control.game.drop('h5', 'f7'); await window.until(() => C.play.party.busy); C.play.party.update(1); C.play.party.skip(); C.play.party.update(0.1); return window.until(() => C.ui.model?.title === 'You Won!'); }; });
        const one = await t.page.evaluate(async () => { const C = window.__chess, none = !window.labels().includes('Stories'); await window.win('tock'); const l = window.labels(), gold = C.ui.model.buttons.filter(b => b.kind === 'gold').length; C.ui.press(0); window.hush(); return [none, l[0], gold, T.on, document.body.classList.contains('telling'), T.line].join(); });
        for (let i = 0; i < 4; i++) { await t.page.mouse.click(300, 300); await t.page.evaluate(() => window.hush()); } const mid = await t.page.evaluate(() => [T.line, window.saved(), document.querySelector('#story #say').textContent.trim().slice(0, 14)].join('|')); await t.page.mouse.click(300, 300);
        const after = await t.page.evaluate(async () => { const C = window.__chess, out = [T.on, document.body.classList.contains('telling'), C.ui.model.title, window.labels().includes('Hear A Story'), !!document.querySelector('#talk #say')]; await window.win('tock'); out.push(window.labels().includes('Hear A Story')); await window.win('tock'); out.push(window.labels()[0]); C.ui.press(0); window.hush(); document.querySelector('#story .out').click(); out.push(window.labels()[0], window.saved()); await window.win('tock'); out.push(window.saved()); return out.join('|'); });
        one === 'true,Hear A Story,1,true,true,0' && mid === '4|{"told":1,"since":0}|Work that one ' && after === 'false|false|You Won!|false|true|false|Hear A Story|Hear A Story|{"told":1,"since":2}|{"told":1,"since":2}' ? ok('a story after the first win, then after every second game, a tap for each line, kept once it is told, and an unheard one waits') : fail(`${name}: ${one} ${mid} ${after}`);
        const page = await t.page.evaluate(() => { const C = window.__chess, out = []; C.play.menu(); C.ui.press(window.labels().indexOf('Stories')); C.screen.frame(); out.push(C.ui.model.title, T.page.on, C.board.root.visible); C.camera.updateMatrixWorld(true); window.at = (i) => { const v = T.page.spot(i).project(C.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }; T.page.press(5); out.push(T.on); return { out: out.join(), at: window.at(0) }; });
        await t.page.mouse.click(...page.at); const again = await t.page.evaluate(() => { const on = T.on && !T.page.on; T.end(true); return [on, T.page.on, window.saved()].join('|'); });
        page.out === 'One Told,true,false,false' && again === 'true|true|{"told":1,"since":2}' ? ok('the stories page: a tap on a picture tells it again, the others wait') : fail(`${name}: page ${JSON.stringify(page)} ${again}`);
        const all = await t.page.evaluate(async () => { // every story to its end: what he talks about is in view, and the picture stays under the budget
          const C = window.__chess, { TALES } = await import(performance.getEntriesByType('resource').find(r => /\/tales\.js/.test(r.name)).name), I = C.renderer.info.render, V = C.camera.position.constructor, out = { tris: 0, calls: 0, lost: [], ends: 0 };
          for (const [i, s] of TALES.entries()) { let seen = !s.while; C.play.menu(); T.tell(i, () => { out.ends++; }); for (let n = 0; n < 12 && T.on; n++) { window.hush(); C.scene.updateMatrixWorld(true); if (T.there && !seen) { const v = new V(...s.there[1]).project(C.camera); seen = Math.abs(v.x) < 0.3 && Math.abs(v.y) < 0.4 && v.z < 1; } C.draw(C.scene, C.camera); if (I.triangles > out.tris) out.at = i; out.tris = Math.max(out.tris, I.triangles); out.calls = Math.max(out.calls, I.calls); if (T.asking) document.querySelector('#story .ask button').click(); else T.tap(); } if (!seen) out.lost.push(i); }
          const plain = [{ label: 'Menu', kind: 'gold' }], first = () => T.offer(plain)[0].label; T.pretend(11); first(); const early = first(); localStorage.setItem('chess:wins', '{"zenith":{"won":1,"lost":0,"drawn":0}}'); out.last = [early, first()].join(); return out; });
        all.ends === 12 && !all.lost.length && all.last === 'Menu,Hear A Story' && all.tris <= BUDGET.tris && all.calls <= BUDGET.calls ? ok(`all twelve stories: ${Math.round(all.tris / 1000)}k tris, ${all.calls} draws at most, and the last waits for Level 6`) : fail(`${name}: ${JSON.stringify(all)}`);
        const vr = await t.page.evaluate(() => { const C = window.__chess, out = []; C.leave(); C.begin('vr'); const h = C.control.hands[1], was = C.camera.matrixWorld.toArray().join() + C.dolly.position.toArray(); T.pretend(2); T.open(); T.page.press(0); window.hush(); const say = C.ui.bubble.visible; h.aimAt.dispatchEvent({ type: 'selectstart' }); window.hush(); out.push(T.line); C.control.panels.find(p => p.on && p.spot && p !== T.page && p.w === 900).press(0); out.push(T.line, say, C.camera.matrixWorld.toArray().join() + C.dolly.position.toArray() === was); C.leave(); out.push(T.on, C.tock.tense); return out.join(); });
        vr === '1,2,true,true,false,0' ? ok('in the headset a pinch or the plate brings the next line, and the view never moves') : fail(`${name}: headset ${vr}`);
        const t2 = await open(browser, base, '?story=1'); await t2.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); const link = await t2.page.evaluate(() => { const C = window.__chess; C.begin('screen'); const T = C.play.stories, on = T.on; T.end(true); return [on, T.offer([])[0]?.label, localStorage.getItem('chess:stories')].join(); });
        link === 'true,Hear A Story,' ? ok('?story=1 opens it, the next one is ready, and nothing is saved') : fail(`${name}: test link ${link}`); check(name, t2); await t2.page.close();
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }
    if (mine('book two')) {
      // Book Two: its goals count only once the first book is told and never go down, the stories open in order, the riddle and Mabel's game can be missed and tried again, the twelve are told in view and under the budget, and what they leave stays in the hall
      const name = 'book two'; console.log(name); const t = await open(browser, base, '', { seed: { 'chess:schema': '1', 'chess:stories': '{"told":11,"since":0}', 'chess:wins': '{"zenith":{"won":1,"lost":0,"drawn":0}}' } });
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.setViewportSize({ width: 1180, height: 820 });
        await t.page.evaluate(() => { const C = window.__chess; C.draw = C.renderer.render.bind(C.renderer); C.renderer.render = () => {}; C.begin('screen'); C.fly.stop(); C.screen.frame(); window.T = C.play.stories; window.G = C.play.goals; window.saved = (k) => localStorage.getItem(`chess:${k}`); window.labels = () => (C.ui.model?.buttons || []).map(b => b.label); window.hush = () => { for (let i = 0; i < 30; i++) { C.voice.update(performance.now() + i * 400); T.update(0.1); } }; window.until = async (f) => { for (let i = 0; i < 1200 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return !!f(); };
          window.hear = (i) => { let end = 0; T.tell(i, () => { end = 1; }); for (let n = 0; n < 14 && T.on; n++) { hush(); if (T.asking) document.querySelector('#story .ask button').click(); else T.tap(); } return end; }; });
        const goals = await t.page.evaluate(() => { const C = window.__chess, out = [], next = () => { C.play.menu(); return labels().includes('New Story'); }, game = (moves, side, robot, result, clean) => G.played({ robot, moves: moves.split(' '), side, result }, clean);
          G.train(); G.run(20); out.push(saved('book2')); hear(11); out.push(saved('stories'), next(), T.page.on); hear(12); out.push(next()); G.train(); out.push(next()); hear(13); // nothing before the first book is told counts
          game('e2e4 e7e5 f1c4 g8f6 c4f7 e8f7', 'w', 'tock', 'lost', true); out.push(G.S.fool, G.done(2)); game('e2e4 b7b5 f1b5 g8f6 b5d7 b8d7', 'w', 'zenith', 'won', false); out.push(G.S.fool, G.S.top, G.S.clean, G.S.white, G.S.black); game('e2e4', 'b', 'tock', 'won', true); out.push(G.S.fool, G.S.clean, G.S.black);
          G.daily('a'); G.daily('a'); G.daily('b'); out.push(G.at(3).have); const kind = C.play.quest && G.S.gear.id; out.push(typeof kind); G.run(9); G.run(4); out.push(G.S.run); G.fixed('8/8/8/8/8/8/8/K1k5 w - - 0 1'); G.fixed('8/8/8/8/8/8/8/K1k5 w - - 5 9'); out.push(G.S.fix.length); out.push(JSON.parse(saved('book2')).run, G.at(7).wait, G.at(11).wait); return out.join('|'); });
        goals === '|{"told":12,"since":0}|true|false|false|true|1|false|2|1|0|1|0|2|0|1|2|string|9|1|9|true|true' ? ok('the goals of Book Two count once the first book is told, each thing once, and never go down') : fail(`${name}: goals ${goals}`);
        const pages = await t.page.evaluate(() => { const C = window.__chess, out = []; T.open(); out.push(C.ui.model.title, labels()[0]); T.page.press(3); out.push(C.ui.model.title, labels()[0]); C.ui.press(labels().indexOf('Back')); T.page.press(7); out.push(labels().includes('Solve The Riddle')); T.open(undefined, 0); out.push(C.ui.model.title); T.page.press(2); out.push(T.on); T.end(true); out.push(C.ui.model.kicker); return out.join('|'); });
        pages === 'Two Told|Hear A Story|To Hear This One|Daily Puzzle|false|All Twelve Told|true|STORIES' ? ok('two pages, a goal behind every locked story, and a button that goes there') : fail(`${name}: pages ${pages}`);
        const played = await t.page.evaluate(async () => { const C = window.__chess, out = [], tile = (s) => C.ui.model.tiles.find(x => x.label === s).on(); G.riddle(); ['E L', 'B', 'M A'].forEach(tile); out.push(G.S.riddle, C.ui.model.title); ['M A', 'B', 'E L'].forEach(tile); out.push(G.S.riddle, C.ui.model.title);
          G.mabel(); out.push(C.play.view, C.control.game.drop('e6', 'e5')); await until(() => C.ui.model.title === 'Not Yet'); out.push(G.S.mabel, labels()[0]); C.ui.press(0); out.push(G.game.turn()); C.control.game.drop('d6', 'e5'); await until(() => labels().includes('Menu')); out.push(G.S.mabel, G.game.get('e5')?.type, C.ui.model.title); C.play.menu(); return out.join('|'); });
        played === '0|Put Them In Order|1|MABEL|ask|true|0|Try Again|b|1|n|That Is The Move!' ? ok('the riddle and Mabel\'s game: a miss is only a miss, and the right answer is kept') : fail(`${name}: played ${played}`);
        const all = await t.page.evaluate(async () => { const C = window.__chess, { BOOK2 } = await import(performance.getEntriesByType('resource').find(r => /\/tales2\.js/.test(r.name)).name), I = C.renderer.info.render, V = C.camera.position.constructor, out = { tris: 0, calls: 0, lost: [], ends: 0 }, stands = () => Object.keys(C.board.things).sort().join(), gl = C.renderer.getContext(), px = new Uint8Array(4), drawn = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); C.play.menu(); const before = stands();
          for (const [i, s] of BOOK2.entries()) { let seen = !s.while; T.tell(12 + i, () => { out.ends++; }); for (let n = 0; n < 14 && T.on; n++) { hush(); C.scene.updateMatrixWorld(true); if (T.there && !seen) { const v = new V(...s.there[1]).project(C.camera); seen = Math.abs(v.x) < 0.3 && Math.abs(v.y) < 0.4 && v.z < 1; } C.draw(C.scene, C.camera); drawn(); /* wait for it: sixty pictures in a queue stall the next page */ if (I.triangles > out.tris) out.at = i; out.tris = Math.max(out.tris, I.triangles); out.calls = Math.max(out.calls, I.calls); if (T.asking) document.querySelector('#story .ask button').click(); else T.tap(); } if (!seen) out.lost.push(i); }
          out.board = stands() === before; out.told = JSON.parse(saved('stories')).told; out.left = [C.tock.spare, C.tock.offer].join(); C.play.menu(); out.menu = labels().includes('Stories'); return out; });
        all.ends === 12 && !all.lost.length && all.board && all.told === 24 && all.left === '3,' && all.menu && all.tris <= BUDGET.tris && all.calls <= BUDGET.calls ? ok(`the twelve of Book Two: ${Math.round(all.tris / 1000)}k tris, ${all.calls} draws at most, the board is put back, and his three gears stay`) : fail(`${name}: ${JSON.stringify(all)}`);
        const t2 = await open(browser, base, '?mabel=1'); await t2.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); const link = await t2.page.evaluate(() => { const C = window.__chess; C.begin('screen'); C.play.goals.train(); return [C.ui.model?.kicker, localStorage.getItem('chess:book2')].join(); });
        link === 'MABEL\'S GAME,' ? ok('?mabel=1 opens her game, and nothing is saved') : fail(`${name}: test link ${link}`); check(name, t2); await t2.page.close();
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }
    if (mine('secret')) {
      // the key on Old Tock's head: a real tap finds it, on a sideways and an upright page, and Four In A Row is played, saved and put away
      const name = 'secret'; console.log(name); const t = await open(browser, base, '', { seed: { 'chess:schema': '1', 'chess:wins': '{"tock":{"won":2,"lost":1,"drawn":0}}' } });
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.evaluate(() => { const C = window.__chess; C.draw = C.renderer.render.bind(C.renderer); C.renderer.render = () => {}; });
        const until = (f) => t.page.waitForFunction(f, null, { timeout: 20000 }), begin = async (w, h) => { await t.page.setViewportSize({ width: w, height: h }); await t.page.evaluate(() => { const C = window.__chess; C.leave(); C.begin('screen'); C.fly.stop(); C.screen.frame(); }); await settle(t.page, 600); };
        const tapKey = async () => { const at = await t.page.evaluate(() => { const C = window.__chess, up = document.body.classList.contains('faced'), r = up ? document.getElementById('face').getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight }, cam = up ? C.screen.mug : C.camera; cam.updateMatrixWorld(true); const v = C.tock.key.localToWorld(C.camera.position.clone().set(0, 0.045, 0)).project(cam); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }); await t.page.mouse.click(...at); };
        await begin(1180, 820); await tapKey(); await t.page.click('#card button >> text=Four In A Row'); await until(() => window.__chess.play.games.four.on && window.__chess.play.games.four.state.yours);
        // a tap on the fourth column, his answer, Take Back
        const col = await t.page.evaluate(() => { const C = window.__chess, v = C.camera.position.clone().set(0, 1, -0.05).project(C.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); await t.page.mouse.click(...col); await until(() => window.__chess.play.games.four.state.yours && window.__chess.play.games.four.state.grid.filter(Boolean).length === 2);
        const mid = await t.page.evaluate(() => window.__chess.play.games.four.state.grid[18]); await t.page.click('#card button >> text=Take Back'); const undone = await t.page.evaluate(() => window.__chess.play.games.four.state.grid.filter(Boolean).length);
        // three in a column, and the fourth wins
        await t.page.evaluate(() => { const F = window.__chess.play.games.four, g = F.state.grid; g[0] = g[1] = g[2] = 1; F.press(0); }); await until(() => window.__chess.play.games.four.state.over);
        const won = await t.page.evaluate(() => { const C = window.__chess, i = C.renderer.info.render; C.draw(C.scene, C.camera); const out = { card: C.ui.model.title, tris: i.triangles, calls: i.calls, saved: JSON.parse(localStorage.getItem('chess:secret')), hidden: !C.board.root.visible }; C.play.menu(); out.back = C.board.root.visible && !C.play.games.four.on && !/Four In A Row/.test(document.getElementById('card').innerText); out.wins = localStorage.getItem('chess:wins'); return out; });
        mid === 1 && undone === 0 && won.card === 'You Won!' && won.saved.found && won.saved.four.won === 1 && won.saved.four.level === 1 && won.hidden && won.back && won.wins === '{"tock":{"won":2,"lost":1,"drawn":0}}' && won.tris <= BUDGET.tris && won.calls <= BUDGET.calls ? ok(`a tap on the key opens the secret games; Four In A Row: play, take back, win, saved, chessboard back (${Math.round(won.tris / 1000)}k tris, ${won.calls} draws)`) : fail(`${name}: ${JSON.stringify([mid, undone, won])}`);
        // Checkers: a tap and a tap, his answer; a jump that has to be taken, twice in a row, a crown, kept after a reload, a win
        await tapKey(); await t.page.click('#card button >> text=Checkers'); await until(() => window.__chess.control.game); const draw = await t.page.evaluate(() => { const C = window.__chess, i = C.renderer.info.render; C.games = C.play.games.checkers; C.scene.updateMatrixWorld(); C.draw(C.scene, C.camera); return [i.triangles, i.calls, C.screen.big]; });
        const sq = (s) => t.page.evaluate((s) => { const C = window.__chess, v = C.camera.position.clone().set(('abcdefgh'.indexOf(s[0]) - 3.5) * 0.06, 0.82, (4.5 - s[1]) * 0.06).project(C.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, s); await t.page.mouse.click(...await sq('c3')); await t.page.mouse.click(...await sq('d4')); await until(() => window.__chess.games.state.who > 0 && window.__chess.control.game);
        const ck = await t.page.evaluate(async () => {
          const C = window.__chess, K = C.games, T = C.control, I = (s) => 'abcdefgh'.indexOf(s[0]) + (s[1] - 1) * 8, set = (o) => { const g = Array(64).fill(0); for (const s in o) g[I(s)] = o[s]; K.board = g; K.go(); }, until = async (f) => { for (let i = 0; i < 300 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); }, out = { saved: JSON.parse(localStorage.getItem('chess:checkers')).game.who };
          set({ c3: 1, g1: 1, d4: -1, d6: -1, b8: -1, h8: -1 }); out.must = [T.game.canPick('c3'), T.game.canPick('g1')].join(); T.tap('c3'); T.tap('e5'); out.again = C.ui.model.title; T.tap('e5'); T.tap('c7'); await until(() => K.state.who > 0 && T.game); out.left = K.state.g.filter(p => p < 0).length; C.ui.press(1); out.back = K.state.g[I('c3')] + '' + K.state.g[I('d4')];
          set({ a7: 1, h2: -1, h8: -1 }); T.tap('a7'); T.tap('b8'); await until(() => C.board.things.b8?.userData.type === 'M'); out.king = K.state.g[I('b8')]; await until(() => K.state.who > 0); set({ c3: 1, d4: -1 }); T.tap('c3'); T.tap('e5'); await until(() => K.state.over); out.title = C.ui.model.title; const s = JSON.parse(localStorage.getItem('chess:checkers')), press = (l) => C.ui.press(C.ui.model.buttons.findIndex(b => b.label === l)); press('Play Again'); await until(() => K.state.who > 0 && T.game); set({ c3: 1, g1: 1, h8: -1 }); press('Start Over'); press('Keep Playing'); out.kept = K.state.g.filter(p => p).length; press('Start Over'); press('Start Over'); out.over = K.state.g.filter(p => p).length; K.board = Array(64).fill(0); K.go(); out.score = [s.score.won, s.score.level, s.game].join(); C.ui.press(1); out.page = C.play.view; C.play.menu(); out.chess = C.board.things.e1?.userData.type; return out; });
        ck.saved && ck.must === 'true,false' && ck.again === 'Jump Again!' && ck.left === 2 && ck.back === '1-1' && ck.king === 2 && ck.title === 'You Won!' && ck.score === '1,1,' && ck.kept === 3 && ck.over === 24 && ck.page === 'games' && ck.chess === 'k' && draw[2] && draw[0] <= BUDGET.tris && draw[1] <= BUDGET.calls ? ok(`Checkers: jumps have to be taken, a double jump, Take Back, a crown, a win, saved (${Math.round(draw[0] / 1000)}k tris, ${draw[1]} draws)`) : fail(`${name}: checkers ${JSON.stringify([ck, draw])}`);
        // and in light, when Hologram is the piece set: a king wears its crown, the sparks fly, and it still fits the budget
        const light = await t.page.evaluate(async () => {
          const C = window.__chess, K = C.play.games.checkers, { SETS } = await import(performance.getEntriesByType('resource').find(r => /\/pieces\.js/.test(r.name)).name), was = SETS.id, I = (s) => 'abcdefgh'.indexOf(s[0]) + (s[1] - 1) * 8, until = async (f) => { for (let i = 0; i < 300 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); };
          SETS.use('holo'); K.open(); await until(() => C.control.game); const g = K.state.g.slice(); g[I('c3')] = 2; g[I('d4')] = -1; g[I('e5')] = 0; g[I('f6')] = 0; K.board = g; K.go(); await new Promise(r => setTimeout(r, 300)); C.scene.updateMatrixWorld(); C.draw(C.scene, C.camera);
          const r = C.renderer.info.render, out = { tris: r.triangles, calls: r.calls, crowns: 0, sparks: false }; C.scene.traverse(o => { if (o.isInstancedMesh && o.visible && o.count === 1 && o.material.customProgramCacheKey() === 'chess-holo') out.crowns++; });
          C.control.tap('c3'); C.control.tap('e5'); out.sparks = await until(() => { let ok = false; C.scene.traverse(o => { if (o.isPoints && o.visible && o.userData.till) ok = !o.geometry.attributes.position.array.some(Number.isNaN); }); return ok; }); C.play.menu(); SETS.use(was); return out; });
        light.crowns === 1 && light.sparks && light.tris <= BUDGET.tris && light.calls <= BUDGET.calls ? ok(`Checkers in light: a crown, sparks (${Math.round(light.tris / 1000)}k tris, ${light.calls} draws)`) : fail(`${name}: hologram checkers ${JSON.stringify(light)}`);
        const rules = await t.page.evaluate(async () => { const M = await import(performance.getEntriesByType('resource').find(r => /\/checkersmind\.js/.test(r.name)).name), n = (g, w, d) => { const a = M.moves(g, w); return d === 1 ? a.length : a.reduce((k, m) => k + n(M.play(g, m), -w, d - 1), 0); }; return n(M.start(), 1, 6); }); rules === 36768 ? ok('checkers rules: 36,768 ways to play the first six moves, as it should be') : fail(`${name}: checkers rules count ${rules}`);
        // Blackjack: the practice hand, a hand won with a hit, a bust, a Blackjack paid twice, an empty pocket filled again
        const bj = await t.page.evaluate(async () => {
          const C = window.__chess, J = C.play.games.jack, M = await import(performance.getEntriesByType('resource').find(r => /\/jackmind\.js/.test(r.name)).name), until = async (f) => { for (let i = 0; i < 500 && !f(); i++) await new Promise(r => setTimeout(r, 40)); return !!f(); }, out = {}, has = (re) => C.ui.model.buttons.findIndex(b => re.test(b.label)), press = async (re) => { await until(() => has(re) >= 0); C.ui.press(has(re)); }, saved = () => JSON.parse(localStorage.getItem('chess:secret')).jack;
          const hand = async (bet, ranks, hits, stand) => { J.deal(bet, ranks.map((r, i) => ({ r, s: i % 4 })).reverse()); for (let i = 0; i < hits; i++) { await until(() => J.state.phase === 'yours' && has(/^Hit/) >= 0 && J.state.you.length === 2 + i); await press(/^Hit/); } if (stand) { await until(() => J.state.you.length === 2 + hits && has(/^Stand/) >= 0); await press(/^Stand/); } await until(() => J.state.phase === 'over'); return `${C.ui.model.title} ${J.state.gears}`; };
          C.play.games.pick(); C.ui.press(C.ui.model.tiles.findIndex(t => t.label === 'Blackjack') + 1); out.first = C.ui.model.title; await press(/^Next/); await press(/^Hit/); await press(/^Stand/); await press(/^Next/); await press(/^Let/); out.taught = [saved().taught, C.ui.model.title, J.state.gears].join(); C.scene.updateMatrixWorld();
          out.hands = [await hand(25, [8, 12, 6, 6, 5, 9], 1, true), await hand(25, [10, 7, 6, 10, 9], 1, false), await hand(10, [1, 9, 13, 9], 0, false), await hand(10, [10, 10, 9, 9], 0, true)]; C.draw(C.scene, C.camera); const r = C.renderer.info.render; out.draw = [r.triangles, r.calls];
          const kept = [saved().gears, saved().best, saved().won, saved().lost, saved().tied].join(); await press(/^Change/); await press(/^Start Over/); await press(/^Keep/); const same = saved().gears; await press(/^Start Over/); await press(/^Start Over/); out.over = [same, saved().gears, saved().best, C.ui.model.buttons.some(b => b.label === 'Start Over')].join(); out.kept = kept; C.play.menu(); out.back = C.board.root.visible; const soft = M.total([{ r: 1 }, { r: 6 }]), hard = M.total([{ r: 1 }, { r: 6 }, { r: 9 }]); out.sums = [soft.n, soft.soft, hard.n, hard.soft, new Set(M.deck().map(c => c.r * 4 + c.s)).size].join(); return out; });
        bj.first === 'Get Close To 21' && bj.taught === 'true,Place Your Bet,50' && bj.hands.join('|') === 'You Won! 75|Over 21 50|Blackjack! 70|A Tie 70' && bj.kept === '70,75,2,1,1' && bj.over === '70,50,75,false' && bj.back && bj.sums === '17,true,16,false,52' && bj.draw[0] <= BUDGET.tris && bj.draw[1] <= BUDGET.calls ? ok(`Blackjack: a practice hand, a win, over 21, a Blackjack, a tie, gears kept (${Math.round(bj.draw[0] / 1000)}k tris, ${bj.draw[1]} draws)`) : fail(`${name}: blackjack ${JSON.stringify(bj)}`);
        // Cups: the gear stays under its cup through every move, a find goes on, a miss ends the run, the best round is kept
        const cu = await t.page.evaluate(async () => {
          const C = window.__chess, K = C.play.games.cups, until = async (f) => { for (let i = 0; i < 800 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return !!f(); }, out = {}, press = async (re) => { await until(() => C.ui.model.buttons.some(b => re.test(b.label))); C.ui.press(C.ui.model.buttons.findIndex(b => re.test(b.label))); }, saved = () => JSON.parse(localStorage.getItem('chess:secret')).cups;
          C.play.games.pick(); C.ui.press(C.ui.model.tiles.findIndex(t => t.label === 'Cups') + 1); await press(/Start/); await until(() => K.state.phase === 'slide'); let far = 0, most = 0; const x0 = K.state.x[K.state.home]; for (let i = 0; i < 800 && K.state.phase === 'slide'; i++) { const a = K.state.x; await new Promise(r => setTimeout(r, 10)); const b = K.state.x; far = Math.max(far, ...a.map((x, j) => Math.abs(x - b[j]))); most = Math.max(most, Math.abs(b[K.state.home] - x0)); } out.smooth = far < 0.2; out.moved = K.state.phase === 'pick' && [...K.state.x].map(x => x.toFixed(1)).sort().join() === '-0.2,0.0,0.2';
          C.scene.updateMatrixWorld(); C.draw(C.scene, C.camera); const r = C.renderer.info.render; out.draw = [r.triangles, r.calls]; const v = C.board.root.position.clone().set(K.state.x[K.state.home], 0.85, 0.03); out.near = K.near(v)?.i === K.state.home; v.project(C.camera); out.at = [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; return out; });
        await t.page.mouse.click(...cu.at); const cu2 = await t.page.evaluate(async () => {
          const C = window.__chess, K = C.play.games.cups, until = async (f) => { for (let i = 0; i < 800 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return !!f(); }, saved = () => JSON.parse(localStorage.getItem('chess:secret')).cups, out = {}; await until(() => /Found/.test(C.ui.model.title)); out.found = [K.state.round, saved().best].join(); K.round = 9; K.hide(); await until(() => K.state.phase === 'pick'); K.press((K.state.home + 1) % 3); await until(() => /Not That/.test(C.ui.model.title)); out.miss = [K.state.round, saved().best, saved().plays].join(); C.play.menu(); out.back = C.board.root.visible; return out; });
        cu.smooth && cu.moved && cu.near && cu2.found === '2,1' && cu2.miss === '1,1,1' && cu2.back && cu.draw[0] <= BUDGET.tris && cu.draw[1] <= BUDGET.calls ? ok(`Cups: the gear can be followed, a tap finds it, a miss ends the run, best kept (${Math.round(cu.draw[0] / 1000)}k tris, ${cu.draw[1]} draws)`) : fail(`${name}: cups ${JSON.stringify([cu, cu2])}`);
        await begin(820, 1180); await tapKey(); await t.page.click('#card button >> text=Four In A Row'); await until(() => window.__chess.play.games.four.on); ok('upright, the key in the little window works too');
        // in the headset: point at the key and pull the trigger, then push a column with a fingertip
        const vr = await t.page.evaluate(async () => {
          const C = window.__chess, K = C.control, h = K.hands[1], F = C.play.games.four, V = C.camera.position.constructor, until = async (f) => { for (let i = 0; i < 300 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); }, real = K.update; C.leave(); C.begin('vr'); await new Promise(r => setTimeout(r, 500)); K.update = () => {}; C.play.free(); C.dolly.position.set(0, 0, 0); C.dolly.rotation.set(0, 0, 0); h.aimAt.visible = h.grip.visible = true; h.src = { handedness: 'right', gamepad: { buttons: [] } };
          const point = () => { const o = new V(0.1, 1.1, 0.2), m = h.aimAt.matrix; m.lookAt(o, C.tock.key.localToWorld(new V(0, 0.045, 0)), C.camera.up); m.setPosition(o); h.grip.matrix.copy(m); h.aimAt.matrixWorldNeedsUpdate = h.grip.matrixWorldNeedsUpdate = true; real(); h.aimAt.dispatchEvent({ type: 'selectstart' }); h.aimAt.dispatchEvent({ type: 'selectend' }); }, out = {};
          point(); await new Promise(r => setTimeout(r, 1500)); out.busy = !F.on && C.play.view; C.play.menu(); point(); await until(() => C.play.view === 'games'); C.ui.press(1); out.open = await until(() => F.on && F.state.yours);
          h.src.hand = {}; const was = h.fingers.update; h.fingers.update = () => true; h.aimAt.visible = false; const push = (d) => { h.fingers.point.set(0.056, 0.95, -0.0475 + d); real(); }; push(0.04); push(0.01); push(-0.004); await until(() => F.state.grid.filter(Boolean).length); out.col = F.state.grid[24]; h.fingers.update = was; h.src = null; K.update = real; C.leave(); return out; });
        vr.busy === 'free' && vr.open && vr.col === 1 ? ok('headset: pointing at the key opens it from the menu only, a finger drops a disc') : fail(`${name}: headset ${JSON.stringify(vr)}`);
        const m = await t.page.evaluate(async () => { const M = await import(performance.getEntriesByType('resource').find(r => /\/fourmind\.js/.test(r.name)).name), g = Array(42).fill(0); g[0] = g[6] = g[12] = 1; const block = M.choose(g, 5); g[1] = g[2] = g[3] = 0; const h = Array(42).fill(0); h[0] = h[1] = h[2] = 2; h[6] = h[12] = h[18] = 1; const slant = Array(42).fill(0); for (const i of [0, 7, 14, 21]) slant[i] = 2; return [block, M.choose(h, 0), M.lines(slant)?.who, M.lines(g)].join(); });
        m === '3,0,2,' ? ok('he blocks when fully wound, always takes a win, and slanted lines count') : fail(`${name}: his play ${m}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }

    if (mine('jokes')) {
      // Dad Jokes: three real honks of his nose (or more) bring out the machine, two don't. The answer waits for you, a joke told is kept and doesn't come back, all of them fit the paper, and a fingertip works in the headset
      const name = 'jokes'; console.log(name); const t = await open(browser, base, '');
      try {
        await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.setViewportSize({ width: 1180, height: 820 });
        await t.page.evaluate(() => { const C = window.__chess; C.draw = C.renderer.render.bind(C.renderer); C.renderer.render = () => {}; window.J = C.play.jokes; window.until = async (f) => { for (let i = 0; i < 800 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return !!f(); }; window.kept = () => JSON.parse(localStorage.getItem('chess:jokes')); C.begin('screen'); C.fly.stop(); C.screen.frame(); }); await settle(t.page, 700);
        const honk = async () => { const at = await t.page.evaluate(() => { const C = window.__chess, s = C.pokes.ALL.find(s => s.id === 'nose'); C.scene.updateMatrixWorld(true); const v = s.bone.localToWorld(s.c.clone()).project(C.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); await t.page.mouse.click(...at); await settle(t.page, 250); };
        await honk(); await honk(); await settle(t.page, 4600); const two = await t.page.evaluate(() => window.__chess.play.view); for (let i = 0; i < 6; i++) await honk(); // and three more on top, which must not call it off
        const a = await t.page.evaluate(async () => { const C = window.__chess, S = () => J.state, out = {}; out.open = await until(() => J.on && S().phase === 'ask' && S().out >= S().goal - 1e-6); out.waits = kept() === null; C.scene.updateMatrixWorld(); C.draw(C.scene, C.camera); const r = C.renderer.info.render; out.draw = [r.triangles, r.calls]; const v = C.camera.position.clone().set(0, 0.9, 0.06).project(C.camera); out.at = [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; out.steps = S().parts.length; return out; });
        await t.page.mouse.click(...a.at); // the machine itself: the same as the gold button
        const b = await t.page.evaluate(async () => {
          const C = window.__chess, S = () => J.state, out = {}, gold = () => C.ui.press(0); if (S().phase === 'ask') gold(); out.told = await until(() => S().phase === 'laugh'); out.kept = kept()?.told === 1 && kept().heard[0] === S().joke; out.long = J.fits();
          const { JOKES } = await import('./jokebook.js'), all = JOKES.filter(Boolean); out.n = all.length; out.twice = all.length - new Set(all.map(j => j.join('|').toLowerCase())).size; out.odd = all.filter(j => j.length !== (j[0] === 'Knock' ? 3 : 2) || /\*/.test(j.join())).length;
          // a star: kept, on the list, told again from there, and taken off again
          const wide = async () => { const K = S().kept; K.stars = [...all.keys()].sort((a, b) => all[b][0].length - all[a][0].length).slice(0, 5); J.favorites(); const card = document.getElementById('card').getBoundingClientRect(); return [...document.querySelectorAll('#acts button')].every(e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= card.right && e.getBoundingClientRect().bottom <= innerHeight); };
          const by = (l) => C.ui.model.buttons.findIndex(b => b.label === l), was_ = S().joke; C.ui.press(by('My Favorites')); out.none = S().phase !== 'list'; C.ui.press(by('Star It')); out.star = kept().stars.join() === String(was_) && by('Starred') === 1; C.ui.press(by('My Favorites')); out.list = S().phase === 'list' && C.ui.model.title === 'My Favorites'; C.ui.press(0); await until(() => S().phase === 'ask'); out.again = S().joke === was_; gold(); if (S().phase === 'ask') gold(); await until(() => S().phase === 'laugh'); out.both = kept().stars.length === 1 && kept().told === 2; C.ui.press(by('Starred')); out.off = kept().stars.length === 0; out.wide = await wide(); S().kept.stars = []; out.faves = out.none && out.star && out.list && out.again && out.both && out.off && out.wide;
          S().kept.heard = JOKES.map((_, i) => i).filter(i => i !== 7); C.ui.press(by('New Joke')); await until(() => S().phase === 'ask'); out.fresh = S().joke; C.play.menu(); out.back = C.board.root.visible && !C.tock.both && !J.on;
          C.leave(); C.begin('vr'); const K = C.control, h = K.hands[1], real = K.update, was = h.fingers.update; K.update = () => {}; J.open(22); await until(() => S().phase === 'ask' && S().out >= S().goal - 1e-6); C.dolly.position.set(0, 0, 0); C.dolly.rotation.set(0, 0, 0); h.aimAt.visible = false; h.src = { handedness: 'right', hand: {} }; h.fingers.update = () => true;
          for (const z of [-0.03, -0.045, -0.09]) { h.fingers.point.set(0, 0.83, z); real(); } out.finger = S().phase; h.fingers.update = was; h.src = null; K.update = real; C.play.menu(); C.leave(); return out; });
        // a phone held upright has only his picture on the menu: three taps on it
        await t.page.setViewportSize({ width: 390, height: 844 }); await t.page.evaluate(() => { const C = window.__chess; C.begin('screen'); C.fly.stop(); C.screen.frame(); }); await settle(t.page, 900); for (let i = 0; i < 3; i++) { await t.page.click('#talk img', { timeout: 5000 }); await settle(t.page, 250); } b.phone = await t.page.evaluate(() => until(() => J.on));
        two === 'menu' && b.phone && a.open && a.waits && b.told && b.kept && !b.long.length && b.n > 100 && !b.twice && !b.odd && b.fresh === 7 && b.faves && b.back && b.finger === 'last' && a.draw[0] <= BUDGET.tris && a.draw[1] <= BUDGET.calls ? ok(`Dad Jokes: three honks, a guess, the answer, none twice, a favorite starred and told again; ${b.n} that fit (${Math.round(a.draw[0] / 1000)}k tris, ${a.draw[1]} draws)`) : fail(`${name}: ${JSON.stringify([two, a, b])}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }

    if (mine('help')) {
      // How It Works: every page fits an iPad on its side and leads on, in the headset too. Pointers: once each, never for what you've used or for someone who has played, and nothing on a test link
      const name = 'help'; console.log(name); const t = await open(browser, base, '');
      const start = async (l) => { await l.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await l.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); await l.page.click('#btnScreen'); await l.page.evaluate(() => window.__chess.fly.stop()); };
      try {
        await t.page.setViewportSize({ width: 1024, height: 690 }); await start(t); await t.page.click('#card button >> text="Help"');
        const h = await t.page.evaluate(() => { const C = window.__chess, H = C.play.help, main = document.getElementById('main'), out = { n: H.PAGES.length, tall: [], key: false }; for (const p of H.PAGES) { H.page(p.id); if (main.scrollHeight > main.clientHeight + 1) out.tall.push(p.id); if (/secret|his head|wind-up/i.test(document.getElementById('card').innerText)) out.key = true; }
          H.page('moving'); for (let i = 1; i < 6; i++) [...document.querySelectorAll('#acts button')].find(b => b.textContent === 'Next').click(); out.last = C.ui.model.title; C.ui.setVR(true); for (const p of H.PAGES) H.page(p.id); C.ui.setVR(false); H.page('menu'); C.ui.model.tiles[2].on(); out.went = C.play.view; C.play.menu(); return out; });
        h.n === 6 && !h.tall.length && !h.key && h.last === 'Something Wrong?' && h.went === 'quest' ? ok('How It Works: six pages that fit, and the menu page leads on') : fail(`${name}: ${JSON.stringify(h)}`);
        const point = () => { const C = window.__chess, P = C.pointers, said = []; window.heard = said; const say = C.ui.say; C.ui.say = (s) => { said.push(s); return say(s); }; const real = P.update; P.update = () => {}; // this test owns his patience
          window.wait_ = (secs) => { said.length = 0; C.voice.skip(); C.voice.say(''); real(0); for (let i = 0; i < secs * 2; i++) { real(0.5); C.voice.say(''); } return said.join('|'); }; window.until_ = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); }; };
        await t.page.evaluate(point); const a = await t.page.evaluate(async () => { const C = window.__chess, M = C.play.match, out = []; M.open(true, 'tock', 'w'); await until_(() => C.control.game); out.push(wait_(6), wait_(20), wait_(30), wait_(60)); out.push(localStorage.getItem('chess:shown'));
          M.open(true, 'tock', 'w', ['e2e4', 'd7d5', 'g1f3', 'd5e4', 'b1c3', 'e4f3']); await until_(() => C.control.game); out.push(wait_(4), document.querySelector('.ping')?.textContent, wait_(60)); return out; });
        /^\*Drag\*/.test(a[0]) && a[1] === '' && /\*Hint\*/.test(a[2]) && a[3] === '' && a[4] === '{"move":1,"hint":1}' && /\*Take Back\*/.test(a[5]) && a[6] === 'Take Back' && a[7] === '' ? ok('he points out moving, Hint and Take Back, once each') : fail(`${name}: pointers ${JSON.stringify(a)}`);
        const v = await open(browser, base, '', { seed: { 'chess:schema': '2', 'chess:wins': '{"tock":{"won":2,"lost":1,"drawn":0}}' } }); await start(v); await v.page.evaluate(point);
        const b = await v.page.evaluate(async () => { const C = window.__chess, out = []; C.play.match.open(true, 'tock', 'w', ['e2e4', 'd7d5', 'g1f3', 'd5e4', 'b1c3', 'e4f3']); await until_(() => C.control.game); out.push(wait_(60)); C.play.menu(); out.push(wait_(60)); C.play.menu(); out.push(wait_(60)); return out; }); check(name, v); await v.page.close();
        b[0] === '' && /\*My Progress\*/.test(b[1]) && b[2] === '' ? ok('someone who has played hears only about keeping a copy') : fail(`${name}: played before ${JSON.stringify(b)}`);
        const l = await open(browser, base, '?game=1'); await start(l); await l.page.evaluate(point); const c = await l.page.evaluate(async () => { await until_(() => window.__chess.control.game); return [wait_(60), localStorage.getItem('chess:shown')]; }); check(name, l); await l.page.close(); c[0] === '' && c[1] === null ? ok('quiet on a test link') : fail(`${name}: test link ${JSON.stringify(c)}`);
      } catch (e) { fail(`${name}: ${e.message.split('\n')[0]}`); }
      check(name, t); await t.page.close();
    }
    if (mine('trouble')) {
      // things that go wrong on a real device: the chess engine never arrives, the game doesn't load, a call stops the sound, the graphics are taken away
      console.log('trouble');
      try {
        const t = await open(browser, base, '?game=2', { block: ['**/*.wasm', r => r.abort()] }); await t.page.setViewportSize({ width: 480, height: 320 }); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        const g = await t.page.evaluate(async () => {
          const C = window.__chess, M = C.play.match, { WAIT } = await import('./engine.js'), until = async (f, secs = 40) => { const t = performance.now(); while (!f()) { if (performance.now() - t > secs * 1000) return false; await new Promise(r => setTimeout(r, 50)); } return true; }, out = {};
          Object.assign(WAIT, { load: 6, giveUp: 7, retry: 0.5 }); C.begin('screen'); await until(() => C.control.game); C.control.tap('e2'); C.control.tap('e4');
          out.hint = C.ui.find('hint') >= 0; if (out.hint) C.ui.press(C.ui.find('hint')); // the button is still there for a moment after your move
          out.thinks = await until(() => /Thinking/.test(C.ui.model.title), 10) && !C.engine.stuck; out.moved = await until(() => M.game.history().length === 2); out.told = await until(() => /gears are stuck/.test(document.getElementById('say').textContent), 3);
          await until(() => C.control.game); const t = performance.now(); C.control.tap('d2'); C.control.tap('d3'); out.again = await until(() => M.game.history().length === 4); out.secs = (performance.now() - t) / 1000; return out;
        });
        g.hint && g.thinks && g.moved && g.told && g.again ? ok(`no engine: Old Tock says so and plays on (second move after ${g.secs.toFixed(1)} s)`) : fail(`trouble: no engine ${JSON.stringify(g)}`);
        await t.page.unroute('**/*.wasm'); const best = await t.page.evaluate(async () => { const { WAIT } = await import('./engine.js'); WAIT.giveUp = 60; for (let i = 0; i < 60; i++) { const r = await window.__chess.engine.think('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', { depth: 6 }).catch(() => null); if (r) return [r.best, window.__chess.engine.stuck].join(' '); await new Promise(r => setTimeout(r, 500)); } });
        best === 'd1d8 false' ? ok('the engine is used again once it can be fetched') : fail(`trouble: engine back ${best}`); const bad = t.errs.filter(e => !/ERR_FAILED|wasm|fetch/i.test(e)); bad.length ? fail(`trouble: ${bad[0]}`) : 0; await t.page.close();

        const u = await open(browser, base, '', { block: ['**/board.js', r => r.abort()] }); await u.page.waitForSelector('#oops:not([hidden])', { timeout: 60000 }); const words = await u.page.textContent('#oops'), label = await u.page.textContent('#btnScreen');
        await u.page.unroute('**/board.js'); await u.page.click('#btnScreen'); await u.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); const clear = await u.page.evaluate(() => document.getElementById('oops').hidden && document.getElementById('btnScreen').textContent === 'Take Your Seat');
        /could not load/.test(words) && label === 'Try Again' && clear ? ok('the start card says when the game could not load, and Try Again works') : fail(`trouble: start card ${JSON.stringify({ words, label, clear })}`); await u.page.close();

        const v = await open(browser, base, '?game=1'); await v.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        const aims = await v.page.evaluate(async () => { // a finger on the middle of every pawn you can see, and on every piece in front of them, in both views
          const C = window.__chess, { sqX, sqZ, Y0 } = await import('./board.js'), el = C.renderer.domElement, wrong = []; el.setPointerCapture = () => {}; C.begin('screen'); C.fly.stop(); for (let i = 0; i < 200 && !C.control.game; i++) await new Promise(r => setTimeout(r, 50));
          const tap = (s, k) => { const p = C.camera.position.clone().set(sqX(s), Y0 + C.board.height(s) * k, sqZ(s)).project(C.camera), at = { bubbles: true, pointerId: 1, pointerType: 'touch', clientX: (p.x + 1) / 2 * innerWidth, clientY: (1 - p.y) / 2 * innerHeight }; el.dispatchEvent(new PointerEvent('pointerdown', at)); el.dispatchEvent(new PointerEvent('pointerup', at)); return C.control.selected; };
          for (const view of ['big', 'table']) { if (view === 'table') document.querySelector('#acts [data-swap]').click(); C.screen.frame(); C.camera.updateMatrixWorld(true); for (const f of 'abcdefgh') for (const [s, ks] of [[f + 2, [0, 0.25, 0.5, 0.9]], [f + 1, [0.1, 0.5, 0.65]]]) for (const k of ks) { C.control.use(C.control.game); if (tap(s, k) !== s) wrong.push(`${view} ${s} ${k}`); } }
          return wrong.join();
        });
        aims ? fail(`trouble: a tap picked the wrong piece: ${aims}`) : ok('a tap on a pawn picks the pawn, not the piece in front of it');
        const back = await v.page.evaluate(async () => {
          const C = window.__chess, R = C.renderer, x = R.domElement, gl = R.getContext(), lose = gl.getExtension('WEBGL_lose_context'), wait = (ms) => new Promise(r => setTimeout(r, ms)), was = C.scene.environment, S = C.scene, cam = C.camera;
          const shot = () => { R.setScissorTest(false); R.setViewport(0, 0, innerWidth, innerHeight); R.render(S, cam); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2]; return n / (w * h * 3); };
          const a = shot(), lost = new Promise(r => x.addEventListener('webglcontextlost', r)), here = new Promise(r => x.addEventListener('webglcontextrestored', r)); lose.loseContext(); await lost; await wait(100); lose.restoreContext(); await here; const b = shot(); return { a, b, drawn: S.environment !== was };
        });
        back.drawn && Math.abs(back.a - back.b) < 1.5 ? ok(`the picture is the same after the graphics come back (${back.a.toFixed(1)}, ${back.b.toFixed(1)})`) : fail(`trouble: graphics ${JSON.stringify(back)}`);
        const snd = await v.page.evaluate(async () => { const { createSfx } = await import('./sfx.js'), s = createSfx(); s.start(); await s.ctx.suspend(); const was = s.ctx.state; dispatchEvent(new PointerEvent('pointerdown')); for (let i = 0; i < 40 && s.ctx.state !== 'running'; i++) await new Promise(r => setTimeout(r, 50)); return `${was} ${s.ctx.state}`; });
        snd === 'suspended running' ? ok('sound that was stopped comes back with the next touch') : fail(`trouble: sound ${snd}`); const e = v.errs.filter(e => !/context/i.test(e)); e.length ? fail(`trouble: ${e[0]}`) : 0; await v.page.close();
      } catch (e) { fail(`trouble: ${e.message.split('\n')[0]}`); }
    }
    if (mine('saved progress')) {
      console.log('saved progress');
      // chess: the hall's old times become Auto (Night stays Night) with the volumes kept and a backup, and Auto follows the clock
      const out = []; for (const [time, hour] of [['rain', 13], ['sunset', 23], ['night', 13]]) {
        const old = JSON.stringify({ time, clocks: 0, music: 3, rain: 1 }), t = await open(browser, base, `?hour=${hour}`, { seed: { 'chess:schema': '1', 'chess:hall': old } }); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 });
        out.push(await t.page.evaluate((old) => { const H = window.__chess.hall; return [H.time, H.shown, H.volume('music'), JSON.parse(localStorage.getItem('chess:backup')).data['chess:hall'] === old].join(' '); }, old)); check('chess hall', t); await t.page.close();
      }
      out.join() === 'auto day 3 true,auto night 3 true,night night 3 true' ? ok('chess: old times of day become Auto, Night stays, Auto follows the clock') : fail(`chess hall: ${out}`);
      // Start Fresh: all progress goes, settings and the other games' saves stay, the page loads again, and Bring It Back undoes it
      const had = { 'chess:schema': '2', 'chess:wins': '{"tock":{"won":2,"lost":1,"drawn":0}}', 'chess:secret': '{"found":true}', 'chess:daily': '{"days":{"20444":2}}', 'chess:learn': '{"rook":[2]}', 'chess:set': '"marble"', 'chess:voice': 'false', 'stomp:best': '7' };
      const t = await open(browser, base, '', { seed: had }), press = (label) => t.page.evaluate((l) => window.__chess.ui.model.buttons.find(b => b.label === l).on(), label), all = () => t.page.evaluate(() => ({ ...localStorage }));
      const settings = async () => { await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await t.page.evaluate(() => { window.__chess.renderer.render = () => {}; window.__chess.begin('screen'); window.__chess.play.settings(); }); }, again = async (label) => { await settle(t.page, 900); await Promise.all([t.page.waitForNavigation({ timeout: 60000 }), press(label)]); };
      const PROGRESS = ['chess:wins', 'chess:secret', 'chess:daily', 'chess:learn'], STAY = ['chess:set', 'chess:voice', 'stomp:best'], same = (s, ks) => ks.every(k => s[k] === had[k]);
      await settings(); await press('My Progress'); await press('Start Fresh'); await press('Start Fresh'); await press('Yes, Start Fresh'); await press('Keep My Progress'); const kept = await all(); // that yes came too fast, like a double tap
      await press('Start Fresh'); await press('Start Fresh'); await again('Yes, Start Fresh'); const gone = await all();
      await settings(); await press('My Progress'); await press('Bring It Back'); await again('Yes, Bring It Back'); const back = await all();
      same(kept, [...PROGRESS, ...STAY]) && !PROGRESS.some(k => k in gone) && same(gone, STAY) && same(back, [...PROGRESS, ...STAY]) ? ok('Start Fresh clears progress only, and Bring It Back returns it') : fail(`Start Fresh: ${JSON.stringify({ kept, gone, back })}`);
      // Start Fresh twice, with a little played in between: the good copy is still there to pick. With all three places full, the fullest is never the one to go
      await settings(); await press('My Progress'); await press('Start Fresh'); await press('Start Fresh'); await again('Yes, Start Fresh');
      for (let i = 0; i < 4; i++) { await settings(); await t.page.evaluate((i) => localStorage.setItem('chess:learn', `{"rook":[${i + 3}]}`), i); await press('My Progress'); await press('Start Fresh'); await press('Start Fresh'); await again('Yes, Start Fresh'); }
      await settings(); await press('My Progress'); await press('Bring It Back'); const list = await t.page.evaluate(() => window.__chess.ui.model.tiles.map(x => x.sub)); await t.page.evaluate(() => window.__chess.ui.model.tiles.find(x => /2 wins/.test(x.sub)).on()); await again('Yes, Bring It Back');
      list.length === 3 && same(await all(), PROGRESS) ? ok('Start Fresh again and again: the good copy is kept') : fail(`Start Fresh twice: ${JSON.stringify([list, await all()])}`);
      // Save A Copy gives a picture file, Load A Copy puts all of it back on an empty device, keeps what was there, and turns down any other file
      await settings(); await t.page.click('#card button >> text="My Progress"'); await t.page.waitForTimeout(1500); const [dl] = await Promise.all([t.page.waitForEvent('download'), t.page.click('#card button >> text="Save A Copy"')]), file = fs.readFileSync(await dl.path()), named = dl.suggestedFilename();
      const u = await open(browser, base, '', { seed: { 'chess:learn': '{"king":[9]}', 'stomp:best': '3' } }), pickFile = async (name, buffer) => { const [c] = await Promise.all([u.page.waitForEvent('filechooser'), u.page.click('#card button >> text=/^(Load A Copy|Pick Another)$/')]); await c.setFiles({ name, mimeType: 'image/png', buffer }); await u.page.waitForFunction(() => /Load This Copy|No Progress/.test(window.__chess.ui.model.title)); return u.page.evaluate(() => window.__chess.ui.model.title); };
      await u.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await u.page.evaluate(() => { window.__chess.begin('screen'); window.__chess.play.settings(); }); await u.page.click('#card button >> text="My Progress"');
      const broken = Buffer.from(file); broken[file.length - 40] ^= 1; const bad = [await pickFile('a.png', fs.readFileSync(path.join(ROOT, 'docs/images/play.png'))), await pickFile('b.png', broken), await pickFile('c.png', Buffer.from('{}'))], good = await pickFile(named, file); await settle(u.page, 900);
      await Promise.all([u.page.waitForNavigation({ timeout: 60000 }), u.page.click('#card button >> text="Yes, Load It"')]); const there = await u.page.evaluate(() => ({ ...localStorage }));
      bad.every(b => b === 'No Progress In There') && good === 'Load This Copy?' && /^old-tock-progress-.*\.png$/.test(named) && same(there, PROGRESS) && there['stomp:best'] === '3' && !there['chess:set'] && JSON.parse(there['chess:kept']).data['chess:learn'] === '{"king":[9]}' ? ok('Save A Copy and Load A Copy carry progress to another device, and turn down other files') : fail(`copy: ${JSON.stringify({ bad, good, named, there })}`);
      check('load a copy', u); await u.page.close();
      check('start fresh', t); await t.page.close();
    }
    if (mine('front')) {
      // the start screen: one button the first time, straight back to a waiting game after that, About opens and shuts, and VR gets its own button
      console.log('front');
      const seen = (p) => p.evaluate(() => { const on = (id) => document.getElementById(id).offsetHeight > 0, txt = (id) => document.getElementById(id).textContent; return { back: on('btnBack') && txt('btnBack'), screen: txt('btnScreen'), sofar: on('sofar') && txt('sofar'), vr: on('btnVR'), wind: on('wind'), logo: document.querySelector('.front h1 img').offsetWidth > 100 }; });
      const a = await open(browser, base, ''); await a.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await a.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); const first = await seen(a.page);
      await a.page.click('text=About'); const about = await a.page.isVisible('.hello a'); await a.page.click('#about > button'); const shut = !(await a.page.isVisible('.hello a')); check('front', a); await a.page.close();
      !first.back && first.screen === 'Take Your Seat' && !first.sofar && !first.vr && !first.wind && first.logo && about && shut ? ok('the start screen: one button the first time, and About') : fail(`front: first visit ${JSON.stringify({ first, about, shut })}`);
      const c = await open(browser, base, '', { seed: { 'chess:schema': '2', 'chess:wins': '{"tock":{"won":2,"lost":1,"drawn":0}}', 'chess:game': '{"robot":"pip","side":"w","moves":["e2e4","e7e5"]}' } }); await c.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await c.page.evaluate(() => { window.__chess.renderer.render = () => {}; }); const later = await seen(c.page);
      await c.page.click('#btnBack'); await c.page.evaluate(() => window.__chess.fly.stop()); await c.page.waitForFunction(() => window.__chess.control.game, null, { timeout: 25000 }); const there = await c.page.evaluate(() => { const C = window.__chess, out = [C.play.view, C.play.match.game.history().length].join(); C.leave(); return out; }); check('front', c); await c.page.close();
      later.back === 'Back To Your GameLevel 2. It is your move.' && later.screen === 'Or Go To The Menu' && later.sofar === '1 Of 6 Beaten' && there === 'game,2' ? ok('the start screen: straight back to the game that is waiting') : fail(`front: coming back ${JSON.stringify({ later, there })}`);
      // the "I Beat Old Tock!" picture: a file straight from the button, after a win and again beside the trophy
      const w = await open(browser, base, ''); await w.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await w.page.evaluate(async () => { const C = window.__chess, until = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 25)); }; C.renderer.render = () => {}; C.begin('screen'); C.fly.stop(); C.play.match.almost('dot', false); C.control.game.drop('h5', 'f7'); await until(() => C.play.party.busy); C.play.party.skip(); C.play.party.update(0.1); await until(() => C.ui.model?.title === 'You Won!'); });
      const picture = async () => { await w.page.waitForFunction(() => window.__chess.play.match.boast.ready, null, { timeout: 30000 }); const [d] = await Promise.all([w.page.waitForEvent('download', { timeout: 15000 }), w.page.evaluate(() => { const C = window.__chess; C.ui.press(C.ui.model.buttons.findIndex(b => b.label === 'Save A Picture')); })]), b = fs.readFileSync(await d.path()); return [d.suggestedFilename(), b.readUInt32BE(16), b.readUInt32BE(20), b.length > 2e5].join(); };
      const won = await picture(); await w.page.evaluate(() => window.__chess.play.match.cup('dot')); const kept = await picture(); check('front', w); await w.page.close(); won === 'i-beat-old-tock-level-3.png,1200,630,true' && kept === won ? ok('a win can be saved as a picture, and so can a trophy') : fail(`front: picture ${won} ${kept}`);
    }
    if (mine('progress guard')) {
      console.log('progress guard');
      const calm = (p) => p.evaluate(() => { window.__chess.renderer.render = () => {}; }); // nothing here looks at the picture
      // two windows: the one opened first may not save over what the second one did since. At the start card it loads again by itself
      const both = await browser.newContext(), t = await open(both, base, ''); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await calm(t.page); await t.page.evaluate(() => { window.__chess.begin('screen'); window.__chess.play.lesson(0); });
      const b = await both.newPage(); await b.goto(base); await b.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await calm(b); await b.evaluate(() => { window.__chess.begin('screen'); window.__chess.voice.on = true; localStorage.setItem('chess:learn', '{"rook":[2,5]}'); });
      await t.page.waitForFunction(() => window.__chess.ui.model?.title === 'Played Somewhere Else', null, { timeout: 20000 }); const wrote = await t.page.evaluate(() => { const C = window.__chess, was = JSON.stringify(localStorage); C.play.match.open(true, 1); C.voice.on = false; return JSON.stringify(localStorage) !== was; });
      await Promise.all([t.page.waitForNavigation({ timeout: 60000 }), t.page.evaluate(() => window.__chess.leave())]); await t.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); const fresh2 = await t.page.evaluate(() => { const C = window.__chess, l = C.play.learn.rook.length; C.voice.on = false; return l + localStorage.getItem('chess:voice'); });
      !wrote && fresh2 === '2false' ? ok('an old window never saves over newer progress') : fail(`two windows: ${wrote} ${fresh2}`); check('two windows', t); await both.close();
      // no storage at all: the game still opens, and says so
      const n = await browser.newPage(), errs = []; n.on('pageerror', e => errs.push(e.message)); await n.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } })); await n.goto(base); await n.waitForFunction(() => window.__chess, null, { timeout: 60000 });
      const note = await n.evaluate(() => { const e = document.getElementById('savenote'), out = !e.hidden && e.offsetHeight > 20 && /can't save/.test(e.textContent); window.__chess.begin('screen'); window.__chess.play.match.open(true, 1); return out + window.__chess.play.view; });
      note === 'truegame' && !errs.length ? ok('storage blocked: the start card says so, and the game still plays') : fail(`storage blocked: ${note} ${errs}`); await n.close();
      // a win counts even if you leave right after checkmate, by Continue or by a new game. Play Again in a review asks before an unfinished game goes
      const w = await open(browser, base, '', { seed: { 'chess:schema': '2', 'chess:coach': 'false', 'chess:review': '{"robot":"tock","moves":["e2e4","e7e5"],"side":"w","result":"lost"}' } }); await w.page.waitForFunction(() => window.__chess, null, { timeout: 60000 }); await calm(w.page);
      const quit = await w.page.evaluate(async () => {
        const C = window.__chess, M = C.play.match, get = (k) => JSON.parse(localStorage.getItem('chess:' + k)), until = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 50)); return !!f(); }, out = []; C.begin('screen');
        const mate = async () => { localStorage.setItem('chess:game', JSON.stringify({ robot: 'tock', side: 'w', moves: ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'] })); M.open(); await until(() => C.control.game); C.control.tap('h5'); C.control.tap('f7'); C.play.menu(); };
        await mate(); out.push(get('wins')?.tock.won || 0, C.ui.model.tiles[0].label); M.open(); await until(() => get('wins')); out.push(get('wins').tock.won, get('game')); C.play.menu();
        await mate(); M.open(true, 1); out.push(get('wins').tock.won, get('games').length, get('game'), M.game.history().length); C.play.menu();
        localStorage.setItem('chess:game', JSON.stringify({ robot: 'tock', side: 'w', moves: ['e2e4', 'e7e5', 'a2a3', 'd7d5'] })); M.review.open(); await until(() => C.ui.model.title === 'How It Went'); C.ui.model.buttons.find(b => b.label === 'Play Again').on(); out.push(C.ui.model.title, get('game').moves.length); return out.join();
      });
      quit === '0,Continue,1,,2,3,,0,Leave Your Game?,4' ? ok('leaving right after checkmate keeps the win; Play Again asks first') /* 3 games: the seeded review is one */ : fail(`leaving after checkmate: ${quit}`); check('leaving after checkmate', w); await w.page.close();
    }
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? `\n${fails.length} problem(s)` : '\nall good');
  process.exit(fails.length ? 1 : 0);
})();
