// mannequin.js - the blockbody mannequin as this repo's cast, in one place.
//
// The builder (src_shared/blockbody.js) is Yousef's, ported from BlockVillage Studio; this module is
// only the wiring the harbour films need around it, learned the hard way on THE FOG:
//
//   * the builder needs fields the character pack supplied implicitly - torsoW, limbT, headS, height,
//     x/z/rotY, name, bottom, hairTip, mouthShape, browShape, noseShape - and without them 24 of its
//     meshes come out with NaN vertices and the actor's scale comes out NaN, which draws nothing
//   * the catalogue hair has to be loaded into the builder's own wig cache, with the village's fit
//     table, BEFORE the character is built; fitting it afterwards with a different library draws nothing
//   * the torso's fabric map renders white in these pages, so the coat colour goes on the material or
//     the torso stays default cloth, and the sleeves carry their own material and have to take the
//     torso's
//   * the catalogue wig arrives with a hard specular that reads as a helmet under a close lamp
//   * flat skin goes plastic at 1.5 m, so the skin gets a fine tonal map and a roughness that is not
//     uniform
//
// Usage:  import { loadMannequinLibrary, buildMannequin } from '/films/_shared/mannequin.js';
//         await loadMannequinLibrary();                       // once, at page start
//         const actor = buildMannequin(THREE, castEntryCfg);  // same cfg shape as the character pack
import * as BB from '/src_shared/blockbody.js';

const WIG_FITS = {
  katrina:   { targetW: 1.02, crownY: 0.56, zOff: 0.06, xOff:  0.00 },
  dark_clip: { targetW: 0.80, crownY: 0.64, zOff: 0.04, xOff:  0.00 },
  twilight:  { targetW: 1.02, crownY: 0.58, zOff: 0.10, xOff:  0.00 },
  straight:  { targetW: 1.02, crownY: 0.58, zOff: 0.08, xOff:  0.00 },
  sherbet:   { targetW: 1.02, crownY: 1.24, zOff: 0.10, xOff: -0.06 },
  princess:  { targetW: 1.06, crownY: 0.70, zOff: 0.05, xOff:  0.00 }
};

let libLoaded = null, THREE_ = null;
export function loadMannequinLibrary(THREE) {
  if (THREE) THREE_ = THREE;
  if (libLoaded) return libLoaded;
  libLoaded = (async () => {
    const T = THREE_ || (await import('three'));
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gl = new GLTFLoader();
    let loaded = 0;
    await Promise.all(Object.entries(WIG_FITS).map(async ([key, fit]) => {
      try {
        const g = await gl.loadAsync('/assets/hair_app/' + key + '.glb');
        let mesh = null; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
        if (!mesh) return;
        const tex = await new T.TextureLoader().loadAsync('/assets/hair_app/' + key + '.png');
        tex.flipY = false; if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
        const geo = mesh.geometry.clone(); geo.computeBoundingBox();
        const bb = geo.boundingBox;
        const sx = Math.max(0.001, bb.max.x - bb.min.x);
        const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
        const sc = fit.targetW / sx;
        geo.translate(-cx, -bb.max.y, -cz); geo.scale(sc, sc, sc);
        geo.translate(fit.xOff || 0, fit.crownY, fit.zOff);
        geo.computeVertexNormals();
        BB.setRealHair(key, { geo, tex, scale: 1.0, yOff: 0.0, zOff: 0.0 });
        loaded++;
      } catch (e) { console.error('WIG ' + key + ' ' + e.message); }
    }));
    return loaded;
  })();
  return libLoaded;
}

const hex = (n) => '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0');

export function mannequinCfg(cfg) {
  const clothes = cfg.clothes || {};
  return {
    name: cfg.name || 'cast',
    top: 'coat', pattern: 'plain',
    topColor: hex(clothes.color != null ? clothes.color : 0x3b4a55),
    topAccent: hex(clothes.color2 != null ? clothes.color2 : 0x8d8272),
    bottom: 'pants',
    bottomColor: hex(clothes.legs != null ? clothes.legs : 0x2b2d33),
    hair: cfg.hair && cfg.hair.style === 'cropped' ? 'dark_clip' : (cfg.hair && cfg.hair.style) || 'dark_clip',
    hairColor: hex(cfg.hair && cfg.hair.color != null ? cfg.hair.color : 0x2b231d),
    hairTip: hex(cfg.hair && cfg.hair.color != null ? cfg.hair.color : 0x2b231d),
    shoes: 'boots', shoeColor: '#1e1e22',
    skin: hex(cfg.skin != null ? cfg.skin : 0xd7ae86),
    bodyShape: 'classic', headShape: 'classicCyl',
    torsoW: 0.85, limbT: 1.0, headS: 1.4,
    x: 0, z: 0, rotY: 0, height: cfg.height || 1.75,
    hat: 'none', hatColor: '#2f3b4a', hatAccent: '#e8e2d4',
    mouthShape: 'serious', browShape: 'arched', noseShape: 'button'   // a face with nothing on it is a mask: measured on THE CURTAIN at 62 s, browShape and noseShape were both 'none' and the head read as a pale patch
  };
}

