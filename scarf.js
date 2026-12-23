// Chess With Old Tock: his holiday scarf. Knitted, red and cream with green Christmas trees, once round his neck, with one end down his
// front beside the clock and one down his back. He wears it until LAST, by the device's own date, then it puts itself away.
// Its top edge rides on his head and its bottom edge on his body, so it squashes like wool when he nods. The front end hangs
// from a bone of its own, so it falls straight down when he leans over the board. One draw call, about 1,000 triangles.
//   const scarf = createScarf({ scene, tock, wear: '1' })   wear (?scarf=): '1' always on, '0' always off, none = by the date      scarf.update(dt)   after tock.update()
import * as THREE from 'three';
import { canvasTexture, seeded } from './kit.js';

const LAST = new Date(2026, 11, 26); // the last day he wears it
const over = new Date(LAST.getFullYear(), LAST.getMonth(), LAST.getDate() + 1).getTime();
const RED = '#b3202c', DEEP = '#8c1520', CREAM = '#efdcb4', GREEN = '#1d7040', GOLD = '#f0b93a', TRUNK = '#7a4a26';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, NECK = 0.57, PIVOT = V(-0.15, 0.475, 0.17); // NECK: his neck joint above his hips (tock.js)

// ---- the knitting: 64 stitches long and 24 wide, one letter for each stitch
const TREE = ['......y......', '.....yyy.....', '......g......', '.....ggg.....', '....ggrgg....', '.....ggg.....', '....ggggg....', '...ggyggrg...', '....ggggg....', '...ggggggg...', '..grgggyggg..', '......b......'];
const INK = { r: RED, d: DEEP, c: CREAM, g: GREEN, y: GOLD, b: TRUNK };
const edge = (x, y) => { const e = Math.min(y, 23 - y); return e < 3 ? 'r' : e === 3 ? 'c' : e === 4 ? (x % 2 ? 'r' : 'c') : 'c'; }; // the borders, and cream between them
const tree = (x, y) => { const c = TREE[y]?.[x]; return c && c !== '.' ? c : null; };
const round = (x, y) => tree(x % 16 - 1, y - 6) || ((x % 16 === 15) && (y === 8 || y === 14) ? 'r' : edge(x, y));      // trees side by side
const down = (x, y) => (x > 60 ? 'r' : x > 58 ? 'c' : tree(y - 5, x % 15 - 1) || edge(x, y));                           // trees one above the other, for the ends: x runs down, y across
const SPOT = { cream: [0.12, 0.1], red: [0.62, 0.1] }, wool = () => canvasTexture(1024, 1024, (g) => {
  const S = 16, rnd = seeded(12); g.fillStyle = DEEP; g.fillRect(0, 0, 1024, 1024); g.lineCap = 'round';
  const stitch = (x, y, c, turn) => { g.save(); g.translate(x * S + S / 2, y * S + S / 2); if (turn) g.rotate(-PI / 2); g.globalAlpha = 1; g.fillStyle = 'rgba(40,10,10,.35)'; g.fillRect(-S / 2, -S / 2, S, S); g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.moveTo(-5, -5); g.lineTo(-0.8, 4.5); g.moveTo(5, -5); g.lineTo(0.8, 4.5); g.stroke(); g.globalAlpha = 0.1 + rnd() * 0.12; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, -5); g.lineTo(-2, 4); g.moveTo(4, -5); g.lineTo(0, 4); g.stroke(); g.restore(); };
  for (let x = 0; x < 64; x++) for (let y = 0; y < 24; y++) { stitch(x, y, INK[round(x, y)]); stitch(x, y + 24, INK[down(x, y)], true); }
  for (let x = 0; x < 64; x++) for (let y = 48; y < 64; y++) stitch(x, y, x < 32 ? CREAM : RED);
});
const uvRound = (along, up) => [along, 1 - 0.375 * (1 - up)], uvDown = (along, across) => [along, 0.625 - 0.375 * across]; // where the two halves are in the picture

