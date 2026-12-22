// What each lens is actually pointed at, before a frame is spent on it.
// For every rig: cast a grid of rays through the frame and report which named part owns the picture,
// how much of the frame it covers, and how far away it is. A rig whose frame is owned by a chair back
// or a wall is not a shot, whatever the cut list says.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png' };
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8622,r));
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 1 });
page.on('pageerror', e=>console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8622/films/the-sixth-plate/index.html?scale=0.3', { waitUntil:'domcontentloaded', timeout:120000 });
await page.waitForFunction('window.READY===true || window.ERR', { timeout:120000 });
const ovr = process.env.RIGS ? JSON.parse(fs.readFileSync(process.env.RIGS,'utf8')) : null;
if (ovr) await page.evaluate(r => { window.__RIGS_OVERRIDE = r; }, ovr);
const out = await page.evaluate(() => {
  const S = window.SCENE, T3 = S.THREE;
  const rigs = window.__RIGS_OVERRIDE || S.RIGS || window.RIGS;
  const rc = new T3.Raycaster();
  const res = [];
  for (const r of rigs) {
    const cam = S.cam.clone();
    cam.fov = r.fov; cam.position.set(...r.p); cam.lookAt(new T3.Vector3(...r.look));
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const counts = {}; let n = 0; const dists = [];
    for (let iy = 0; iy < 12; iy++) for (let ix = 0; ix < 7; ix++) {
      const ndc = new T3.Vector2((ix + 0.5) / 7 * 2 - 1, 1 - (iy + 0.5) / 12 * 2);
      rc.setFromCamera(ndc, cam);
      const hits = rc.intersectObjects(S.scene.children, true).filter(h => h.object.visible && h.object.type !== 'PointLight');
      n++;
      if (!hits.length) { counts['(nothing)'] = (counts['(nothing)'] || 0) + 1; continue; }
      let o = hits[0].object, nm = '';
      while (o && !nm) { nm = o.name || ''; o = o.parent; }
      nm = nm || hits[0].object.type;
      counts[nm] = (counts[nm] || 0) + 1; dists.push(hits[0].distance);
    }
    dists.sort((a, b) => a - b);
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    res.push({ rig: r.name, subj: r.subj, owner: top[0][0], share: +(top[0][1] / n).toFixed(2),
      dist: dists.length ? +dists[Math.floor(dists.length / 2)].toFixed(2) : null,
      seen: top.slice(0, 5).map(([k, v]) => k + ':' + (v / n).toFixed(2)) });
  }
  return res;
});
for (const r of out) console.log(JSON.stringify(r));
await browser.close(); server.close();
