// Chess With Old Tock: the two signs his stories need (stories.js). The board of twelve framed pictures, which stands where the chessboard does,
// and in the headset the small plate under his speech bubble: the title, how far along the story is, and Back.
//   const page = createPage({ scene, sfx });   page.show(3, small, book, name, goals)   the first three are told (book: 0 or 1. goals: what the others in Book Two wait for, booktwo.js)      page.hide()   page.onPress(i)
//   const plate = createPlate({ scene, sfx });   plate.show(title, 2, 5, 'Pinch For More')   plate.hide()   plate.onPress(0 more | 1 back)
// Both can be pressed like the card (control.js panels). One draw call each, and only while they're up.
import * as THREE from 'three';
import { wood, sunk } from './brass.js';
import { canvasTexture } from './kit.js';
import { drawIcon } from './icons.js';
import { TALES as ONE } from './tales.js';
import { BOOK2 } from './tales2.js';

const LILITA = (px) => `${px}px "Lilita One", system-ui, sans-serif`, box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); };
const brass = (g, y, h, w = 368) => { const k = g.createLinearGradient(0, y, w, y + h); ['#f9dd93', '#e0ab4c', '#b57c2b', '#dba64a'].forEach((q, i) => k.addColorStop(i / 3, q)); return k; };

// a flat sign that can be pointed at and pushed. zones: [x, y, w, h] in the picture's own pixels
function createSign({ scene, sfx, w, h, wide, order = 1 }) {
  let mesh = null, hot = -1; const p = new THREE.Vector3(), q = new THREE.Quaternion(), n = new THREE.Vector3(), pl = new THREE.Plane(), hit = new THREE.Vector3();
  const under = (v) => { const x = (v.x / wide + 0.5) * w, y = (0.5 - v.y / (wide * h / w)) * h; return x < 0 || y < 0 || x > w || y > h ? null : sign.zones.findIndex(([a, b, c, d]) => x > a && x < a + c && y > b && y < b + d); };
  const sign = {
    zones: [], paint: null, onPress: null, w, h, wide, get on() { return !!mesh?.visible; }, get mesh() { return mesh; },
    up(place) { if (!mesh) { mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * h / w), new THREE.MeshBasicMaterial({ map: canvasTexture(w, h, () => {}), transparent: true, toneMapped: false, fog: false })); mesh.material.map.anisotropy = 8; mesh.renderOrder = order; scene.add(mesh); } place(mesh); mesh.visible = true; hot = -1; sign.draw(); mesh.updateMatrixWorld(true); },
    draw() { if (!mesh) return; const t = mesh.material.map, g = t.image.getContext('2d'); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; sign.paint(g, hot); t.needsUpdate = true; },
    hide() { if (mesh) mesh.visible = false; },
    spot(i) { const [x, y, a, b] = sign.zones[i]; return mesh.localToWorld(new THREE.Vector3(((x + a / 2) / w - 0.5) * wide, (0.5 - (y + b / 2) / h) * wide * h / w, 0)); }, // the middle of one, in the hall
    press(i) { if (!sign.on) return; sfx.click(); sign.onPress?.(i); }, heat(i) { if (i !== hot && sign.on) { hot = i; sign.draw(); } },
    ray(r) { if (!sign.on) return null; mesh.getWorldQuaternion(q); n.set(0, 0, 1).applyQuaternion(q); pl.setFromNormalAndCoplanarPoint(n, mesh.position); if (r.direction.dot(n) > 0 || !r.intersectPlane(pl, hit)) return null; const d = hit.distanceTo(r.origin), i = under(mesh.worldToLocal(hit)); return i == null ? null : { d, i }; },
    near(v) { if (!sign.on) return null; const l = mesh.worldToLocal(p.copy(v)), i = under(l), d = l.z * mesh.scale.x; return i == null || d > 0.05 || d < -0.06 ? null : { d, i }; },
  };
  return sign;
}

