// cast.js - the house cast, built to the reference: 4.1 heads (woman), 4.7 heads (man).
// Rounded cube head as wide as tall with a jaw block for profile depth, painted flat face with tiny
// dark dash eyes, limbs as continuous clay volumes, clothing as built shapes, chunky hair masses.
// Every dimension is in head units: H = one head height, y = 0 is the ground.
// Each part carries userData.bone so the rig can bind it to the pack's skeleton by name.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  skin: 0xefd5bb, skinDark: 0xe0c0a4,
  hairRed: 0xa8492a, hairDark: 0x2f2018,
  dressBlue: 0x7ba0d0, dressDeep: 0x6a8fc0, bib: 0xb4303c, collar: 0xece6da,
  shirt: 0xeae4d6, vest: 0x2f7f7c, trouser: 0x6d4c36, boot: 0x2b211b,
  leather: 0x4a3020, brass: 0xc09a4e, cap: 0x5d6b7a, scarf: 0xd8d2c4,
};
// clay: soft roughness, no specular hot spots, a little warmth in the skin
const mat = (color, rough = 0.80) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
export const SKIN_MAT = () => new THREE.MeshStandardMaterial({ color: C.skin, roughness: 0.74, metalness: 0 });

function rbox(w, h, d, r = 0.18) {
  return new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * r);
}
function blob(rx, ry, rz) {
  const g = new THREE.SphereGeometry(1, 20, 14);
  g.scale(rx, ry, rz);
  return g;
}
function put(parent, geo, material, x, y, z, bone) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (bone) m.userData.bone = bone;
  parent.add(m);
  return m;
}
// one continuous limb: overlapping tapered tubes and joints, never stacked blocks
function limb(parent, a, b, rTop, rBottom, material, bone) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const geo = new THREE.CylinderGeometry(rTop, rBottom, len, 14, 1);
  const m = put(parent, geo, material, mid.x, mid.y, mid.z, bone);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return m;
}
function joint(parent, p, r, material, bone) {
  return put(parent, blob(r, r, r), material, p.x, p.y, p.z, bone);
}

