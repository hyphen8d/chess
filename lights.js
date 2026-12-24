// Chess With Old Tock: holiday lights in the hall. A string of big colored bulbs hangs from pillar to pillar all the way round,
// from a brass hook on each pillar's bracket, and a string of small warm ones hangs along the edge of the mantel.
// They are there until LAST, by the device's own date, then they're gone, like the tree (tree.js) and his scarf (scarf.js).
// Two draw calls, about 1,300 triangles, and none of it is built on any other day. The bulbs are points: they cost no triangles.
//   const lights = createLights({ scene, renderer, show: '1' })   show (?lights=): '1' always there, '0' never, none = by the date      lights.update(dt)   each frame
import * as THREE from 'three';
import { V, merge, seeded } from './kit.js';
import { at, light } from './room.js';

const LAST = new Date(2026, 11, 26); // the last day they hang
const over = new Date(LAST.getFullYear(), LAST.getMonth(), LAST.getDate() + 1).getTime();
const HOOK = 6.335, HIGH = 4.68, SAG = 0.5, BULBS = 15; // metres. BULBS on each swag: a multiple of the five COLORS, so the pattern closes all the way round. HOOK and HIGH: just in front of the plate at the foot of each pillar's bracket (room.js)
const COLORS = [0xff4a3a, 0xffc14d, 0x3fd06a, 0x4aa2ff, 0xff8a3c], WARM = 0xffc878, CORD = 0x1f3a28, BRASS = 0xd9a24a;

function hang(a, b, sag, steps, thick, parts) { // a cord from a to b, three-sided. Returns where it is, k = 0 at a, 1 at b
  const spot = (k) => a.clone().lerp(b, k).setY(a.y + (b.y - a.y) * k - sag * 4 * k * (1 - k));
  parts.push({ g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: steps + 1 }, (_, i) => spot(i / steps))), steps, thick, 3), color: CORD }); return spot;
}
function build(u) {
  const parts = [], P = [], C = [], S = [], rnd = seeded(12), paint = new THREE.Color(), o = new THREE.Object3D(); let n = 0;
  const bulb = (p, color, size) => { P.push(p.x, p.y - 0.048 * size, p.z); paint.set(color).toArray(C, C.length); S.push(size, rnd()); };
  const hook = (p, w, d) => { o.position.copy(p); o.lookAt(0, p.y, 0); o.updateMatrix(); for (const g of [new THREE.BoxGeometry(w, w, d).translate(0, -w / 2, -d / 2), new THREE.BoxGeometry(w, w * 2.4, w).translate(0, w * 0.2, w / 2)]) parts.push({ g, color: BRASS, matrix: o.matrix.clone() }); }; // the cord lies on it, behind its tip
  const posts = Array.from({ length: 9 }, (_, i) => at(i * 40 + 20, HOOK, HIGH)); // round the hall
  posts.forEach((a, i) => { hook(a, 0.022, 0.05); const spot = hang(a, posts[(i + 1) % 9], SAG, 14, 0.007, parts); for (let j = 0; j < BULBS; j++) bulb(spot((j + 0.5) / BULBS), COLORS[n++ % COLORS.length], 1); });
  o.position.copy(at(-80, 6.62)); o.lookAt(0, 0, 0); o.updateMatrix(); const shelf = o.matrix.clone(), pegs = Array.from({ length: 6 }, (_, i) => V(-0.95 + i * 0.38, 1.27, 0.585).applyMatrix4(shelf)); // along the mantel (furnish.js), under the trophies
  pegs.forEach((a, i) => { hook(a, 0.01, 0.016); if (!i) return; const spot = hang(pegs[i - 1], a, 0.075, 6, 0.0035, parts); for (let j = 0; j < 4; j++) bulb(spot((j + 0.5) / 4), WARM, 0.45); });
  const cords = new THREE.Mesh(light(merge(parts)), new THREE.MeshLambertMaterial({ vertexColors: true }));

  const g = new THREE.BufferGeometry(); for (const [k, v, size] of [['position', P, 3], ['tint', C, 3], ['kind', S, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, size));
  // each point draws a glass bulb and the glow round it, breathing slowly at its own pace. No blinking. vDown: which way is down on
  // the screen, so a bulb still hangs straight when you tilt your head
  const bulbs = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec2 kind; attribute vec3 tint; uniform float uTime, uH; varying vec3 vC; varying vec2 vDown;
      void main() { mat4 m = projectionMatrix * modelViewMatrix; vec4 v = m * vec4(position, 1.), w = m * vec4(position - vec3(0., .05, 0.), 1.); vec2 d = (w.xy / w.w - v.xy / v.w) * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], -1.);
        vDown = length(d) > 1e-5 ? normalize(d) : vec2(0., 1.); vC = tint * (.84 + .16 * sin(uTime * (.5 + kind.y * .7) + kind.y * 40.)); gl_Position = v; gl_PointSize = clamp(.34 * kind.x * projectionMatrix[1][1] * uH * .5 / v.w, 3., 400.); }`,
    fragmentShader: `varying vec3 vC; varying vec2 vDown;
      void main() { vec2 p = gl_PointCoord * 2. - 1.; float r = length(p); p = vec2(p.x * vDown.y - p.y * vDown.x, dot(p, vDown)); // p.y: down
        float k = clamp((p.y + .2) / .46, 0., 1.), wide = .135 * sqrt(max(0., k * 3.2 * (1. - k))) * (1.15 - .45 * k), e = .025, glass = smoothstep(wide + e, wide - e, abs(p.x)) * step(-.2, p.y) * step(p.y, .26);
        float cap = smoothstep(.062 + e, .062 - e, abs(p.x)) * smoothstep(-.3, -.28, p.y) * smoothstep(-.13, -.15, p.y);
        float hot = exp(-dot(p * vec2(1., .7), p) * 55.); vec3 c = vC * (.75 + .25 * k) + vec3(1., .9, .75) * hot * .55; c = mix(c, vec3(.05, .09, .06), cap);
        float a = max(glass, cap); gl_FragColor = vec4(c * a + vC * pow(max(0., 1. - r), 2.4) * .5 * (1. - a), a);
        #include <colorspace_fragment>
      }` })); bulbs.renderOrder = 4;
  const root = new THREE.Group(); root.name = 'lights'; root.add(cords, bulbs); return root;
}

export function createLights({ scene, renderer, show }) {
  const on = () => (show == null ? Date.now() < over : show !== '0'), u = { uTime: { value: 0 }, uH: { value: 900 } }; let root = null;
  return {
    get root() { return root; }, get on() { return on(); },
    update(dt) { const yes = on(); if (yes && !root) scene.add(root = build(u)); if (!root) return; root.visible = yes; u.uTime.value += dt; u.uH.value = renderer.xr.isPresenting ? 1760 : renderer.domElement.height; },
  };
}
