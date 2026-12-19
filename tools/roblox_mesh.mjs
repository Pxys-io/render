// roblox_mesh.mjs - parse Roblox mesh v1.00 / v2.00 and write a GLB with the texture embedded.
// v2.00 (binary): "version 2.00\n", u16 headerSize, u16 unk, u32 vertexCount, u32 faceCount,
//   then 40-byte vertices (pos3f, normal3f, uv2f, colour4b), then triangles of 3 u32.
// v1.00 (text):   "version 1.00", vertexCount, then [x,y,z] runs, then triangles as [a,b,c] runs.
//   v1 stores no normals and no UVs, so they are computed (averaged face normals, spherical UVs).
import fs from 'fs';

export function parseMesh(buf) {
  const head = buf.slice(0, 13).toString();
  if (head.startsWith('version 1.00')) return parseMeshV1(buf.toString('utf8'));
  if (!head.startsWith('version 2.00')) throw new Error('unknown mesh header ' + JSON.stringify(head.slice(0, 14)));
  let o = 13;
  o += 2;                                     // header size
  o += 2;                                     // unknown (subsets)
  const vcount = buf.readUInt32LE(o); o += 4;
  const fcount = buf.readUInt32LE(o); o += 4;
  const stride = 40;
  const pos = new Float32Array(vcount * 3), nrm = new Float32Array(vcount * 3), uv = new Float32Array(vcount * 2), col = new Uint8Array(vcount * 4);
  let anyColor = false;
  for (let i = 0; i < vcount; i++) {
    pos[i * 3] = buf.readFloatLE(o); pos[i * 3 + 1] = buf.readFloatLE(o + 4); pos[i * 3 + 2] = buf.readFloatLE(o + 8);
    nrm[i * 3] = buf.readFloatLE(o + 12); nrm[i * 3 + 1] = buf.readFloatLE(o + 16); nrm[i * 3 + 2] = buf.readFloatLE(o + 20);
    uv[i * 2] = buf.readFloatLE(o + 24); uv[i * 2 + 1] = buf.readFloatLE(o + 28);
    col[i * 4] = buf[o + 32]; col[i * 4 + 1] = buf[o + 33]; col[i * 4 + 2] = buf[o + 34]; col[i * 4 + 3] = buf[o + 35];
    if (col[i * 4] !== 255 || col[i * 4 + 1] !== 255 || col[i * 4 + 2] !== 255) anyColor = true;
    o += stride;
  }
  const idx = new Uint32Array(fcount * 3);
  for (let i = 0; i < fcount * 3; i++) idx[i] = buf.readUInt32LE(o + i * 4);
  return { pos, nrm, uv, col, anyColor, idx, vcount, fcount };
}

export function parseMeshV1(text) {
  const head = text.match(/^version 1\.00\s*(\d+)/);
  if (!head) throw new Error('not v1');
  const vcount = parseInt(head[1], 10);
  const tri = /\[([-\d.eE+]+),([-\d.eE+]+),([-\d.eE+]+)\]/g;
  const nums = [];
  let m;
  while ((m = tri.exec(text)) !== null) nums.push([+m[1], +m[2], +m[3]]);
  // v1 stores each vertex as a position triple followed by its normal triple
  const pos = new Float32Array(vcount * 3);
  const nrmIn = new Float32Array(vcount * 3);
  for (let i = 0; i < vcount; i++) {
    const v = nums[i * 2], n = nums[i * 2 + 1] || [0, 1, 0];
    pos[i * 3] = v[0]; pos[i * 3 + 1] = v[1]; pos[i * 3 + 2] = v[2];
    nrmIn[i * 3] = n[0]; nrmIn[i * 3 + 1] = n[1]; nrmIn[i * 3 + 2] = n[2];
  }
  const faces = nums.slice(vcount * 2);
  const fcount = faces.length;
  const idx = new Uint32Array(fcount * 3);
  for (let i = 0; i < fcount; i++) { idx[i * 3] = faces[i][0]; idx[i * 3 + 1] = faces[i][1]; idx[i * 3 + 2] = faces[i][2]; }
  const nrm = nrmIn;
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < vcount; i++) { cx += pos[i * 3]; cy += pos[i * 3 + 1]; cz += pos[i * 3 + 2]; }
  cx /= vcount; cy /= vcount; cz /= vcount;
  const uv = new Float32Array(vcount * 2);
  for (let i = 0; i < vcount; i++) {
    const L = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1;
    nrm[i * 3] /= L; nrm[i * 3 + 1] /= L; nrm[i * 3 + 2] /= L;
    const dx = pos[i * 3] - cx, dy = pos[i * 3 + 1] - cy, dz = pos[i * 3 + 2] - cz;
    const r = Math.hypot(dx, dy, dz) || 1;
    uv[i * 2] = Math.atan2(dz, dx) / (2 * Math.PI) + 0.5;
    uv[i * 2 + 1] = 0.5 - Math.asin(Math.max(-1, Math.min(1, dy / r))) / Math.PI;
  }
  const col = new Uint8Array(vcount * 4).fill(255);
  return { pos, nrm, uv, col, anyColor: false, idx, vcount, fcount };
}

