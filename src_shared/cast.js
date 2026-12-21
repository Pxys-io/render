// cast.js - the approved ten-character cast, loaded once and handed back in the shape
// the beats already pose: group, head, armL, armR, legL, legR.
// Files: assets/cast/*.glb. Front is +Z with no rotation. Feet sit at y=-1.973 units, so the
// adapter lifts each character by that amount and the group's origin becomes the ground.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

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
  // asGiven: render the vendored model as it was delivered - the catalog hair stays visible and
  // no built stand-in is added. Everything else in this function is a substitute for these nodes.
  const asGiven = !!opts.asGiven;
  let skinPlain = null;   // plain skin material, so a decal texture never wraps onto the limbs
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
  // The arm is three rigid pieces: a sleeve, a 0.048-tall cuff band that is as deep as the sleeve,
  // and a hand a third that deep. The band is what reads as a ring floating between two boxes.
  // Match the band to the hand's section and bridge the shoulder to the torso; the Shoulder
  // groups and everything that drives the swing stay exactly as they are.
  for (const sname of ['Shoulder_L','Shoulder_R']) {
    const sh = model.getObjectByName(sname);
    if (!sh) continue;
    const parts = [];
    sh.traverse(o => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); parts.push(o); } });
    if (parts.length < 3) continue;
    parts.sort((a,b)=> (b.geometry.boundingBox.max.y-b.geometry.boundingBox.min.y) - (a.geometry.boundingBox.max.y-a.geometry.boundingBox.min.y));
    const sleeve = parts[0], band = parts[1], hand = parts[2];
    const sb = sleeve.geometry.boundingBox, bb2 = band.geometry.boundingBox, hb2 = hand.geometry.boundingBox;
    const sw = sb.max.x-sb.min.x, sd = sb.max.z-sb.min.z;
    const hw = hb2.max.x-hb2.min.x, hd = hb2.max.z-hb2.min.z;
    if (sw > 0 && sd > 0) band.scale.set((hw*1.06)/sw, 1, (hd*1.06)/sd);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(sw*0.56, 14, 10), sleeve.material);
    cap.position.set(0, sb.max.y - sw*0.10, (sb.max.z+sb.min.z)/2);
    cap.scale.set(1.0, 0.92, sd/Math.max(sw,1e-6));
    cap.castShadow = true; cap.receiveShadow = true;
    sh.add(cap);
  }
  if (headMesh) {
    // Fit in model space, including the inverse translation from the foot lift. Dividing
    // world coordinates by scale alone put the added geometry an entire head above the actor.
    model.updateMatrixWorld(true);
    headMesh.geometry.computeBoundingBox();
    const headToModel = model.matrixWorld.clone().invert().multiply(headMesh.matrixWorld);
    const hb = headMesh.geometry.boundingBox.clone().applyMatrix4(headToModel);
    const hc = hb.getCenter(new THREE.Vector3());
    const hs = hb.getSize(new THREE.Vector3());

    // ---- the head is a form, not a box. A rounded cube leaves two flat panels with one hard
    // crease down the middle, and no hair mesh can save that: from behind, the bare skull is the
    // largest surface in the shot. Both the skull and the hair are lofted here, once, so every
    // actor in every film inherits the same head.
    const ringPts = (cx, cy, cz, w, d, flatFront) => {
      const pts = [];
      const N = 16;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const sx = Math.cos(a), sz = Math.sin(a);
        // the front of a face is flatter than the back of a skull
        const fz = sz > 0 ? (1 - flatFront * sz * sz) : 1;
        pts.push(new THREE.Vector3(cx + sx * w * 0.5, cy, cz + sz * d * 0.5 * fz));
      }
      return pts;
    };
    const loft = (rings, closeTop, closeBottom) => {
      const pos = [], idx = [];
      const N = rings[0].length;
      for (const r of rings) for (const p of r) pos.push(p.x, p.y, p.z);
      for (let k = 0; k + 1 < rings.length; k++) {
        for (let i = 0; i < N; i++) {
          const a = k * N + i, b = k * N + (i + 1) % N, c = (k + 1) * N + i, d = (k + 1) * N + (i + 1) % N;
          idx.push(a, c, b, b, c, d);
        }
      }
      if (closeTop) {
        const base = pos.length / 3;
        const top = rings[rings.length - 1].reduce((s2, p) => s2.add(p), new THREE.Vector3()).multiplyScalar(1 / N);
        pos.push(top.x, top.y, top.z);
        const k = rings.length - 1;
        for (let i = 0; i < N; i++) idx.push(k * N + i, base, k * N + (i + 1) % N);
      }
      if (closeBottom) {
        const base = pos.length / 3;
        const bot = rings[0].reduce((s2, p) => s2.add(p), new THREE.Vector3()).multiplyScalar(1 / N);
        pos.push(bot.x, bot.y, bot.z);
        for (let i = 0; i < N; i++) idx.push(i, (i + 1) % N, base);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    };
    // skull: jaw narrower than the cheek, occiput rounder than the face, crown closing over
    const prof = [
      [0.00, 0.62, 0.74], [0.10, 0.80, 0.86], [0.26, 0.93, 0.96], [0.44, 1.00, 1.00],
      [0.60, 1.00, 0.99], [0.74, 0.97, 0.95], [0.86, 0.90, 0.88], [0.95, 0.74, 0.74], [1.00, 0.46, 0.46],
    ];
    // the vendored head box is nearly twice as wide as it is tall, which is why every fix on it
    // read as a bowl. The skull is narrowed and lifted here: a head has to be taller than wide.
    const HEAD_X = 0.56, HEAD_Y = 1.00, SKULL_X = 0.44, SKULL_Y = 1.00;
    const skullRings = prof.map(([f, wf, df]) =>
      ringPts(hc.x, hb.min.y + hs.y * f * SKULL_Y, hc.z, hs.x * wf * SKULL_X, hs.z * df, 0.16));
    const skullGeo = loft(skullRings, true, true);
    headMesh.geometry = skullGeo;
    headMesh.updateMatrixWorld(true);

    // hair: one continuous mass from the crown over the occiput down to the nape, meeting the
    // collar. The vendored cap sat on top of the skull and left the whole back of the head bare,
    // which is the surface a shot from behind is made of.
    const hoodRing = (f, grow, xs) => {
      const fq = Math.max(0, Math.min(1, f));
      const row = prof.reduce((best, r) => Math.abs(r[0] - fq) < Math.abs(best[0] - fq) ? r : best, prof[0]);
      return ringPts(hc.x, hb.min.y + hs.y * f * HEAD_Y, hc.z, hs.x * row[1] * grow * xs * HEAD_X, hs.z * row[2] * grow, 0.16);
    };
    // A head is narrower than it is tall, and the hair mass has to lose width as it comes down:
    // the first hood was a dome twice as wide as it was deep and read as a bowl. Each row is
    // height (in head heights, negative runs down the neck), radial growth, and an x narrowing.
    const hoodSpec = [
      [-1.4,0.4,0.36],
      [-1.35,0.5,0.46],
      [-1.2,0.54,0.5],
      [-1.05,0.58,0.54],
      [-0.9,0.63,0.59],
      [-0.75,0.68,0.64],
      [-0.55,0.76,0.72],
      [-0.38,0.86,0.82],
      [-0.24,0.94,0.9],
      [-0.12,1.0,0.96],
      [-0.02,1.03,0.97],
      [0.06,1.06,1.0],
      [0.16,1.08,1.0],
      [0.28,1.09,1.0],
      [0.42,1.09,1.0],
      [0.56,1.08,0.99],
      [0.7,1.07,0.97],
      [0.82,1.05,0.94],
      [0.976,0.985,0.889],
      [1.01,0.883,0.797],
      [1.039,0.721,0.651],
      [1.061,0.51,0.46],
      [1.075,0.264,0.238],
      [1.08,0.0,0.0],
    ];
    const hoodProf = hoodSpec.map(r => r[0]);
    const hoodRings = hoodSpec.map(([f, g, xs]) => hoodRing(f, g, xs));
    const hoodGeo = (() => {
      const N = hoodRings[0].length, pos = [], idx = [];
      for (const r of hoodRings) for (const p of r) pos.push(p.x, p.y, p.z);
      const frontHalf = (i, N2) => {
        const a = (i / N2) * Math.PI * 2;
        return Math.sin(a) > 0.78;            // the sector the face occupies
      };
      for (let k = 0; k + 1 < hoodRings.length; k++) {
        const topRing = hoodProf[k + 1] >= 0.80;   // the crown is covered all the way round
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N;
          if (!topRing && frontHalf(i, N) && frontHalf(j, N)) continue;   // leave the face open
          const a = k * N + i, b = k * N + j, c = (k + 1) * N + i, d = (k + 1) * N + j;
          idx.push(a, c, b, b, c, d);
        }
      }
      const base = pos.length / 3;
      const top = hoodRings[hoodRings.length - 1].reduce((s2, p) => s2.add(p), new THREE.Vector3()).multiplyScalar(1 / N);
      top.y += hs.y * 0.02;
      pos.push(top.x, top.y, top.z);
      const kk = hoodRings.length - 1;
      for (let i = 0; i < N; i++) idx.push(kk * N + i, base, kk * N + (i + 1) % N);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    })();
    const hoodMesh = new THREE.Mesh(hoodGeo, new THREE.MeshStandardMaterial({ color: 0x241812, roughness: 0.8, metalness: 0.02 }));
    hoodMesh.castShadow = true; hoodMesh.receiveShadow = true; hoodMesh.name = 'HairHood';
    if (!asGiven) {
      model.add(hoodMesh);
      model.traverse(o => { if (o.isMesh && o !== hoodMesh && /hair/i.test(o.name || '')) o.visible = false; });
    }

    // Hair has to be a distinctly darker value than the skin or it does not read as hair at all:
    // a shade of the face colour reads as a bald head with a band across it. Grey stays grey.
    let colour = new THREE.Color(0x241812);
    if (hairMeshes.length && hairMeshes[0].material && hairMeshes[0].material.color) {
      const base = hairMeshes[0].material.color, hsl = {};
      base.getHSL(hsl);
      const grey = hsl.s < 0.14 && hsl.l > 0.34;
      colour = grey ? new THREE.Color().setHSL(0.09, 0.04, 0.40) : new THREE.Color(0x241812);
    }
    // Two ways to meet one standard: hair is a faceted mass that follows the head, never a
    // drape, never a bare skull, never anything proud of the silhouette. The vendored meshes
    // pass it on most of the cast once they are fitted and clamped; the grey one leaves the
    // crown bare, so that actor gets a built shell instead.
    const capped = ['ethan','dark_cap_man','flat_cap_man'].includes(key);
    const builtHair = ['grey_haired'].includes(key);   // the grey mesh leaves the crown bare
    const hairMat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.80, metalness: 0.02 });
    const facet = (w, h, d, x, y, z, rx = 0, name = 'Hair') => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.30), hairMat);
      m.position.set(x, y, z); m.rotation.x = rx;
      m.castShadow = true; m.receiveShadow = true; m.name = name; model.add(m); return m;
    };
    if (hairMeshes.length && !capped && !builtHair) {
      for (const h of hairMeshes) h.visible = false;
      const headWorld = new THREE.Box3().setFromObject(headMesh);
      const headW = headWorld.max.x - headWorld.min.x;
      const headD = headWorld.max.z - headWorld.min.z;
      const headH = headWorld.max.y - headWorld.min.y;
      const ws = model.getWorldScale(new THREE.Vector3());
      const anchor = new THREE.Vector3(
        (headWorld.max.x + headWorld.min.x) / 2,
        headWorld.max.y + headH * 0.02,
        (headWorld.max.z + headWorld.min.z) / 2);
      for (const h of hairMeshes) {
        // the hood above is the hair now: the vendored caps read as a cap on a skull from behind
        h.visible = false;
        const b0 = new THREE.Box3().setFromObject(h);
        const w0 = b0.max.x - b0.min.x, d0 = b0.max.z - b0.min.z;
        if (w0 > 0 && d0 > 0) h.scale.set((headW * 0.99) / w0, 0.85, (headD * 1.04) / d0);
        h.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(h);
        const c = b.getCenter(new THREE.Vector3());
        h.position.x += (anchor.x - c.x) / ws.x;
        h.position.z += (anchor.z - c.z) / ws.z;
        h.position.y += (anchor.y - b.max.y) / ws.y;
        if (h.material && h.material.color) h.material.color.multiplyScalar(0.72);
        const g = h.geometry, pos = g.attributes.position;
        if (!pos) continue;
        const inv = h.matrixWorld.clone().invert();
        const v = new THREE.Vector3();
        const lo = new THREE.Vector3(headWorld.min.x - headW * 0.02, headWorld.min.y + headH * 0.40, headWorld.min.z - headD * 0.04);
        const hi = new THREE.Vector3(headWorld.max.x + headW * 0.02, headWorld.max.y + headH * 0.08, headWorld.max.z + headD * 0.04);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(h.matrixWorld);
          v.x = Math.min(hi.x, Math.max(lo.x, v.x));
          v.y = Math.min(hi.y, Math.max(lo.y, v.y));
          v.z = Math.min(hi.z, Math.max(lo.z, v.z));
          // the clamp leaves a flat horizontal cut at the jaw; from behind that reads as a brim.
          // the lower band is tapered toward the skull so the mass ends in a shape, not a ledge
          const cutY = headWorld.min.y + headH * 0.40;
          const bandTop = headWorld.min.y + headH * 0.62;
          if (v.y < bandTop) {
            const u = Math.max(0, Math.min(1, (v.y - cutY) / (bandTop - cutY)));
            const s2 = 0.80 + 0.20 * u;
            v.x = (headWorld.max.x + headWorld.min.x) / 2 + (v.x - (headWorld.max.x + headWorld.min.x) / 2) * s2;
            v.z = (headWorld.max.z + headWorld.min.z) / 2 + (v.z - (headWorld.max.z + headWorld.min.z) / 2) * s2;
          }
          v.applyMatrix4(inv);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
        pos.needsUpdate = true;
        g.computeVertexNormals();
        g.computeBoundingBox(); g.computeBoundingSphere();
      }
      // The mesh has a hole at the crown - the skull showed through it from behind. A filler
      // facet in the hair colour sits just under the mesh's surface, so a gap reads as hair.
      // the crown hole is the hood's job now; a filler facet on top of it only ever read as a
      // second slab lying on the head
    } else if (builtHair) {
      // A built cap of hair for the actor the grey mesh leaves bald on top: one mass over the
      // skull, a fringe that meets the brow, temples, and a nape that stops at the jaw line.
      for (const h of hairMeshes) h.visible = false;
      const X = hs.x, Y = hs.y, Z = hs.z;
      facet(X * 0.94, Y * 0.46, Z * 0.94, hc.x, hb.max.y - Y * 0.24, hc.z - Z * 0.02, 0, 'HairCrown');
      facet(X * 0.90, Y * 0.18, Z * 0.26, hc.x, hb.max.y - Y * 0.30, hc.z + Z * 0.34, -0.10, 'HairFringe');
      facet(X * 0.16, Y * 0.44, Z * 0.80, hc.x - X * 0.40, hc.y + Y * 0.08, hc.z - Z * 0.04, 0, 'HairTempleL');
      facet(X * 0.16, Y * 0.44, Z * 0.80, hc.x + X * 0.40, hc.y + Y * 0.08, hc.z - Z * 0.04, 0, 'HairTempleR');
      facet(X * 0.92, Y * 0.42, Z * 0.28, hc.x, hc.y - Y * 0.06, hc.z - Z * 0.38, 0, 'HairNape');
    } else {
      // A cap is a cap, but its brim was modelled wider than the skull and stood proud of both
      // temples. Clamp the cap's own meshes into the head's footprint; y is left alone so the
      // crown keeps its shape. The hair mesh underneath comes out first: a cap wearer was still
      // wearing the full hair mesh too, and that is what draped out from under the brim.
      for (const h of hairMeshes) h.visible = false;
      const hw = new THREE.Box3().setFromObject(headMesh);
      const hww = hw.max.x - hw.min.x, hdd = hw.max.z - hw.min.z, hhh = hw.max.y - hw.min.y;
      // y is clamped too: with it left free the crown rose above the skull and the cap hovered
      // like a lid. It now comes down onto the head and the brim goes fully inside the footprint.
      const lo = new THREE.Vector3(hw.min.x, hw.max.y - hhh * 0.42, hw.min.z);
      const hi = new THREE.Vector3(hw.max.x, hw.max.y + hhh * 0.03, hw.max.z);
      const hat = [];
      model.traverse(o => {
        if (!o.isMesh || o === headMesh || hairMeshes.includes(o)) return;
        const b = new THREE.Box3().setFromObject(o);
        if (b.min.y > hw.max.y - hhh * 0.35) hat.push(o);
      });
      for (const o of hat) {
        const pos = o.geometry.attributes.position;
        if (!pos) continue;
        const inv = o.matrixWorld.clone().invert();
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          v.x = Math.min(hi.x, Math.max(lo.x, v.x));
          v.y = Math.min(hi.y, Math.max(lo.y, v.y));
          v.z = Math.min(hi.z, Math.max(lo.z, v.z));
          v.applyMatrix4(inv);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
        pos.needsUpdate = true;
        o.geometry.computeVertexNormals();
        o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
      }
    }
    if (asGiven) {
      // the vendored nodes win: drop the built hood and put the catalog hair back on
      const hood0 = model.getObjectByName('HairHood');
      if (hood0) hood0.visible = false;
      model.traverse(o => { if (o.isMesh && /hair/i.test(o.name || '')) o.visible = true; });
    }
    const hairParts = [];
    const cap = null, fringeA = null, templeL = null, templeR = null, nape = null;

    // face geometry: a face is a shape, not a decal. Everything is sized from the head's own box.
    const skin = new THREE.MeshStandardMaterial({ color: key === 'ginger_woman' ? 0xa77c6b : 0xefcfb4, roughness: 0.76 });
    const headMat0 = headMesh.material;   // the vendored material, with its face decal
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
    add(new RoundedBoxGeometry(hs.x * 0.52, hs.y * 0.083, hs.z * 0.10, 1, hs.y*0.025), skin, hc.x, hc.y + hs.y * 0.19, front - hs.z * 0.01, 0, 0, 'Brow');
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

    // the skull is narrowed above (SKULL_X), so every feature fitted to the old head box has to
    // come in with it: an eye or a brow left at the vendored offset sits proud of the hair and
    // reads as a knob bolted to the side of the head.
    const FEAT_X = 0.45;   // inside the narrowed skull, but not so tight the eyes crowd
    for (const m of parts) {
      m.position.x = hc.x + (m.position.x - hc.x) * FEAT_X;
      m.scale.x *= FEAT_X;
    }
    if (asGiven) {
      // the vendored nodes win: the model's own head material and face decal, and no built features
      if (headMat0) headMesh.material = headMat0;
      for (const m of parts) m.visible = false;
      // The decal is a Roblox face: eyes and a smile on a skin-coloured square, meant for the FRONT
      // face of the head. The export hands the head material the whole image as a wrap, so the face
      // tiles over the back and sides as a fine grey grid and moires. Map it to the front face only;
      // every other vertex samples the image's own background corner, which is the skin colour.
      // The exported head carries NO uv attribute at all (146 verts, uv=none), so the decal image was
      // sampled at one texel over the whole head - the fine grey grid is that sampling, not a wrap.
      // Build the UVs: front-facing vertices project the image across the face, everything else
      // samples the image's own skin-coloured corner.
      const g0 = headMesh.geometry, p0 = g0.attributes.position;
      if (p0) {
        if (!g0.attributes.normal) g0.computeVertexNormals();
        const n0 = g0.attributes.normal;
        let uv0 = g0.attributes.uv;
        if (!uv0) { uv0 = new THREE.BufferAttribute(new Float32Array(p0.count * 2), 2); g0.setAttribute('uv', uv0); }
        g0.computeBoundingBox();
        const bb0 = g0.boundingBox;
        const sx0 = Math.max(1e-6, bb0.max.x - bb0.min.x), sy0 = Math.max(1e-6, bb0.max.y - bb0.min.y);
        let front = 0;
        for (let i = 0; i < p0.count; i++) {
          const nz = n0 ? n0.getZ(i) : 1;
          if (nz > 0.30) {
            uv0.setXY(i, (p0.getX(i) - bb0.min.x) / sx0, (p0.getY(i) - bb0.min.y) / sy0);
            front++;
          } else uv0.setXY(i, 0.02, 0.02);
        }
        uv0.needsUpdate = true;
        headMesh.userData.decalFrontVerts = front;
      }
      skinPlain = new THREE.MeshStandardMaterial({ color: 0xefcfb4, roughness: 0.86 });

      // WARP THE WIG UNTIL IT MEETS THE HEAD - his instruction, 19 Dec, twice, never done.
      // Non-uniform fit measured against the head box, then a per-vertex clamp so nothing stands
      // off the skull and the fringe stops at the brow instead of cutting a line across the forehead.
      const hw1 = new THREE.Box3().setFromObject(headMesh);
      const headW1 = hw1.max.x - hw1.min.x, headH1 = hw1.max.y - hw1.min.y, headD1 = hw1.max.z - hw1.min.z;
      const hcx = (hw1.max.x + hw1.min.x) / 2, hcy = (hw1.max.y + hw1.min.y) / 2, hcz = (hw1.max.z + hw1.min.z) / 2;
      const browY = hcy + headH1 * 0.19;                 // the brow line the face code already uses
      const ws1 = model.getWorldScale(new THREE.Vector3());
      for (const h of hairMeshes) {
        h.visible = true;
        h.updateMatrixWorld(true);
        const b0 = new THREE.Box3().setFromObject(h);
        const w0 = b0.max.x - b0.min.x, h0 = b0.max.y - b0.min.y, d0 = b0.max.z - b0.min.z;
        if (!(w0 > 0 && h0 > 0 && d0 > 0)) continue;
        h.scale.multiply(new THREE.Vector3((headW1 * 1.06) / w0, (headH1 * 1.10) / h0, (headD1 * 1.05) / d0));
        h.updateMatrixWorld(true);
        const b1 = new THREE.Box3().setFromObject(h);
        const c1 = b1.getCenter(new THREE.Vector3());
        h.position.x += (hcx - c1.x) / ws1.x;
        h.position.z += (hcz - c1.z) / ws1.z;
        h.position.y += ((hw1.max.y + headH1 * 0.03) - b1.max.y) / ws1.y;
        h.updateMatrixWorld(true);
        const gh = h.geometry, ph = gh.attributes.position;
        if (ph) {
          const inv = h.matrixWorld.clone().invert();
          const v = new THREE.Vector3();
          const shellX = headW1 * 0.55, shellZ = headD1 * 0.55;
          for (let i = 0; i < ph.count; i++) {
            v.fromBufferAttribute(ph, i).applyMatrix4(h.matrixWorld);
            if (v.x > hcx + shellX) v.x = hcx + shellX; else if (v.x < hcx - shellX) v.x = hcx - shellX;
            if (v.z > hcz + shellZ) v.z = hcz + shellZ; else if (v.z < hcz - shellZ) v.z = hcz - shellZ;
            if (v.z > hcz + headD1 * 0.18 && v.y < browY) v.y = browY;
            v.applyMatrix4(inv);
            ph.setXYZ(i, v.x, v.y, v.z);
          }
          ph.needsUpdate = true;
          gh.computeVertexNormals();
          gh.computeBoundingBox(); gh.computeBoundingSphere();
        }
      }
    }

    // the head was too large for the body - a bobblehead. Bring head and everything fitted to it
    // down by the same factor about the head's own centre, so proportions inside the face hold.
    // Nobody had a neck: the torso mesh runs a cloth stub up past the jaw, so the head reads as a
    // block dropped onto the shoulders. Lift the head off the collar and put a tapered skin neck
    // in the gap, wide enough at the base to cover the stub the export leaves behind. Reshaping
    // the torso mesh was tried and abandoned: its geometry is not in the frame the face is fitted
    // in, and the clamp landed in the middle of the chest.
    // asGiven keeps the vendored head material and face decal, but NOT the vendored Neck: rendered
    // as it shipped (frame cast_asgiven2_84.png) the neck node is a short stub that leaves a gap of
    // wall between the jaw and the collar. The built neck is a fix, not a substitute - it stays.
    {
      const jawY = hb.min.y, headH = hs.y;
      const old = model.getObjectByName('Neck');
      if (old) old.visible = false;
      const neckTop = jawY + headH * 0.10, neckBot = jawY - headH * 0.62;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(hs.x * 0.100, hs.x * 0.130, neckTop - neckBot, 16, 1), skin);
      neck.position.set(hc.x, (neckTop + neckBot) / 2, hc.z - hs.z * 0.02);
      neck.scale.z = 1.30;                       // an oval, to cover the hole the export leaves
      neck.castShadow = true; neck.receiveShadow = true; neck.name = 'NeckMesh';
      model.add(neck);
    }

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
      let capColour = new THREE.Color(0x3a4a72);
      for (const hat of hats) {
        if (hat.material && hat.material.color) capColour = hat.material.color.clone();
        hat.visible = false;
      }
      // A cap is a crown that comes down over the skull, a band that meets the head, and a brim
      // wider than the band. The export is a disc that floats; build the three parts.
      const capMat = new THREE.MeshStandardMaterial({ color: capColour, roughness: 0.78, metalness: 0.02 });
      // the crown is a dome that comes down over the skull, the band meets the head at its rim,
      // and the brim is only a little wider than the band and reaches forward, not sideways
      const crownH = hs.y * 0.62, crownBot = hb.max.y - hs.y * 0.30;
      const crown = new THREE.Mesh(new RoundedBoxGeometry(hs.x * 1.03, crownH, hs.z * 1.02, 3, hs.x * 0.16), capMat);
      crown.position.set(hc.x, crownBot + crownH * 0.5, hc.z - hs.z * 0.02);
      const bandH = hs.y * 0.15;
      const band = new THREE.Mesh(new RoundedBoxGeometry(hs.x * 1.08, bandH, hs.z * 1.06, 2, hs.x * 0.04), capMat);
      band.position.set(hc.x, crownBot + bandH * 0.35, hc.z - hs.z * 0.02);
      const brim = new THREE.Mesh(new RoundedBoxGeometry(hs.x * 1.12, hs.y * 0.048, hs.z * 0.46, 2, hs.y * 0.018), capMat);
      brim.position.set(hc.x, crownBot + bandH * 0.30, hc.z + hs.z * 0.34);
      brim.rotation.x = -0.10;
      for (const part of [crown, band, brim]) {
        part.castShadow = true; part.receiveShadow = true; model.add(part);
        part.position.sub(seat).multiplyScalar(k).add(seat);
        part.scale.multiplyScalar(k);
        movingHead.attach(part);
      }
    }
    for (const part of [...hairParts, ...parts].filter(Boolean)) {
      part.position.sub(seat).multiplyScalar(k).add(seat);
      part.scale.multiplyScalar(k);
      movingHead.attach(part); // preserve fit, then follow the same pivot when the actor turns
    }

  }

  // hands: an arm that ends in a cut plane reads as a white box, so each forearm gets a block
  for (const side of (asGiven ? [] : ['L', 'R'])) {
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
  // Cloth reads as crumpled foil when every triangle carries its own normal. The export splits a
  // vertex at every face, so mergeVertices cannot weld the copies (their normals differ) and a
  // plain computeVertexNormals just re-bakes the same facets. Average the normals of the copies
  // that share a position instead: one gradient across the form, UVs untouched.
  const smoothByPosition = (g, tol) => {
    const p = g.attributes.position;
    if (!p) return;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal;
    if (!n) return;
    const inv = 1 / tol, acc = new Map(), keys = new Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * inv) + '|' + Math.round(p.getY(i) * inv) + '|' + Math.round(p.getZ(i) * inv);
      keys[i] = k;
      const a = acc.get(k) || [0, 0, 0];
      a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i);
      acc.set(k, a);
    }
    for (let i = 0; i < p.count; i++) {
      const a = acc.get(keys[i]);
      const L = Math.hypot(a[0], a[1], a[2]);
      if (L > 1e-6) n.setXYZ(i, a[0] / L, a[1] / L, a[2] / L);
    }
    n.needsUpdate = true;
  };
  model.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    const nm = (o.name || '').toLowerCase();
    if (!/torso|skirt|dress|coat|jacket|shirt|apron|trouser|pant/.test(nm)) return;
    try { smoothByPosition(o.geometry, 1e-3); } catch (e) { /* keep the original if it fails */ }
  });
  const torsoMesh = model.getObjectByName('UpperTorso');
  const sleeveMat = (() => {
    const m = torsoMesh && torsoMesh.material;
    if (!m) return new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.86 });
    const c = m.clone();
    c.roughness = 0.88; c.metalness = 0.0;
    return c;
  })();
  const skinMat = skinPlain || ((headMesh && headMesh.material) ? headMesh.material : new THREE.MeshStandardMaterial({ color: 0xefcfb4, roughness: 0.76 }));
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
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r0 * 1.06, 16, 12), sleeveMat);
    cap.scale.set(1.0, 0.9, flat); cap.position.y = top - r0 * 0.92; g.add(cap);   // at the sleeve's mouth, so the tube meets a shoulder
    const up = limb(r0 * 0.98, r0 * 0.74, upper, sleeveMat);
    up.position.y = top - r0 * 0.95 - upper * 0.5; up.scale.z = flat; g.add(up);
    const cuff = limb(r0 * 0.88, r0 * 0.86, L * 0.075, sleeveMat);
    cuff.position.y = top - r0 * 0.95 - upper - L * 0.045; cuff.scale.z = flat; g.add(cuff);
    // the elbow is a real pivot: everything below it hangs off one group, so a reach can bend
    const elbow = new THREE.Group();
    elbow.position.y = cuff.position.y - L * 0.03;
    g.add(elbow);
    const elb = new THREE.Mesh(new THREE.SphereGeometry(r0 * 0.74, 12, 9), skinMat);
    elb.scale.set(1, 0.9, flat); elbow.add(elb);
    const fo = limb(r0 * 0.70, r0 * 0.52, fore, skinMat);
    fo.position.y = -fore * 0.5; fo.scale.z = flat * 0.94; elbow.add(fo);
    const wrist = limb(r0 * 0.50, r0 * 0.46, L * 0.05, skinMat);
    wrist.position.y = -fore - L * 0.02; wrist.scale.z = flat * 0.9; elbow.add(wrist);
    const hand = new THREE.Mesh(new RoundedBoxGeometry(r0 * 1.22, handH, r0 * 1.30 * flat * 1.6, 2, handH * 0.34), skinMat);
    hand.position.y = wrist.position.y - handH * 0.55; hand.name = 'HandMesh' + side; elbow.add(hand);
    const thumb = new THREE.Mesh(new RoundedBoxGeometry(r0 * 0.42, handH * 0.62, r0 * 0.44, 2, handH * 0.16), skinMat);
    thumb.position.set(-r0 * 0.62, hand.position.y + handH * 0.12, r0 * 0.30 * flat); thumb.rotation.z = 0.35; elbow.add(thumb);
    g.userData.limbJoints = { cap, up, cuff, elbow, elb, fo, wrist, hand, thumb, L, upper: upper + L * 0.02, fore: fore + handH * 0.55 + L * 0.02 };
    return g;
  };


  // asGiven arms. The export is a T-pose: the limb's long axis is horizontal, so fitArm's L = sz.y
  // is the arm's THICKNESS and the rebuilt limb comes out a stub. Measure the long axis, then build
  // one tapered arm hanging from the shoulder, hand joined to its own wrist.
  const buildArmAsGiven = (g, side) => {
    if (!g) return null;
    g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    const bb = new THREE.Box3();
    g.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld.clone().premultiply(inv))); } });
    const sz = bb.getSize(new THREE.Vector3());
    const L = Math.max(sz.x, sz.y, sz.z);
    if (!(L > 0.1)) return g;
    const thickness = Math.min(sz.x, sz.y, sz.z) || L * 0.18;
    g.traverse(o => { if (o.isMesh) o.visible = false; });
    const r0 = Math.max(thickness * 0.55, L * 0.085);
    const upper = L * 0.44, fore = L * 0.36, handH = L * 0.14;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(r0 * 1.05, 16, 12), sleeveMat);
    shoulder.position.y = -r0 * 0.2; g.add(shoulder);
    const up = limb(r0 * 0.98, r0 * 0.78, upper, sleeveMat);
    up.position.y = -r0 * 0.2 - upper * 0.5; g.add(up);
    const elbow = new THREE.Group();
    elbow.position.y = -r0 * 0.2 - upper;
    g.add(elbow);
    const elb = new THREE.Mesh(new THREE.SphereGeometry(r0 * 0.78, 12, 9), skinMat);
    elbow.add(elb);
    const fo = limb(r0 * 0.74, r0 * 0.55, fore, skinMat);
    fo.position.y = -fore * 0.5; elbow.add(fo);
    const wrist = limb(r0 * 0.52, r0 * 0.48, L * 0.04, skinMat);
    wrist.position.y = -fore - L * 0.02; elbow.add(wrist);
    const hand = new THREE.Mesh(new RoundedBoxGeometry(r0 * 1.25, handH, r0 * 1.35, 2, handH * 0.34), skinMat);
    hand.position.y = wrist.position.y - handH * 0.55; hand.name = 'HandMesh' + side; elbow.add(hand);
    const thumb = new THREE.Mesh(new RoundedBoxGeometry(r0 * 0.44, handH * 0.62, r0 * 0.46, 2, handH * 0.16), skinMat);
    thumb.position.set(-r0 * 0.66, hand.position.y + handH * 0.12, r0 * 0.30); thumb.rotation.z = 0.35; elbow.add(thumb);
    // at rest, with a slight outward angle
    g.rotation.z = (side === 'L' ? 1 : -1) * 0.13;
    g.userData.limbJoints = { shoulder, up, elbow, elb, fo, wrist, hand, thumb, L, upper, fore };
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
  if (asGiven && headMesh) {
    // a head sitting straight on the torso with no neck reads as a head dropped on a box
    const hb2 = new THREE.Box3().setFromObject(headMesh);
    const jawW = hb2.max.x - hb2.min.x;
    const torso2 = find('UpperTorso');
    const topTorso = torso2 ? new THREE.Box3().setFromObject(torso2).max.y : hb2.min.y - jawW * 0.5;
    const neckH = Math.max(0.02, hb2.min.y - topTorso + jawW * 0.18);
    const neck2 = new THREE.Mesh(new THREE.CylinderGeometry(jawW * 0.30, jawW * 0.34, neckH, 16, 1), skinMat);
    const c2 = new THREE.Vector3((hb2.max.x + hb2.min.x) / 2, topTorso + neckH * 0.5, (hb2.max.z + hb2.min.z) / 2);
    neck2.position.copy(model.worldToLocal(c2.clone()));
    neck2.castShadow = true; neck2.receiveShadow = true; neck2.name = 'NeckAsGiven';
    model.add(neck2);
  }
  const actor = {
    group, model,
    head: find('Head') || find('head') || null,
    armL: (asGiven ? buildArmAsGiven : fitArm)(repivot('Shoulder_L','arm'), 'L'), armR: (asGiven ? buildArmAsGiven : fitArm)(repivot('Shoulder_R','arm'), 'R'),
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

// Lower the cloth collar to the shoulder line, once the actor is in the scene and its world
// matrices are real. The torso's own geometry is not in the frame the face is fitted in, so this
// has to be measured from world boxes rather than from the mesh's local ones. Without it the
// export runs a cloth stub up past the jaw and every head reads as a block on the shoulders.
export function seatNecks(actors){
  for (const a of (actors||[])) {
    const g = a && a.group; if (!g) continue;
    g.updateMatrixWorld(true);
    const model = g.children.find(c => c && c.isObject3D && c.getObjectByName);
    if (!model) continue;
    const tm = model.getObjectByName('UpperTorso');
    const head = model.getObjectByName('Head');
    if (!tm || !head || !tm.geometry || !tm.geometry.attributes.position) continue;
    const toModel = model.matrixWorld.clone().invert();
    const hb = new THREE.Box3().setFromObject(head).applyMatrix4(toModel);
    const headH = hb.max.y - hb.min.y;
    if (!(headH > 0)) continue;
    const collarY = hb.min.y - headH * 0.34;          // the collar rides just under the jaw
    const meshToModel = toModel.clone().multiply(tm.matrixWorld);
    const modelToMesh = meshToModel.clone().invert();
    const p = tm.geometry.attributes.position, v = new THREE.Vector3();
    let moved = 0;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(meshToModel);
      if (v.y > collarY) { v.y = collarY; v.applyMatrix4(modelToMesh); p.setXYZ(i, v.x, v.y, v.z); moved++; }
    }
    if (moved) { p.needsUpdate = true; tm.geometry.computeVertexNormals(); }
    // The exported shoulders sit at the jaw, so the sleeve caps stand up beside the new neck like
    // pipes. Drop each arm so its cap tucks under the collar; the hand ends lower on the thigh,
    // which the proportions want anyway.
    for (const side of ['armL', 'armR']) {
      const arm = a[side]; if (!arm) continue;
      arm.updateMatrixWorld(true);
      const ab = new THREE.Box3().setFromObject(arm).applyMatrix4(toModel);
      const drop = ab.max.y - collarY;
      if (drop > 0.004) { arm.position.y -= drop; }
      // and push it inboard so the sleeve cap intersects the torso: an arm grows out of the
      // shoulder, it is not parked next to it
      const w = ab.max.x - ab.min.x;
      const sign = arm.position.x > 0 ? 1 : -1;
      arm.position.x -= sign * w * 0.10;
      arm.updateMatrixWorld(true);
    }
  }
}
