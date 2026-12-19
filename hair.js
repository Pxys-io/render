// hair.js - real low-poly hair meshes for the character builder.
// Meshes are vendored in assets/hair/; licence and source per file are in assets/hair/CREDITS.md.
// A style id always produces the same mesh, and the same (style id, seed) pair always
// produces the same fit jitter, so a film frame can be re-rendered byte-for-byte.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// fit  = mesh width as a multiple of head width (brims run wider than the skull)
// yTop = gap between the top of the head and the top of the mesh, in head heights
// zOff = forward/back shift in head widths, rotY = turn so the style faces +z
export const HAIR_STYLES = {
  buzzed:         { file:'quaternius_buzzed.glb',        label:'Buzzed crop',           licence:'CC0 1.0', fit:1.36, yTop:-0.01, zOff:0.02, rotY:0 },
  buzzed_female:  { file:'quaternius_buzzed_female.glb', label:'Buzzed, long nape',     licence:'CC0 1.0', fit:1.36, yTop:-0.01, zOff:0.05, rotY:0 },
  buns:           { file:'quaternius_buns.glb',          label:'Space buns, sides',           licence:'CC0 1.0', fit:1.38, yTop:-0.01, zOff:0.05, rotY:0 },
  long:           { file:'quaternius_long.glb',          label:'Long, over shoulders',  licence:'CC0 1.0', fit:1.32, yTop:-0.01, zOff:0.05, rotY:0 },
  simple_parted:  { file:'quaternius_simple_parted.glb', label:'Simple side part',      licence:'CC0 1.0', fit:1.36, yTop:-0.01, zOff:0.05, rotY:0 },
  ranger_hood:    { file:'quaternius_ranger_hood.glb',    label:'Ranger hood',           licence:'CC0 1.0', fit:1.95, yTop:0.02, zOff:-0.02, rotY:0 },
  ponytail:       { file:'micket_ponytail.glb',          label:'Ponytail',              licence:'CC0 1.0', fit:1.3, yTop:-0.01, zOff:0.05, rotY:0 },
  short_punk:     { file:'micket_short_punk.glb',        label:'Short punk',            licence:'CC0 1.0', fit:1.34, yTop:-0.01, zOff:0.05, rotY:0 },
  upcomb:         { file:'micket_upcomb.glb',            label:'Upcomb',                licence:'CC0 1.0', fit:1.36, yTop:-0.01, zOff:0.05, rotY:0 },
  side_parting:   { file:'micket_side_parting.glb',      label:'Side parting',          licence:'CC0 1.0', fit:1.36, yTop:-0.01, zOff:0.05, rotY:0 },
  long_flat:      { file:'micket_long_flat.glb',         label:'Long flat',             licence:'CC0 1.0', fit:1.32, yTop:-0.01, zOff:0.05, rotY:0 },
  dread_ponytail: { file:'tiko_dread_ponytail.glb',      label:'Dread buns, sides',        licence:'CC0 1.0', fit:1.55, yTop:-0.01, zOff:0.05, rotY:0 },
  beard:          { file:'quaternius_beard.glb',         label:'Beard',                 licence:'CC0 1.0', fit:0.86, anchor:[0,-0.20,0.10] },
};

export const BROWS = {
  regular: { file:'quaternius_eyebrows_regular.glb', label:'Eyebrows, regular', licence:'CC0 1.0' },
  female:  { file:'quaternius_eyebrows_female.glb',  label:'Eyebrows, fine',    licence:'CC0 1.0' },
};

// hair tones, picked by seed when a character has no explicit colour
export const HAIR_TINTS = [0x140f0c, 0x241812, 0x3a2418, 0x4d3120, 0x6b4a2c, 0x8f8478];

const loader = new GLTFLoader();
const meshes = new Map();
let loaded = false;

export function hairStyleIds(){ return Object.keys(HAIR_STYLES); }
export function hairReady(){ return loaded; }

export async function loadHairLibrary(base = 'assets/hair/'){
  const jobs = [];
  for (const [id, s] of Object.entries(HAIR_STYLES)) jobs.push(loader.loadAsync(base + s.file).then(g => meshes.set(id, g.scene)).catch(e => console.warn('hair: could not load', id, e)));
  for (const [id, s] of Object.entries(BROWS)) jobs.push(loader.loadAsync(base + s.file).then(g => meshes.set('brow_' + id, g.scene)).catch(e => console.warn('hair: could not load brows', id, e)));
  await Promise.all(jobs);
  loaded = true;
  return meshes.size;
}

function rnd(seed){
  let x = Math.sin((seed + 1) * 127.1) * 43758.5453;
  return () => (x = Math.sin(x * 127.1 + 31.7) * 43758.5453, x - Math.floor(x));
}