export function poseMannequin(a, pose) {
  const rx = (g, x) => { if (g) g.rotation.x = x; };
  if (pose === 'sit') {
    rx(a.legL, -1.45); rx(a.legR, -1.45);
    if (a.kneeL) a.kneeL.rotation.x = 1.4; if (a.kneeR) a.kneeR.rotation.x = 1.4;
    rx(a.armL, -0.35); rx(a.armR, -0.35);
  } else if (pose === 'oar') { rx(a.armL, -0.9); rx(a.armR, -0.7); }
}

let skinTexCache = null;
function skinTexture(T, skinHex) {
  if (skinTexCache) return skinTexCache;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = skinHex; ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * 64, y = Math.random() * 64;
    const a = 0.02 + Math.random() * 0.045;
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,238,226,' + a + ')' : 'rgba(150,95,70,' + a + ')';
    ctx.fillRect(x, y, 0.8, 0.8);
  }
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(5, 5);
  if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
  skinTexCache = tex;
  return tex;
}

export function buildMannequin(T, cfg) {
  const b = mannequinCfg(cfg);
  const a = BB.makeBlockActor(b, { height: b.height });
  if (!isFinite(a.group.scale.x) || a.group.scale.x === 0) a.group.scale.setScalar(1);

  // THE HAIR IS NOT LACQUER. Measured on THE CURTAIN at 62 s: the head reads as a glossy black cap with
  // a hard specular lobe. The built cast carries 42 meshes with material colour 18181b and roughness
  // 0.32 and no map - that is the hair - and the wig pass below never touched them because it only
  // looks at meshes that carry a map. They hang under unnamed groups, so the whole actor is traversed,
  // not a.head: measured on a.head the same filter found nothing at all.
  a.group.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    const m = o.material, c = m.color;
    if (m.map) return;
    if (m.roughness > 0.5) return;
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    if (lum > 0.16) return;
    m.roughness = 0.62;
    m.color = new T.Color(c).lerp(new T.Color(0x2a231d), 0.35);
    if ('envMapIntensity' in m) m.envMapIntensity = 0.15;
    m.needsUpdate = true;
  });

  // the wig: matte, no lacquer
  a.head.traverse(o => { if (o.isMesh && o.material && o.material.map) {
    o.material.roughness = 0.92; o.material.metalness = 0.0;
    if ('envMapIntensity' in o.material) o.material.envMapIntensity = 0.25;
    o.material.needsUpdate = true; } });

  // the skin: tonal variation, roughness that is not uniform, the face left to its own map
  const stex = skinTexture(T, b.skin);
  a.group.traverse(o => { if (!o.isMesh || !o.material) return; const m = o.material;
    if (m.map || !m.color) return;
    if (m.color.getHexString() !== b.skin.replace('#', '')) return;
    m.map = stex; m.color = new T.Color(0xffffff); m.roughness = 0.86; m.metalness = 0.0;
    if ('envMapIntensity' in m) m.envMapIntensity = 0.35;
    m.needsUpdate = true; });

  // the coat: colour over the torso's own cloth map, and the sleeves are the same garment
  let torsoMat = null;
  a.group.traverse(o => { if (!torsoMat && o.isMesh && o.material && o.material.map && o.geometry.type === 'ExtrudeGeometry') torsoMat = o.material; });
  if (torsoMat) { torsoMat.color = new T.Color(b.topColor); torsoMat.roughness = 0.78; torsoMat.needsUpdate = true; }
  for (const g of [a.armL, a.armR]) {
    if (!g) continue;
    g.traverse(o => { if (o.isMesh && o.material && o.geometry.type === 'ExtrudeGeometry' && torsoMat) {
      o.material = torsoMat.clone(); o.material.color = new T.Color(b.topColor); o.material.needsUpdate = true; } });
  }
  if (cfg.pose) poseMannequin(a, cfg.pose);
  // THE GATE'S REGISTER. The shared character pack publishes every actor it builds; a film built on the
  // mannequin instead has to publish too, or the presence gate fails the page as one that never declared
  // its cast - which is the right answer for a page that forgot, and the wrong answer here.
  a.name = b.name;
  (window.__CAST = window.__CAST || []).push({ name: a.name, group: a.group, on: cfg.on || '' });
  return a;
}
