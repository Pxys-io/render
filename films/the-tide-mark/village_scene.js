// village_scene.js - his village, in his daylight, with one of his villagers.
// The village and the character are both BlockVillage Studio's, ported: buildVillage() from
// src_shared/village.js and the character builder that src_shared/blockbody.js was ported from.
// The lighting is the app's own, at the app's values (villageDaylight). Nothing invented here
// except the camera, which is a three-quarter view with a reason: the reference asks for a
// camera that moves, and a straight-on eye-level medium is the shot he has complained about.
import * as THREE from 'three';
import { buildVillage, villageDaylight } from '/src_shared/village.js';
import * as BB from '/src_shared/blockbody.js';
import * as HR from '/src_shared/hair_real.js';

const QS = new URLSearchParams(location.search);
const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const light = villageDaylight(scene, renderer);
// THE FINE GRID ON THE FACE: the sun's shadow map is 1024 over a 24-unit box, so one shadow texel is
// 0.047 units - a tenth of the head's width - and a curved head self-shadows in a grid. Bias is not the
// fix for acne at this texel size; normalBias is.
light.sun.shadow.normalBias = Number(QS.get('normalbias') || 0.06);
light.sun.shadow.mapSize.width = light.sun.shadow.mapSize.height = Number(QS.get('shadowmap') || 2048);
light.sun.shadow.map && light.sun.shadow.map.dispose(); light.sun.shadow.map = null;
if (QS.get('nosky') === '1' && light.skyDome) light.skyDome.visible = false;

const village = buildVillage();
village.group.scale.setScalar(Number(QS.get('vscale') || 1));
scene.add(village.group);

// REAL MATERIALS ON HIS WALLS. The village's own surfaces are single untextured colours, which is
// half of why the picture reads cheap at close range. These are the downloaded 1k texture sets in
// assets/tex (diffuse, normal, roughness) applied by size, so a wall repeats at a human scale
// instead of stretching one colour across four metres.
if (QS.get('materials') !== 'off') {
  const TL = new THREE.TextureLoader();
  const set = async (name, rep) => {
    const d = await TL.loadAsync('/assets/tex/' + name + '_diff_1k.jpg').catch(() => null);
    if (!d) return null;
    const [n, r] = await Promise.all([
      TL.loadAsync('/assets/tex/' + name + '_nor_gl_1k.jpg').catch(() => null),
      TL.loadAsync('/assets/tex/' + name + '_rough_1k.jpg').catch(() => null)
    ]);
    for (const t of [d, n, r]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
    if (n) n.colorSpace = THREE.NoColorSpace;
    return { d, n, r };
  };
  const SETS = (await Promise.all(['beige_wall_002','clay_plaster','concrete_wall_001','brick_wall_001'].map(n => set(n)))).filter(Boolean);
  let textured = 0;
  village.group.updateMatrixWorld(true);
  village.group.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.isMeshStandardMaterial) return;
    const b = new THREE.Box3().setFromObject(o);
    const w = b.max.x - b.min.x, h = b.max.y - b.min.y, d2 = b.max.z - b.min.z;
    const vertical = h > 1.0 && Math.max(w, d2) > 1.2 && h > Math.min(w, d2) * 0.5;
    if (!vertical) return;
    const set2 = SETS[Math.floor((o.id % SETS.length))];
    const m = o.material.clone();
    m.map = set2.d.clone(); m.map.needsUpdate = true;
    m.map.repeat.set(Math.max(1, Math.round(Math.max(w, d2) / 2)), Math.max(1, Math.round(h / 2)));
    if (set2.n) { m.normalMap = set2.n.clone(); m.normalMap.needsUpdate = true; m.normalMap.repeat.copy(m.map.repeat); }
    if (set2.r) { m.roughnessMap = set2.r.clone(); m.roughnessMap.needsUpdate = true; m.roughnessMap.repeat.copy(m.map.repeat); }
    m.color = new THREE.Color(0xffffff).lerp(o.material.color || new THREE.Color(0xffffff), 0.35);
    o.material = m;
    textured++;
  });
  fetch('/__diag?' + encodeURIComponent('MATERIALS textured=' + textured));
}
if (QS.get('novillage') === '1') village.group.visible = false;
if (QS.get('dumpvillage') === '1') { const rows = village.group.children.map(c => { const b = new THREE.Box3().setFromObject(c); return (c.type[0] + ':' + (c.name || '-')).slice(0, 18) + ' y=' + (c.position ? c.position.y.toFixed(1) : '-') + ' box=[' + [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(v => v.toFixed(1)).join(',') + ']'; }); fetch('/__diag?' + encodeURIComponent('VILLAGE\n' + rows.join('\n'))); }
if (QS.get('dumpclouds') === '1') { const rows = []; for (const c of village.group.children) if (c.position && c.position.y > 10) { c.traverse(o => rows.push(o.type + ':' + (o.name || '-') + ' mat=' + (o.material ? (o.material.type + '/' + (o.material.color ? o.material.color.getHexString() : '-')) : 'none') + ' vis=' + o.visible + ' geo=' + (o.geometry ? o.geometry.type + ':' + (o.geometry.attributes.position ? o.geometry.attributes.position.count : '-') : '-'))); } fetch('/__diag?' + encodeURIComponent('CLOUDDUMP\n' + rows.join('\n'))); }
if (QS.get('noshadow') === '1') { for (const c of village.group.children) if (c.position && c.position.y > 10) c.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); }
if (QS.get('cloudup')) { for (const c of village.group.children) if (c.position && c.position.y > 10) c.position.y += Number(QS.get('cloudup')); }
if (QS.get('clouds') !== 'off') { const cm = new THREE.MeshBasicMaterial({ color: 0xffffff }); let cn = 0; for (const c of village.group.children) if (c.position && c.position.y > 10) c.traverse(o => { if (o.isMesh) { o.material = cm; cn++; } }); fetch('/__diag?' + encodeURIComponent('CLOUDS meshes=' + cn)); }
if (QS.get('noclouds') === '1') { let n = 0; for (const c of village.group.children) if (c.position && c.position.y > 10) { c.visible = false; n++; } fetch('/__diag?' + encodeURIComponent('NOCLOUDS hidden=' + n)); }