export function hairTint(seed = 0){ const r = rnd(seed * 13 + 5); return HAIR_TINTS[Math.floor(r() * HAIR_TINTS.length)]; }

function hairMaterial(color){
  return new THREE.MeshStandardMaterial({ color, roughness: 0.56, metalness: 0.0, side: THREE.DoubleSide, flatShading: false });
}

// Fits one vendored mesh to the head box and parents it to `head`.
// head.userData.headSize is the box edge of the head in world units (0.58 by default).
export function applyHair(head, styleId, seed = 0){
  const style = HAIR_STYLES[styleId];
  const src = meshes.get(styleId);
  const headS = head.userData.headSize ?? 0.58;
  const headW = head.userData.headWidth ?? headS;
  const headD = head.userData.headDepth ?? headS;
  if (head.userData.hairGroup){ head.remove(head.userData.hairGroup); head.userData.hairGroup = null; }
  if (!style || !src) return null;

  const g = new THREE.Group();
  const inner = src.clone(true);
  inner.rotation.y = style.rotY;
  const mat = hairMaterial(head.userData.hairColor ?? hairTint(seed));
  inner.traverse(o => { if (o.isMesh){ if (!style.keepMaterial) o.material = mat; o.castShadow = true; o.receiveShadow = false; } });
  g.add(inner);

  // measure, then scale so the largest footprint of the mesh is `fit` head widths,
  // which is what lets a shell built for a round head clear our box skull
  inner.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const s = (headW * style.fit) / Math.max(size.x, 1e-6);
  inner.scale.setScalar(s);
  inner.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(inner);
  const c = box.getCenter(new THREE.Vector3());

  const r = rnd(seed);
  const jx = (r() - 0.5) * 0.02 * headS, jz = (r() - 0.5) * 0.02 * headS, jy = (r() - 0.5) * 0.01 * headS;
  // top of the mesh sits at the top of the head, front of the mesh at the face plane
  // hair styles keep their hairline at the face plane; hats centre on the skull
  const zPos = (style.zAlign === 'center')
    ? (style.zOff ?? 0) * headS - c.z
    : (headD * 0.5 + (style.zOff ?? 0) * headS) - box.max.z;
  g.position.set(-c.x + jx,
                 headS * 0.5 + style.yTop * headS - box.max.y + jy,
                 zPos + jz);
  head.add(g);
  head.userData.hairGroup = g;
  head.userData.hairStyle = styleId;
  return g;
}

// Mesh eyebrows, fitted to the face. Returns the group so a caller can hide its own.
export function applyBrows(head, kind = 'regular', seed = 0){
  const src = meshes.get('brow_' + kind);
  const headS = head.userData.headSize ?? 0.58;
  if (head.userData.browGroup){ head.remove(head.userData.browGroup); head.userData.browGroup = null; }
  if (!src) return null;
  const g = new THREE.Group();
  const inner = src.clone(true);
  const mat = new THREE.MeshStandardMaterial({ color: head.userData.hairColor ?? 0x241416, roughness: 0.8, side: THREE.DoubleSide });
  inner.traverse(o => { if (o.isMesh){ o.material = mat; o.castShadow = false; } });
  g.add(inner);
  inner.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const s = (headS * 0.50) / Math.max(size.x, 1e-6);
  inner.scale.setScalar(s);
  inner.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(inner);
  const c = box.getCenter(new THREE.Vector3());
  g.position.set(-c.x, headS * 0.125 - c.y, headS * 0.5 - box.min.z + headS * 0.006);
  head.add(g);
  head.userData.browGroup = g;
  return g;
}

// Face pieces (beard) sit at a fixed spot on the head rather than on its crown.
export function applyFacePiece(head, styleId, seed = 0){
  const style = HAIR_STYLES[styleId];
  const src = meshes.get(styleId);
  const headS = head.userData.headSize ?? 0.58;
  const headW = head.userData.headWidth ?? headS;
  const headD = head.userData.headDepth ?? headS;
  if (!src || !style || !style.anchor) return null;
  const g = new THREE.Group();
  const inner = src.clone(true);
  const mat = hairMaterial(head.userData.hairColor ?? hairTint(seed));
  inner.traverse(o => { if (o.isMesh){ o.material = mat; o.castShadow = false; } });
  g.add(inner);
  inner.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const s = (headS * style.fit) / Math.max(size.x, 1e-6);
  inner.scale.setScalar(s);
  inner.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(inner);
  const c = box.getCenter(new THREE.Vector3());
  const a = style.anchor;
  g.position.set(-c.x + a[0] * headS, a[1] * headS - c.y, a[2] * headS - c.z);
  head.add(g);
  return g;
}
