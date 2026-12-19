// cast.js - the house cast, built to the reference: 4.1 heads (woman), 4.7 heads (man).
// Rounded cube head as wide as tall, painted flat face with tiny dark dash eyes, block arms with a
// shoulder block, clothing as built volumes, chunky hair masses, matte clay material.
// Every dimension is in head units: H = one head height, y = 0 is the ground.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  skin: 0xdcab86, skinDark: 0xc4926f,
  hairRed: 0xa94a2b, hairDark: 0x2b1d15,
  dressBlue: 0x6f9ad0, dressDeep: 0x5c86bb, bib: 0xb5303c, collar: 0xece7dc,
  shirt: 0xe9e4d8, vest: 0x2f7d7a, trouser: 0x6a4a34, boot: 0x2a211c,
  leather: 0x4a3020, brass: 0xc09a4e, cap: 0x3a3f46, scarf: 0xd9d3c6,
};
const mat = (color, rough = 0.9, flat = false) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, flatShading: flat });

function rbox(w, h, d, r = 0.18) {
  return new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * r);
}
function put(parent, geo, material, x, y, z) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
// a soft column: octagonal, tapered, for skirts and trousers that are not boxes
function column(rTop, rBottom, h, sides = 8) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, sides, 1);
  g.rotateY(Math.PI / sides);
  return g;
}

