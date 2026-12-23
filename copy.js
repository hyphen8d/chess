// Chess With Old Tock: My Progress, in Settings. Save A Copy puts all progress in one file you can keep, and Load A Copy brings it back, on this device or another.
// The file is a picture (a little card with his face) with the progress tucked inside, in a part of its own that picture viewers skip. A picture, because the Quest's browser
// has trouble reading .json and .txt files that a player picks. Not in the headset view, where there is no way to pick a file. Start Fresh (fresh.js) is on this page too.
//   pack(png bytes, copy) -> bytes   unpack(bytes) -> copy or null   gist(data): '*12* wins, *40* games'
const PART = [0x74, 0x6f, 0x43, 0x6b], SIGN = [137, 80, 78, 71, 13, 10, 26, 10]; // the part is called toCk
const crc = (b) => { let c = -1; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
const whole = (b, at) => new DataView(b.buffer, b.byteOffset).getUint32(at);
export function pack(png, copy) { // in front of the picture's last part, which is always the same 12 bytes
  const text = new TextEncoder().encode(JSON.stringify(copy)), out = new Uint8Array(png.length + text.length + 12), at = png.length - 12, v = new DataView(out.buffer);
  out.set(png.subarray(0, at)); v.setUint32(at, text.length); out.set(PART, at + 4); out.set(text, at + 8); v.setUint32(at + 8 + text.length, crc(out.subarray(at + 4, at + 8 + text.length))); out.set(png.subarray(at), at + 12 + text.length); return out;
}
export function unpack(b) {
  if (!SIGN.every((x, i) => b[i] === x)) return null;
  for (let at = 8; at + 12 <= b.length;) { const n = whole(b, at), end = at + 8 + n; if (end + 4 > b.length) return null; if (PART.every((x, i) => b[at + 4 + i] === x)) { if (whole(b, end) !== crc(b.subarray(at + 4, end))) return null; try { return JSON.parse(new TextDecoder().decode(b.subarray(at + 8, end))); } catch (e) { return null; } } at = end + 4; }
  return null;
}
export function gist(data) { // what there is, in a few words
  const get = (k) => { try { return JSON.parse(data[k]); } catch (e) { return null; } }, some = (n, one) => `*${n}* ${one}${n === 1 ? '' : 's'}`;
  const won = Object.values(get('chess:wins') || {}).reduce((n, w) => n + (+w?.won || 0), 0), games = get('chess:games')?.length || 0, days = Object.keys(get('chess:daily')?.days || {}).length, trained = +get('chess:train')?.n || 0;
  return [won && some(won, 'win'), games && some(games, 'game'), trained && some(trained, 'training'), days && some(days, 'daily puzzle')].filter(Boolean).slice(0, 3).join(', ') || 'Just getting started';
}
export const when = (at) => new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

export const APPLE = /iPad|iPhone/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), ALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
async function picture(copy) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), face = new Image(); c.width = 800; c.height = 420; face.src = new URL('tock-face.jpg', document.baseURI).href; await face.decode().catch(() => {}); await document.fonts?.load('40px "Lilita One"').catch(() => {});
  g.fillStyle = '#c8923c'; g.fillRect(0, 0, 800, 420); g.fillStyle = '#2d1b13'; g.fillRect(12, 12, 776, 396); g.save(); g.beginPath(); g.arc(180, 210, 125, 0, 7); g.fillStyle = '#c8923c'; g.fill(); g.beginPath(); g.arc(180, 210, 115, 0, 7); g.clip(); if (face.naturalWidth) g.drawImage(face, 65, 95, 230, 230); g.restore();
  const line = (s, y, px, color) => { do g.font = `${px}px "Lilita One", system-ui, sans-serif`; while (g.measureText(s).width > 430 && --px > 14); g.fillStyle = color; g.fillText(s, 340, y); };
  line('Chess With Old Tock', 130, 46, '#f2b84b'); line('My Progress', 190, 40, '#fbf4e4'); line(new Date(copy.at).toLocaleDateString('en-US', { dateStyle: 'long' }), 240, 28, '#ecc98a'); line(gist(copy.data).replaceAll('*', ''), 285, 28, '#ecc98a'); line('Keep this file. Load A Copy in Settings opens it.', 345, 22, '#efdcc0');
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png')), d = new Date(copy.at), name = `old-tock-progress-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.png`;
  return new File([pack(new Uint8Array(await blob.arrayBuffer()), copy)], name, { type: 'image/png' });
}