// the face: two tiny dark dashes, brow marks and a curved mouth, painted on a flat plane
export function faceTexture() {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const ink = '#2a211b';
  const eyeY = S * 0.46, cx = S * 0.5, spread = S * 0.135;
  g.fillStyle = ink;
  for (const dx of [-spread, spread]) {
    g.beginPath();
    g.ellipse(cx + dx, eyeY, S * 0.017, S * 0.032, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = ink; g.lineCap = 'round';
  for (const dx of [-spread, spread]) {
    g.lineWidth = S * 0.012;
    g.beginPath();
    g.moveTo(cx + dx - S * 0.030, eyeY - S * 0.078);
    g.lineTo(cx + dx + S * 0.030, eyeY - S * 0.084);
    g.stroke();
  }
  g.lineWidth = S * 0.013;
  g.beginPath();
  g.moveTo(cx - S * 0.048, eyeY + S * 0.165);
  g.quadraticCurveTo(cx, eyeY + S * 0.205, cx + S * 0.048, eyeY + S * 0.165);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function paintFace(head, headW, headH, headD) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(headW * 0.70, headH * 0.70),
    new THREE.MeshStandardMaterial({ map: faceTexture(), transparent: true, depthWrite: false, roughness: 0.7, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(0, -headH * 0.02, headD * 0.5 + 0.004);
  m.renderOrder = 2;
  m.userData.bone = 'Head';
  head.add(m);
  return m;
}

function buildHead(skin) {
  const head = new THREE.Group();
  put(head, rbox(1.0, 1.0, 0.96, 0.26), skin, 0, 0, 0, 'Head');
  put(head, rbox(0.88, 0.42, 0.90, 0.30), skin, 0, -0.33, 0.015, 'Head');
  return head;
}

export function buildWoman() {
  const HEADS = 4.1, H = 1, TOTAL = HEADS * H;
  const g = new THREE.Group();
  const skin = SKIN_MAT(), skinD = mat(C.skinDark, 0.68);
  const hairM = mat(C.hairRed, 0.78), dress = mat(C.dressBlue, 0.76), dressD = mat(C.dressDeep, 0.76);
  const bibM = mat(C.bib, 0.7), collarM = mat(C.collar, 0.7), shoeM = mat(C.boot, 0.6);

  const headH = 1.0, headW = 1.0, headD = 0.96;
  const shoeH = 0.16, hipH = 0.40, torsoH = 0.92, neckH = 0.16;
  const hipBottom = 0.16 + (TOTAL - (headH + neckH + torsoH + hipH) - 0.16);
  const hipTop = hipBottom + hipH;
  const shoulderY = hipTop + torsoH;
  const headY = shoulderY + neckH + headH * 0.5;

  const head = buildHead(skin); head.position.y = headY; g.add(head); paintFace(head, headW, headH, headD);
  // neck: a short cylinder of visible skin between jaw and collar
  put(g, new THREE.CylinderGeometry(0.155, 0.175, neckH * 1.5, 14), skinD, 0, shoulderY + neckH * 0.45, 0, 'Head');

  // bodice and collar
  put(g, rbox(1.06, torsoH, 0.64, 0.22), dress, 0, hipTop + torsoH * 0.5, 0, 'TorsoMiddle');
  put(g, rbox(0.56, 0.11, 0.48, 0.4), collarM, 0, shoulderY + 0.005, 0.03, 'TorsoUp');
  put(g, rbox(0.42, torsoH * 0.72, 0.05, 0.12), bibM, 0, hipTop + torsoH * 0.52, 0.31, 'TorsoMiddle');

  // skirt: a soft tapered column, slightly narrower at the waist
  const hemY = 0.52, waistY = hipTop + 0.04, skirtH = waistY - hemY;
  put(g, new THREE.CylinderGeometry(0.50, 0.56, skirtH, 16, 1), dress, 0, hemY + skirtH * 0.5, 0, 'TorsoDown');
  put(g, new THREE.CylinderGeometry(0.565, 0.57, 0.07, 16, 1), dressD, 0, hemY + 0.035, 0, 'TorsoDown');

  // legs and shoes
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'Left' : 'Right';
    const hipP = new THREE.Vector3(s * 0.20, hipTop - 0.06, 0);
    const ankleP = new THREE.Vector3(s * 0.20, shoeH + 0.02, 0);
    limb(g, hipP, ankleP, 0.14, 0.115, skinD, 'LegUp_' + side);
    put(g, rbox(0.26, shoeH, 0.44, 0.3), shoeM, s * 0.20, shoeH * 0.5, 0.06, 'FootStart_' + side);
  }

  // arms: continuous sleeves from a rounded shoulder to a cuff, then a block hand with a thumb
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'Left' : 'Right';
    const sh = new THREE.Vector3(s * 0.47, shoulderY - 0.15, 0);
    const el = new THREE.Vector3(s * 0.515, shoulderY - 0.15 - 0.56, 0.01);
    const wr = new THREE.Vector3(s * 0.525, shoulderY - 0.15 - 1.08, 0.02);
    joint(g, sh, 0.18, dress, 'ArmUp_' + side);
    limb(g, sh, el, 0.20, 0.165, dress, 'ArmUp_' + side);
    joint(g, el, 0.15, dress, 'ArmDown_' + side);
    limb(g, el, wr, 0.165, 0.145, dress, 'ArmDown_' + side);
    put(g, new THREE.CylinderGeometry(0.155, 0.155, 0.10, 14), collarM, wr.x, wr.y - 0.02, wr.z, 'ArmDown_' + side);
    const hand = put(g, rbox(0.24, 0.26, 0.22, 0.36), skin, wr.x, wr.y - 0.20, wr.z + 0.01, 'HandStart_' + side);
    put(g, rbox(0.08, 0.13, 0.09, 0.4), skin, wr.x - s * 0.13, wr.y - 0.19, wr.z + 0.05, 'HandStart_' + side);
  }

  // hair: overlapping masses, wider at the bottom, a wave breaking forward over one shoulder
  const hair = new THREE.Group();
  put(hair, blob(0.56, 0.44, 0.54), hairM, 0, 0.30, -0.08, 'Head');            // rounded cap over the skull
  put(hair, blob(0.44, 0.20, 0.26), hairM, -0.14, 0.46, 0.30, 'Head');        // fringe, swept to one side
  put(hair, blob(0.22, 0.13, 0.20), hairM, 0.24, 0.42, 0.32, 'Head');         // the other side of the parting
  put(hair, blob(0.40, 0.48, 0.32), hairM, -0.20, -0.16, -0.32, 'Head');       // back mass, left
  put(hair, blob(0.40, 0.50, 0.32), hairM, 0.22, -0.18, -0.30, 'Head');        // back mass, right
  put(hair, blob(0.20, 0.38, 0.28), hairM, -0.48, -0.16, -0.18, 'Head');       // left side, down to the jaw
  put(hair, blob(0.24, 0.48, 0.30), hairM, 0.50, -0.30, -0.16, 'Head');        // right side, longer
  put(hair, blob(0.28, 0.36, 0.30), hairM, 0.56, -0.86, 0.10, 'Head');         // wave over the shoulder
  put(hair, blob(0.22, 0.24, 0.24), hairM, 0.62, -1.06, 0.16, 'Head');         // curl at the end
  put(hair, blob(0.20, 0.20, 0.20), hairM, 0.50, -0.70, 0.26, 'Head');         // curl breaking forward
  put(hair, blob(0.18, 0.22, 0.18), hairM, 0.44, -0.50, -0.30, 'Head');        // volume at the nape
  hair.position.y = headY;
  g.add(hair);

  g.userData = { kind: 'woman', heads: HEADS, totalHeight: TOTAL, headUnit: H, headH,
    joints: { hipTop, hipBottom, shoulderY, headY, neckH, torsoH } };
  return g;
}

export function buildMan() {
  const HEADS = 4.7, H = 1, TOTAL = HEADS * H;
  const g = new THREE.Group();
  const skin = SKIN_MAT(), skinD = mat(C.skinDark, 0.68);
  const hairM = mat(C.hairDark, 0.8), shirtM = mat(C.shirt, 0.74), vestM = mat(C.vest, 0.72);
  const trouserM = mat(C.trouser, 0.78), bootM = mat(C.boot, 0.6), beltM = mat(C.leather, 0.7);
  const brassM = mat(C.brass, 0.45), capM = mat(C.cap, 0.7), scarfM = mat(C.scarf, 0.75);

  const headH = 1.0, headW = 1.0, headD = 0.98;
  const shoeH = 0.18, hipH = 0.42, torsoH = 1.06, neckH = 0.16;
  const hipBottom = 0.18 + (TOTAL - (headH + neckH + torsoH + hipH) - 0.18);
  const hipTop = hipBottom + hipH;
  const shoulderY = hipTop + torsoH;
  const headY = shoulderY + neckH + headH * 0.5;

  const head = buildHead(skin); head.position.y = headY; g.add(head); paintFace(head, headW, headH, headD);
  put(g, new THREE.CylinderGeometry(0.17, 0.19, neckH * 1.5, 14), skinD, 0, shoulderY + neckH * 0.45, 0, 'Head');

  // shirt, waistcoat panels angled into a V, collar and scarf
  put(g, rbox(1.16, torsoH, 0.66, 0.22), shirtM, 0, hipTop + torsoH * 0.5, 0, 'TorsoMiddle');
  for (const s of [-1, 1]) {
    const panel = put(g, rbox(0.44, torsoH * 0.98, 0.72, 0.22), vestM, s * 0.38, hipTop + torsoH * 0.5, 0.01, 'TorsoMiddle');
    panel.rotation.z = s * 0.10;
  }
  put(g, rbox(1.18, torsoH * 0.98, 0.10, 0.22), vestM, 0, hipTop + torsoH * 0.5, -0.35, 'TorsoMiddle');
  put(g, rbox(0.22, torsoH * 0.62, 0.05, 0.3), shirtM, 0, hipTop + torsoH * 0.66, 0.36, 'TorsoMiddle');
  put(g, rbox(0.62, 0.10, 0.50, 0.4), shirtM, 0, shoulderY + 0.005, 0.02, 'TorsoUp');
  put(g, rbox(0.64, 0.14, 0.52, 0.4), scarfM, 0, shoulderY + 0.075, 0.02, 'TorsoUp');

  put(g, rbox(1.14, 0.13, 0.70, 0.3), beltM, 0, hipTop + 0.02, 0, 'TorsoDown');
  put(g, rbox(0.17, 0.15, 0.05, 0.2), brassM, 0, hipTop + 0.02, 0.34, 'TorsoDown');
  put(g, rbox(1.04, hipH, 0.66, 0.24), trouserM, 0, hipBottom + hipH * 0.5, 0, 'TorsoDown');

  for (const s of [-1, 1]) {
    const side = s < 0 ? 'Left' : 'Right';
    const hipP = new THREE.Vector3(s * 0.26, hipBottom + 0.06, 0);
    const kneeP = new THREE.Vector3(s * 0.26, (hipBottom + shoeH) * 0.52, 0);
    const ankleP = new THREE.Vector3(s * 0.26, shoeH + 0.02, 0);
    limb(g, hipP, kneeP, 0.23, 0.20, trouserM, 'LegUp_' + side);
    joint(g, kneeP, 0.20, trouserM, 'LegDown_' + side);
    limb(g, kneeP, ankleP, 0.20, 0.185, trouserM, 'LegDown_' + side);
    put(g, rbox(0.44, shoeH, 0.56, 0.3), bootM, s * 0.26, shoeH * 0.5, 0.07, 'FootStart_' + side);
  }

  for (const s of [-1, 1]) {
    const side = s < 0 ? 'Left' : 'Right';
    const sh = new THREE.Vector3(s * 0.56, shoulderY - 0.18, 0);
    const el = new THREE.Vector3(s * 0.60, shoulderY - 0.18 - 0.62, 0.01);
    const wr = new THREE.Vector3(s * 0.61, shoulderY - 0.18 - 1.16, 0.02);
    joint(g, sh, 0.26, shirtM, 'ArmUp_' + side);
    limb(g, sh, el, 0.25, 0.20, shirtM, 'ArmUp_' + side);
    joint(g, el, 0.175, shirtM, 'ArmDown_' + side);
    limb(g, el, wr, 0.20, 0.175, shirtM, 'ArmDown_' + side);
    put(g, new THREE.CylinderGeometry(0.185, 0.185, 0.10, 14), shirtM, wr.x, wr.y - 0.02, wr.z, 'ArmDown_' + side);
    put(g, rbox(0.26, 0.28, 0.24, 0.36), skin, wr.x, wr.y - 0.21, wr.z + 0.01, 'HandStart_' + side);
    put(g, rbox(0.09, 0.14, 0.10, 0.4), skin, wr.x - s * 0.14, wr.y - 0.20, wr.z + 0.06, 'HandStart_' + side);
  }

  // short hair under the cap, then the cap: slate crown on the skull with a brim over the brow
  put(g, blob(0.54, 0.28, 0.52), hairM, 0, headY + 0.38, -0.02, 'Head');
  put(g, rbox(0.10, 0.13, 0.12, 0.5), hairM, 0.485, headY + 0.03, -0.02, 'Head');
  const cap = new THREE.Group();
  put(cap, blob(0.58, 0.26, 0.56), capM, 0, 0.03, -0.02, 'Head');              // crown, sitting on the skull
  const brim = put(cap, rbox(0.92, 0.09, 0.52, 0.45), capM, 0, -0.09, 0.42, 'Head');
  brim.rotation.x = -0.14;                                                     // projects forward, over the brow
  put(cap, new THREE.CylinderGeometry(0.585, 0.585, 0.075, 20), capM, 0, -0.05, -0.02, 'Head');  // band
  cap.position.y = headY + 0.46;
  g.add(cap);

  g.userData = { kind: 'man', heads: HEADS, totalHeight: TOTAL, headUnit: H, headH,
    joints: { hipTop, hipBottom, shoulderY, headY, neckH, torsoH } };
  return g;
}
