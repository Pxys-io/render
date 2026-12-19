import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd(); const OUT = path.resolve(process.argv[2] || '/tmp/rbx');
const MIME = { '.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.json':'application/json' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise(r => server.listen(8098, r));
fs.mkdirSync(OUT, { recursive: true });
const b = await puppeteer.launch({ headless: 'new', executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const p = await b.newPage(); await p.setViewport({ width: 460, height: 820, deviceScaleFactor: 2 });
p.on('requestfailed', r => console.error('REQFAIL', r.url()));
p.on('response', r => { if (r.status() >= 400) console.error('HTTP', r.status(), r.url()); });
p.on('pageerror', e => console.error('PAGE ERROR:', e.message));
p.on('console', m => { if (m.type() === 'error') console.error('CONSOLE:', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:8098/roblox_test.html', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.READY===true', { timeout: 60000 });
const spec = JSON.parse(process.env.SPEC || JSON.stringify({ shirt: '607785314', pants: '398634487', face: '144075659', hair: '2956239660' }));
if (process.env.CAST) {
  const { CAST } = await import('../roblox_cast.js');
  const r = await p.evaluate(([c, cols]) => window.showCast(c, cols), [CAST, Number(process.env.COLS || 10)]);
  await new Promise(r2 => setTimeout(r2, 120));
  await p.screenshot({ path: path.join(OUT, 'cast.png') });
  console.log(JSON.stringify(r));
  await b.close(); server.close(); process.exit(0);
}
const views = process.argv[3] ? process.argv[3].split(',') : ['front','q34','side'];
const out = [];
for (const v of views) {
  out.push(await p.evaluate(([s, v]) => window.show(s, v), [spec, v]));
  await new Promise(r => setTimeout(r, 80));
  await p.screenshot({ path: path.join(OUT, `test_${v}.png`) });
}
console.log(JSON.stringify(out));
await b.close(); server.close();
