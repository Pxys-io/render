// EVERY SHOT'S MOVE, MEASURED. For each shot it renders the first and last frame and reports the
// camera's distance to the point the shot is aimed at, so a move that drives through its subject is
// a number and not a reading of the picture.
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = '/downloads/render';
const PAGES = process.argv.slice(2);
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.glb':'model/gltf-binary','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); }); });
await new Promise(r => server.listen(8662, r));
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
for (const PAGE of PAGES) {
  const page = await browser.newPage();
  await page.setCacheEnabled(false);
  await page.setViewport({width:540, height:960, deviceScaleFactor:1});
  page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
  await page.goto('http://127.0.0.1:8662' + PAGE, {waitUntil:'domcontentloaded', timeout:120000});
  await page.waitForFunction('window.READY===true', {timeout:120000});
  await page.waitForFunction('window.TIMELINE', {timeout:60000}).catch(()=>{});
  await new Promise(r => setTimeout(r, 1200));
  const rows = await page.evaluate(() => {
    const S = window.SCENE, T3 = S.THREE, out = [];
    for (const s of window.TIMELINE.shots) {
      const a = s.start + 0.001, b = Math.max(a, s.end - 0.002);
      window.renderAt(a); const p0 = S.cam.position.clone();
      const look = new T3.Vector3(s.look ? s.look[0] : 0, 0, 0);
      window.renderAt(b); const p1 = S.cam.position.clone();
      // the aim point of the shot's own rig, not a guess: the rig list is in the page
      const rig = S.RIGS.find(r => r.name === s.rigName) || S.RIGS[s.rig % S.RIGS.length];
      const L = new T3.Vector3(rig.look[0], rig.look[1], rig.look[2]);
      out.push({ i: s.i, rig: rig.name, move: s.move, dur: +s.dur.toFixed(2),
        d0: +p0.distanceTo(L).toFixed(3), d1: +p1.distanceTo(L).toFixed(3),
        p0: [+p0.x.toFixed(2), +p0.y.toFixed(2), +p0.z.toFixed(2)] });
    }
    return out;
  });
  console.log('### ' + PAGE);
  const pulls = rows.filter(r => r.move === 'pull');
  const pushes = rows.filter(r => r.move === 'push');
  for (const r of rows) if (r.move === 'pull' || r.move === 'push') {
    const bad = r.move === 'pull' ? (r.d1 <= r.d0) : (r.d1 >= r.d0);
    if (bad) console.log('WRONG WAY', JSON.stringify(r));
  }
  console.log('pull shots', pulls.length, 'end nearer than they start:', pulls.filter(r => r.d1 <= r.d0).length);
  console.log('push shots', pushes.length, 'end farther than they start:', pushes.filter(r => r.d1 >= r.d0).length);
  console.log('closest approach to the aim point, worst five:', JSON.stringify(rows.slice().sort((x,y)=>Math.min(x.d0,x.d1)-Math.min(y.d0,y.d1)).slice(0,5)));
  await page.close();
}
await browser.close(); server.close();
