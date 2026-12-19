// characters.js - assembled low-poly people from the "Low Poly Character Customization" pack (edu, CC BY 4.0).
// One body, every hair, beard, garment and shoe a separate mesh built for that body, so a seed picks a
// complete person and always gives the same person back.
// Licences, authors and sources: assets/characters/CREDITS.md
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BASE = 'assets/characters/';
export const FILES = {
  body: 'Character.glb',
  hair: 'MainHair.glb',
  hair2: 'SecondaryHair.glb',
  beard: 'Beards.glb',
  headwear: 'HeadAccessories.glb',
  extra: 'OtherAccessories.glb',
  tops: ['ClothesUp_T-Shirt.glb','ClothesUp_T-Shirt_Large.glb','ClothesUp_TankTop.glb','ClothesUp_SweaterShort.glb','ClothesUp_SweaterLong.glb','ClothesUp_OverallShort.glb','ClothesUp_OverallLong.glb','ClothesUp_DressRegularShort.glb','ClothesUp_DressRegularMedium.glb','ClothesUp_DressRegularLong.glb','ClothesUp_DressFancy.glb','ClothesUp_BigJacket.glb'],
  bottoms: ['ClothesBottom_RegularPantsLong.glb','ClothesBottom_RegularPantsMedium.glb','ClothesBottom_RegularPantsShorts.glb','ClothesBottom_SkinnyPantsLong.glb','ClothesBottom_SkinnyPantsMedium.glb','ClothesBottom_SkinnyPantsShort.glb','ClothesBottom_PantsBarLong.glb','ClothesBottom_PantsBarMedium.glb','ClothesBottom_PantsBarShort.glb','ClothesBottom_Bell-BottomPants.glb','ClothesBottom_LargeShorts.glb','ClothesBottom_SkirtShort.glb','ClothesBottom_SkirtMedium.glb','ClothesBottom_SkirtLong.glb'],
  shoes: ['Shoes_Regular.glb','Shoes_Casual.glb','Shoes_Sport.glb','Shoes_Boots.glb','Shoes_Slipper.glb','Shoes_Ballet.glb','Shoes_Crocs.glb'],
};
export const SKIN = [0xf2c9a4, 0xe6b892, 0xd7a179, 0xbf8558, 0x9a6440, 0x6f452c, 0xf7d7bb];
export const HAIR = [0x140f0c, 0x241812, 0x3a2418, 0x4d3120, 0x6b4a2c, 0x8a6a3a, 0xb9a68c, 0x2b2320];
const CLOTH = [0x3a4450, 0x5a3a3a, 0x2e4038, 0x4a3a58, 0x6a5230, 0x2a3548, 0x7a4a3a, 0x445a44, 0x8a8a80, 0x50303a, 0x2f4a5a, 0x6a3a50];

const loader = new GLTFLoader();
const cache = new Map();

function rnd(seed){ let x = Math.sin((seed + 1) * 127.1) * 43758.5453; return () => (x = Math.sin(x * 127.1 + 31.7) * 43758.5453, x - Math.floor(x)); }
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];

export async function loadCharacterLibrary(){
  const files = [FILES.body, FILES.hair, FILES.hair2, FILES.beard, FILES.headwear, FILES.extra, ...FILES.tops, ...FILES.bottoms, ...FILES.shoes];
  const res = await Promise.all(files.map(async f => {
    try { return [f, await loader.loadAsync(BASE + f)]; } catch (e) { console.warn('characters: missing', f, e.message); return [f, null]; }
  }));
  for (const [f, g] of res) if (g) cache.set(f, g);
  const faces = new Map();
  await Promise.all(Array.from({ length: 19 }, async (_, i) => {
    const n = i + 1, name = `Face${String(n).padStart(4, '0')}.png`;
    try { faces.set(n, await new THREE.TextureLoader().loadAsync(BASE + name)); } catch (e) {}
  }));
  cache.set('__faces', faces);
  const alt = new Map();
  await Promise.all(['eyes_small', 'brows_small', 'mouth_small'].map(async n => {
    try { alt.set(n, await new THREE.TextureLoader().loadAsync(BASE + 'faces_alt/' + n + '.png')); } catch (e) {}
  }));
  cache.set('__alt', alt);
  return cache.size;
}

const mat = (color, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
const names = f => { const g = cache.get(f); return g ? g.scene.children.map(c => c.name).filter(Boolean) : []; };

function piece(group, gltf, name, material){
  if (!gltf) return null;
  const src = name ? gltf.scene.getObjectByName(name) : gltf.scene;
  if (!src) return null;
  const m = src.clone(true);
  m.traverse(o => { if (o.isMesh){ o.material = material; o.castShadow = true; } });
  group.add(m);
  return m;
}

// head measured from the body itself: skull top, width, and the front of the face at three heights
export function headBox(body){
  const box = new THREE.Box3().setFromObject(body);
  const h = box.max.y - box.min.y;
  const headTop = box.max.y;
  const bandY = headTop - h * 0.22;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const fronts = { eyes: -Infinity, mouth: -Infinity };
  body.updateMatrixWorld(true);
  body.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const y = v.y, x = v.x, z = v.z;
      const f = (headTop - y) / h; // 0 at the top of the skull
      if (f <= 0.22) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        if (f > 0.08 && f < 0.16 && z > fronts.eyes) fronts.eyes = z;
        if (f > 0.16 && f < 0.21 && z > fronts.mouth) fronts.mouth = z;
      }
    }
  });
  return { top: headTop, width: maxX - minX, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, front: maxZ, back: minZ, height: headTop - bandY, frontEyes: fronts.eyes, frontMouth: fronts.mouth };
}

