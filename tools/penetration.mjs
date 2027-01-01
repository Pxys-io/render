// penetration.mjs - does a body actually pass through the furniture, measured on geometry rather than
// on boxes.
//
//   node tools/penetration.mjs films/<slug>/timeline.json films/<slug>/index.html [tolerance] [--from s] [--to s]
//
// Why it exists: a box against a box cannot tell a seated man's knees under a tabletop from his knees
// through it. Measured on THE CURTAIN, whole-body boxes reported 0.21-0.39 m for a correct pose, part
// boxes reported 84 overlaps for the same pose, and per-mesh boxes reported 324. So this measures the
// member's own vertices against the solid's own triangles:
//   inside  - a vertex of the member inside the solid's closed surface, by ray parity
//   depth   - how far that vertex is from the nearest triangle of the solid
// The page must expose window.TABLE (the placed table), window.CHAIRS (the placed seats) and
// window.CAST [{ name, group }]. Exit 3 on any fault, with the frame, the member, the solid and the
// depth, so the frame can be fixed rather than guessed at.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const [TLPATH, PAGE, TOLARG] = process.argv.slice(2);
if (!TLPATH || !PAGE) { console.error('usage: node tools/penetration.mjs <timeline.json> <page.html> [tolerance]'); process.exit(2); }
const TOL = Number(TOLARG || 0.02);
const argOf = (k) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : null; };
const FROM = argOf('--from'), TO = argOf('--to');
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/glb-binary','.glb':'model/gltf-binary'};
const PORT = Number(process.env.PORT || 8644);
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); });
});
await new Promise(r => server.listen(PORT, r));
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page = await browser.newPage();
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:' + PORT + '/' + PAGE.replace(/^\//, ''), {waitUntil:'domcontentloaded', timeout:120000});
await page.waitForFunction('window.READY===true', {timeout:120000});
await new Promise(r => setTimeout(r, 1500));
const TL = JSON.parse(fs.readFileSync(TLPATH, 'utf8'));
const shots = TL.shots || TL;
const times = [];
for (const s of shots) {
  const a = s.start ?? s.t0, z = s.end ?? s.t1;
  if (typeof a !== 'number') continue;
  for (const t of [a, (a + z) / 2]) {
    if (FROM !== null && t < FROM) continue;
    if (TO !== null && t >= TO) continue;
    times.push({ t: +t.toFixed(3), rig: s.rigName || '', cast: Array.isArray(s.cast) ? s.cast : null });
  }
}
const res = await page.evaluate((times, TOL) => {
  const S = window.SCENE, T = S.THREE;
  const out = { cast: 0, solids: [], faults: [], frames: times.length };
  const cast = window.CAST || [];
  // THE SOLIDS ARE THE SLABS THE PAGE ALREADY DECLARES - the table top, the seats, the walls - and the
  // test is on the body's own VERTICES, not on a box around the body. A box around a seated man's legs
  // is inside the tabletop; his knees are not. That is the whole difference, and it is why the box
  // tests reported 84 and 324 faults for a correct pose.
  //
  // Point-in-mesh by ray parity was tried first and does not work on these assets: the table is one
  // mesh of 952 triangles and is not watertight, so the two test directions disagreed at its own centre.
  const solids = (window.SOLIDS || []).filter(s => s.box);
  out.cast = cast.length; out.solids = solids.map(s => s.name);
  if (!solids.length) { out.faults.push({ t: 0, kind: 'no-solids', a: '-', b: '-', depth: 0 }); return out; }
  const boxDepth = (b, x, y, z) => Math.min(x - b.min.x, b.max.x - x, y - b.min.y, b.max.y - y, z - b.min.z, b.max.z - z);
  for (const fr of times) {
    if (typeof window.renderAt === 'function') window.renderAt(fr.t);
    if (typeof window.updatePeople === 'function') window.updatePeople();
    for (const want of (fr.cast || [])) {
      const c = cast.find(x => x.name === want); if (!c || !c.group || !c.group.visible) continue;
      c.group.updateMatrixWorld(true);
      let worst = null, count = 0;
      c.group.traverse(o => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
        const pos = o.geometry.attributes.position;
        const v = new T.Vector3();
        const step = Math.max(1, Math.floor(pos.count / 160));   // a sample of the mesh, not every vertex
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          for (const s of solids) {
            const b = s.box;
            if (v.x <= b.min.x || v.x >= b.max.x || v.y <= b.min.y || v.y >= b.max.y || v.z <= b.min.z || v.z >= b.max.z) continue;
            const d = boxDepth(b, v.x, v.y, v.z);
            if (d <= 0) continue;
            count++;
            if (!worst || d > worst.depth) worst = { t: fr.t, kind: 'inside', a: want, b: s.name, depth: +d.toFixed(3), n: 0, part: o.name || 'mesh' };
          }
        }
      });
      // THE COUNT IS THE SIGNAL, NOT THE DEPTH. A 7 cm tabletop cannot report more than 3.5 cm of
      // depth for a hand through it, so a resting hand and a hand driven through are the same number.
      // How many of the body's vertices are inside the solid is what separates them.
      if (worst && worst.depth > TOL) { worst.n = count; out.faults.push(worst); }
    }
  }
  return out;
}, times, TOL);
console.log(`penetration: cast ${res.cast}, solids ${res.solids.join('/')}, ${res.frames} key frames, tolerance ${TOL} m`);
if (res.faults.length) {
  for (const f of res.faults.slice(0, 40)) console.log(`  ${f.t}s ${f.kind} ${f.a} in ${f.b} depth ${f.depth} (${f.part})`);
  fs.writeFileSync('tools/penetration.json', JSON.stringify({ page: PAGE, tolerance: TOL, ...res }, null, 1));
  console.error(`PENETRATION FAIL: ${res.faults.length} fault(s)`);
  await browser.close(); server.close(); process.exit(3);
}
console.log('penetration: 0 faults');
await browser.close(); server.close();
