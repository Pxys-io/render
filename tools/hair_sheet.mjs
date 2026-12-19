// Renders the hair contact sheet: every style on the standard head, front and three-quarter.
// Usage: node tools/hair_sheet.mjs [outdir]
import puppeteer from 'puppeteer';
import http from 'http';
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const OUT = path.resolve(ROOT, process.argv[2] || '/tmp/hs');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
});
await new Promise(r => server.listen(8097, r));
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  headless: 'new',
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--hide-scrollbars']
});
const page = await browser.newPage();
await page.setViewport({ width: 520, height: 520, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') console.error('CONSOLE:', m.text()); });
await page.goto('http://127.0.0.1:8097/hair_sheet.html', { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.READY===true', { timeout: 90000 });
const styles = await page.evaluate(() => window.styles());
fs.writeFileSync(path.join(OUT, 'styles.json'), JSON.stringify(styles, null, 1));
console.log('styles', styles.length);
for (let i = 0; i < styles.length; i++) {
  const s = styles[i];
  const seed = 11 + i * 7;
  for (const view of ['front', 'q34', 'back']) {
    await page.evaluate((id, v, sd) => { window.setStyle(id, sd, 'regular', false); window.setView(v); window.renderOnce(); }, s.id, view, seed);
    await new Promise(r => setTimeout(r, 60));
    await page.screenshot({ path: path.join(OUT, `${s.id}__${view}.png`), type: 'png' });
  }
  console.log('shot', s.id);
}
await browser.close();
server.close();
console.log('done');