// SIX VILLAGERS OFF ONE BODY. His sherbet wig is out of the six: its fit entry seats its crown at
// 1.24 and on this head it hangs over the eyes (diag: browY 1.420, 2207 front verts lifted, and the
// eyes still covered). It needs a fit of its own; straight, with a dark auburn, takes the sixth slot. - main's wardrobe pass: coat colour, cuff, belt side, hair. No new geometry,
// no change to the body: the builder's own colour and hair fields do all of it.
const WARDROBE = [
  // Twelve villagers off his own creator: six garment cuts, eight fabric patterns, four body
  // shapes, five head shapes and five hat styles, all of them his builder's own fields. The
  // colours stay in the film's palette - earth, indigo, olive, oxblood, cream - so a wider crowd
  // does not turn into a carnival.
  { top: 'coat',   pattern: 'plaid',    topColor: '#3f6d9e', topAccent: '#e8e2d4', bottomColor: '#3a3f4a', hair: 'katrina',  hairColor: '#2a1a0a', shoes: 'boots', shoeColor: '#1e1e22', skin: '#e0ac69', bodyShape: 'classic',  headShape: 'classicCyl', hat: 'none',   hatColor: '#2f3b4a', hatAccent: '#e8e2d4' },
  { top: 'jacket', pattern: 'stripes',  topColor: '#8a4b2a', topAccent: '#e6d3b3', bottomColor: '#4a4636', hair: 'straight', hairColor: '#4a2f18', shoes: 'shoes', shoeColor: '#3b2416', skin: '#c98d5c', bodyShape: 'stocky',   headShape: 'classicCyl',     hat: 'none',    hatColor: '#5b4632', hatAccent: '#e6d3b3' },
  { top: 'hoodie', pattern: 'dots',     topColor: '#2f6b4f', topAccent: '#dfe6d8', bottomColor: '#55595f', hair: 'katrina',  hairColor: '#1b1412', shoes: 'boots', shoeColor: '#241f1c', skin: '#f0c9a0', bodyShape: 'athletic', headShape: 'classicCyl',      hat: 'none',   hatColor: '#2f6b4f', hatAccent: '#dfe6d8' },
  { top: 'tunic',  pattern: 'buttons',  topColor: '#6b3a63', topAccent: '#efe3ef', bottomColor: '#2f3038', hair: 'princess', hairColor: '#3a2418', shoes: 'shoes', shoeColor: '#1a1a20', skin: '#b97a4e', bodyShape: 'slim',     headShape: 'classicCyl',       hat: 'none', hatColor: '#4a3550', hatAccent: '#efe3ef' },
  { top: 'vest',   pattern: 'checker',  topColor: '#b08b5a', topAccent: '#f4efe4', bottomColor: '#5b4632', hair: 'straight', hairColor: '#5a3a22', shoes: 'boots', shoeColor: '#4a3524', skin: '#e8b98c', bodyShape: 'classic',  headShape: 'classicCyl',       hat: 'none',   hatColor: '#b08b5a', hatAccent: '#f4efe4' },
  { top: 'jacket', pattern: 'plaid',    topColor: '#8f2f2f', topAccent: '#f0dcd0', bottomColor: '#2b3350', hair: 'straight', hairColor: '#1d1410', shoes: 'shoes', shoeColor: '#2a1c14', skin: '#d99a63', bodyShape: 'stocky',   headShape: 'classicCyl',       hat: 'none', hatColor: '#3a2a22', hatAccent: '#f0dcd0' },
  { top: 'coat',   pattern: 'camo',     topColor: '#5c6446', topAccent: '#3f4531', bottomColor: '#3c3a33', hair: 'straight', hairColor: '#241a12', shoes: 'boots', shoeColor: '#20211c', skin: '#c68642', bodyShape: 'athletic', headShape: 'classicCyl', hat: 'none', hatColor: '#3f4531', hatAccent: '#5c6446' },
  { top: 'tunic',  pattern: 'jersey',   topColor: '#7a5b3a', topAccent: '#e8ddc8', bottomColor: '#43413a', hair: 'straight', hairColor: '#3a2a18', shoes: 'shoes', shoeColor: '#332a20', skin: '#8d5524', bodyShape: 'slim',     headShape: 'classicCyl',      hat: 'none',   hatColor: '#7a5b3a', hatAccent: '#e8ddc8' },
  { top: 'vest',   pattern: 'stripes',  topColor: '#46566b', topAccent: '#cfd6dc', bottomColor: '#33383f', hair: 'straight', hairColor: '#191410', shoes: 'boots', shoeColor: '#1b1c20', skin: '#f1c27d', bodyShape: 'classic',  headShape: 'classicCyl',     hat: 'none',    hatColor: '#33383f', hatAccent: '#cfd6dc' },
  { top: 'hoodie', pattern: 'plain',    topColor: '#9a6b3f', topAccent: '#efe0cb', bottomColor: '#4b4438', hair: 'straight', hairColor: '#4a2f18', shoes: 'shoes', shoeColor: '#3b2416', skin: '#5c3a21', bodyShape: 'stocky',   headShape: 'classicCyl',       hat: 'none',   hatColor: '#9a6b3f', hatAccent: '#efe0cb' },
  { top: 'jacket', pattern: 'checker',  topColor: '#4f5f52', topAccent: '#e2e6dd', bottomColor: '#3a3f38', hair: 'straight', hairColor: '#2c1d11', shoes: 'boots', shoeColor: '#23251f', skin: '#e0ac69', bodyShape: 'athletic', headShape: 'classicCyl',       hat: 'none', hatColor: '#4f5f52', hatAccent: '#e2e6dd' },
  { top: 'coat',   pattern: 'dots',     topColor: '#8a7a5c', topAccent: '#f0ead9', bottomColor: '#4a4436', hair: 'straight', hairColor: '#3b2a1a', shoes: 'shoes', shoeColor: '#2f2a22', skin: '#b97a4e', bodyShape: 'slim',     headShape: 'classicCyl',       hat: 'none', hatColor: '#6f6248', hatAccent: '#f0ead9' }
];
const WARD = QS.get('wardrobe') ? WARDROBE[Number(QS.get('wardrobe')) % WARDROBE.length] : null;

