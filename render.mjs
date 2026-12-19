// Renders a range of frames of THE SECOND MOON at 1080x1920.
// Env: START (inclusive, default 0), END (exclusive, default 569), FPS (default 24), OUT (default frames)
import puppeteer from 'puppeteer';
import http from 'http';
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const START = Number(process.env.START ?? 0);
const END = Number(process.env.END ?? 3072);
const FPS = Number(process.env.FPS ?? 24);
const OUT = path.resolve(ROOT, process.env.OUT ?? 'frames');
const POST = process.env.POST ?? '1';
const AA = process.env.AA ?? '1';
const BUDGET = Number(process.env.BUDGET ?? 0);   // seconds of rendering; stop cleanly before the call is killed
const W = 1080, H = 1920;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, b) => {
    if (e) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(b);
  });
});
await new Promise(r => server.listen(Number(process.env.PORT ?? 8099), r));

fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
         '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--hide-scrollbars']
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto(`http://127.0.0.1:${Number(process.env.PORT ?? 8099)}/index.html?scale=1&post=${POST}&aa=${AA}&strict=${process.env.STRICT ?? '1'}`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.READY===true || window.ERR', { timeout: 120000 });
const err = await page.evaluate(() => window.ERR || null);
if (err) { console.error('SCENE LOAD ERROR:', err); process.exit(1); }

console.log(`rendering frames ${START}..${END - 1} at ${FPS}fps into ${OUT}`);
const t0 = Date.now();
let written = 0;
for (let i = START; i < END; i++) {
  if (BUDGET && (Date.now() - t0) / 1000 > BUDGET) { console.log(`budget reached after ${written} frames`); break; }
  const t = i / FPS;
  await page.evaluate(tt => window.renderAt(tt), t);
  const name = `f_${String(i).padStart(5, '0')}.png`;
  // read the canvas in the same task as the render: page.screenshot() returns a stale buffer,
  // which is how an earlier contact sheet came back with correct captions over the wrong frames
  const dataUrl = await page.evaluate(() => window.SCENE.renderer.domElement.toDataURL('image/png'));
  fs.writeFileSync(path.join(OUT, name), Buffer.from(dataUrl.split(',')[1], 'base64'));
  written++;
  if (i % 20 === 0) console.log('frame', i, 'of', END - 1);
}
await browser.close();
server.close();
console.log('done', written, 'frames, last', START + written - 1);
