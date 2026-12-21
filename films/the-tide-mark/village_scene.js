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
  // The catalog asset has no skeleton: measured, zero SkinnedMeshes and the Shoulder_L/R nodes carry
  // no meshes at all. The arm meshes are siblings inside a group named AuxScene, so the arm is
  // lowered the only way rigid meshes allow - the arm's own meshes are re-parented onto a pivot at
  // the shoulder's position, one arm at a time, and the pivot is rotated. The lowering axis is
  // measured: sweep each local axis and sign, keep the one that puts the arm's lowest point lowest.
  {
    const report = [];
    actor.group.updateMatrixWorld(true);
    const centre = new THREE.Box3().setFromObject(actor.group).getCenter(new THREE.Vector3());
    const centreX = centre.x, centreY = centre.y;
    const tmp = new THREE.Vector3();
    for (const nm of ['Shoulder_L', 'Shoulder_R']) {
      const sh = actor.group.getObjectByName(nm);
      if (!sh) { report.push(nm + ':missing'); continue; }
      const P = sh.getWorldPosition(new THREE.Vector3());
      const sideSign = Math.sign(P.x - centreX) || 1;
      const mine = [];
      actor.group.traverse(o => {
        if (!o.isMesh) return;
        o.getWorldPosition(tmp);
        // arm meshes sit OUTBOARD of the shoulder joint and in the upper half of the figure; the
        // torso and legs are inboard of it, which is what the first filter (21 meshes) caught
        if (tmp.distanceTo(P) > 0.85) return;
        if (Math.sign(tmp.x - centreX) !== sideSign) return;
        if (Math.abs(tmp.x - centreX) < Math.abs(P.x - centreX) * 0.92) return;
        if (tmp.y < centreY) return;
        mine.push(o);
      });
      if (!mine.length) { report.push(nm + ':no-meshes'); continue; }
      const pivot = new THREE.Group();
      actor.group.add(pivot);
      pivot.position.copy(actor.group.worldToLocal(P.clone()));
      pivot.updateMatrixWorld(true);
      pivot.matrixAutoUpdate = true;
      for (const m of mine) {
        pivot.attach(m);
        m.matrixAutoUpdate = true;      // the glb may ship baked matrices; force a rebuild
        m.matrixWorldAutoUpdate = true; // and its world matrix is not being rebuilt from the parent
        m.updateMatrix();
        m.updateMatrixWorld(true);
      }
      pivot.updateMatrixWorld(true);
      fetch('/__diag?' + encodeURIComponent('PIVOT ' + nm + ' kids=' + pivot.children.length + ' parentFixed=' + (pivot.parent && !pivot.parent.matrixAutoUpdate)));
      const measure = () => { actor.group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(pivot).min.y; };
      { // instrument: what does one arm mesh do when the pivot turns?
        const m0 = mine[0];
        const chain = []; let q = m0; while (q && chain.length < 6) { chain.push((q.type || '?') + ':' + (q.name || '-')); q = q.parent; }
        const w0 = m0.getWorldPosition(new THREE.Vector3());
        pivot.rotation.z = 1.35; actor.group.updateMatrixWorld(true);
        const w1 = m0.getWorldPosition(new THREE.Vector3());
        pivot.rotation.z = 0; actor.group.updateMatrixWorld(true);
        report.push('probe ' + chain.join('<') + ' world ' + w0.toArray().map(v => +v.toFixed(2)).join(',') + ' -> ' + w1.toArray().map(v => +v.toFixed(2)).join(','));
      }
      const y0 = measure();
      let best = null;
      for (const ax of ['x', 'y', 'z']) for (const sgn of [1, -1]) {
        const save = pivot.rotation[ax];
        pivot.rotation[ax] = sgn * 1.35;
        const y = measure();
        pivot.rotation[ax] = save;
        if (!best || y < best.y) best = { ax, sgn, y };
      }
      if (best) {
        pivot.rotation[best.ax] = best.sgn * 1.35;
        report.push(nm + ' meshes=' + mine.length + ' axis=' + best.ax + ' sign=' + best.sgn + ' y ' + y0.toFixed(3) + '->' + best.y.toFixed(3));
      }
    }
    fetch('/__diag?' + encodeURIComponent('ARMS ' + report.join(' | ')));
  }
} else {
  actor = BB.makeBlockActor(cfg, { height: Number(QS.get('vheight') || 2.0) });
}
actor.group.position.set(Number(QS.get('vx') || 1.2), 0, Number(QS.get('vz') || 3.2));
actor.group.rotation.y = THREE.MathUtils.degToRad(Number(QS.get('vrot') || -140));
scene.add(actor.group);

// WARP THE WIG UNTIL IT MEETS THE HEAD - measured, not eyeballed. His fit table is built for the
// app's head (r = 0.315, so 0.63 wide); this rig's skull measures 0.339 wide, so the wig arrives
// 0.548 wide with its crown 0.134 above the skull top: it floats and stands off, which is exactly
// what he complained about on the 19th. Scale it to 1.02 x the skull and seat the crown on it.
if (FIGURE !== 'cast') {
  actor.group.updateMatrixWorld(true);
  const headKids0 = [];
  actor.head.traverse(o => { if (o.isMesh) headKids0.push(o); });
  const bb0 = o => new THREE.Box3().setFromObject(o);
  const skull0 = headKids0.filter(m => !(m.material && m.material.map)).sort((a, b) => (bb0(b).max.x - bb0(b).min.x) - (bb0(a).max.x - bb0(a).min.x))[0];
  const wig0 = headKids0.find(m => m.material && m.material.map);
  if (skull0 && wig0) {
    const sb = bb0(skull0), wb = bb0(wig0);
    const skullW = sb.max.x - sb.min.x, wigW = wb.max.x - wb.min.x;
    const f = (skullW * 1.02) / wigW;
    // non-uniform: x and z to the skull, y left alone so the fall of the hair survives the warp
    wig0.scale.x *= f; wig0.scale.z *= f;
    actor.group.updateMatrixWorld(true);
    const wb2 = bb0(wig0);
    const dy = (sb.max.y + skullW * 0.04) - wb2.max.y;
    wig0.position.y += dy / (actor.group.scale.y || 1);
    actor.group.updateMatrixWorld(true);
    const wb3 = bb0(wig0);
    fetch('/__diag?' + encodeURIComponent('WIGWARP skullW=' + skullW.toFixed(3) + ' wigW ' + wigW.toFixed(3) + '->' + (wb3.max.x - wb3.min.x).toFixed(3) +
      ' factor=' + f.toFixed(3) + ' crownGap ' + (wb.max.y - sb.max.y).toFixed(3) + '->' + (wb3.max.y - sb.max.y).toFixed(3)));
  }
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