// one villager, his builder, at the height the app gives a villager against a 4.5-unit house
const cfg = {
  name: 'villager', skin: '#e0ac69', top: 'coat', topColor: '#3f6d9e', topAccent: '#e8e2d4',
  pattern: 'plain', bottom: 'pants', bottomColor: '#3a3f4a', shoes: 'boots', shoeColor: '#1e1e22',
  hat: 'none', hair: (QS.get('hair') || 'katrina'), hairColor: '#2a1a0a', hairTip: '#2a1a0a',
  mouthShape: 'serious', browShape: 'none', noseShape: 'none',
  bodyShape: 'classic', torsoW: Number(QS.get('torsoW') || 0.85), limbT: 1.0, headShape: 'classicCyl', headS: Number(QS.get('headS') || 1.4),
  // the rig reads its own units off data.height; without it every position is NaN (found by measuring)
  x: 0, z: 0, rotY: 0, height: 1.55
};
if (WARD) Object.assign(cfg, WARD);
// his real wigs: the app embeds them in REAL_HAIR_ASSETS and fits each one by a table it calls
// mathematically verified. The port dropped initRealHairWigs, so the villagers were bald; this is
// that function's wiring, with his fit table and his anchoring (translate to the crown, uniform
// scale, no vertex warp).
const FIGURE = QS.get('figure') || 'block';
if (FIGURE === 'block') {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gl = new GLTFLoader();
  const WIG_FITS = {
    katrina:   { targetW: 1.02, crownY: 0.56, zOff: 0.06, xOff:  0.00 },
    dark_clip: { targetW: 1.00, crownY: 0.52, zOff: 0.06, xOff:  0.00 },
    twilight:  { targetW: 1.02, crownY: 0.58, zOff: 0.10, xOff:  0.00 },
    straight:  { targetW: 1.02, crownY: 0.58, zOff: 0.08, xOff:  0.00 },
    sherbet:   { targetW: 1.02, crownY: 1.24, zOff: 0.10, xOff: -0.06 },
    princess:  { targetW: 1.06, crownY: 0.70, zOff: 0.05, xOff:  0.00 }
  };
  let loadedWigs = 0;
  await Promise.all(Object.entries(WIG_FITS).map(async ([key, fit]) => {
    try {
      const g = await gl.loadAsync('/assets/hair_app/' + key + '.glb');
      let mesh = null;
      g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
      if (!mesh) return;
      const tex = await new THREE.TextureLoader().loadAsync('/assets/hair_app/' + key + '.png');
      tex.flipY = false;
      if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const geo = mesh.geometry.clone();
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const sx = Math.max(0.001, bb.max.x - bb.min.x);
      const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
      const sc = fit.targetW / sx;
      geo.translate(-cx, -bb.max.y, -cz);
      geo.scale(sc, sc, sc);
      geo.translate(fit.xOff || 0, fit.crownY, fit.zOff);
      geo.computeVertexNormals();
      BB.setRealHair(key, { geo, tex, scale: 1.0, yOff: 0.0, zOff: 0.0 });
      loadedWigs++;
    } catch (e) { console.warn('wig ' + key + ' failed', e.message); }
  }));
  fetch('/__diag?' + encodeURIComponent('WIGS loaded=' + loadedWigs + ' cache=' + BB.realHairKeys().join(',')));
}

// THE CATALOGUE HAIR: the builder's own wig is a textured slab and it reads as a cap. These are the
// CC0 GLB styles the cast wears, fitted to the same skulls.
await HR.loadHairLibrary('/assets/hair/');
fetch('/__diag?' + encodeURIComponent('HAIR styles=' + HR.hairStyleIds().length + ' ready=' + HR.hairReady()));

// short styles only: a long style's fringe is built for a round head and covers this box face
// only the styles whose GLB is actually in assets/hair: a missing file leaves the head bald
// The catalogue's long and hooded styles arrive far larger than this rig's box skull and hang over
// the face, which is the fault he called out on the 19th. Only the styles that survive the fit are
// listed; the hats wait for a fit of their own (the builder seats them for a different head).
const HAIR_ORDER = ['buzzed','short_punk','side_parting','upcomb','buns','ponytail','buzzed',
  'short_punk','side_parting','upcomb','buns','ponytail'];
