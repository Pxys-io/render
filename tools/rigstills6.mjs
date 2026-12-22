// One frame per rig, from the film's own page, so a rig can be looked at before the cut list uses it.
//   RIGS=/tmp/rigs.json OUT=/tmp/rigs node tools/rigstills6.mjs
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png' };
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8631,r));
const OUT = path.resolve(process.env.OUT || '/tmp/rigs');
fs.mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
page.on('pageerror', e=>console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8631/films/the-sixth-plate/index.html?scale=1', { waitUntil:'domcontentloaded', timeout:120000 });
await page.waitForFunction('window.READY===true || window.ERR', { timeout:120000 });
const rigs = JSON.parse(fs.readFileSync(process.env.RIGS, 'utf8'));
for (const r of rigs) {
  const shot = await page.evaluate((rig) => {
    const S = window.SCENE, T3 = S.THREE, cam = S.cam;
    cam.fov = rig.fov; cam.position.set(...rig.p); cam.lookAt(new T3.Vector3(...rig.look));
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    S.renderer.render(S.scene, cam);
    const g = S.renderer.getContext();
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4);
    g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let s = ''; const CH = 0x8000;
    for (let k = 0; k < px.length; k += CH) s += String.fromCharCode.apply(null, px.subarray(k, k + CH));
    let sum = 0, sum2 = 0, n = 0, mx = 0;
    for (let k = 0; k < px.length; k += 4 * 13) { const v = (px[k]+px[k+1]+px[k+2])/3; sum += v; sum2 += v*v; n++; if (v > mx) mx = v; }
    const mean = sum / n, sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    return { s: btoa(s), w, h, mean: +mean.toFixed(1), sd: +sd.toFixed(2), mx };
  }, r);
  writePng(path.join(OUT, r.name + '.png'), Buffer.from(shot.s, 'base64'), shot.w, shot.h, true);
  console.log(r.name, 'mean', shot.mean, 'sd', shot.sd, 'max', shot.mx);
}
await browser.close(); server.close();
