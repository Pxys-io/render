// Render one still per shot of the plate spine, in one page session, so a cut of the whole spine is
// a batch and not fifty page loads.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const DIAG = '/tmp/scene-diag.log';
const server = http.createServer((req,res)=>{
  // a file the scene can write to: a throw that gets swallowed tells you nothing, a line in a file
  // either exists or it does not
  if (req.url.startsWith('/__diag')) {
    try { fs.appendFileSync(DIAG, decodeURIComponent(req.url.slice(7)) + '\n'); } catch (e) {}
    res.writeHead(204); res.end(); return;
  }
  const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8611,r));
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width:1080, height:1920, deviceScaleFactor:1 });
page.on('pageerror', e=>console.error('PAGE ERROR:', e.message));
const RQ = process.env.RENDER_Q || '';
const PAGE = process.env.SCENE || '/films/the-tide-mark/scene.html?scale=1';
await page.goto('http://127.0.0.1:8611' + PAGE + RQ, { waitUntil:'domcontentloaded', timeout:180000 });
await page.waitForFunction('window.READY===true', { timeout:120000 });
await page.waitForFunction('window.SCENE && window.SCENE.skyReady===true',{timeout:120000}).catch(()=>{});
await new Promise(r=>setTimeout(r,600));
const shots = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
fs.mkdirSync('/downloads/spine', { recursive: true });
for (const s of shots) {
  const url = await page.evaluate((o)=>window.SHOTNOW(o), s.opts);
  fs.writeFileSync(`/downloads/spine/shot_${String(s.n).padStart(3,'0')}.png`, Buffer.from(url.split(',')[1],'base64'));
  process.stdout.write(`.${s.n}`);
}
console.log('\nrendered', shots.length);
await browser.close(); server.close();