function cfgHairColor(a) { return (a.userData && a.userData.hairColor) || 0x2a1a12; }
window.__HAIR = { ready: false, applied: 0, last: null };
function catalogHair(a, i) {
  window.__HAIR.ready = HR.hairReady();
  if (!HR.hairReady()) return null;
  const kids = [];
  a.head.traverse(o => { if (o.isMesh) kids.push(o); });
  const slab = kids.find(m => m.material && m.material.map);
  // the catalogue fits hair to head.userData, which the app sets and this rig does not: measure the
  // skull here or the hair is fitted to a 0.58 head that does not exist and lands inside the face
  // the skull is the box, not the dome: his builder caps the head with a SphereGeometry that is
  // WIDER than the skull, so a widest-mesh test picks the cap and then hides the head
  const skull = kids.filter(m => !(m.material && m.material.map) && m.geometry.type !== 'SphereGeometry')
    .sort((x, y) => (new THREE.Box3().setFromObject(y).max.x - new THREE.Box3().setFromObject(y).min.x)
                  - (new THREE.Box3().setFromObject(x).max.x - new THREE.Box3().setFromObject(x).min.x))[0];
  if (skull) {
    const sb = new THREE.Box3().setFromObject(skull);
    a.head.userData.headSize = sb.max.y - sb.min.y;
    a.head.userData.headWidth = sb.max.x - sb.min.x;
    a.head.userData.headDepth = sb.max.z - sb.min.z;
    a.head.userData.hairColor = new THREE.Color(cfgHairColor(a)).getHex();
  }
  // the cap is not always a textured mesh: his builder also makes hair with vertex colours and no
  // map. Anything in the head group that reaches above the skull's crown is hair, so it goes.
  if (skull) {
    const sk = new THREE.Box3().setFromObject(skull);
    for (const m of kids) {
      if (m === skull) continue;
      const mb = new THREE.Box3().setFromObject(m);
      if (mb.max.y > sk.max.y - (sk.max.y - sk.min.y) * 0.10) m.visible = false;
    }
  }
  const g = HR.applyHair(a.head, HAIR_ORDER[i % HAIR_ORDER.length], i * 7 + 3);
  if (g) {
    // fit it here rather than trusting the catalogue's own seat: this rig's head is a box with its
    // origin at the neck, and a hair shell fitted to a round head lands inside the crown
    a.group.updateMatrixWorld(true);
    const sbb = skull ? new THREE.Box3().setFromObject(skull) : null;
    if (sbb) {
      const gb0 = new THREE.Box3().setFromObject(g);
      const targetW = (sbb.max.x - sbb.min.x) * 1.12;
      const curW = Math.max(gb0.max.x - gb0.min.x, 1e-6);
      g.scale.multiplyScalar(targetW / curW);
      a.group.updateMatrixWorld(true);
      const gb = new THREE.Box3().setFromObject(g);
      const ps = g.parent.getWorldScale(new THREE.Vector3());
      const dx = (sbb.min.x + sbb.max.x) / 2 - (gb.min.x + gb.max.x) / 2;
      const dz = (sbb.min.z + sbb.max.z) / 2 - (gb.min.z + gb.max.z) / 2 - 0.015;
      const dy = (sbb.max.y - 0.16 * (sbb.max.y - sbb.min.y)) - gb.min.y;
      g.position.x += dx / (ps.x || 1);
      g.position.y += dy / (ps.y || 1);
      g.position.z += dz / (ps.z || 1);
      a.group.updateMatrixWorld(true);
    }
    window.__HAIR.applied++;
    const b = new THREE.Box3().setFromObject(g);
    window.__HAIR.last = { style: HAIR_ORDER[i % HAIR_ORDER.length], size: b.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)), slab: !!slab };
  }
  return g;
}

let actor;
if (FIGURE === 'cast') {
  // the ten catalog models he gave, at the same 2.0-unit height as the builder's villager
  const C = await import('/src_shared/cast.js');
  await C.loadCast('/assets/cast/');
  const key = QS.get('castkey') || 'ginger_woman';
  actor = C.makeActor(key, { scale: C.CAST_SCALE, asGiven: QS.get('asgiven') === '1' });
} else {
  actor = BB.makeBlockActor(cfg, { height: Number(QS.get('vheight') || 2.0) });
}
actor.group.position.set(Number(QS.get('vx') || 1.2), 0, Number(QS.get('vz') || 3.2));
actor.group.rotation.y = THREE.MathUtils.degToRad(Number(QS.get('vrot') || -140));
scene.add(actor.group);

if (FIGURE !== 'cast') dressActor(actor, cfg);
// THE CROWD - eight to twelve off the six wardrobes, standing where people stand in this village: the
// plaza between the fountain's basin (radius 2.3) and its edge (9.6), the path mouths, the fountain
// edge. No two face the same way; most read three-quarters to the camera.
const CROWD = [
  { w:  0, x: 4.4, z: 5.0, rot: -18 },
  { w:  1, x: 6.0, z: 7.2, rot:  24 },
  { w:  2, x: 2.8, z: 4.2, rot:  48 },
  { w:  3, x: 7.0, z: 4.0, rot:  72 },
  { w:  4, x: 1.2, z: 6.4, rot: -40 },
  { w:  5, x: 5.0, z: 2.8, rot: 105 },
  { w:  6, x: 8.2, z: 6.0, rot: 160 },
  { w:  7, x: 3.4, z: 7.6, rot:   6 },
  { w:  8, x: 0.9, z: 3.6, rot:  88 },
  { w:  9, x: 7.6, z: 2.4, rot: 132 },
  { w: 10, x: 2.2, z: 8.6, rot: -64 },
  { w: 11, x: 5.8, z: 8.2, rot: 178 }
];
// the crowd and the boy are kept, because a film moves them: the beats in films/the-rule/beats.js
// set their roots and their limbs frame by frame
const crowdActors = [];
let boyActor = null;
if (QS.get('crowd')) {
  const n = Math.min(Number(QS.get('crowd')) || 0, CROWD.length);
  actor.group.visible = false;
  for (let i = 0; i < n; i++) {
    const c = CROWD[i];
    const cw = Object.assign({}, cfg, WARDROBE[c.w], { x: 0, z: 0, rotY: 0 });
    const v = BB.makeBlockActor(cw, { height: Number(QS.get('vheight') || 2.0) });
    dressActor(v, cw);
    catalogHair(v, i + 1);
    v.group.position.set(c.x, 0, c.z);
    v.group.rotation.y = THREE.MathUtils.degToRad(c.rot);
    v.home = { x: c.x, z: c.z, rot: THREE.MathUtils.degToRad(c.rot) };
    v.group.userData.actor = true;
    scene.add(v.group);
    crowdActors.push(v);
  }
  if (QS.get('boy') !== 'off') {
    // the boy is smaller than the crowd and the only yellow in the square: a boy you cannot pick
    // out of a crowd carries no beat
    const bcw = Object.assign({}, cfg, { topColor: '#e8c53a', topAccent: '#f6f1e2', bottomColor: '#33405a',
      hair: 'straight', hairColor: '#241a12', shoes: 'shoes', shoeColor: '#1b1b20', skin: '#e0ac69', x: 0, z: 0, rotY: 0 });
    boyActor = BB.makeBlockActor(bcw, { height: Number(QS.get('boyheight') || 1.25) });
    dressActor(boyActor, bcw);
    catalogHair(boyActor, 4);
    boyActor.group.position.set(6.2, 0, -2.4);
    boyActor.group.userData.actor = true;
    scene.add(boyActor.group);
  }
  fetch('/__diag?' + encodeURIComponent('CROWD n=' + n + ' boy=' + (boyActor ? 1 : 0)));
}

