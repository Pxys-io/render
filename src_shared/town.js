// THE TOWN - real models, our layout. The buildings and the street props are downloaded assets
// (Kenney city-commercial and the furniture and mini-market kits, CC0, listed in CREDITS.md); what
// this file decides is where they stand, how tall they are and which way they face. Nothing here
// builds a building out of boxes: that is the line - code does layout, light, camera and animation.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BUILDING_FILES = ['a','b','c','d','e','f','g','h','i','j','k'].map(k => `/assets/town/city-commercial/building-${k}.glb`);
const PROP_FILES = ['bench','chair','shelf-boxes','display-fruit','display-bread','shopping-basket','cash-register'].map(n => `/assets/town/props/${n}.glb`);

const tris = (o) => {
  let n = 0;
  o.traverse(m => { if (m.isMesh && m.geometry) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  return Math.round(n);
};
const box = (o) => new THREE.Box3().setFromObject(o);

async function loadAll(loader, files) {
  const out = [];
  for (const f of files) {
    try { out.push({ file: f, gltf: await loader.loadAsync(f) }); }
    catch (e) { console.warn('town: could not load', f, e.message); }
  }
  return out;
}

// The row behind the square: an arc at RADIUS, each building turned to face the middle, scaled to a
// height between 5 and 9 units so the skyline is not one height, and never the same model twice in a
// row. The camera looks in from +x/+z, so the arc covers the far side and both flanks.
export async function loadTown(scene, opts = {}) {
  const loader = new GLTFLoader();
  const [buildings, props] = await Promise.all([loadAll(loader, BUILDING_FILES), loadAll(loader, PROP_FILES)]);
  const group = new THREE.Group();
  group.name = 'town';
  const R = opts.radius ?? 21;
  const from = THREE.MathUtils.degToRad(opts.from ?? 55);
  const to = THREE.MathUtils.degToRad(opts.to ?? 305);
  const n = opts.count ?? 14;   // repeats are allowed: a town has more than eleven buildings
  let placed = 0, last = -1;
  for (let i = 0; i < n; i++) {
    const jitter = ((i * 37) % 7 - 3) * 0.9;                   // -2.7..+2.7 units of depth, so the row is not a wall
    const a = from + (to - from) * (i + 0.5) / n;
    let pick = i % buildings.length;
    if (pick === last) pick = (pick + 3) % buildings.length;   // no two of the same model side by side
    last = pick;
    const src = buildings[pick].gltf.scene;
    const b = src.clone(true);
    b.updateMatrixWorld(true);
    const bb = box(b);
    const h = bb.max.y - bb.min.y;
    const target = 5 + ((i * 5) % 8);                          // 5..12, varied but deterministic
    const s = h > 0.001 ? target / h : 1;
    b.scale.setScalar(s);
    b.updateMatrixWorld(true);
    const bb2 = box(b);
    b.position.set(
      Math.sin(a) * (R + jitter) - (bb2.min.x + bb2.max.x) / 2,
      -(bb2.min.y),
      Math.cos(a) * (R + jitter) - (bb2.min.z + bb2.max.z) / 2
    );
    b.rotation.y = a + Math.PI;                                 // face the square
    group.add(b);
    placed++;
  }

  // The four corners of the plaza, where his demo scene left flower cubes: a bench, a market table,
  // a stack of crates and a chair, with the basket and the till beside the table.
  const prop = (name) => props.find(p => p.file.endsWith('/' + name + '.glb'))?.gltf.scene;
  const put = (obj, x, z, ry, s = 1) => {
    if (!obj) return null;
    const o = obj.clone(true);
    o.scale.setScalar(s);
    o.updateMatrixWorld(true);
    const bb = box(o);
    o.position.set(x - (bb.min.x + bb.max.x) / 2, -bb.min.y, z - (bb.min.z + bb.max.z) / 2);
    o.rotation.y = ry;
    group.add(o);
    return o;
  };
  put(prop('bench'), -4.8, 7.2, THREE.MathUtils.degToRad(18), 1.6);
  put(prop('display-fruit'), 4.8, 7.2, THREE.MathUtils.degToRad(-24), 1.7);
  put(prop('shelf-boxes'), 4.8, -7.2, THREE.MathUtils.degToRad(140), 1.5);
  put(prop('chair'), -4.8, -7.2, THREE.MathUtils.degToRad(-120), 1.6);
  put(prop('shopping-basket'), 3.4, 6.4, THREE.MathUtils.degToRad(40), 1.6);
  put(prop('cash-register'), 5.6, 6.6, THREE.MathUtils.degToRad(-10), 1.6);

  scene.add(group);
  const total = tris(group);
  return { group, placed, tris: total, files: buildings.length + props.length };
}

export function countScene(scene) {
  let n = 0;
  scene.traverse(o => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}
