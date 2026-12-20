// Per-object pixel guard. A shader that fails to compile is caught in the scene; this catches the
// other way an object leaves the frame: geometry out of shot, a map gone black, a mesh hidden by a
// change nobody meant. It counts the pixels each object owns at quarter resolution and compares them
// with the last accepted build, so a frame that is missing something fails instead of looking plausible.
//
//   node tools/pixelguard.mjs shots.json            compare against the baseline
//   node tools/pixelguard.mjs shots.json --bless    accept the current counts as the baseline
//   node tools/pixelguard.mjs shots.json --tol 0.3  allow a 30 % change before failing
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8613,r));

const args = process.argv.slice(2);
const shotsPath = args.find(a => !a.startsWith('--'));
const bless = args.includes('--bless');
const reasonArg = args.indexOf('--reason');
const reason = reasonArg >= 0 ? args[reasonArg + 1] : null;
const tolArg = args.indexOf('--tol');
const tol = tolArg >= 0 ? Number(args[tolArg + 1]) : 0.25;
const BASE = path.join(ROOT, 'tools/guards/pixels.json');
const shots = JSON.parse(fs.readFileSync(shotsPath, 'utf8'));

const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width:1080, height:1920, deviceScaleFactor:1 });
const pageErrors = [];
page.on('pageerror', e => pageErrors.push(e.message));
await page.goto('http://127.0.0.1:8613/films/the-tide-mark/scene.html?scale=1', { waitUntil:'domcontentloaded' });
await page.waitForFunction('window.READY===true', { timeout:120000 });
await page.waitForFunction('window.SCENE && window.SCENE.skyReady===true', { timeout:120000 }).catch(()=>{});
await new Promise(r=>setTimeout(r,600));

const now = {};
let failed = 0;
for (const s of shots) {
  const key = String(s.n);
  let res;
  try { res = await page.evaluate(o => window.PIXELGUARD(o), s.opts); }
  catch (e) { console.log(`FAIL  shot ${key}: the render threw: ${String(e.message).split('\n')[0]}`); failed++; continue; }
  now[key] = res.pixels;
  const total = Object.values(res.pixels).reduce((a,b)=>a+b,0);
  console.log(`shot ${key}: ${Object.keys(res.pixels).length} objects own ${total} of ${res.width*res.height} px`);
}
if (pageErrors.length) { console.log('FAIL  page errors: ' + pageErrors.slice(0,3).join(' / ')); failed++; }

if (bless) {
  // a guard that re-blesses itself is a rubber stamp with a log. Accepting a new baseline is a
  // deliberate act: it needs a written reason, and the reason is recorded with the commit it was
  // taken at, so the next person can see what was accepted and why.
  if (!reason || reason.length < 10) {
    console.log('refusing to bless without a reason: pass --reason "why this build is the one to hold to"');
    process.exit(1);
  }
  const head = execSync('git rev-parse --short HEAD').toString().trim();
  fs.mkdirSync(path.dirname(BASE), { recursive: true });
  const prev = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE,'utf8')) : {};
  const shotsBase = { ...(prev.shots || {}), ...now };
  const history = [...(prev.history || []), { at: new Date().toISOString(), head, reason }];
  fs.writeFileSync(BASE, JSON.stringify({ shots: shotsBase, history }, null, 1));
  console.log(`blessed ${Object.keys(now).length} shot(s) at ${head}: ${reason}`);
} else if (fs.existsSync(BASE)) {
  const base = JSON.parse(fs.readFileSync(BASE,'utf8')).shots || {};
  for (const key of Object.keys(now)) {
    const b = base[key];
    if (!b) { console.log(`shot ${key}: no baseline (run --bless)`); continue; }
    const lost = [];
    for (const [name, count] of Object.entries(b)) {
      if (count < 20) continue;
      const c = now[key][name] || 0;
      if (c < count * (1 - tol)) lost.push(`${name} ${count} -> ${c}`);
    }
    if (lost.length) { failed++; console.log(`FAIL  shot ${key}: objects lost pixels: ${lost.slice(0,6).join('; ')}${lost.length>6?` (+${lost.length-6})`:''}`); }
    else console.log(`ok    shot ${key}: every object within ${Math.round(tol*100)} % of the last accepted build`);
  }
} else {
  console.log('no baseline yet: run with --bless to accept this build');
}
await browser.close(); server.close();
if (failed) { console.log(`${failed} guard failure(s)`); process.exit(1); }
console.log('pixel guard passed');