// THE TOWN: real downloaded buildings and street props behind the square (src_shared/town.js).
// Measured before and after, so the cost of the row is a number and not a feeling.
if (QS.get('town') !== 'off') {
  const T = await import('/src_shared/town.js');
  const before = T.countScene(scene);
  const t0 = performance.now();
  const r = await T.loadTown(scene, { count: Number(QS.get('towncount') || 14), radius: Number(QS.get('townradius') || 26) });
  const after = T.countScene(scene);
  fetch('/__diag?' + encodeURIComponent('TOWN placed=' + r.placed + ' files=' + r.files + ' tris=' + r.tris +
    ' sceneTris ' + before + '->' + after + ' (+' + (after - before) + ') loadMs=' + Math.round(performance.now() - t0)));
}

if (FIGURE !== 'cast' && QS.get('shoulderK')) {
  const k = Number(QS.get('shoulderK'));
  for (const sh of [actor.armL, actor.armR]) if (sh) sh.position.x *= k;
  actor.group.updateMatrixWorld(true);
}

// MEASUREMENTS for the crowd: the wig shell against the skull, and the builder's own proportions.
if (FIGURE !== 'cast') {
  actor.group.updateMatrixWorld(true);
  const hd = actor.head;   // the head group the rig parents hair to
  const bbox = o => new THREE.Box3().setFromObject(o);
  const headKids = [];
  hd.traverse(o => { if (o.isMesh) headKids.push(o); });
  // the skull is the mesh built by makeHeadGeo: the one whose material is the skin
  let skull = null, wig = null;
  for (const m of headKids) {
    const n = (m.name || '').toLowerCase();
    if (n.includes('hair') && !wig) wig = m;
  }
  // fall back: the wig is the child group of the head that is not the skull
  const skullMesh = headKids.find(m => !(m.name || '').toLowerCase().includes('hair'));
  const hb = skullMesh ? bbox(skullMesh) : null;
  const wb = wig ? bbox(wig) : null;
  const sz = o => o ? [o.max.x - o.min.x, o.max.y - o.min.y, o.max.z - o.min.z].map(v => +v.toFixed(3)) : null;
  const parts = headKids.map(m => {
    const b = bbox(m);
    return { map: !!(m.material && m.material.map), w: +(b.max.x - b.min.x).toFixed(3), h: +(b.max.y - b.min.y).toFixed(3),
             d: +(b.max.z - b.min.z).toFixed(3), top: +b.max.y.toFixed(3), bot: +b.min.y.toFixed(3) };
  }).sort((a, b) => b.w - a.w).slice(0, 6);
  fetch('/__diag?' + encodeURIComponent('HEADPARTS ' + JSON.stringify(parts)));
  const row = {
    headCount: headKids.length,
    skull: sz(hb), skullTop: hb ? +hb.max.y.toFixed(3) : null,
    wigMeshFound: !!wig, wig: sz(wb), wigBottom: wb ? +wb.min.y.toFixed(3) : null,
    hairGroup: hd.children.map(c => c.type + ':' + (c.name || '-')).slice(0, 8).join('/')
  };
  fetch('/__diag?' + encodeURIComponent('WIGGAP ' + JSON.stringify(row)));
  // proportions: arm length, torso height, head height, all in the actor's own units
  const full = bbox(actor.group);
  const hip = actor.legL ? actor.legL.getWorldPosition(new THREE.Vector3()).y : null;
  const armBox = actor.armL ? bbox(actor.armL) : null;
  const spanBox = new THREE.Box3();
  for (const sh of [actor.armL, actor.armR]) if (sh) spanBox.union(bbox(sh));
  const span = spanBox.isEmpty() ? null : (spanBox.max.x - spanBox.min.x);
  const headW = hb ? (hb.max.x - hb.min.x) : null;
  fetch('/__diag?' + encodeURIComponent('SHOULDER span=' + (span ? span.toFixed(3) : '-') + ' headW=' + (headW ? headW.toFixed(3) : '-') + ' spanVsHead=' + (span && headW ? (span / headW).toFixed(2) : '-')));
  fetch('/__diag?' + encodeURIComponent('PROP ' + JSON.stringify({
    height: +(full.max.y - full.min.y).toFixed(3),
    hipY: hip !== null ? +hip.toFixed(3) : null,
    hipRatio: hip !== null ? +(hip / (full.max.y - full.min.y)).toFixed(3) : null,
    armLen: armBox ? +(armBox.max.y - armBox.min.y).toFixed(3) : null,
    armVsHip: (armBox && hip !== null) ? +((armBox.min.y - full.min.y) / hip).toFixed(3) : null,
    headH: hb ? +(hb.max.y - hb.min.y).toFixed(3) : null,
    headVsBody: hb ? +((hb.max.y - hb.min.y) / (full.max.y - full.min.y)).toFixed(3) : null
  })));
}
// THE PALE WEDGE AT THE SCREEN-LEFT SHOULDER, named: it is the torso mesh's top corner (the shirt,
// white with the fine grid map, an ExtrudeGeometry 0.44 wide whose top is at 1.46) rising 0.04 above
// the coat sleeve tops at 1.42 and poking out at the shoulder. Trim the torso to the sleeve line.
if (QS.get('noactor') === '1') actor.group.visible = false;
if (QS.get('hidecol')) { const cols = QS.get('hidecol').split(','); let n = 0; actor.group.traverse(o => { if (o.isMesh && o.material && o.material.color && cols.includes(o.material.color.getHexString())) { o.visible = false; n++; } }); fetch('/__diag?' + encodeURIComponent('HIDECOL ' + cols.join('+') + ' n=' + n)); }
if (QS.get('hideidx')) { const idx = QS.get('hideidx').split(',').map(Number); let i = -1, n = 0; actor.group.traverse(o => { if (!o.isMesh) return; i++; if (idx.includes(i)) { o.visible = false; n++; } }); fetch('/__diag?' + encodeURIComponent('HIDEIDX ' + idx.join(',') + ' n=' + n)); }
if (QS.get('hidebody') === '1') { let n = 0; actor.group.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === 'ffffff' && !o.material.map && o.geometry.type === 'CylinderGeometry') { o.visible = false; n++; } }); fetch('/__diag?' + encodeURIComponent('HIDEBODY n=' + n)); }
if (QS.get('hidetorso') === '1') { actor.group.traverse(o => { if (o.isMesh && o.material && o.material.map && o.geometry.type === 'ExtrudeGeometry') o.visible = false; }); }
if (QS.get('dumpactor') === '1') { const rows = []; actor.group.traverse(o => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); rows.push((o.name || '-') + ' col=' + (o.material && o.material.color ? o.material.color.getHexString() : '-') + ' map=' + !!(o.material && o.material.map) + ' box=[' + [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(v => v.toFixed(2)).join(',') + '] geo=' + o.geometry.type); } }); fetch('/__diag?' + encodeURIComponent('ACTOR\n' + rows.join('\n'))); }
{ // measure the actor rather than trust the height asked for
  actor.group.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(actor.group);
  const sz = b.getSize(new THREE.Vector3());
  fetch('/__diag?' + encodeURIComponent('ACTOR size=' + [sz.x, sz.y, sz.z].map(v => +v.toFixed(2)).join(',') +
    ' pos=' + actor.group.position.toArray().map(v => +v.toFixed(2)).join(',')));
}

