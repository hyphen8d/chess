// Chess With Old Tock: the "I Beat Old Tock!" picture. After a win, and beside each trophy, one button saves it, or opens the share sheet on an iPad or phone.
// Only the level, the winning move and the day are on it: never a name. Nothing is sent anywhere by the game, and nothing is saved. Not in the headset view, which can't save a file.
//   const boast = createBoast({ ui, tock, trophies, inVR })
//   ...boast.button('dot')                     for the trophy: the win that is engraved on it
//   ...boast.button('dot', { move, day })      for the win just played: move as trophies.js writes it, day in whole days since 1970
// beat-him.jpg is his half of the picture. The other half is drawn here.
import { drawIcon } from './icons.js';
import { LADDER, LEVELS } from './levels.js';
import { dated } from './trophies.js';

const W = 1200, H = 630, HALF = 640, MID = HALF + (W - HALF) / 2, SITE = 'hyphen8d.github.io/chess';
const load = async (src) => { const i = new Image(); i.src = new URL(src, document.baseURI).href; await i.decode(); return i; };

export async function drawBoast(id, note, tint) { // -> a canvas
  const [him, logo] = await Promise.all([load('beat-him.jpg'), load('logo.svg'), document.fonts?.load('40px "Lilita One"').catch(() => {})]), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
  let k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, '#3a241a'); k.addColorStop(1, '#24140e'); g.fillStyle = k; g.fillRect(0, 0, W, H); g.drawImage(him, 0, 0, HALF, HALF * him.naturalHeight / him.naturalWidth); g.fillStyle = '#e8a83c'; g.fillRect(HALF - 3, 0, 6, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const line = (s, x, y, px, colour, font = '"Lilita One", system-ui, sans-serif', wide = 470) => { do g.font = `${px}px ${font}`; while (g.measureText(s).width > wide && --px > 14); g.fillStyle = colour; g.fillText(s, x, y); };
  k = g.createLinearGradient(HALF + 45, 34, W - 45, 130); for (const [p, q] of [[0, '#f8dc8c'], [0.35, '#dca445'], [0.7, '#b57f2c'], [1, '#dca445']]) k.addColorStop(p, q); g.beginPath(); g.roundRect(HALF + 45, 34, W - HALF - 90, 96, 14); g.fillStyle = k; g.fill(); g.strokeStyle = '#8c6224'; g.lineWidth = 4; g.stroke();
  line('I Beat Old Tock!', MID, 84, 56, '#2a1808'); drawIcon(g, ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'][LADDER.indexOf(id)], MID, 226, 160, tint, '#2d1b13');
  line(`${LEVELS[id].label}: ${LEVELS[id].tag}`, MID, 338, 38, '#fbf4e4'); [note?.move && `${note.move}, checkmate`, note?.day && dated(note.day)].filter(Boolean).forEach((s, i) => line(s, MID, 384 + i * 34, 24, '#ecc98a', 'system-ui, sans-serif'));
  const h = 104, w = h * 604 / 498; g.drawImage(logo, HALF + 70, H - h - 34, w, h); g.textAlign = 'left'; line('Your move.', HALF + 90 + w, H - 104, 24, '#fbf4e4', undefined, 300); line(SITE, HALF + 90 + w, H - 72, 24, '#f2c063', undefined, W - HALF - 120 - w);
  return c;
}

export function createBoast({ ui, tock, trophies, inVR }) {
  let file = null, turn = 0; // file: made as the button appears, because the browser only lets a press share or download something that is ready
  async function make(id, note) {
    const t = ++turn; file = null; const c = await drawBoast(id, note, trophies.tint(id)), blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
    if (t === turn) file = new File([blob], `i-beat-old-tock-level-${LADDER.indexOf(id) + 1}.png`, { type: 'image/png' });
  }
  function download(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); tock.react('nod'); ui.say('Painted and framed. Look in your *Downloads*.'); }
  async function keep() {
    if (!file) return ui.say('One moment. The paint is still wet.'); const f = file;
    if (!matchMedia('(pointer: coarse)').matches || !navigator.canShare?.({ files: [f] })) return download(f);
    try { await navigator.share({ files: [f] }); if (f === file) tock.react('nod'); } catch (e) { if (e.name !== 'AbortError') download(f); } // AbortError: the sheet was closed without picking anything
  }
  return { get ready() { return !!file; }, button(id, note = trophies.note(id)) { if (inVR()) return []; make(id, note).catch(() => {}); return [{ label: 'Save A Picture', icon: 'photo', on: keep }]; } };
}