// hair, beards and headwear ship in their own head-centred space, so they get measured onto the head
function seat(mesh, hb, mode){
  const b = new THREE.Box3().setFromObject(mesh);
  const size = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  let s = 1;
  if (mode === 'beard') s = (hb.height * 0.42) / Math.max(size.y, 1e-6);
  else if (mode === 'accessory') s = Math.min(1.05, (hb.width * 1.5) / Math.max(size.x, 1e-6));
  else s = Math.min(1.1, Math.max(0.9, (hb.width * 1.16) / Math.max(size.x, 1e-6)));
  mesh.scale.multiplyScalar(s);
  const b2 = new THREE.Box3().setFromObject(mesh);
  const c2 = b2.getCenter(new THREE.Vector3());
  const topY = mode === 'beard' ? hb.top - hb.height * 0.66 : hb.top + (mode === 'accessory' ? 0.02 : 0.045);
  mesh.position.x += hb.cx - c2.x;
  mesh.position.z += (mode === 'beard' ? hb.front - hb.width * 0.02 : hb.cz) - c2.z;
  mesh.position.y += topY - b2.max.y;
  if (mode !== 'beard') {
    const b3 = new THREE.Box3().setFromObject(mesh);
    if (b3.max.z > hb.front - hb.width * 0.05) mesh.position.z -= b3.max.z - (hb.front - hb.width * 0.05);
  }
}

export function assembleCharacter(seed = 0, opts = {}){
  const r = rnd(seed);
  const g = new THREE.Group();
  const skin = mat(pick(r, SKIN), 0.62);
  const hairMat = mat(pick(r, HAIR), 0.6);
  const body = piece(g, cache.get(FILES.body), null, skin);
  body.scale.setScalar(0.93); // keep the body inside its clothes
  const hb = headBox(body);

  const hairName = pick(r, names(FILES.hair));
  seat(piece(g, cache.get(FILES.hair), hairName, hairMat), hb, 'hair');
  if (r() < 0.5) seat(piece(g, cache.get(FILES.hair2), pick(r, names(FILES.hair2)), hairMat), hb, 'hair');
  if (r() < 0.16) seat(piece(g, cache.get(FILES.beard), pick(r, names(FILES.beard)), hairMat), hb, 'beard');
  if (r() < 0.2) seat(piece(g, cache.get(FILES.headwear), pick(r, names(FILES.headwear)), mat(pick(r, CLOTH), 0.7)), hb, 'accessory');
  if (r() < 0.1) seat(piece(g, cache.get(FILES.extra), pick(r, names(FILES.extra)), mat(pick(r, CLOTH), 0.7)), hb, 'accessory');

  for (const [file, color, rough, grow] of [
    [pick(r, FILES.tops), pick(r, CLOTH), 0.82, 1.05],
    [pick(r, FILES.bottoms), pick(r, CLOTH), 0.86, 1.03],
    [pick(r, FILES.shoes), pick(r, [0x1a1a1e, 0x2a2a30, 0x3a2a20, 0x4a4a50]), 0.6, 1.0],
  ]) {
    const m = piece(g, cache.get(file), null, mat(color, rough));
    if (m && grow !== 1) { const b = new THREE.Box3().setFromObject(m); const c = b.getCenter(new THREE.Vector3()); m.scale.multiplyScalar(grow); const b2 = new THREE.Box3().setFromObject(m); const c2 = b2.getCenter(new THREE.Vector3()); m.position.x += c.x - c2.x; m.position.z += c.z - c2.z; m.position.y += b.min.y - b2.min.y; }
  }

  g.userData = { seed, head: hb, eyes: opts.eyes || 'pack', face: { eyes: 1 + Math.floor(r() * 8), brows: 9 + Math.floor(r() * 6), mouth: 15 + Math.floor(r() * 5) } };
  return g;
}

// eyes, brows and mouth are separate flat PNGs in the pack, drawn on the face plane
export function applyFace(group, face, hb, style = 'pack'){
  const faces = style === 'small' ? cache.get('__alt') : cache.get('__faces');
  if (!faces || !hb) return;
  if (style === 'small') {
    const w = hb.width * 0.80;
    const put = (name, yFrac, z, scale) => {
      const t = faces.get(name);
      if (!t) return;
      t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * scale, w * scale), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
      m.position.set(hb.cx, hb.top - hb.height * yFrac, z);
      group.add(m);
    };
    put('eyes_small', 0.52, hb.frontEyes + 0.004, 0.62);
    put('brows_small', 0.38, hb.front + 0.004, 0.62);
    put('mouth_small', 0.74, hb.front + 0.016, 0.5);
    return;
  }
  const w = hb.width * 0.80;
  const place = (idx, yFrac, z) => {
    const t = faces.get(idx);
    if (!t) return;
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * (idx >= 15 ? 0.85 : 1), w * (idx >= 15 ? 0.85 : 1)), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.position.set(hb.cx, hb.top - hb.height * yFrac, z + 0.004);
    group.add(m);
  };
  place(face.eyes, 0.52, hb.frontEyes);
  place(face.brows, 0.33, hb.front);
  place(face.mouth, 0.74, hb.front + 0.012);
}