// a walk, not a stand: the reference is a village with people in it, and a figure standing in a
// plaza is a mannequin. The rig's shoulders and hips are the pivots the app animates.
const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 300);


// ONE DRESSING PASS, FOR ONE VILLAGER OR TWELVE. The wig warp, the shirt tuck and the arm pose are the
// three things the builder's own villager needs on this rig; they are written once so the crowd wears
// exactly what the single villager wears.
function dressActor(a, cfg) {
// WARP THE WIG UNTIL IT MEETS THE HEAD - measured, not eyeballed. His fit table is built for the
// app's head (r = 0.315, so 0.63 wide); this rig's skull measures 0.339 wide, so the wig arrives
// 0.548 wide with its crown 0.134 above the skull top: it floats and stands off, which is exactly
// what he complained about on the 19th. Scale it to 1.02 x the skull and seat the crown on it.
if (true) {
  a.group.updateMatrixWorld(true);
  const headKids0 = [];
  a.head.traverse(o => { if (o.isMesh) headKids0.push(o); });
  const bb0 = o => new THREE.Box3().setFromObject(o);
  const skull0 = headKids0.filter(m => !(m.material && m.material.map)).sort((a, b) => (bb0(b).max.x - bb0(b).min.x) - (bb0(a).max.x - bb0(a).min.x))[0];
  const wig0 = headKids0.find(m => m.material && m.material.map);
  if (skull0 && wig0) {
    const sb = bb0(skull0), wb = bb0(wig0);
    const skullW = sb.max.x - sb.min.x, wigW = wb.max.x - wb.min.x;
    const skullD = sb.max.z - sb.min.z;
    const halfDiag = Math.hypot(skullW / 2, skullD / 2);          // the box's corner radius
    const f = (2 * halfDiag * Number(QS.get('wigOuter') || 1.02)) / wigW;
    wig0.scale.y *= Number(QS.get('wigY') || 1.10);
    // non-uniform: x and z to the skull, y left alone so the fall of the hair survives the warp
    wig0.scale.x *= f; wig0.scale.z *= f;
    a.group.updateMatrixWorld(true);
    const wb2 = bb0(wig0);
    const dy = (sb.max.y + skullW * (0.012 + Number(QS.get('wigLift') || 0))) - wb2.max.y;
    const pw = wig0.parent.getWorldScale(new THREE.Vector3());
    wig0.position.y += dy / (pw.y || 1);
    if (QS.get('wigZ')) wig0.position.z += Number(QS.get('wigZ'));
    // HIS FRINGE, SHORTENED, not the wig squashed. The fringe is the only thing covering the eyes,
    // so lift the lower edge of the front strands to the brow line and leave the crown at full height.
    if (QS.get('fringe') !== 'off') {
      const eyes = headKids0.filter(m => { const b = bb0(m); const w = b.max.x - b.min.x; const h = b.max.y - b.min.y; return w > skullW * 0.08 && w < skullW * 0.3 && h > 0.04 && h < 0.22; });
      const browY = eyes.length ? Math.max(...eyes.map(m => bb0(m).max.y)) + skullW * 0.04 : sb.max.y - (sb.max.y - sb.min.y) * 0.3;
      const headCz = (sb.min.z + sb.max.z) / 2;
      const geo = wig0.geometry.clone();
      const pos = geo.attributes.position;
      const inv = new THREE.Matrix4().copy(wig0.matrixWorld).invert();
      const v = new THREE.Vector3();
      let moved = 0, low0 = Infinity;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(wig0.matrixWorld);
        if (v.z > headCz + 0.04 && v.y < browY) { if (v.y < low0) low0 = v.y; v.y = browY; v.applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); moved++; }
      }
      if (moved) { geo.computeVertexNormals(); wig0.geometry = geo; a.group.updateMatrixWorld(true); }
      // HIS LONG WIGS, SHORTENED AND SET CLEAR AT THE DEPTH. dark_clip and twilight hang to y 0.59,
      // past the coat's back line, and the fall crosses the shirt's back plane, so a long-haired
      // villager shows a pale grid speckle down the back of the hair - that is the shirt's map
      // z-fighting through it, not the hair. Two moves, both at the wig: end the fall above the coat,
      // and set every fall vertex at least 6 mm outside the shirt's back plane so the two never meet.
      {
        const gp = a.group.position;
        const shirts = [];
        a.group.traverse(o => { if (o.isMesh && o.material && o.material.map && o.geometry.type === 'ExtrudeGeometry') shirts.push(o); });
        if (shirts.length) {
          const shb = bb0(shirts[0]);
          const backRel = shb.min.z - gp.z;                 // the shirt's back plane, actor's own frame
          const hemRel = shb.min.y - gp.y + 0.29;           // the coat's back line: shirt hem plus the belt
          const g2 = wig0.geometry;
          const p2 = g2.attributes.position;
          const inv2 = new THREE.Matrix4().copy(wig0.matrixWorld).invert();
          const v2 = new THREE.Vector3();
          let cut = 0, push = 0, low2 = Infinity;
          for (let i = 0; i < p2.count; i++) {
            v2.fromBufferAttribute(p2, i).applyMatrix4(wig0.matrixWorld);
            const ry = v2.y - gp.y, rz = v2.z - gp.z;
            if (rz > headCz - gp.z + 0.02) continue;        // front strands belong to the fringe
            let ch = false;
            if (ry < hemRel) { if (ry < low2) low2 = ry; v2.y = hemRel + gp.y; cut++; ch = true; }
            if (rz > backRel - 0.006) { v2.z = backRel - 0.006 + gp.z; push++; ch = true; }
            if (ch) { v2.applyMatrix4(inv2); p2.setXYZ(i, v2.x, v2.y, v2.z); }
          }
          if (cut || push) { g2.computeVertexNormals(); wig0.geometry = g2; a.group.updateMatrixWorld(true); }
          const wb4 = bb0(wig0);
          fetch('/__diag?' + encodeURIComponent('FALL cut=' + cut + ' pushed=' + push + ' lowestBefore=' + (low2 === Infinity ? '-' : low2.toFixed(3)) +
            ' hemRel=' + hemRel.toFixed(3) + ' backRel=' + backRel.toFixed(3) +
            ' wigBottom ' + (wb4.min.y - gp.y).toFixed(3) + ' wigBackRel ' + (wb4.min.z - gp.z).toFixed(3)));
        }
      }
      fetch('/__diag?' + encodeURIComponent('FRINGE eyes=' + eyes.length + ' browY=' + browY.toFixed(3) + ' vertsMoved=' + moved + ' lowestBefore=' + (low0 === Infinity ? '-' : low0.toFixed(3))));
    }
    // HIS liner cap (blockbody's crownCap: the hair-coloured dome under the wig, "never visible in
    // strand gaps") is built to the app's skull radius 0.312, so on this bigger box head its rim
    // falls inside the skull's edges and a ring of skin shows from behind. Widen it with the wig.
    const cap0 = headKids0.filter(m => !(m.material && m.material.map)).map(m => ({ m, b: bb0(m) }))
      .filter(o => o.b.max.y > sb.max.y - skullW * 0.05 && (o.b.max.y - o.b.min.y) < (sb.max.y - sb.min.y) * 0.6)
      .sort((a, b) => (b.b.max.x - b.b.min.x) - (a.b.max.x - a.b.min.x))[0];
    if (cap0) {
      const capW0 = cap0.b.max.x - cap0.b.min.x;
      const cf = (2 * halfDiag * 1.06) / capW0;
      cap0.m.scale.x *= cf; cap0.m.scale.z *= cf;
      a.group.updateMatrixWorld(true);
      const cb = bb0(cap0.m);
      fetch('/__diag?' + encodeURIComponent('CROWNCAP w ' + (cap0.b.max.x - cap0.b.min.x).toFixed(3) + '->' + (cb.max.x - cb.min.x).toFixed(3) + ' skullW=' + skullW.toFixed(3)));
    }
    a.group.updateMatrixWorld(true);
    const wb3 = bb0(wig0);
    fetch('/__diag?' + encodeURIComponent('WIGWARP skullW=' + skullW.toFixed(3) + ' wigW ' + wigW.toFixed(3) + '->' + (wb3.max.x - wb3.min.x).toFixed(3) +
      ' halfDiag=' + halfDiag.toFixed(3) + ' factor=' + f.toFixed(3) + ' crownGap ' + (wb.max.y - sb.max.y).toFixed(3) + '->' + (wb3.max.y - sb.max.y).toFixed(3)));
  }
}

