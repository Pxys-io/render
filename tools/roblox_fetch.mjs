// roblox_fetch.mjs - fetch Roblox catalog assets by item ID and cache them on disk.
// Item ID -> model XML -> mesh asset + texture asset. Everything is cached by asset ID so no
// asset is fetched twice, and there is a delay between requests.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';

const OUT = path.resolve(process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'assets/roblox');
const CACHE = path.join(OUT, 'cache');
fs.mkdirSync(CACHE, { recursive: true });
const MANIFEST = path.join(OUT, 'manifest.json');
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { items: {} };
const UA = 'render-asset-vendor/1.0 (offline character study; contact: repo owner)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

function decode(buf) {
  if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) { try { return zlib.gunzipSync(buf); } catch { return buf; } }
  return buf;
}
async function get(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' }, redirect: 'follow' });
      if (r.status === 429 || r.status >= 500) { await sleep(1200 * (i + 1)); continue; }
      if (!r.ok) return { ok: false, status: r.status };
      const ab = await r.arrayBuffer();
      return { ok: true, buf: decode(Buffer.from(ab)) };
    } catch (e) { await sleep(1000 * (i + 1)); }
  }
  return { ok: false, status: 'failed' };
}
async function asset(id) {
  const f = path.join(CACHE, String(id));
  if (fs.existsSync(f)) return { ok: true, buf: fs.readFileSync(f), cached: true };
  const r = await get(`https://assetdelivery.roblox.com/v1/asset/?id=${id}`);
  if (r.ok) fs.writeFileSync(f, r.buf);
  await sleep(220);
  return r;
}
async function details(id) {
  const r = await get(`https://economy.roblox.com/v2/assets/${id}/details`);
  if (!r.ok) return null;
  try { return JSON.parse(r.buf.toString('utf8')); } catch { return null; }
}
const sniff = b => b.length > 8 && b.slice(0, 8).toString() === '<roblox!' ? 'rbxm'
  : b.length > 8 && b.slice(0, 7).toString() === '<roblox' ? 'xml'
  : b.slice(0, 12).toString() === 'version 2.00' ? 'mesh2'
  : b.slice(0, 12).toString() === 'version 1.00' ? 'mesh1'
  : b[0] === 0x89 && b[1] === 0x50 ? 'png' : 'bin';
const refs = xml => [...xml.matchAll(/rbxassetid:\/\/(\d+)/g)].map(m => m[1]);
function tagId(xml, tag, kind = 'Content') {
  const m = xml.match(new RegExp(`<${kind} name="${tag}">([\\s\\S]*?)</${kind}>`));
  if (!m) return null;
  const id = m[1].match(/(\d{4,})/);
  return id ? id[1] : null;
}
function parseModel(xml) {
  const out = { meshId: null, textureId: null, scale: null, attachment: null, name: null, kind: 'model' };
  out.meshId = tagId(xml, 'MeshId');
  out.textureId = tagId(xml, 'TextureId');
  const sc = xml.match(/<Vector3 name="Scale">\s*<X>([-\d.e]+)<\/X>\s*<Y>([-\d.e]+)<\/Y>\s*<Z>([-\d.e]+)<\/Z>/);
  if (sc) out.scale = [Number(sc[1]), Number(sc[2]), Number(sc[3])];
  const nm = xml.match(/<string name="Name">([^<]*)<\/string>/); if (nm) out.name = nm[1];
  const ap = xml.match(/<CoordinateFrame name="AttachmentPoint">([\s\S]*?)<\/CoordinateFrame>/);
  if (ap) {
    const g = k => Number((ap[1].match(new RegExp(`<${k}>([-\\d.e]+)</${k}>`)) || [])[1] || 0);
    out.attachment = { pos: [g('X'), g('Y'), g('Z')], rot: [g('R00'), g('R01'), g('R02'), g('R10'), g('R11'), g('R12'), g('R20'), g('R21'), g('R22')] };
  }
  if (/<Item class="Shirt"/.test(xml)) { out.kind = 'shirt'; out.textureId = tagId(xml, 'ShirtTemplate'); }
  else if (/<Item class="Pants"/.test(xml)) { out.kind = 'pants'; out.textureId = tagId(xml, 'PantsTemplate'); }
  else if (/<Item class="Decal"/.test(xml)) { out.kind = 'decal'; out.textureId = tagId(xml, 'Texture'); }
  else if (/class="SpecialMesh"/.test(xml)) out.kind = 'mesh';
  return out;
}
const ids = (process.argv.find(a => a.startsWith('--ids')) ? process.argv[process.argv.indexOf('--ids') + 1] : '')
  .split(',').map(s => s.trim()).filter(Boolean);

for (const id of ids) {
  if (manifest.items[id] && manifest.items[id].files) { console.log(`${id} cached in manifest`); continue; }
  const r = await asset(id);
  if (!r.ok) { console.error(`${id} FETCH FAILED ${r.status}`); continue; }
  const type = sniff(r.buf);
  const rec = { id: String(id), fetched: new Date().toISOString(), source: `https://www.roblox.com/asset/?id=${id}`, type };
  if (type === 'xml') {
    const xml = r.buf.toString('utf8');
    Object.assign(rec, parseModel(xml));
    const files = {};
    if (rec.meshId) { const m = await asset(rec.meshId); if (m.ok) files.mesh = rec.meshId; }
    if (rec.textureId) { const t = await asset(rec.textureId); if (t.ok) files.texture = rec.textureId; }
    rec.files = files;
  } else if (type === 'mesh2' || type === 'mesh1') { rec.files = { mesh: String(id) }; }
  else if (type === 'png') { rec.files = { texture: String(id) }; }
  const d = await details(id);
  if (d) Object.assign(rec, { name: d.Name, assetTypeId: d.AssetTypeId, creator: d.Creator && d.Creator.Name, creatorId: d.Creator && d.Creator.Id, creatorType: d.Creator && d.Creator.CreatorType, created: d.Created, price: d.PriceInRobux, isLimited: d.IsLimited, description: (d.Description || '').slice(0, 200) });
  manifest.items[id] = rec;
  console.log(JSON.stringify({ id, type, kind: rec.kind, name: rec.name, creator: rec.creator, mesh: rec.files && rec.files.mesh, tex: rec.files && rec.files.texture }));
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
}
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
console.log('items in manifest:', Object.keys(manifest.items).length);
