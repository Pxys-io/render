// Ask a film page a question about its own scene and print the answer as JSON.
// usage: node tools/probe-geo.mjs <page> '<js expression returning JSON-able value>'
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = '/downloads/render';
const PAGE = process.argv[2]; const EXPR = process.argv[3];
if (!PAGE || !EXPR) { console.error('usage: node tools/probe-geo.mjs <page> <expr>'); process.exit(2); }
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); });
});
await new Promise(r => server.listen(8661, r));
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page = await browser.newPage();
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8661' + PAGE, {waitUntil:'domcontentloaded', timeout:120000});
await page.waitForFunction('window.READY===true', {timeout:120000});
await new Promise(r => setTimeout(r, 1200));
try { console.log(JSON.stringify(await page.evaluate(EXPR), null, 1)); }
catch (e) { console.error('EVAL ERROR:', e.message); }
await browser.close(); server.close();