if (QS.get('torsoTrim') !== 'off') {
  // the shirt sits proud of the coat because it is deeper in z than the sleeve and further forward,
  // so at the shoulder the pale chest covers the blue sleeve. Pull the shirt inside the coat.
  a.group.traverse(o => {
    if (!(o.isMesh && o.material && o.material.map && o.geometry.type === 'ExtrudeGeometry')) return;
    const b0 = new THREE.Box3().setFromObject(o);
    o.scale.x *= Number(QS.get('torsoX') || 0.93);
    o.scale.z *= Number(QS.get('torsoZ') || 0.88);
    o.position.z += Number(QS.get('torsoBack') || 0.015);
    a.group.updateMatrixWorld(true);
    const b1 = new THREE.Box3().setFromObject(o);
    fetch('/__diag?' + encodeURIComponent('TORSOTRIM w ' + (b0.max.x - b0.min.x).toFixed(3) + '->' + (b1.max.x - b1.min.x).toFixed(3) + ' z ' + (b0.max.z - b0.min.z).toFixed(3) + '->' + (b1.max.z - b1.min.z).toFixed(3) + ' front ' + b0.max.z.toFixed(3) + '->' + b1.max.z.toFixed(3)));
  });
  a.group.updateMatrixWorld(true);
}
// ARMS DOWN (main, 19:43). The builder already hangs each sleeve under a shoulder pivot, so the walk
// was this line's 0.55 rad forward swing, and from a 3/4 camera that swing projects as a plank across
// the chest with the hands out in front of the hips. A few degrees forward, a few out, hands beside
// the hips. The sleeve is still his own plank; nothing about the geometry changed.
if (QS.get('pose') !== 'stand') {
  const s = Number(QS.get('armswing') || 0.06);
  const z = Number(QS.get('armsplay') || 0.07);
  a.armL.rotation.x = s; a.armR.rotation.x = -s;
  a.armL.rotation.z = -z; a.armR.rotation.z = z;
  const l = 0.55;
  a.legL.rotation.x = -l * 0.85; a.legR.rotation.x = l * 0.85;
  a.group.updateMatrixWorld(true);
  const hb = o => { const b = new THREE.Box3().setFromObject(o); return b; };
  const handOf = el => { let h = null; el.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === (cfg.skin || 'e0ac69').replace('#', '')) h = h || o; }); return h; };
  const hl = handOf(a.elbowL || a.armL), hr = handOf(a.elbowR || a.armR);
  const hipW = a.legL ? Math.abs(hb(a.legL).min.x - hb(a.legR).max.x) : null;
  fetch('/__diag?' + encodeURIComponent('ARMS swing=' + s + ' splay=' + z +
    ' handL=' + (hl ? hb(hl).getCenter(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)).join(',') : '-') +
    ' handR=' + (hr ? hb(hr).getCenter(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)).join(',') : '-') +
    ' hips=' + (hipW === null ? '-' : hipW.toFixed(2))));
}

}