// the face: two tiny dark dashes, brow marks and a curved mouth, painted on a flat plane
export function faceTexture() {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const ink = '#2a211b';
  const eyeY = S * 0.46, cx = S * 0.5, spread = S * 0.135;
  g.fillStyle = ink;
  for (const dx of [-spread, spread]) {           // eyes: dashes, about 5% of face width
    g.beginPath();
    g.ellipse(cx + dx, eyeY, S * 0.017, S * 0.032, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = ink; g.lineCap = 'round';
  for (const dx of [-spread, spread]) {           // brow marks
    g.lineWidth = S * 0.012;
    g.beginPath();
    g.moveTo(cx + dx - S * 0.030, eyeY - S * 0.078);
    g.lineTo(cx + dx + S * 0.030, eyeY - S * 0.084);
    g.stroke();
  }
  g.lineWidth = S * 0.013;                        // mouth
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
    new THREE.MeshStandardMaterial({ map: faceTexture(), transparent: true, depthWrite: false, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(0, -headH * 0.02, headD * 0.5 + 0.004);
  m.renderOrder = 2;
  head.add(m);
  return m;
}

function buildHead(skin) {
  const head = new THREE.Group();
  // rounded cube, as wide as tall, with a slightly narrower jaw so the profile is a person and not a plank
  put(head, rbox(1.0, 1.0, 0.96, 0.26), skin, 0, 0, 0);
  put(head, rbox(0.88, 0.42, 0.90, 0.30), skin, 0, -0.33, 0.015);
  return head;
}

function buildArm(g, side, o) {
  const s = side;
  const sleeve = o.sleeve, cuffM = o.cuff || o.sleeve, skin = o.skin;
  const shH = o.shoulderW * 0.95;
  const shY = o.shoulderY;
  const upperTop = shY - shH * 0.42;
  const upperY = upperTop - o.upperH * 0.5 + 0.05;
  const foreTop = upperY - o.upperH * 0.5 + 0.04;
  const foreY = foreTop - o.foreH * 0.5;
  const handY = foreY - o.foreH * 0.5 - o.handW * 0.38;
  put(g, rbox(o.shoulderW, shH, o.shoulderW * 0.95, 0.34), sleeve, s * o.shoulderX, shY, 0);
  put(g, rbox(o.upperW, o.upperH, o.upperW, 0.34), sleeve, s * (o.shoulderX + 0.004), upperY, 0);
  put(g, rbox(o.foreW, o.foreH, o.foreW, 0.34), cuffM, s * (o.shoulderX + 0.008), foreY, 0);
  put(g, rbox(o.handW, o.handW * 1.05, o.handW * 0.95, 0.36), skin, s * (o.shoulderX + 0.01), handY, 0.01);
  o.handY = handY;
}

export function buildWoman() {
  const HEADS = 4.1, H = 1, TOTAL = HEADS * H;
  const g = new THREE.Group();
  const skin = mat(C.skin), skinD = mat(C.skinDark);
  const hairM = mat(C.hairRed, 0.95), dress = mat(C.dressBlue, 0.93), dressD = mat(C.dressDeep, 0.93);
  const bibM = mat(C.bib, 0.9), collarM = mat(C.collar, 0.9), shoeM = mat(C.boot, 0.75);

  const headH = 1.0, headW = 1.0, headD = 0.96;
  const shoeH = 0.16, hipH = 0.40, torsoH = 0.92, neckH = 0.08;
  const hipBottom = 0.16 + (TOTAL - (headH + neckH + torsoH + hipH) - 0.16);
  const hipTop = hipBottom + hipH;
  const shoulderY = hipTop + torsoH;
  const headY = shoulderY + neckH + headH * 0.5;

  const head = buildHead(skin); head.position.y = headY; g.add(head); paintFace(head, headW, headH, headD);
  put(g, rbox(0.26, neckH * 1.6, 0.26, 0.3), skinD, 0, shoulderY + neckH * 0.4, 0);

  // bodice
  put(g, rbox(1.06, torsoH, 0.64, 0.22), dress, 0, hipTop + torsoH * 0.5, 0);
  // white collar
  put(g, rbox(0.54, 0.10, 0.46, 0.4), collarM, 0, shoulderY + 0.01, 0.03);
  // red bib panel on the chest, as in the reference
  put(g, rbox(0.42, torsoH * 0.72, 0.05, 0.12), bibM, 0, hipTop + torsoH * 0.52, 0.31);

  // skirt: a soft tapered column from the waist to the hem
  const hemY = 0.52, waistY = hipTop + 0.04;
  const skirtH = waistY - hemY;
  put(g, column(0.50, 0.56, skirtH), dress, 0, hemY + skirtH * 0.5, 0);
  put(g, column(0.565, 0.57, 0.07), dressD, 0, hemY + 0.035, 0);

  // legs and shoes below the hem
  for (const s of [-1, 1]) {
    put(g, rbox(0.24, hemY + 0.10, 0.26, 0.3), skinD, s * 0.20, (hemY + 0.10) * 0.5, 0);
    put(g, rbox(0.26, shoeH, 0.44, 0.3), shoeM, s * 0.20, shoeH * 0.5, 0.06);
  }

  const armOpts = {
    skin, sleeve: dress, cuff: collarM,
    shoulderW: 0.46, shoulderX: 0.54, shoulderY: shoulderY - 0.13,
    upperW: 0.30, upperH: 0.52, foreW: 0.26, foreH: 0.48,
    handW: 0.28, handY: 0,
  };
  buildArm(g, -1, armOpts); buildArm(g, 1, armOpts);

  // hair: chunky masses, framing the face and falling to the shoulders, with a wave on one side
  const hair = new THREE.Group();
  put(hair, rbox(1.16, 0.70, 1.12, 0.6), hairM, 0, 0.28, -0.05);             // crown, wider than the head
  put(hair, rbox(1.06, 0.86, 0.40, 0.6), hairM, 0, -0.16, -0.46);            // back mass
  put(hair, rbox(0.30, 0.86, 0.68, 0.6), hairM, -0.52, -0.14, -0.10);        // left side
  put(hair, rbox(0.34, 1.20, 0.72, 0.6), hairM, 0.54, -0.34, -0.04);         // right side, longer
  const wave = put(hair, rbox(0.40, 0.46, 0.40, 0.6), hairM, 0.60, -0.76, 0.16); wave.rotation.z = 0.30;
  put(hair, rbox(0.30, 0.28, 0.32, 0.6), hairM, 0.66, -1.00, 0.20);          // curl at the end
  const fringe = put(hair, rbox(0.94, 0.30, 0.34, 0.65), hairM, -0.02, 0.44, 0.34); fringe.rotation.x = -0.40;
  const sweep = put(hair, rbox(0.60, 0.26, 0.30, 0.65), hairM, 0.24, 0.50, 0.30); sweep.rotation.z = -0.22;
  hair.position.y = headY;
  g.add(hair);

  g.userData = { kind: 'woman', heads: HEADS, totalHeight: TOTAL, headUnit: H, headH };
  return g;
}

export function buildMan() {
  const HEADS = 4.7, H = 1, TOTAL = HEADS * H;
  const g = new THREE.Group();
  const skin = mat(C.skin), skinD = mat(C.skinDark);
  const hairM = mat(C.hairDark, 0.95), shirtM = mat(C.shirt, 0.92), vestM = mat(C.vest, 0.9);
  const trouserM = mat(C.trouser, 0.92), bootM = mat(C.boot, 0.8), beltM = mat(C.leather, 0.85);
  const brassM = mat(C.brass, 0.5), capM = mat(C.cap, 0.9), scarfM = mat(C.scarf, 0.92);

  const headH = 1.0, headW = 1.0, headD = 0.98;
  const shoeH = 0.18, hipH = 0.42, torsoH = 1.06, neckH = 0.08;
  const hipBottom = 0.18 + (TOTAL - (headH + neckH + torsoH + hipH) - 0.18);
  const hipTop = hipBottom + hipH;
  const shoulderY = hipTop + torsoH;
  const headY = shoulderY + neckH + headH * 0.5;

  const head = buildHead(skin); head.position.y = headY; g.add(head); paintFace(head, headW, headH, headD);
  put(g, rbox(0.28, neckH * 1.6, 0.28, 0.3), skinD, 0, shoulderY + neckH * 0.4, 0);

  // shirt torso, waistcoat built over it, shirt V left open
  put(g, rbox(1.16, torsoH, 0.66, 0.22), shirtM, 0, hipTop + torsoH * 0.5, 0);
  for (const s of [-1, 1]) {
    const panel = put(g, rbox(0.44, torsoH * 0.98, 0.72, 0.22), vestM, s * 0.38, hipTop + torsoH * 0.5, 0.01);
    panel.rotation.z = s * 0.10;
  }
  put(g, rbox(1.18, torsoH * 0.98, 0.10, 0.22), vestM, 0, hipTop + torsoH * 0.5, -0.35);
  put(g, rbox(0.22, torsoH * 0.62, 0.05, 0.3), shirtM, 0, hipTop + torsoH * 0.66, 0.36);
  put(g, rbox(0.62, 0.10, 0.50, 0.4), shirtM, 0, shoulderY + 0.01, 0.02);      // collar
  put(g, rbox(0.62, 0.14, 0.52, 0.4), scarfM, 0, shoulderY + 0.08, 0.02);      // scarf

  // belt and brass buckle
  put(g, rbox(1.14, 0.13, 0.70, 0.3), beltM, 0, hipTop + 0.02, 0);
  put(g, rbox(0.17, 0.15, 0.05, 0.2), brassM, 0, hipTop + 0.02, 0.34);

  // hips, legs, boots
  put(g, rbox(1.04, hipH, 0.66, 0.24), trouserM, 0, hipBottom + hipH * 0.5, 0);
  for (const s of [-1, 1]) {
    put(g, rbox(0.46, hipBottom - shoeH - 0.02, 0.48, 0.28), trouserM, s * 0.26, (hipBottom + shoeH) * 0.5, 0);
    put(g, rbox(0.46, shoeH, 0.56, 0.28), bootM, s * 0.26, shoeH * 0.5, 0.07);
  }

  const armOpts = {
    skin, sleeve: shirtM, cuff: shirtM,
    shoulderW: 0.58, shoulderX: 0.58, shoulderY: shoulderY - 0.15,
    upperW: 0.36, upperH: 0.58, foreW: 0.26, foreH: 0.52,
    handW: 0.28, handY: 0,
  };
  buildArm(g, -1, armOpts); buildArm(g, 1, armOpts);

  // short chunky hair, then the cap with its brim
  put(g, rbox(1.02, 0.30, 0.99, 0.4), hairM, 0, headY + 0.36, -0.02);
  put(g, rbox(0.10, 0.26, 0.30, 0.4), hairM, 0.46, headY + 0.12, 0.30);
  const cap = new THREE.Group();
  put(cap, rbox(1.06, 0.30, 1.02, 0.34), capM, 0, 0, 0);
  put(cap, rbox(0.98, 0.07, 0.40, 0.4), capM, 0, -0.09, 0.62);
  cap.position.y = headY + 0.40;
  g.add(cap);

  g.userData = { kind: 'man', heads: HEADS, totalHeight: TOTAL, headUnit: H, headH };
  return g;
}
