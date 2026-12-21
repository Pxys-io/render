// village_scene.js - his village, in his daylight, with one of his villagers.
// The village and the character are both BlockVillage Studio's, ported: buildVillage() from
// src_shared/village.js and the character builder that src_shared/blockbody.js was ported from.
// The lighting is the app's own, at the app's values (villageDaylight). Nothing invented here
// except the camera, which is a three-quarter view with a reason: the reference asks for a
// camera that moves, and a straight-on eye-level medium is the shot he has complained about.
import * as THREE from 'three';
import { buildVillage, villageDaylight } from '/src_shared/village.js';
import * as BB from '/src_shared/blockbody.js';

const QS = new URLSearchParams(location.search);
const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const light = villageDaylight(scene, renderer);

const village = buildVillage();
village.group.scale.setScalar(Number(QS.get('vscale') || 1));
scene.add(village.group);

// one villager, his builder, at the height the app gives a villager against a 4.5-unit house
const cfg = {
  name: 'villager', skin: '#e0ac69', top: 'coat', topColor: '#3f6d9e', topAccent: '#e8e2d4',
  pattern: 'plain', bottom: 'pants', bottomColor: '#3a3f4a', shoes: 'boots', shoeColor: '#1e1e22',
  hat: 'none', hair: (QS.get('hair') || 'katrina'), hairColor: '#2a1a0a', hairTip: '#2a1a0a',
  mouthShape: 'serious', browShape: 'none', noseShape: 'none',
  bodyShape: 'default', torsoW: 1.0, limbT: 1.0, headShape: 'classicCyl', headS: 1.0,
  // the rig reads its own units off data.height; without it every position is NaN (found by measuring)
  x: 0, z: 0, rotY: 0, height: 1.55
};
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

let actor;
if (FIGURE === 'cast') {
  // the ten catalog models he gave, at the same 2.0-unit height as the builder's villager
  const C = await import('/src_shared/cast.js');
  await C.loadCast('/assets/cast/');
  const key = QS.get('castkey') || 'ginger_woman';
  actor = C.makeActor(key, { scale: C.CAST_SCALE, asGiven: QS.get('asgiven') === '1' });
  // the catalog rig rests in a T-pose; the builder's villager walks. Bring the arms down so the two
  // frames are compared as figures, not as one posed and one not.
  if (actor.armL) actor.armL.rotation.x = 1.35;
  if (actor.armR) actor.armR.rotation.x = 1.35;
} else {
  actor = BB.makeBlockActor(cfg, { height: Number(QS.get('vheight') || 2.0) });
}
actor.group.position.set(Number(QS.get('vx') || 1.2), 0, Number(QS.get('vz') || 3.2));
actor.group.rotation.y = THREE.MathUtils.degToRad(Number(QS.get('vrot') || -140));
scene.add(actor.group);

{ // measure the actor rather than trust the height asked for
  actor.group.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(actor.group);
  const sz = b.getSize(new THREE.Vector3());
  fetch('/__diag?' + encodeURIComponent('ACTOR size=' + [sz.x, sz.y, sz.z].map(v => +v.toFixed(2)).join(',') +
    ' pos=' + actor.group.position.toArray().map(v => +v.toFixed(2)).join(',')));
}

// a walk, not a stand: the reference is a village with people in it, and a figure standing in a
// plaza is a mannequin. The rig's shoulders and hips are the pivots the app animates.
if (QS.get('pose') !== 'stand') {
  const s = 0.55;
  actor.armL.rotation.x = s; actor.armR.rotation.x = -s;
  actor.legL.rotation.x = -s * 0.85; actor.legR.rotation.x = s * 0.85;
}

const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 300);

window.READY = true;
window.SCENE = { skyReady: true };

window.SHOTNOW = (o = {}) => {
  cam.fov = o.fov ?? 38;
  cam.position.set(o.camX ?? 7.5, o.camY ?? 1.9, o.camZ ?? 8.0);
  cam.lookAt(o.lookX ?? -1.0, o.lookY ?? 1.6, o.lookZ ?? -6.0);
  cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  return canvas.toDataURL('image/png');
};
