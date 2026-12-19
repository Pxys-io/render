// convert every cached catalog mesh into assets/roblox/meshes/<assetId>.glb, texture embedded
import fs from 'fs'; import path from 'path';
import { parseMesh, writeGLB } from './roblox_mesh.mjs';
const ROOT = path.resolve('assets/roblox');
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
fs.mkdirSync(path.join(ROOT, 'meshes'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'textures'), { recursive: true });
let n = 0;
for (const [id, rec] of Object.entries(M.items)) {
  const meshId = rec.files && rec.files.mesh, texId = rec.files && rec.files.texture;
  if (texId && fs.existsSync(path.join(ROOT, 'cache', texId))) {
    const dst = path.join(ROOT, 'textures', `${texId}.png`);
    if (!fs.existsSync(dst)) fs.copyFileSync(path.join(ROOT, 'cache', texId), dst);
    rec.textureFile = `assets/roblox/textures/${texId}.png`;
  }
  if (!meshId) continue;
  const mf = path.join(ROOT, 'cache', meshId); if (!fs.existsSync(mf)) continue;
  let tex = null;
  if (texId && fs.existsSync(path.join(ROOT, 'cache', texId))) {
    tex = path.join(ROOT, 'textures', `${texId}.png`);
    if (!fs.existsSync(tex)) fs.copyFileSync(path.join(ROOT, 'cache', texId), tex);
  }
  const mesh = parseMesh(fs.readFileSync(mf));
  const glb = writeGLB(mesh, { texture: tex, name: rec.name || String(id), scale: rec.scale || [1, 1, 1] });
  fs.writeFileSync(path.join(ROOT, 'meshes', `${meshId}.glb`), glb);
  rec.meshFile = `assets/roblox/meshes/${meshId}.glb`;
  if (tex) rec.textureFile = `assets/roblox/textures/${texId}.png`;
  rec.stats = { verts: mesh.vcount, tris: mesh.fcount };
  n++;
}
fs.writeFileSync(path.join(ROOT, 'manifest.json'), JSON.stringify(M, null, 1));
console.log('meshes built', n);
