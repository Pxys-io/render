// cast.js - the approved ten-character cast, loaded once and handed back in the shape
// the beats already pose: group, head, armL, armR, legL, legR.
// Files: assets/cast/*.glb. Front is +Z with no rotation. Feet sit at y=-1.973 units, so the
// adapter lifts each character by that amount and the group's origin becomes the ground.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const CAST_FILES = {
  ginger_woman:      'cast01_ginger_woman.glb',
  black_haired_woman:'cast02_black_haired_woman.glb',
  dark_cap_man:      'cast03_dark_cap_man.glb',
  flat_cap_man:      'cast04_flat_cap_man.glb',
  child_yellow:      'cast05_child_in_yellow.glb',
  blonde_green:      'cast06_blonde_in_green.glb',
  grey_haired:       'cast07_grey_haired.glb',
  pale_jacket:       'cast08_dark_haired_pale_jacket.glb',
  ethan:             'cast09_ethan_boy.glb',
  lily:              'cast10_lily_girl.glb',
};
export const METRES_PER_UNIT = 0.6086;   // cast01 is 2.826 units = the 1.72 m adult
// The sets have no metres in them, only proportions that already worked around a 2.0-unit
// adult. So the cast is put back where the old cast stood: one uniform factor, no per-character
// tuning, and the measured framings hold without being touched.
export const CAST_SCALE = 2.0 / 2.826;   // 0.7077 -> cast01 lands at exactly 2.0 units

const loader = new GLTFLoader();
const cache = new Map();

export async function loadCast(base = 'assets/cast/'){
  await Promise.all(Object.entries(CAST_FILES).map(async ([k,f])=>{
    try { cache.set(k, await loader.loadAsync(base + f)); }
    catch(e){ console.warn('cast: could not load', k, e.message); }
  }));
  return cache.size;
}

