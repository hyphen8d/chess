// Makes stories.jpg, the twelve pictures on Old Tock's stories page, from the real hall (the places are in tales.js). With 2, stories2.jpg for Book Two (tales2.js).
//   node tools/storyshots.cjs [2] [out.jpg]   (needs Playwright, like smoke.cjs). Run it again when something he talks about changes its look.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), TWO = process.argv[2] === '2', OUT = process.argv[TWO ? 3 : 2] || path.join(ROOT, TWO ? 'stories2.jpg' : 'stories.jpg'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.png': 'image/png', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith(path.sep)) p += 'index.html'; if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); await new Promise(r => srv.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage(), base = `http://127.0.0.1:${srv.address().port}/`;
  await page.goto(`${base}?time=night`); await page.waitForFunction(() => window.__chess); await page.waitForTimeout(3000); // the paintings are loaded a moment later
  const url = await page.evaluate(async (two) => {
    const TALES = two ? (await import(new URL('tales2.js', location.href).href)).BOOK2 : (await import(new URL('tales.js', location.href).href)).TALES, C = window.__chess, R = C.renderer, W = 396, H = 278, sheet = document.createElement('canvas'), V = C.camera.position.constructor; sheet.width = W * 4; sheet.height = H * 3; R.setAnimationLoop(null); R.setPixelRatio(2); R.setSize(W, H, false); R.setScissorTest(false);
    C.fly.stop(); const cam = C.camera.clone(); C.scene.add(cam); cam.clearViewOffset(); C.hall.stage(0.15, 0, 0.35);
    TALES.forEach((t, i) => { const { there, lens } = t.pic || t; if (two) { C.tock.spare = [2, 4, 7].filter(n => i + 1 >= n).length; C.play.stories.setting(t); } C.hall.pop(t.pop ? 1 : 0); for (let k = 0; k < 60; k++) { C.tock.update(1 / 30, new V(0, 1.36, 0.8)); C.board.update(1 / 30, k / 30); C.hall.update(1 / 60, cam); } cam.position.set(...there[0]); cam.lookAt(...there[1]); cam.fov = lens; cam.aspect = W / H; cam.updateProjectionMatrix(); R.setViewport(0, 0, W, H); R.render(C.scene, cam); sheet.getContext('2d').drawImage(R.domElement, i % 4 * W, Math.floor(i / 4) * H, W, H); });
    return sheet.toDataURL('image/jpeg', 0.85);
  }, TWO);
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log(`${OUT}: ${Math.round(fs.statSync(OUT).size / 1024)} KB`); await browser.close(); srv.close();
})();
