// Chess With Old Tock: Mabel's postcard, from Book Two (tales2.js). Old Tock holds it up while he reads it to you, and from then on it stands in the hall, on
// the low bookcase under Dad's picture. The picture is drawn here: a clock tower at sunset, somewhere far away. One draw call, two triangles, and only once it has come.
//   const postcard = createPostcard({ scene, tock });   postcard.hold(true)      postcard.stand(true)
import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { at } from './room.js';

const HANDS = new THREE.Vector3(0, 1.0, -0.36), SPOT = at(-14.4, 6.58, 1.235); // in his hands, and on the bookcase

function picture(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h); [['#2b2a6b', 0], ['#a4497f', 0.5], ['#ff9f5a', 0.82], ['#ffd58a', 1]].forEach(([c, k]) => sky.addColorStop(k, c));
  g.fillStyle = '#fbf4e4'; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(22, 22, w - 44, h - 44); g.clip(); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,236,190,.9)'; for (const [x, y, r] of [[70, 70, 3], [150, 110, 2], [250, 60, 3], [420, 80, 2], [560, 130, 2], [640, 60, 3], [700, 150, 2]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = '#6b3a63'; g.beginPath(); g.moveTo(0, 400); g.quadraticCurveTo(170, 290, 330, 390); g.quadraticCurveTo(560, 270, w, 400); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = '#3a2347'; for (const [x, y, a, b] of [[60, 390, 90, 120], [170, 410, 70, 100], [500, 400, 100, 110], [620, 380, 80, 130]]) { g.fillRect(x, y, a, b); g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + a / 2, y - 46); g.lineTo(x + a + 10, y); g.fill(); }
  g.fillStyle = '#ffd27a'; for (const [x, y] of [[85, 425], [115, 425], [195, 440], [530, 430], [565, 430], [650, 415]]) g.fillRect(x, y, 14, 20);
  g.fillStyle = '#4b2d55'; g.fillRect(318, 170, 124, 350); g.fillStyle = '#5e3a66'; g.fillRect(306, 156, 148, 22); g.beginPath(); g.moveTo(306, 156); g.lineTo(380, 48); g.lineTo(454, 156); g.fill(); g.fillStyle = '#e8b44c'; g.fillRect(377, 26, 6, 26);
  g.fillStyle = '#e8b44c'; g.beginPath(); g.arc(380, 240, 54, 0, 7); g.fill(); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(380, 240, 45, 0, 7); g.fill(); g.strokeStyle = '#2b1808'; g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(380, 240); g.lineTo(380, 208); g.moveTo(380, 240); g.lineTo(402, 252); g.stroke();
  g.restore();
}

export function createPostcard({ scene, tock }) {
  let mesh = null, held = false, kept = false;
  function put() {
    if (!held && !kept) { if (mesh) mesh.visible = false; return; }
    if (!mesh) { const map = canvasTexture(760, 530, picture); map.anisotropy = 8; mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), new THREE.MeshStandardMaterial({ map, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.18 })); scene.add(mesh); }
    mesh.visible = true; if (held) { mesh.position.copy(HANDS); mesh.rotation.set(-0.12, 0, 0.03); mesh.scale.setScalar(1); } else { mesh.position.copy(SPOT); mesh.lookAt(0, SPOT.y + 0.6, 0); mesh.scale.setScalar(1.5); } // a little bigger on the shelf, so it can be found
  }
  return { hold(on) { if (on === held) return; held = on; tock.offer = on ? { p: HANDS, w: 0.1 } : null; put(); }, stand(on) { if (on !== kept) { kept = on; put(); } }, get mesh() { return mesh; } };
}
