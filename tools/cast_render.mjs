import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd(); const OUT = path.resolve(ROOT, process.argv[2] || '/tmp/cast');
const MIME = { '.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise(r => server.listen(8097, r));
fs.mkdirSync(OUT, { recursive: true });
const b = await puppeteer.launch({ headless: 'new', executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const p = await b.newPage(); await p.setViewport({ width: 420, height: 760, deviceScaleFactor: 2 });
p.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await p.goto('http://127.0.0.1:8097/cast_sheet.html', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.READY===true', { timeout: 60000 });
const out = [];
for (const kind of ['woman', 'man']) for (const view of ['front', 'q34', 'side']) {
  out.push(await p.evaluate(([k, v]) => window.show(k, v, false), [kind, view]));
  await new Promise(r => setTimeout(r, 60));
  await p.screenshot({ path: path.join(OUT, `${kind}_${view}.png`) });
}
for (const kind of ['woman', 'man']) {
  out.push(await p.evaluate(k => window.show(k, 'close', false), kind));
  await new Promise(r => setTimeout(r, 60));
  await p.screenshot({ path: path.join(OUT, `${kind}_close.png`) });
}
for (const kind of ['woman', 'man']) {
  await p.evaluate(k => window.show(k, 'front', true), kind);
  await new Promise(r => setTimeout(r, 60));
  await p.screenshot({ path: path.join(OUT, `${kind}_cut.png`), omitBackground: true });
}
console.log(JSON.stringify(out));
await b.close(); server.close();
