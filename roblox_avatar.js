// roblox_avatar.js - assemble a Roblox avatar from the Classic Mannequin body plus real catalog parts.
// Body: assets/roblox/body/mannequin_cloth.glb (UVs remapped into the classic clothing template).
// Clothing: a classic Shirt texture on torso+arms, a Pants texture on legs+feet.
// Head: body colour plus the catalog face decal as a quad in front of the face.
// Hair/hat: catalog SpecialMesh models, placed at the head's hat attachment.
import * as THREE from 'three';

const TEX = id => `assets/roblox/textures/${id}.png`;
const MESH = id => `assets/roblox/meshes/${id}.glb`;
const SKIN = 0xefd5bb;

const loaderCache = new Map();
async function load(loader, url) {
  if (!loaderCache.has(url)) loaderCache.set(url, loader.loadAsync(url));
  return loaderCache.get(url);
}
const texLoader = new THREE.TextureLoader();
async function loadTex(url, flipY = false) {
  const key = url + '|' + flipY;
  if (!loaderCache.has(key)) loaderCache.set(key, texLoader.loadAsync(url));
  const t = await loaderCache.get(key);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = flipY;
  return t;
}

function mat(color) { return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0 }); }

// place a catalog mesh on the head using its AttachmentPoint, exactly as a Roblox hat is welded
function placeOnHead(obj, attachment, headBox, zOffset = 0) {
  const top = new THREE.Vector3((headBox.min.x + headBox.max.x) / 2, headBox.max.y, (headBox.min.z + headBox.max.z) / 2);
  // items whose model XML did not carry an AttachmentPoint use the typical hat offset (0.93 down)
  const a = attachment || { pos: [0, 0.93, 0], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(a.rot[0], a.rot[3], a.rot[6]),
    new THREE.Vector3(a.rot[1], a.rot[4], a.rot[7]),
    new THREE.Vector3(a.rot[2], a.rot[5], a.rot[8]));
  const inv = m.clone().invert();
  // Roblox front is -Z, our assembled avatar faces +Z, so the attachment's Z offset flips sign
  const p = new THREE.Vector3(a.pos[0], a.pos[1], zOffset).negate().applyMatrix4(inv);
  obj.position.copy(top).add(p);
  obj.quaternion.setFromRotationMatrix(inv);
}

export async function buildAvatar(loader, spec, manifest) {
  const g = new THREE.Group();
  const body = (await load(loader, 'assets/roblox/body/mannequin_cloth.glb')).scene.clone(true);
  const skinM = mat(spec.skin || SKIN);
  let shirtTex = null, pantsTex = null;
  if (spec.shirt) shirtTex = await loadTex(TEX(manifest.items[spec.shirt].textureId));
  if (spec.pants) pantsTex = await loadTex(TEX(manifest.items[spec.pants].textureId));
  if (shirtTex) { shirtTex.colorSpace = THREE.SRGBColorSpace; shirtTex.flipY = false; }
  if (pantsTex) { pantsTex.colorSpace = THREE.SRGBColorSpace; pantsTex.flipY = false; }
  const shirtM = shirtTex ? new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.85, metalness: 0 }) : mat(spec.torsoColor || 0x7ba0d0);
  const pantsM = pantsTex ? new THREE.MeshStandardMaterial({ map: pantsTex, roughness: 0.85, metalness: 0 }) : mat(spec.legColor || 0x6d4c36);
  const armMat = shirtM, legMat = pantsM;
  body.traverse(o => {
    if (!o.isMesh) return;
    const n = o.name.replace(/_Geo$/, '');
    o.castShadow = true; o.receiveShadow = true;
    if (/Torso|Arm/.test(n)) o.material = armMat;
    else if (/Hand/.test(n)) o.material = skinM;
    else if (/Leg|Foot/.test(n)) o.material = legMat;
    else o.material = skinM;
    o.userData.part = n;
  });
  const wrap = new THREE.Group(); wrap.rotation.x = -Math.PI / 2; wrap.add(body);
  const outer = new THREE.Group(); outer.rotation.y = 0; outer.add(wrap); g.add(outer);
  outer.updateMatrixWorld(true);
  const headObj = body.getObjectByName('Head');
  const headBox = new THREE.Box3().setFromObject(headObj);
  // face decal quad, just in front of the head's front face
  if (spec.face) {
    const tex = await loadTex(TEX(manifest.items[spec.face].textureId), true);
    const size = headBox.getSize(new THREE.Vector3());
    const q = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 1.0, size.y * 1.0),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, depthWrite: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    q.position.set((headBox.min.x + headBox.max.x) / 2, (headBox.min.y + headBox.max.y) / 2, headBox.max.z + 0.012);
    g.add(q);
    q.userData.face = true;
  }
  // hair and hat: catalog SpecialMesh models welded to the head's hat attachment
  for (const key of ['hair', 'hat']) {
    const id = spec[key];
    if (!id) continue;
    const rec = manifest.items[id];
    if (!rec || !rec.meshFile) continue;
    const o = (await load(loader, MESH(rec.meshId))).scene.clone(true);
    o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    placeOnHead(o, rec.attachment, headBox, rec.zOffset || 0);
    g.add(o);
  }
  g.userData.height = headBox.max.y - 0;
  return g;
}
