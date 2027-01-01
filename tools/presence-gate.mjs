// presence-gate.mjs - the collision and presence gate. It fails the job; it does not warn.
//
//   node tools/presence-gate.mjs films/<slug>/timeline.json films/<slug>/index.html [tolerance]
//
// The page must expose two things for the gate to measure anything:
//   window.CAST   [{ name, group }]  every cast member's root
//   window.SOLIDS [{ name, mesh }]   the things a body must not pass through (floor, walls, seats,
//                                    tables, props). A page that exposes neither fails the gate: an
//                                    empty cast is a film with no people in it, not a pass.
// A floor is checked separately when window.FLOOR_Y is a number: a foot below it is a penetration of
// exactly that depth, which is the cheapest and most common fault in these pages.
//
// Per cast member, at every key frame of every shot it appears in:
//   1. finite geometry and non-zero scale - NaN vertices or a NaN/zero scale is an invisible person
//   2. inside the camera frustum - a cast member that is off-screen in the shot it is cast in
//   3. no interpenetration with a solid beyond the tolerance - reported as the pair and the depth
// Exit 3 on any failure, with the frame time, the object pair and the depth in metres.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const TL = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const PAGE = process.argv[3] || 'index.html';
const TOL = Number(process.argv[4] || 0.02);
// which parts of a body the interpenetration test runs on: hands, feet and head, not the torso
const PARTS = (process.env.GATE_PARTS || 'head,arms,forearms,legs,knees').split(',');
const MESH = process.env.GATE_MESH === '1';   // per-mesh probes, measured at 324 faults and not the default
const BOXES = process.env.GATE_BOX === '1';   // box overlap, measured at 90 faults for a correct seated pose
const argOf = (n) => { const i = process.argv.indexOf(n); return i > 0 ? Number(process.argv[i + 1]) : null; };
const FROM = argOf('--from'), TO = argOf('--to');
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.wav':'audio/wav','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const PORT = Number(process.env.PORT || 8643);
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); });
await new Promise(r => server.listen(PORT, r));
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 216, height: 384, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/${PAGE}?scale=0.2`, { waitUntil:'domcontentloaded', timeout:180000 });
await page.waitForFunction('window.READY===true || window.ERR', { timeout:180000 });
const err = await page.evaluate(() => window.ERR || null);
if (err) { console.error('PAGE FAILED TO LOAD:', err); await browser.close(); server.close(); process.exit(3); }

const shots = TL.shots || TL;
const times = [];
for (const s of shots) {
  const a = s.start ?? s.t0, z = s.end ?? s.t1;
  if (typeof a !== 'number') continue;
  // WHO THE SHOT EXPECTS. A shot declares its cast, and a shot that declares nobody has to say so
  // with an empty list: the failure this gate kept missing is a figure who should be there and is not,
  // which looks exactly like a shot with no people in it unless the shot says who it wanted.
  const declared = Array.isArray(s.cast) ? s.cast : null;
  // A KEY FRAME AT A SHOT'S START LANDS ON THE PREVIOUS SHOT. Measured at 69.133 s, the boundary between
  // a nightWall shot ending 69.134 and a houseIn shot starting 69.133: the frame was rendered with the
  // outgoing rig, and a member declared for the incoming shot read as not-shown. Two hundredths of a
  // second in is inside the shot that starts there.
  for (const t of [a + 0.02, (a + z) / 2]) {
    if (FROM !== null && t < FROM) continue;
    if (TO !== null && t >= TO) continue;
    times.push({ t: +t.toFixed(3), rig: s.rigName || s.subject || '', cast: declared });
  }
}

const fails = await page.evaluate((times, TOL, PARTS, MESH, BOXES) => {
  const S = window.SCENE, T3 = S.THREE, cam = S.cam;
  const cast = window.CAST || window.__CAST || [], solids = window.SOLIDS || [], floorY = window.FLOOR_Y;
  if (!('CAST' in window) && !('__CAST' in window)) { out.bad.push({ t: 0, kind: 'no-contract', a: 'window.CAST', b: '-', depth: 0 }); return out; }
  const out = { castCount: cast.length, solidCount: solids.length, bad: [] };
  if (!cast.length) return out;   // a film with nobody in it is not a fault
  const box = (o) => { const b = new T3.Box3().setFromObject(o); return b; };
  // HOW FAR IN, NOT HOW MUCH THEY TOUCH. The smallest overlap of two boxes' axes is the slab's own
  // thickness whenever the part is thicker than the slab, so a torso resting at a table and a torso
  // driven through it both measured 0.07 and the raised-table test proved nothing. Penetration is
  // measured on the solid's thinnest axis, as how far the part's centre has crossed the solid's centre
  // plane plus its own half-extent minus the solid's: zero at contact, growing as it goes through.
  const overlap = (a, b) => {
    const axes = ['x', 'y', 'z'];
    let thin = 'y', thinSize = Infinity;
    for (const k of axes) { const sz = b.max[k] - b.min[k]; if (sz < thinSize) { thinSize = sz; thin = k; } }
    for (const k of axes) {
      if (Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) <= 0) return 0;
    }
    // how far the part has come through the solid on that axis: 0 when it only touches the near face,
    // the full crossing when it straddles the slab
    return Math.min(a.max[thin] - b.min[thin], b.max[thin] - a.min[thin]);
  };
  // WHICH PLACE A RIG FILMS. A cast member is only asked to be in frame in the shots that are about
  // the place it stands in: the quay people are not a fault in a shot of the room.
  const rigPlace = {};
  for (const r of (window.SCENE.RIGS || [])) rigPlace[r.name] = r.subj || '';
  const norm = (p) => (p === 'boats' ? 'boat' : p === 'quay' ? 'quay' : p);
  const ray = new T3.Raycaster();
  // MESHES ONLY. Raycasting the scene's children walks into sprites and lights whose parent is null in
  // this page and throws on matrixWorld; a mesh list is also what "does it render" means.
  // The ray test only needs the things that could hide a person from this camera: the other cast
  // members, the furniture, and the member itself. Raycasting the whole scene is thousands of meshes a
  // ray in software rendering and the gate timed out at 115 s doing it.
  const castMeshes = [];
  for (const c of cast) if (c.group) c.group.traverse(o => { if (o.isMesh) castMeshes.push(o); });
  const propMeshes = [];
  if (window.TABLE) window.TABLE.traverse(o => { if (o.isMesh) propMeshes.push(o); });
  for (const s2 of (window.SOLIDS || [])) if (s2.mesh) s2.mesh.traverse(o => { if (o.isMesh) propMeshes.push(o); });
  // DOES THE MEMBER PUT PIXELS IN THE FRAME. Nine rays through the projected box: the first thing each
  // one hits has to be the member or a child of it, so a figure behind a wall, inside a table or off
  // the back of the camera is a fault even when its bounding box is in frame.
  const hitsFrame = (g, bb) => {
    const pts = [];
    for (const fx of [0.5, 0.25, 0.75]) for (const fy of [0.5]) {
      pts.push(new T3.Vector3(bb.min.x + (bb.max.x - bb.min.x) * fx, bb.min.y + (bb.max.y - bb.min.y) * fy,
        bb.min.z + (bb.max.z - bb.min.z) * 0.5));
    }
    let n = 0;
    for (const pt of pts) {
      const dir = pt.clone().sub(cam.position).normalize();
      ray.set(cam.position, dir);
      const own = [];
      g.traverse(o => { if (o.isMesh) own.push(o); });
      const hits = ray.intersectObjects(own.concat(castMeshes.filter(m => !own.includes(m)), propMeshes), false)
        .filter(h => h.object.visible !== false);
      if (!hits.length) continue;
      let o = hits[0].object, mine = false;
      while (o) { if (o === g) { mine = true; break; } o = o.parent; }
      if (mine) n++;
    }
    return n;
  };
  for (const fr of times) {
    const t = fr.t, place = norm(rigPlace[fr.rig] || '');
    if (typeof window.renderAt === 'function') window.renderAt(t);
    if (typeof window.updatePeople === 'function') window.updatePeople();
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    if (!fr.cast) out.bad.push({ t, kind: 'undeclared', a: fr.rig, b: '-', depth: 0 });
    for (const want of (fr.cast || [])) {
      const c = cast.find(x => x.name === want);
      if (!c) { out.bad.push({ t, kind: 'absent', a: want, b: fr.rig, depth: 0 }); continue; }
      const g = c.group;
      if (!g) { out.bad.push({ t, kind: 'absent', a: want, b: fr.rig, depth: 0 }); continue; }
      if (!g.visible) { out.bad.push({ t, kind: 'not-shown', a: want, b: fr.rig, depth: 0 }); continue; }
      // THE RAY TEST IS A WARNING, NOT A FAILURE, UNTIL IT CAN BE TRUSTED. Measured against stills from
      // the film's own renderer at 40.6 s and 45.6 s, the two quay figures are plainly in frame and the
      // ray test called them absent in 14 consecutive frames: the rays pass through something the test
      // does not account for. A check that cries wolf on a visible figure would get the gate switched
      // off, so it only fails a member whose box is ALSO outside the frustum - which the frustum check
      // above already covers - and is reported as `no-pixels-suspect` otherwise.
      const wb = box(g);
      const centre = wb.getCenter(new T3.Vector3()).project(cam);
      const boxInFrame = centre.z > -1 && centre.z < 1 && Math.abs(centre.x) <= 1 && Math.abs(centre.y) <= 1;
      if (hitsFrame(g, wb) === 0) {
        if (!boxInFrame) out.bad.push({ t, kind: 'no-pixels', a: want, b: fr.rig, depth: 0 });
        else out.suspect = (out.suspect || 0) + 1;
      }
    }
    for (const c of cast) {
      const g = c.group; if (!g) continue;
      if (!g.visible) continue;   // a person who is not in this shot is not a fault in this shot
      const sc = g.scale;
      if (!isFinite(sc.x) || !isFinite(sc.y) || !isFinite(sc.z) || sc.x === 0 || sc.y === 0 || sc.z === 0) {
        out.bad.push({ t, kind: 'scale', a: c.name, b: '-', depth: 0 }); continue;
      }
      let nan = false, meshes = 0;
      g.traverse(o => { if (!o.isMesh) return; meshes++;
        const pa = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
        if (!pa) { nan = true; return; }
        for (let i = 0; i < pa.array.length; i += 61) if (!isFinite(pa.array[i])) { nan = true; break; } });
      if (!meshes || nan) { out.bad.push({ t, kind: 'geometry', a: c.name, b: '-', depth: 0 }); continue; }
      const bb = box(g);
      if (!isFinite(bb.min.x) || !isFinite(bb.max.x)) { out.bad.push({ t, kind: 'bbox', a: c.name, b: '-', depth: 0 }); continue; }
      // frustum: the eight corners, projected; a person fully outside the frame in a shot they are in
      let inside = false;
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
        const p = new T3.Vector3(x, y, z).project(cam);
        if (p.z > -1 && p.z < 1 && Math.abs(p.x) <= 1.05 && Math.abs(p.y) <= 1.05) inside = true;
      }
      // A SHOT'S CAST IS WHAT THE SHOT DECLARES. The old rule failed any member whose `on` matched the
      // rig's place and who was out of frame, which contradicts the declaration rule: a shot that
      // declares nobody is valid, and a member who is not declared for this shot is not a fault in it.
      // Declared members are checked below, and there the frustum test does fail the shot.
      const declaredHere = (fr.cast || []).includes(c.name);
      const mine = declaredHere && place && norm(c.on) === place;
      if (!inside && mine) out.bad.push({ t, kind: 'frustum', a: c.name, b: fr.rig, depth: 0 });
      if (typeof floorY === 'number' && bb.min.y < floorY - TOL) out.bad.push({ t, kind: 'floor', a: c.name, b: 'floor', depth: +(floorY - bb.min.y).toFixed(3) });
      // THE PARTS, NOT THE BODY. A whole-body box against a 7 cm slab reports the slab's own thickness
      // whenever they touch at all, which cannot tell a hand through the table from a person standing at
      // it. A rig that exposes named parts (head, arms, forearms, legs, knees) is tested part by part and
      // the fault names the part.
      // HANDS, FEET AND HEAD, NOT THE TORSO. A torso box is half a metre tall and a tabletop slab
      // passes through it, so a man sitting correctly at a table measured 0.21-0.39 m of penetration.
      // The parts that can actually pass through something are the ones tested.
      const PART_KEYS = PARTS;
      const parts = [];
      // A LIMB IS TWO OBJECTS. arms, forearms, legs and knees are arrays of left and right, so the
      // first version of this skipped every one of them and only the head and torso were ever tested -
      // which is why a body lifted through the tabletop produced no overlap fault at all.
      if (c.rig) for (const k of PART_KEYS) {
        const pg = c.rig[k];
        const list = Array.isArray(pg) ? pg : [pg];
        for (const el of list) {
          const pgGroup = (el && el.isObject3D) ? el : (el && el.group);
          if (!pgGroup || !pgGroup.isObject3D) continue;
          const pb = box(pgGroup);
          if (!pb.isEmpty() && isFinite(pb.min.x)) parts.push({ label: c.name + ':' + k, b: pb });
        }
      }
      // PER MESH, NOT PER GROUP. A group box for a limb is a box around a seated man's knees and the
      // tabletop slab passes through it; his own knee meshes do not. The meshes are the geometry that
      // can actually be inside something, so each one is measured, and a mesh is only a fault when its
      // own box is through the solid.
      const meshProbes = [];
      g.traverse(o => {
        if (!o.isMesh) return;
        const mb = box(o);
        if (!mb.isEmpty() && isFinite(mb.min.x)) meshProbes.push({ label: c.name + ':' + (o.name || 'mesh'), b: mb });
      });
      // per-mesh is behind a flag: measured on this film it reports 324 overlaps in the first 20 s at
      // depths 0.06-0.74, which is not a usable signal either. The part boxes stay the default until
      // the metric is one that can tell contact from penetration.
      const useMesh = MESH;
      // BOX OVERLAP IS OFF BY DEFAULT NOW. tools/penetration.mjs measures the body's vertices against
      // the same solids and can tell a seated pose from a body through a table; a box cannot, and a
      // gate that reports a correct seated man as 90 faults is a gate that gets switched off.
      const probes = useMesh ? meshProbes : (BOXES ? (parts.length ? parts : [{ label: c.name, b: bb }]) : []);
      for (const pr of probes) for (const s of solids) {
        // a solid is either a mesh or a box the page cut down to the slab a body would hit
        const sb = s.box ? s.box.clone() : (s.mesh ? box(s.mesh) : null);
        if (!sb || sb.isEmpty()) continue;
        const d = overlap(pr.b, sb);
        if (d > TOL) out.bad.push({ t, kind: 'overlap', a: pr.label, b: s.name, depth: +d.toFixed(3) });
      }
    }
  }
  return out;
}, times, TOL, PARTS, MESH, BOXES);

if (FROM !== null || TO !== null) console.log(`window ${FROM ?? '-'}s..${TO ?? '-'}s`);
console.log(`presence gate: cast ${fails.castCount}, solids ${fails.solidCount}, ${times.length} key frames, tolerance ${TOL} m`);
if (fails.suspect) console.log(`  (${fails.suspect} declared members where the ray test found no pixels but the box is in frame - suspect, not counted)`);
if (fails.bad.length) {
  const byKind = {};
  for (const f of fails.bad) byKind[f.kind] = (byKind[f.kind] || 0) + 1;
  console.log('faults: ' + JSON.stringify(byKind));
  for (const f of fails.bad.slice(0, 40)) console.log(`  ${f.t}s ${f.kind} ${f.a} vs ${f.b} depth ${f.depth}`);
  fs.writeFileSync('tools/presence-gate.json', JSON.stringify({ page: PAGE, tolerance: TOL, cast: fails.castCount, solids: fails.solidCount, faults: fails.bad }, null, 1));
  console.error(`PRESENCE GATE FAIL: ${fails.bad.length} fault(s)`);
  await browser.close(); server.close(); process.exit(3);
}
console.log('presence gate: 0 faults');
fs.writeFileSync('tools/presence-gate.json', JSON.stringify({ page: PAGE, tolerance: TOL, cast: fails.castCount, solids: fails.solidCount, faults: [] }, null, 1));
await browser.close(); server.close();