export function createCopy({ ui, tock, save, control, inVR, fresh, enter, back }) {
  let file = null, turn = 0; // file: made as the page opens, because the browser only lets a press share or download something that is ready
  const pick = document.createElement('input'); pick.type = 'file'; pick.accept = 'image/png,.png'; pick.id = 'copyfile'; pick.hidden = true; document.body.append(pick);
  pick.onchange = async () => { const f = pick.files[0], t = ++turn; pick.value = ''; if (!f) return; let c = null; try { c = f.size < 2e7 ? unpack(new Uint8Array(await f.arrayBuffer())) : null; } catch (e) {} if (t === turn) offer(c); };
  const page = (title, body, buttons, say, kicker = 'MY PROGRESS') => { ui.show({ kicker, title, icon: 'book', body, buttons }); ui.say(say); }, BACK = (kind = 'blue') => ({ label: 'Back', icon: 'back', kind, on: () => open('') });
  function open(say = 'All of it, written down in brass.') {
    enter(); const t = ++turn, now = save.copy(), some = gist(now.data); file = null; if (!inVR()) picture(now).then(f => { if (t === turn) file = f; }).catch(() => {});
    page('My Progress', [`${some}.`, inVR() ? 'To save or load a copy, leave VR, press *Play On Screen* and come back here.' : APPLE && !ALONE ? 'Safari may clear a game that has not been played for a week. A copy keeps it safe.' : 'A copy keeps it safe, or takes it to another device.'],
      [...(inVR() ? [] : [{ label: 'Save A Copy', icon: 'check', kind: 'gold', on: keep }, { label: 'Load A Copy', icon: 'next', on: () => pick.click() }]), ...fresh.button(), { label: 'Settings', on: () => back() }], say, 'SETTINGS');
  }
  async function keep() {
    if (!file) return ui.say('One moment. The ink is still wet.'); const f = file, t = turn;
    if (APPLE && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (t !== turn) return; return ui.say(e.name === 'AbortError' ? 'Not saved, then. Another time.' : 'That did not work. Try once more.'); } if (t === turn) done(f, 'If you picked *Save to Files*, it is in the Files app.'); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); done(f, 'Look for it in your *Downloads*.');
  }
  const done = (f, where) => { tock.react('nod'); page('Your Copy', [where, `It is a picture called ${f.name}. Keep the file itself: a screenshot of it holds nothing.`], [BACK('gold')], 'Keep it somewhere dry.'); };
  function offer(c) {
    const bad = c ? save.fault(c) : 'other', from = performance.now();
    if (bad) { tock.react('no'); return page('No Progress In There', [bad === 'newer' ? 'This copy comes from a newer version of the game. Load the page again, then try once more.' : bad === 'empty' ? 'That copy is empty.' : 'That is not a copy from this game, or it was changed on the way. Pick the file that *Save A Copy* made.', 'Nothing was changed.'], [{ label: 'Pick Another', icon: 'next', kind: 'gold', on: () => pick.click() }, BACK()], 'Hmm. I cannot read that one.'); }
    page('Load This Copy?', [`From *${when(c.at)}*: ${gist(c.data)}.`, `It takes the place of what is here now: ${gist(save.copy().data)}.`, 'I keep what is here, so *Bring It Back* can undo this.'],
      [{ label: 'Keep What Is Here', icon: 'check', kind: 'gold', on: () => open('') }, { label: 'Yes, Load It', icon: 'next', on: () => { if (performance.now() - from > 700) fresh.go(save.load(c), 'Ah. Now I remember you.'); } }], 'I have read it. Shall I?');
  }
  return { open, button: () => (save.writing ? [{ label: 'My Progress', icon: 'book', on: () => open() }] : []) };
}