// minimal GLB writer: one mesh, one primitive, optional embedded PNG texture
export function writeGLB(mesh, { texture = null, name = 'mesh', flipUV = false, scale = [1, 1, 1] } = {}) {
  const parts = [], views = [];
  let off = 0;
  const push = (typed, target) => {
    const b = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
    const pad = (4 - (b.length % 4)) % 4;
    views.push({ buffer: 0, byteOffset: off, byteLength: b.length, target });
    parts.push(b); if (pad) parts.push(Buffer.alloc(pad)); off += b.length + pad;
    return views.length - 1;
  };
  const p = new Float32Array(mesh.pos);
  if (scale[0] !== 1 || scale[1] !== 1 || scale[2] !== 1) for (let i = 0; i < p.length; i++) p[i] *= scale[i % 3];
  const u = new Float32Array(mesh.uv);
  if (flipUV) for (let i = 0; i < u.length; i += 2) u[i + 1] = 1 - u[i + 1];
  const vPos = push(p, 34962), vNrm = push(mesh.nrm, 34962), vUV = push(u, 34962), vIdx = push(mesh.idx, 34963);
  const accessors = [];
  const acc = (bufferView, componentType, count, type, minMax) => {
    const a = { bufferView, componentType, count, type };
    if (minMax) { a.min = minMax[0]; a.max = minMax[1]; }
    accessors.push(a); return accessors.length - 1;
  };
  const pmin = [Infinity, Infinity, Infinity], pmax = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.vcount; i++) for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < pmin[k]) pmin[k] = v; if (v > pmax[k]) pmax[k] = v; }
  const aPos = acc(vPos, 5126, mesh.vcount, 'VEC3', [pmin, pmax]);
  const aNrm = acc(vNrm, 5126, mesh.vcount, 'VEC3');
  const aUV = acc(vUV, 5126, mesh.vcount, 'VEC2');
  const aIdx = acc(vIdx, 5125, mesh.fcount * 3, 'SCALAR');
  const attrs = { POSITION: aPos, NORMAL: aNrm, TEXCOORD_0: aUV };
  // vertex colours are deliberately not exported: on textured catalog meshes they tint the
  // texture to black instead of modulating it.
  const gltf = { asset: { version: '2.0', generator: 'render/tools/roblox_mesh.mjs' }, scene: 0,
    scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }],
    meshes: [{ name, primitives: [{ attributes: attrs, indices: aIdx, material: 0 }] }],
    materials: [{ name: 'catalog', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.75, baseColorTexture: texture ? { index: 0 } : undefined }, doubleSided: true }],
    accessors, bufferViews: views, buffers: [{ byteLength: 0 }] };
  if (texture) {
    const img = fs.readFileSync(texture);
    const pad = (4 - (img.length % 4)) % 4;
    views.push({ buffer: 0, byteOffset: off, byteLength: img.length });
    parts.push(img); if (pad) parts.push(Buffer.alloc(pad)); off += img.length + pad;
    gltf.images = [{ bufferView: views.length - 1, mimeType: 'image/png' }];
    gltf.textures = [{ source: 0 }];
    gltf.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
  }
  gltf.buffers[0].byteLength = off;
  const bin = Buffer.concat(parts);
  const js = Buffer.from(JSON.stringify(gltf));
  const jsPad = Buffer.alloc((4 - (js.length % 4)) % 4, 0x20);
  const header = Buffer.alloc(12);
  header.write('glTF', 0); header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + js.length + jsPad.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length + jsPad.length, 0); jh.write('JSON', 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.write('BIN\0', 4);
  return Buffer.concat([header, jh, js, jsPad, bh, bin]);
}
