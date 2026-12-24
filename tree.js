// Chess With Old Tock: the Christmas tree in the hall. It stands in front of the window between the bookcase and the clockmaker's
// bench, ahead of you on the right, hung with colored balls, brass gears and little gold pawns, with presents under it.
// It is there until LAST, by the device's own date, then it's gone, like his scarf (scarf.js).
// Five draw calls, about 5,500 triangles, and none of it is built on any other day. The lights are points: they cost no triangles.
//   const tree = createTree({ scene, renderer, show: '1' })   show (?tree=): '1' always there, '0' never, none = by the date      tree.update(dt)   each frame
import * as THREE from 'three';
import { V, matte, metal, group, any, ball, tube, star, bake, merge, canvasTexture, seeded } from './kit.js';
import { at, light } from './room.js';

const LAST = new Date(2026, 11, 26); // the last day it stands there
const over = new Date(LAST.getFullYear(), LAST.getMonth(), LAST.getDate() + 1).getTime();
const SPOT = at(38.5, 5.62), LOW = 0.5, TOP = 2.72, WIDE = 0.8, BOUGHS = 190, TURN = 2.39996; // metres. TURN: the angle between one bough and the next, so none hides another
const RED = 0xb3202c, CREAM = 0xefdcb4, GREEN = 0x1d7040, TEAL = 0x2a8583, PLUM = 0x6b3a78, GOLD = metal(0xf0b93a), BRASS = metal(0xb9823f), COPPER = metal(0xc8703c), BARK = matte(0x3f281a);
const reach = (k) => 0.05 + (WIDE - 0.05) * (1 - k) ** 0.88; // how far the boughs come out, k = 0 at the bottom, 1 at the top
const height = (k) => LOW + (TOP - LOW) * k;

// one spray of needles, stem at the bottom. Red is how light it is, green where there is something, blue the twig
const spray = () => { const t = canvasTexture(256, 256, (g) => {
  const rnd = seeded(7); g.fillStyle = '#600000'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
  const line = (x, y, a, l, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); };
  const twig = (x, y, a, l) => { for (let i = 0; i < l / 2.1; i++) { const d = i * 2.1, s = i % 2 ? 1 : -1, n = 25 * (1 - 0.45 * d / l); line(x + Math.sin(a) * d, y - Math.cos(a) * d, a + s * (0.62 + rnd() * 0.35), n * (0.8 + rnd() * 0.4), 3.2, `rgb(${90 + Math.floor(rnd() * 165)},255,0)`); } line(x, y, a, l, 3, 'rgb(90,255,255)'); };
  for (const [y, l] of [[214, 92], [172, 88], [130, 70], [92, 48]]) for (const s of [-1, 1]) twig(128, y, s * 0.86, l); twig(128, 254, 0, 226);
}); t.colorSpace = THREE.NoColorSpace; return t; };