// One actor, shaped like the ones the beats already know.
// group is the ground origin; the model is lifted so its feet sit on it.
export function makeActor(key, opts = {}){
  const gltf = cache.get(key);
  if(!gltf) return null;
  const model = gltf.scene.clone(true);
  model.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(model);
  const heightUnits = bb.max.y - bb.min.y;
  const s = opts.scale ?? CAST_SCALE;              // one uniform factor; never derived per character
  model.scale.setScalar(s);
  model.position.y = -bb.min.y * s;                // feet on the group origin
  model.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });

  // Retain distinct cast colours, but replace the painted face and fragmented hair with geometry.
  let headMesh = null;
  const hairMeshes = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    const n = (o.name || '').toLowerCase();
    if (!headMesh && n === 'head') headMesh = o;
    if (n.includes('hair')) hairMeshes.push(o);
  });
  if (headMesh) {
    // Fit in model space, including the inverse translation from the foot lift. Dividing
    // world coordinates by scale alone put the added geometry an entire head above the actor.
    model.updateMatrixWorld(true);
    headMesh.geometry.computeBoundingBox();
    const headToModel = model.matrixWorld.clone().invert().multiply(headMesh.matrixWorld);
    const hb = headMesh.geometry.boundingBox.clone().applyMatrix4(headToModel);
    const hc = hb.getCenter(new THREE.Vector3());
    const hs = hb.getSize(new THREE.Vector3());
    let colour = new THREE.Color(0x3a2a20);
    if (hairMeshes.length && hairMeshes[0].material && hairMeshes[0].material.color) colour = hairMeshes[0].material.color.clone().multiplyScalar(0.62);
    for (const h of hairMeshes) h.visible = false;
    const capMat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.80, metalness: 0.02 });
    // Five fitted masses: crowned top, raked fringe, two temples, and nape.
    const slab = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, name = 'HairSlab') => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, Math.min(w,h,d)*0.24), capMat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
      m.castShadow = true; m.receiveShadow = true; m.name = name; model.add(m); return m;
    };
    const capped = ['ethan','dark_cap_man','flat_cap_man'].includes(key);
    const cap = capped ? null : slab(hs.x * 1.015, hs.y * 0.34, hs.z * 1.025, hc.x, hb.max.y - hs.y * 0.17, hc.z - hs.z * 0.04, 0.04, 0, 0, 'HairCrown');
    const fringeA = capped ? null : slab(hs.x * 0.83, hs.y * 0.23, hs.z * 0.36, hc.x - hs.x * 0.12, hb.max.y - hs.y * 0.30, hc.z + hs.z * 0.36, -0.24, 0.10, 0.18, 'HairFringeA');
    const templeL = capped ? null : slab(hs.x * 0.095, hs.y * 0.36, hs.z * 0.26, hc.x - hs.x * 0.46, hc.y + hs.y * 0.02, hc.z + hs.z * 0.12, 0, 0, 0.06, 'HairTempleL');
    const templeR = capped ? null : slab(hs.x * 0.095, hs.y * 0.36, hs.z * 0.26, hc.x + hs.x * 0.46, hc.y + hs.y * 0.02, hc.z + hs.z * 0.12, 0, 0, -0.06, 'HairTempleR');
    const nape = capped ? null : slab(hs.x * 0.90, hs.y * 0.34, hs.z * 0.22, hc.x, hc.y - hs.y * 0.10, hc.z - hs.z * 0.44, 0.10, 0, 0, 'HairNape');

    // face geometry: a face is a shape, not a decal. Everything is sized from the head's own box.
    const skin = new THREE.MeshStandardMaterial({ color: key === 'ginger_woman' ? 0xa77c6b : 0xefcfb4, roughness: 0.76 });
    headMesh.material = skin;
    const dark = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.55 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.28 });
    const front = hb.max.z;
    const parts = [];
    const add = (geo, mat, x, y, z, rz = 0, rx = 0, name = 'FacePart', rz2 = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.set(rx, rz2, rz);
      m.castShadow = true; m.name = name; model.add(m); parts.push(m); return m;
    };
    // brow: narrower than the head and inset, so it never runs proud of the silhouette
    add(new RoundedBoxGeometry(hs.x * 0.59, hs.y * 0.083, hs.z * 0.10, 1, hs.y*0.025), skin, hc.x, hc.y + hs.y * 0.19, front - hs.z * 0.01, 0, 0, 'Brow');
    // bridge: joins the brow to the nose so they read as one form
    add(new THREE.BoxGeometry(hs.x * 0.14, hs.y * 0.16, hs.z * 0.16), skin, hc.x, hc.y + hs.y * 0.09, front + hs.z * 0.03, 0, 0, 'NoseBridge');
    // nose: more depth, and it sits proud of the face plane
    add(new RoundedBoxGeometry(hs.x * 0.14, hs.y * 0.16, hs.z * 0.16, 1, hs.y*0.034), skin, hc.x, hc.y - hs.y * 0.03, front + hs.z * 0.055, 0, 0, 'Nose');
    add(new RoundedBoxGeometry(hs.x * 0.23, hs.y * 0.075, hs.z * 0.06, 1, hs.y * 0.022), new THREE.MeshStandardMaterial({color:skin.color.clone().multiplyScalar(0.50),roughness:0.64}), hc.x, hc.y - hs.y * 0.23, front - hs.z * 0.026, 0, 0, 'Mouth');
    for (const sx of [-1, 1]) {
      // socket: a shallow dark disc, not a hole; the eye sits proud of it and catches the key
      const ex = hc.x + sx * hs.x * 0.20, ey = hc.y + hs.y * 0.09;
      // socket: a recess behind the eye, so the white sits in a shadow rather than on the cheek
      const sock = add(new THREE.SphereGeometry(hs.x * 0.072, 14, 10), dark, ex, ey, front - hs.z * 0.022, 0, 0, 'EyeSocket');
      sock.scale.set(1.04, 1.06, 0.30);
      const eyeWhite = add(new THREE.SphereGeometry(hs.x * 0.056, 14, 10), white, ex, ey, front + hs.z * 0.012, 0, 0, 'Eye');
      eyeWhite.scale.z = 0.62;
      // both pupils take the same offset in head space: the pair has one gaze
      const gazeX = hs.x * 0.014, gazeY = -hs.y * 0.004;
      add(new THREE.SphereGeometry(hs.x * 0.027, 10, 8), dark, ex + gazeX, ey + gazeY, front + hs.z * 0.038, 0, 0, 'Pupil');
      // upper lid: cuts the top of the white and overhangs it, which is what stops the eye reading as a bead
      const lid = add(new RoundedBoxGeometry(hs.x * 0.135, hs.y * 0.042, hs.z * 0.05, 2, hs.y * 0.012), skin, ex, ey + hs.y * 0.036, front + hs.z * 0.020, 0, 0, 'EyeLid');
      lid.rotation.z = sx * 0.10;
      const hl = new THREE.Mesh(new THREE.SphereGeometry(hs.x * 0.0135, 8, 6), white);
      hl.position.set(ex + gazeX + hs.x * 0.020, ey + gazeY + hs.y * 0.020, front + hs.z * 0.050);
      hl.name = 'EyeHighlight'; model.add(hl); parts.push(hl);
    }

    // the head was too large for the body - a bobblehead. Bring head and everything fitted to it
    // down by the same factor about the head's own centre, so proportions inside the face hold.
    const k = 0.84;
    // Shrink about the centre of the lower rim so the head keeps its seat on the torso.
    const seat = new THREE.Vector3(hc.x, hb.min.y, hc.z);
    const seatInParent = headMesh.parent.worldToLocal(model.localToWorld(seat.clone()));
    headMesh.position.sub(seatInParent).multiplyScalar(k).add(seatInParent);
    headMesh.scale.multiplyScalar(k);
    const movingHead = model.getObjectByName('Head') || headMesh;
    // The cap exports are separate sibling meshes. Seat them against the smaller crown and
    // attach them to the head pivot, or the brim hangs above a head that turns underneath it.
    if (capped) {
      const toModel = model.matrixWorld.clone().invert();
      const hats = [];
      model.traverse(o => {
        if (!o.isMesh || !o.visible || o === headMesh || !o.geometry) return;
        o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox.clone().applyMatrix4(toModel.clone().multiply(o.matrixWorld));
        if (b.min.y > hb.max.y - hs.y*0.25 && b.max.y < hb.max.y + hs.y*1.1) hats.push(o);
      });
      for (const hat of hats) {
        model.attach(hat);
        hat.position.sub(seat).multiplyScalar(k).add(seat);
        hat.scale.multiplyScalar(k);
        hat.updateMatrix();
        // seat the brim on the skull: measure the cap's own box and drop it until its underside
        // sits just below the top of the head, instead of trusting the export's offset
        const hbHat = hat.geometry.boundingBox.clone().applyMatrix4(hat.matrix);
        hat.position.y += (hb.max.y - hs.y * 0.06) - hbHat.min.y;
        movingHead.attach(hat);
      }
    }
    for (const part of [cap, fringeA, templeL, templeR, nape, ...parts].filter(Boolean)) {
      part.position.sub(seat).multiplyScalar(k).add(seat);
      part.scale.multiplyScalar(k);
      movingHead.attach(part); // preserve fit, then follow the same pivot when the actor turns
    }

  }

  // hands: an arm that ends in a cut plane reads as a white box, so each forearm gets a block
  for (const side of ['L', 'R']) {
    const armGroup = model.getObjectByName('Shoulder_' + side);
    if (!armGroup) continue;
    const limb = [];
    armGroup.traverse(o => { if (o.isMesh) limb.push(o); });
    if (!limb.length) continue;
    const lb = new THREE.Box3();
    for (const m of limb) lb.union(new THREE.Box3().setFromObject(m));
    lb.applyMatrix4(model.matrixWorld.clone().invert());
    const lc = lb.getCenter(new THREE.Vector3());
    const ls = lb.getSize(new THREE.Vector3());
    const handMat = new THREE.MeshStandardMaterial({ color: 0xc89a78, roughness: 0.75 });
    const hand = new THREE.Mesh(new RoundedBoxGeometry(ls.x * 0.81, ls.y * 0.18, ls.z * 0.85, 1, ls.y * 0.025), handMat);
    hand.position.set(lc.x, lb.min.y + ls.y * 0.10, lc.z);
    hand.castShadow = true; hand.receiveShadow = true; hand.name = 'HandMesh' + side;
    model.add(hand);
    armGroup.attach(hand);
  }

  // Arms, rebuilt as geometry. The exported arm is one pale cuboid per segment: no shoulder,
  // no taper, a wrist as wide as the forearm. Build the limb instead - a shoulder wider than the
  // upper arm, a taper to a narrower forearm, a wrist, a hand with a thumb - and hide the export.
  const torsoMesh = model.getObjectByName('UpperTorso');
  const sleeveMat = (() => {
    const m = torsoMesh && torsoMesh.material;
    if (!m) return new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.86 });
    const c = m.clone();
    c.roughness = 0.88; c.metalness = 0.0;
    return c;
  })();
  const skinMat = (headMesh && headMesh.material) ? headMesh.material : new THREE.MeshStandardMaterial({ color: 0xefcfb4, roughness: 0.76 });
  const limb = (rTop, rBot, h, mat, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1), mat);
  const fitArm = (g, side) => {
    if (!g) return null;
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3();
    g.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld.clone().premultiply(new THREE.Matrix4().copy(g.matrixWorld).invert()))); } });
    const sz = bb.getSize(new THREE.Vector3());
    const W = Math.max(sz.x, sz.z), D = Math.min(sz.x, sz.z);
    const L = sz.y;
    if (!(L > 0.1)) return g;
    const joints = [];
    g.traverse(o => { if (o.isMesh) joints.push(o); });
    for (const m of joints) m.visible = false;
    const r0 = W * 0.30;                       // shoulder half-width
    const upper = L * 0.44, fore = L * 0.36, handH = L * 0.15;
    const flat = Math.min(0.92, Math.max(0.62, D / W));   // shallower than it is wide
    const top = bb.max.y;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r0 * 0.88, 14, 10), sleeveMat);
    cap.scale.set(1.0, 0.86, flat); cap.position.y = top - r0 * 1.05; g.add(cap);
    const up = limb(r0 * 0.98, r0 * 0.74, upper, sleeveMat);
    up.position.y = top - r0 * 0.95 - upper * 0.5; up.scale.z = flat; g.add(up);
    const cuff = limb(r0 * 0.78, r0 * 0.76, L * 0.045, sleeveMat);
    cuff.position.y = top - r0 * 0.95 - upper - L * 0.02; cuff.scale.z = flat; g.add(cuff);
    const elb = new THREE.Mesh(new THREE.SphereGeometry(r0 * 0.74, 12, 9), skinMat);
    elb.scale.set(1, 0.9, flat); elb.position.y = cuff.position.y - L * 0.03; g.add(elb);
    const fo = limb(r0 * 0.70, r0 * 0.52, fore, skinMat);
    fo.position.y = elb.position.y - fore * 0.5; fo.scale.z = flat * 0.94; g.add(fo);
    const wrist = limb(r0 * 0.50, r0 * 0.46, L * 0.05, skinMat);
    wrist.position.y = fo.position.y - fore * 0.5 - L * 0.02; wrist.scale.z = flat * 0.9; g.add(wrist);
    const hand = new THREE.Mesh(new RoundedBoxGeometry(r0 * 1.22, handH, r0 * 1.30 * flat * 1.6, 2, handH * 0.34), skinMat);
    hand.position.y = wrist.position.y - handH * 0.55; hand.name = 'HandMesh' + side; g.add(hand);
    const thumb = new THREE.Mesh(new RoundedBoxGeometry(r0 * 0.42, handH * 0.62, r0 * 0.44, 2, handH * 0.16), skinMat);
    thumb.position.set(-r0 * 0.62, hand.position.y + handH * 0.12, r0 * 0.30 * flat); thumb.rotation.z = 0.35; g.add(thumb);
    g.userData.limbJoints = { cap, up, cuff, elb, fo, wrist, hand, thumb, L };
    return g;
  };

  const group = new THREE.Group();
  group.add(model);
  group.rotation.y = opts.yaw ?? 0;                // front is +Z, so no correction is applied
  const find = n => model.getObjectByName(n) || null;
  // The exported pivots are not at the joint. Rebuild each one at the joint - the inner-top
  // corner of the limb's own bounding box - and let three's attach() do the transform
  // bookkeeping, which preserves the limb's world position exactly.
  const repivot = (nodeName, kind) => {
    const node = find(nodeName);
    if(!node) return null;
    model.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(node);       // world space
    const c = bb.getCenter(new THREE.Vector3());
    const innerX = (Math.abs(bb.min.x - model.getWorldPosition(new THREE.Vector3()).x)
                  < Math.abs(bb.max.x - model.getWorldPosition(new THREE.Vector3()).x)) ? bb.min.x : bb.max.x;
    const jointWorld = new THREE.Vector3(kind === 'arm' ? innerX : c.x, bb.max.y, c.z);
    const g = new THREE.Group();
    model.add(g);                                          // g lives in model space
    g.updateMatrixWorld(true);
    g.position.copy(model.worldToLocal(jointWorld.clone()));
    g.updateMatrixWorld(true);
    g.attach(node);                                        // preserves node's world transform
    return g;
  };
  const actor = {
    group, model,
    head: find('Head') || find('head') || null,
    armL: fitArm(repivot('Shoulder_L','arm'), 'L'), armR: fitArm(repivot('Shoulder_R','arm'), 'R'),
    legL: repivot('Hip_L','leg'),     legR: repivot('Hip_R','leg'),
    userData: { cast: key, heightUnits, heightMetres: heightUnits * s * METRES_PER_UNIT, bakedFace: true },
  };
  // the beats write armL.rotation.x etc; if a pivot is missing the pose silently does nothing,
  // so say so once rather than shipping a character with frozen arms
  for(const part of ['armL','armR','legL','legR']){
    if(!actor[part]) console.warn('cast: no pivot for', part, 'on', key);
  }
  return actor;
}

// A stable pose helper with the same signature the beats use.
export function poseActor(actor, x, z, ry, y = 0){
  if(!actor) return;
  actor.group.position.set(x, y, z);
  actor.group.rotation.y = ry;
}
