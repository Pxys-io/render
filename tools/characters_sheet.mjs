// Renders twenty assembled characters, full body, front and side. node tools/characters_sheet.mjs [outdir] [count]
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const OUT = path.resolve(ROOT, process.argv[2] || '/tmp/chars');
const COUNT = Number(process.argv[3] || 20);
const EYES = process.env.EYES || 'pack';
const MIME = { '.html':'text/html', '.js':'text/javascript', '.glb':'model/gltf-binary', '.png':'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
});
await new Promise(r => server.listen(8091, r));
fs.mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ headless: 'new', executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8091/characters_sheet.html', { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.READY===true', { timeout: 120000 });
await page.evaluate(e => { window.EYE_STYLE = e; }, EYES);
const meta = [];
for (let i = 0; i < COUNT; i++) {
  const seed = 1000 + i * 37;
  const info = await page.evaluate(sd => window.setCharacter(sd), seed);
  for (const v of ['front', 'side']) {
    await page.evaluate(vv => { window.setView(vv); }, v);
    await new Promise(r => setTimeout(r, 30));
    await page.screenshot({ path: path.join(OUT, `char_${String(i).padStart(2,'0')}_${v}.png`), type: 'png' });
  }
  meta.push(info);
}
fs.writeFileSync(path.join(OUT, 'chars.json'), JSON.stringify(meta, null, 1));
await browser.close(); server.close();
console.log('done', meta.length, JSON.stringify(meta[0]));
