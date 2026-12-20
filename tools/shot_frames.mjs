// Render one shot as a frame sequence: one page session, the shot's own timeline stepped frame by frame.
//   node tools/shot_frames.mjs <shot.json> <outDir> <fps> <seconds>
// The shot json is the same shape spine.mjs takes; only the first entry is used.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8616,r));
const shots = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const outDir = process.argv[3] || '/downloads/frames';
const fps = Number(process.argv[4] || 12), secs = Number(process.argv[5] || 2);
const s = shots[0];
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width:1080, height:1920, deviceScaleFactor:1 });
page.on('pageerror', e=>console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8616/films/the-tide-mark/scene.html?scale=1', { waitUntil:'domcontentloaded', timeout:180000 });
await page.waitForFunction('window.READY===true', { timeout:180000 });
await page.waitForFunction('window.SCENE && window.SCENE.skyReady===true',{timeout:120000}).catch(()=>{});
fs.mkdirSync(outDir, { recursive: true });
const n = Math.round(fps * secs);
const t0 = Date.now();
for (let i = 0; i < n; i++) {
  const t = (s.opts.t ?? 0) + i / fps;
  // draw the frame in the page, then take it to disk through the CDP screenshot path rather than
  // through a base64 data URL held in memory: the data URL is a 2 MB string per frame on top of the
  // canvas readback, and that is what killed the session after three frames.
  await page.evaluate((o)=>window.SHOTNOW(o), { ...s.opts, t });
  await page.screenshot({ path: path.join(outDir, `f${String(i).padStart(4,'0')}.png`), type:'png' });
  process.stdout.write('.');
}
console.log(`\n${n} frames in ${((Date.now()-t0)/1000).toFixed(1)}s`);
await browser.close(); server.close();