function boughs(m) { // each is a strip bent downwards and folded along its middle, eight triangles
  const rnd = seeded(21), parts = [], tips = [], S = [0, 0.5, 1];
  for (let i = 0; i < BOUGHS; i++) {
    const k = ((i + 0.5) / BOUGHS) ** 1.25, a = i * TURN, y = height(k) + 0.1, L = reach(k) * (0.92 + rnd() * 0.16), w = (0.13 + 0.2 * (1 - k)) * (0.9 + rnd() * 0.25), s = Math.sin(a), c = Math.cos(a), drop = 0.12 + 0.2 * (1 - k), P = [], N = [], U = [], C = [], I = [];
    const q = (v) => [L * v, y + 0.03 * v - drop * v * v]; // out, up
    S.forEach((v, j) => { const [o, h] = q(v); for (const e of [-1, 0, 1]) { const f = Math.abs(e) * w * 0.32; P.push(s * o + c * w * e, h - f, c * o - s * w * e); const n = V(s * 0.8 + c * e * 0.45, 0.62, c * 0.8 - s * e * 0.45).normalize(); N.push(n.x, n.y, n.z); U.push(0.5 + e * 0.5, v); const b = 0.3 + 0.75 * v; C.push(b, b, b); } if (j) for (const e of [0, 1]) { const o = (j - 1) * 3 + e; I.push(o, o + 1, o + 4, o, o + 4, o + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    parts.push({ g, color: [0x3f8a55, 0x357a4c, 0x4a9560][i % 3], matrix: m, shade: C }); const [o, h] = q(0.75), [o2, h2] = q(0.5 + (i % 4) * 0.1); tips.push({ p: V(s * o, h, c * o), lamp: V(s * o2, h2 + 0.012, c * o2).applyMatrix4(m), a, k });
  }
  const geo = light(merge(parts)), col = geo.attributes.color; let n = 0; for (const { shade } of parts) for (let i = 0; i < shade.length; i += 3, n++) col.setXYZ(n, col.getX(n) * shade[i], col.getY(n) * shade[i], col.getZ(n) * shade[i]); // darker near the trunk
  const mat = new THREE.MeshLambertMaterial({ map: spray(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 k = texture2D(map, vMapUv); diffuseColor = vec4(diffuseColor.rgb * mix(vec3(.4 + k.r * .95), vec3(.8, .42, .3), k.b * .7), k.g);').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;'); }; // lit as one round tree, not as flat strips
  return { mesh: new THREE.Mesh(geo, mat), tips };
}

const cog = (r, n) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const h = new THREE.Path(); h.absarc(0, 0, r * 0.4, 0, Math.PI * 2, true); s.holes.push(h); return new THREE.ShapeGeometry(s, 3); };
const PAWN = new THREE.LatheGeometry([[0.028, 0], [0.027, 0.012], [0.009, 0.034], [0.018, 0.054], [0.009, 0.06], [0.018, 0.077], [0, 0.094]].map(q => new THREE.Vector2(...q)), 6);

function trimmings(root, tips) {
  any(new THREE.ConeGeometry(WIDE * 0.62, TOP - LOW - 0.25, 10, 1, true), matte(0x12301f), 0, (TOP + LOW) / 2 + 0.02, 0, root); tube(0.05, 0.06, 0.4, BARK, 0, 0.38, 0, root, 8); // a dark middle, so you can't see through it
  tube(0.24, 0.19, 0.3, BRASS, 0, 0.17, 0, root, 16); any(new THREE.TorusGeometry(0.24, 0.016, 4, 16), GOLD, 0, 0.32, 0, root).rotation.x = Math.PI / 2; any(new THREE.CircleGeometry(0.23, 14), matte(0x2a1c16), 0, 0.3, 0, root).rotation.x = -Math.PI / 2;
  const cloth = (r0, r1, y0, y1, m) => any(new THREE.LatheGeometry([[r1, y1], [r0, y0]].map(q => new THREE.Vector2(...q)), 24), m, 0, 0, 0, root); cloth(0.18, 0.56, 0.06, 0.03, matte(RED)); cloth(0.56, 0.64, 0.03, 0.026, matte(CREAM)); // the cloth it stands on
  const BALLS = [metal(0xd22f3a), GOLD, matte(CREAM), metal(0x2fa3a0), metal(0xd22f3a), COPPER, metal(0x8a4aa0)]; let n = 0;
  tips.forEach(({ p, a, k }, i) => { // one on every fourth bough, biggest at the bottom
    if (i % 4 || k < 0.03 || k > 0.95) return; const j = n++, out = V(Math.sin(a), 0, Math.cos(a)), r = 0.034 + 0.016 * (1 - k), y = p.y - r - 0.02, x = p.x + out.x * 0.02, z = p.z + out.z * 0.02;
    if (j % 5 === 2) { const c = group(x, y - 0.012, z, root); c.rotation.y = a; c.rotation.z = j; any(cog(r * 1.25, 8), matte(j % 2 ? 0xe0a436 : 0xc8703c), 0, 0, 0, c); } else if (j % 5 === 4) any(PAWN, GOLD, x, y - 0.06, z, root); else { ball(r, BALLS[j % 7], x, y, z, root, 7); any(new THREE.CylinderGeometry(0.007, 0.01, 0.016, 5, 1, true), GOLD, x, y + r + 0.004, z, root); }
  });
  { // a gold ribbon, wound round from the top to the bottom, hanging a little between the boughs
    const P = [], I = [], n = 120, turns = 5.5; for (let i = 0; i <= n; i++) { const v = i / n, k = 0.95 - v * 0.9, a = v ** 0.8 * turns * Math.PI * 2, r = reach(k) * 0.86 + 0.015, y = height(k) - 0.02 + 0.016 * Math.sin(a * 5); for (const e of [0, 1]) P.push(Math.sin(a) * r, y + e * 0.026, Math.cos(a) * r); if (i) { const o = i * 2; I.push(o - 2, o, o + 1, o - 2, o + 1, o - 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); any(g, matte(0xe0a436), 0, 0, 0, root);
  }
  const s = group(0, TOP + 0.17, 0, root); any(new THREE.ExtrudeGeometry(star(0.15), { depth: 0.025, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.012, bevelSegments: 1 }), matte(0xffc84a), 0, 0, -0.012, s); any(cog(0.11, 12), COPPER, 0, 0, -0.035, s); tube(0.014, 0.02, 0.16, BRASS, 0, -0.16, 0, s, 6); // a star on top, with a gear behind it
  for (const [x, z, y, w, h, d, turn, paper, tie] of [[-0.5, 0.42, 0, 0.34, 0.24, 0.28, 0.35, GREEN, RED], [0.04, 0.68, 0, 0.26, 0.17, 0.26, -0.2, CREAM, RED], [0.48, 0.44, 0, 0.24, 0.32, 0.22, -0.55, RED, CREAM], [-0.48, 0.43, 0.24, 0.2, 0.13, 0.18, -0.3, PLUM, 0xe8b44c], [-0.14, 0.93, 0, 0.17, 0.12, 0.15, 0.7, TEAL, CREAM]]) { // presents
    const box = (w, h, d, m) => any(new THREE.BoxGeometry(w, h, d), m, 0, h / 2, 0, g), g = group(x, y + 0.025, z, root), T = matte(tie); g.rotation.y = turn; box(w, h, d, matte(paper)); box(0.035, h + 0.006, d + 0.006, T); box(w + 0.006, h + 0.004, 0.035, T);
    for (const e of [-1, 1]) { const b = any(new THREE.TorusGeometry(0.03, 0.009, 4, 8), T, e * 0.034, h + 0.02, 0, g); b.scale.y = 0.62; b.rotation.y = e * 0.5; } ball(0.014, T, 0, h + 0.014, 0, g, 5);
  }
}

function lights(u, tips) { // little warm lamps with a few colored ones, each breathing slowly at its own pace. No blinking
  const rnd = seeded(4), p = [], c = [], s = [], paint = new THREE.Color(); tips.forEach(({ lamp, k }, i) => { if (i % 5 < 2 || k > 0.97) return; const n = s.length; p.push(...lamp); paint.set(n % 6 === 1 ? 0xff5a4a : n % 6 === 4 ? 0x7fd0ff : 0xffc266).toArray(c, n * 3); s.push(rnd()); });
  const g = new THREE.BufferGeometry(); for (const [k, v, size] of [['position', p, 3], ['tint', c, 3], ['seed', s, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, size));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float seed; attribute vec3 tint; uniform float uTime, uH; varying vec3 vC; void main() { vec4 v = modelViewMatrix * vec4(position, 1.); vC = tint * (.78 + .22 * sin(uTime * (.5 + seed * .7) + seed * 40.)); gl_Position = projectionMatrix * v; gl_PointSize = clamp(.105 * projectionMatrix[1][1] * uH * .5 / -v.z, 3., 90.); }',
    fragmentShader: `varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * pow(max(0., 1. - d), 2.6) * .8 + vec3(1., .9, .75) * smoothstep(.2, .1, d), 1.);
      #include <colorspace_fragment>
    }` })); m.renderOrder = 4; return m;
}
function floor() { // its shadow, and the warm light round it: one flat patch
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vU; void main() { float r = length(vU); gl_FragColor = vec4(vec3(1., .6, .28) * .2 * pow(max(0., 1. - r), 1.5), .75 * (1. - smoothstep(.2, .62, r))); }' })); m.rotation.x = -Math.PI / 2; m.position.set(SPOT.x, 0.0245, SPOT.z); m.renderOrder = 1.6; return m;
}

export function createTree({ scene, renderer, show }) {
  const on = () => (show == null ? Date.now() < over : show !== '0'), u = { uTime: { value: 0 }, uH: { value: 900 } }; let root = null;
  function make() {
    const model = new THREE.Group(); model.position.copy(SPOT); model.lookAt(0, 0, 0); model.updateMatrixWorld(true); const { mesh, tips } = boughs(model.matrixWorld);
    trimmings(model, tips); const solid = bake(model); solid.updateMatrixWorld(true); root = new THREE.Group(); root.name = 'tree';
    for (const m of [...solid.children]) { m.geometry.applyMatrix4(solid.matrixWorld); light(m.geometry); root.add(m); } root.add(mesh, floor(), lights(u, tips)); scene.add(root); // in the hall's own places, so the lanterns light it like the furniture
  }
  return {
    get root() { return root; }, get on() { return on(); },
    update(dt) { const yes = on(); if (yes && !root) make(); if (!root) return; root.visible = yes; u.uTime.value += dt; u.uH.value = renderer.xr.isPresenting ? 1760 : renderer.domElement.height; },
  };
}