window.READY = true;
window.SCENE = { skyReady: true, renderer, scene, THREE, cam };
window.ACTORS = { crowd: crowdActors, boy: boyActor, villager: actor };   // the single static villager is a character too, and it was the one standing in the lens

window.SHOTNOW = (o = {}) => {
  cam.fov = o.fov ?? 38;
  cam.position.set(o.camX ?? 7.5, o.camY ?? 1.9, o.camZ ?? 8.0);
  cam.lookAt(o.lookX ?? -1.0, o.lookY ?? 1.6, o.lookZ ?? -6.0);
  cam.updateProjectionMatrix();
  const _t0 = performance.now();
  renderer.render(scene, cam);
  if (QS.get('rendertime') === '1') fetch('/__diag?' + encodeURIComponent('RENDERTIME ms=' + (performance.now() - _t0).toFixed(1)));
  if (QS.get('probe') === '1') {
    const rc = new THREE.Raycaster();
    const pts = (QS.get('probepts') || '300,20;300,40;500,15;150,200;900,20').split(';').map(t => t.split(',').map(Number));
    const out = [];
    for (const [px, py] of pts) {
      rc.setFromCamera(new THREE.Vector2((px / W) * 2 - 1, 1 - (py / H) * 2), cam);
      const vis = h => { let o = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; };
      const hits = rc.intersectObjects(scene.children, true).filter(vis).slice(0, 2);
      out.push(px + ',' + py + ' -> ' + (hits.length ? hits.map(h => {
        const chain = []; let o = h.object; while (o && chain.length < 4) { chain.push((o.type[0]) + ':' + (o.name || '-') + (o.position ? '@' + o.position.toArray().map(v => +v.toFixed(1)).join(',') : '')); o = o.parent; }
        return 'd=' + h.distance.toFixed(1) + ' ' + chain.join('<') + ' col=' + (h.object.material && h.object.material.color ? h.object.material.color.getHexString() : '-') + ' geo=' + (h.object.geometry ? h.object.geometry.type : '-');
      }).join(' | ') : 'nothing'));
    }
    fetch('/__diag?' + encodeURIComponent('PROBE cam=' + [cam.position.x, cam.position.y, cam.position.z].map(v => +v.toFixed(2)).join(',') + '\n' + out.join('\n')));
  }
  return canvas.toDataURL('image/png');
};
