// cast.js - the approved ten-character cast, loaded once and handed back in the shape
// the beats already pose: group, head, armL, armR, legL, legR.
// Files: assets/cast/*.glb. Front is +Z with no rotation. Feet sit at y=-1.973 units, so the
// adapter lifts each character by that amount and the group's origin becomes the ground.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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

  // The exported hair is a shell of overlapping shards that reads as a shredded mass at any
  // distance and in every shot. Replace it with a solid cap fitted to the head: one surface, the
  // hair's own colour, and a rim that catches the key light. The original meshes are hidden rather
  // than removed so nothing else that looks them up by name breaks.
  let headMesh = null;
  const hairMeshes = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    const n = (o.name || '').toLowerCase();
    if (!headMesh && n === 'head') headMesh = o;
    if (n.includes('hair')) hairMeshes.push(o);
  });
  if (headMesh) {
    const hb = new THREE.Box3().setFromObject(headMesh);
    const hc = hb.getCenter(new THREE.Vector3());
    const hs = hb.getSize(new THREE.Vector3());
    let colour = new THREE.Color(0x3a2a20);
    if (hairMeshes.length && hairMeshes[0].material && hairMeshes[0].material.color) colour = hairMeshes[0].material.color.clone().multiplyScalar(0.62);
    for (const h of hairMeshes) h.visible = false;
    const capMat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.62, metalness: 0.03 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(Math.max(hs.x, hs.z) * 0.60, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), capMat);
    cap.scale.set(1.00, 0.80, 0.98);
    cap.position.set(hc.x, hb.max.y - hs.y * 0.20, hc.z - hs.z * 0.06);
    cap.rotation.x = -0.10;
    cap.castShadow = true; cap.receiveShadow = true;
    cap.name = 'HairCap';
    model.add(cap);
    // a hairline is not a straight edge: one shaped plane across the brow, lower on one side
    // hairline: two planes at different angles, the lower one coming down past the brow on one side
    const fringeA = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 0.66, hs.y * 0.15, hs.z * 0.26), capMat);
    fringeA.position.set(hc.x - hs.x * 0.16, hb.max.y - hs.y * 0.22, hc.z + hs.z * 0.16);
    fringeA.rotation.set(-0.22, 0.10, 0.20); fringeA.castShadow = true; fringeA.name = 'HairFringeA';
    const fringeB = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 0.40, hs.y * 0.26, hs.z * 0.22), capMat);
    fringeB.position.set(hc.x + hs.x * 0.22, hb.max.y - hs.y * 0.34, hc.z + hs.z * 0.12);
    fringeB.rotation.set(-0.10, -0.16, -0.26); fringeB.castShadow = true; fringeB.name = 'HairFringeB';
    model.add(fringeA); model.add(fringeB);

    // face geometry: a face is a shape, not a decal. Everything is sized from the head's own box.
    const skin = new THREE.MeshStandardMaterial({ color: colour.clone().lerp(new THREE.Color(0xd8a882), 0.86), roughness: 0.72 });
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
    add(new THREE.BoxGeometry(hs.x * 0.62, hs.y * 0.075, hs.z * 0.10), skin, hc.x, hc.y + hs.y * 0.19, front - hs.z * 0.01, 0, 0, 'Brow');
    // bridge: joins the brow to the nose so they read as one form
    add(new THREE.BoxGeometry(hs.x * 0.14, hs.y * 0.16, hs.z * 0.16), skin, hc.x, hc.y + hs.y * 0.09, front + hs.z * 0.03, 0, 0, 'NoseBridge');
    // nose: more depth, and it sits proud of the face plane
    add(new THREE.BoxGeometry(hs.x * 0.15, hs.y * 0.20, hs.z * 0.30), skin, hc.x, hc.y - hs.y * 0.03, front + hs.z * 0.13, 0, 0, 'Nose');
    add(new THREE.BoxGeometry(hs.x * 0.30, hs.y * 0.05, hs.z * 0.10), dark, hc.x, hc.y - hs.y * 0.21, front + hs.z * 0.03, 0, 0, 'Mouth');
    for (const sx of [-1, 1]) {
      // socket: a shallow dark disc, not a hole; the eye sits proud of it and catches the key
      const sock = add(new THREE.SphereGeometry(hs.x * 0.115, 14, 10), dark, hc.x + sx * hs.x * 0.20, hc.y + hs.y * 0.09, front + hs.z * 0.005, 0, 0, 'EyeSocket');
      sock.scale.z = 0.38;
      add(new THREE.SphereGeometry(hs.x * 0.062, 12, 10), white, hc.x + sx * hs.x * 0.20, hc.y + hs.y * 0.09, front + hs.z * 0.055, 0, 0, 'Eye');
      add(new THREE.SphereGeometry(hs.x * 0.026, 10, 8), dark, hc.x + sx * hs.x * 0.20, hc.y + hs.y * 0.09, front + hs.z * 0.105, 0, 0, 'Pupil');
    }

    // the head was too large for the body - a bobblehead. Bring head and everything fitted to it
    // down by the same factor about the head's own centre, so proportions inside the face hold.
    const k = 0.84;
    const shrink = (obj) => {
      obj.position.set(hc.x + (obj.position.x - hc.x) * k, hc.y + (obj.position.y - hc.y) * k, hc.z + (obj.position.z - hc.z) * k);
      obj.scale.multiplyScalar(k);
    };
    headMesh.scale.multiplyScalar(k); shrink(headMesh);
    shrink(cap); shrink(fringeA); shrink(fringeB);
    for (const p2 of parts) shrink(p2);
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
    const lc = lb.getCenter(new THREE.Vector3());
    const ls = lb.getSize(new THREE.Vector3());
    const handMat = new THREE.MeshStandardMaterial({ color: 0xc89a78, roughness: 0.75 });
    const hand = new THREE.Mesh(new THREE.BoxGeometry(ls.x * 0.95, ls.y * 0.26, ls.z * 0.95), handMat);
    hand.position.set(lc.x, lb.min.y + ls.y * 0.10, lc.z);
    hand.castShadow = true; hand.receiveShadow = true; hand.name = 'HandMesh' + side;
    model.add(hand);
  }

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
    armL: repivot('Shoulder_L','arm'), armR: repivot('Shoulder_R','arm'),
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