function knit() {
  const pos = [], uv = [], col = [], si = [], sw = [], idx = [], point = (p, t, shade, bone, w = 0) => { pos.push(p.x, p.y, p.z); uv.push(...t); col.push(shade, shade, shade); si.push(bone, 1, 0, 0); sw.push(1 - w, w, 0, 0); return pos.length / 3 - 1; }; // bones: 0 body, 1 head, 2 the front end
  const sheet = (n, m, at) => { const o = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) at(i, j); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } };
  // round his neck: [how far out, height, shade, how far up the picture], from under the bottom edge, round the outside, to under his chin
  const EDGE = [[0.8, 0.463, 0.35, 0], [0.97, 0.457, 0.62, 0.02], [1.05, 0.474, 0.9, 0.15], [1.07, 0.503, 1, 0.39], [1.03, 0.533, 1, 0.64], [0.95, 0.557, 0.92, 0.86], [0.82, 0.571, 0.65, 0.98], [0.62, 0.572, 0.3, 1]], N = 40;
  sheet(N, 7, (i, j) => {
    const a = i / N * PI * 2, s = Math.sin(a), c = Math.cos(a), [r, y, shade, up] = EDGE[j], fold = Math.sin(a * 3 + 0.8) * 0.018 + Math.sin(a * 7 + j * 0.9) * 0.014, R = r + (j > 0 && j < 7 ? fold : 0); // a = 0 is the front, and goes round by his left
    const p = V(s * 0.152 * R, y + Math.sin(a * 2 + 0.6) * 0.004 - (c > 0 && j < 4 ? c * 0.006 : 0), c * (c > 0 ? 0.165 : 0.135) * R), w = THREE.MathUtils.smoothstep(y, 0.468, 0.562); point(p, uvRound(i / N * 3 + 0.125, up), shade, 0, w);
  });
  // an end: a flat strip of wool along a path, closed at the tip by its fringe
  const end = (path, width, bone, out) => {
    const C = new THREE.CatmullRomCurve3(path.map(p => V(...p))), n = 9, q = V(0, 0, 0), t = V(0, 0, 0), side = V(0, 0, 0), nor = V(0, 0, 0), frame = (k) => { C.getPointAt(k, q); C.getTangentAt(k, t); nor.set(0, 0, out).addScaledVector(t, -t.z * out).normalize(); side.crossVectors(t, nor).normalize().multiplyScalar(out); if (side.x < 0) side.negate(); };
    sheet(n, 8, (i, j) => { frame(i / n); const a = -j / 8 * PI * 2 * out, w = width * (0.8 + 0.2 * Math.min(1, i / 3)); const x = -Math.cos(a), z = -Math.sin(a) * out; point(q.clone().addScaledVector(side, x * w / 2).addScaledVector(nor, z * 0.0085 + 0.006 * Math.sin(x * 2.4 + i * 0.7)), uvDown(i / n, 0.5 + x * 0.5), (z < -0.5 ? 0.5 : 1) * (i ? 1 : 0.6), bone); });
    frame(1); const tip = q.clone(), drop = t.clone(), wide = side.clone(); for (let k = 0; k < 8; k++) { const x = (k + 0.5) / 8 - 0.5, top = tip.clone().addScaledVector(wide, x * width * 0.94).addScaledVector(drop, -0.004), len = 0.026 + (k * 5 % 3) * 0.003; sheet(1, 4, (i, j) => { const a = -j / 4 * PI * 2, r = i ? 0.0055 : 0.0042; point(top.clone().add(V(Math.cos(a) * r + (i ? x * 0.012 : 0), 0, Math.sin(a) * r)).addScaledVector(drop, i * len), SPOT[k % 2 ? 'cream' : 'red'], i ? 0.85 : 0.7, bone); }); }
  };
  end([[-0.1, 0.515, 0.158], [-0.135, 0.485, 0.186], [-0.176, 0.43, 0.187], [-0.192, 0.35, 0.183], [-0.196, 0.235, 0.182]], 0.084, 2, 1);
  end([[0.07, 0.52, -0.14], [0.08, 0.485, -0.19], [0.085, 0.42, -0.226], [0.088, 0.24, -0.226]], 0.09, 0, -1);
  // the loop the front end comes out of
  sheet(10, 6, (i, j) => { const a = i / 10 * PI * 2, b = j / 6 * PI, r = Math.sin(b); point(V(-0.098 + r * Math.sin(a) * 0.034, 0.508 + Math.cos(b) * 0.05, 0.142 + r * Math.cos(a) * 0.036), [0.56 + i * 0.03, 0.05 + j * 0.02], 0.6 + 0.4 * r, 0, THREE.MathUtils.clamp(0.4 + Math.cos(b) * 0.4, 0, 1)); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function createScarf({ scene, tock, wear }) {
  const { torso, neck } = tock.parts, on = () => (wear == null ? Date.now() < over : wear !== '0'); let mesh = null, tail = null, a = 0, v = 0, t = 0;
  function make() { // only knitted if he's going to wear it
    tail = new THREE.Group(); tail.position.copy(PIVOT); torso.add(tail); const map = wool(); map.wrapS = THREE.RepeatWrapping;
    mesh = new THREE.SkinnedMesh(knit(), new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); mesh.bindMode = THREE.DetachedBindMode;
    mesh.bind(new THREE.Skeleton([torso, neck, tail], [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, -NECK, 0), new THREE.Matrix4().makeTranslation(-PIVOT.x, -PIVOT.y, -PIVOT.z)]), new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(V(0, 1.02, -0.65), 0.5); scene.add(mesh);
  }
  return {
    get mesh() { return mesh; }, get on() { return on(); },
    update(dt) {
      const show = on(); if (show && !mesh) make(); if (!mesh) return; mesh.visible = show; if (!show) return;
      t += dt; v += ((-Math.max(0, torso.rotation.x) * 0.8 - a) * 55 - v * 5) * dt; a = Math.min(0.01, a + v * dt); tail.rotation.set(a, 0, Math.sin(t * 0.9) * 0.012 - neck.rotation.z * 0.15); // swings a little, and never into his chest
    },
  };
}
