import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd(); const OUT = '/tmp/rig';
const MIME = { '.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise(r => server.listen(8095, r));
fs.mkdirSync(OUT, { recursive: true });
const b = await puppeteer.launch({ headless: 'new', executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const p = await b.newPage(); await p.setViewport({ width: 360, height: 640 });
p.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await p.goto('http://127.0.0.1:8095/rig_test.html', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.READY===true', { timeout: 120000 });
console.log('clips', await p.evaluate(() => window.clips));
const shots = [['Walk',0],['Walk',0.25],['Walk',0.5],['Walk',0.75],['Run',0.2],['Idle',0.3]];
const info = [];
for (const [name, t] of shots) {
  info.push(await p.evaluate(([n, tt]) => window.play(n, tt), [name, t]));
  await p.screenshot({ path: path.join(OUT, `${name}_${String(t).replace('.','_')}.png`) });
}
console.log(JSON.stringify(info));
await b.close(); server.close();