export function createPage({ scene, sfx }) {
  const W = 1840, H = 1500, sign = createSign({ scene, sfx, w: W, h: H, wide: 0.78 }), PW = 396, PH = 278; let told = 0, book = 0, name = '', goals = null; const arts = []; // arts: each book's pictures, fetched the first time its page is opened
  sign.zones = ONE.map((_, i) => [56 + i % 4 * 438, 176 + Math.floor(i / 4) * 430, 414, 400]);
  sign.paint = (g, hot) => {
    wood(g, 10, 10, W - 20, H - 20, 50); box(g, 420, 40, W - 840, 104, 20, '#5e3a14'); box(g, 425, 45, W - 850, 94, 16, brass(g, 45, 94)); g.fillStyle = '#2b1808'; g.font = LILITA(66); g.fillText(name, W / 2, 95); const art = arts[book];
    (book ? BOOK2 : ONE).forEach((s, i) => {
      const [x, y, w] = sign.zones[i], h = 296, open = i < told; box(g, x, y, w, h, 14, open ? '#5e3a14' : '#1a100b');
      if (open) { box(g, x + 4, y + 4, w - 8, h - 8, 12, brass(g, y, h)); g.save(); g.beginPath(); g.roundRect(x + 18, y + 18, w - 36, h - 36, 6); g.clip(); g.fillStyle = '#1a100b'; g.fill(); if (art?.width) g.drawImage(art, i % 4 * PW, Math.floor(i / 4) * PH, PW, PH, x + 18, y + 18, w - 36, h - 36); g.restore(); }
      else if (goals) { // its goal, and how far along it is
        const { text, have, need, done } = goals[i], L = ['']; g.strokeStyle = done ? '#c8923c' : '#6b4a2a'; g.lineWidth = 5; g.beginPath(); g.roundRect(x + 9, y + 9, w - 18, h - 18, 10); g.stroke(); g.fillStyle = done ? '#ffc95c' : '#e0bd8a'; g.font = LILITA(43);
        for (const q of text.split(' ')) if (L.at(-1) && g.measureText(`${L.at(-1)} ${q}`).width > w - 40) L.push(q); else L[L.length - 1] += (L.at(-1) ? ' ' : '') + q; L.forEach((t, k) => g.fillText(t, x + w / 2, y + 116 + (k - (L.length - 1) / 2) * 48)); const s = Math.min(34, (w - 60) / need);
        if (done) drawIcon(g, 'check', x + w / 2, y + h - 52, 52, '#ffc95c'); else if (need === 1) drawIcon(g, 'lock', x + w / 2, y + h - 52, 48, '#8d6d4c'); else for (let k = 0; k < need; k++) { g.beginPath(); g.arc(x + w / 2 + (k - (need - 1) / 2) * s, y + h - 50, s * 0.36, 0, 7); g.fillStyle = k < have ? '#ffc23d' : '#4a3018'; g.fill(); }
      } else { g.strokeStyle = '#6b4a2a'; g.lineWidth = 5; g.beginPath(); g.roundRect(x + 9, y + 9, w - 18, h - 18, 10); g.stroke(); g.fillStyle = '#6b4a2a'; g.font = LILITA(130); g.fillText('?', x + w / 2, y + h / 2 + 8); }
      if (i === hot && (open || goals)) { g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.roundRect(x - 4, y - 4, w + 8, h + 8, 18); g.stroke(); }
      g.fillStyle = open ? '#fff3d6' : '#8d6d4c'; g.font = LILITA(40); const L = ['']; for (const q of (open ? s.title : `Story ${i + 1}`).split(' ')) if (L.at(-1) && g.measureText(`${L.at(-1)} ${q}`).width > w - 10) L.push(q); else L[L.length - 1] += (L.at(-1) ? ' ' : '') + q; L.forEach((t, k) => g.fillText(t, x + w / 2, y + h + 34 + k * 44));
    });
  };
  return Object.assign(sign, {
    show(n, small, b, title, list) {
      told = n; book = b; name = title; goals = list; if (!arts[b]) { const art = arts[b] = new Image(); art.src = new URL(b ? 'stories2.jpg' : 'stories.jpg', import.meta.url).href; art.decode().then(() => sign.on && sign.draw()).catch(() => {}); }
      sign.up((m) => { m.scale.setScalar(small ? 0.62 : 0.86); m.position.set(small ? -0.12 : 0, small ? 0.975 : 1.03, small ? -0.06 : -0.02); m.rotation.x = -0.5; });
    },
  });
}

export function createPlate({ scene, sfx }) {
  const W = 900, H = 210, sign = createSign({ scene, sfx, w: W, h: H, wide: 0.52, order: 5 }); let now = ['', 1, 5, ''];
  sign.zones = [[330, 96, 554, 104], [16, 96, 298, 104]];
  sign.paint = (g, hot) => {
    const [title, n, all, more] = now; wood(g, 6, 6, W - 12, H - 12, 34); g.fillStyle = '#ffc95c'; let px = 46; do g.font = LILITA(px -= 2); while (g.measureText(title).width > W - 330 && px > 24); g.textAlign = 'left'; g.fillText(title, 40, 56); g.textAlign = 'center';
    for (let i = 0; i < all; i++) { g.beginPath(); g.arc(W - 48 - (all - 1 - i) * 30, 54, 10, 0, 7); g.fillStyle = i < n ? '#ffc23d' : '#6b4a2a'; g.fill(); }
    sign.zones.forEach(([x, y, w, h], i) => { if (i ? false : !more) return; sunk(g, x, y, w, h, 26); box(g, x + 5, y + 5, w - 10, h - 10, 22, i ? '#2c4f73' : '#ffc23d'); if (i === hot) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); } g.fillStyle = i ? '#fbf4e4' : '#2b1808'; g.font = LILITA(42); g.fillText(i ? 'Stop Here' : more, x + w / 2, y + h / 2 + 3); });
  };
  return Object.assign(sign, { show(...a) { now = a; sign.up((m) => { m.position.set(-0.52, 1.285, -0.56); m.rotation.y = 0.34; }); } });
}
