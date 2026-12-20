import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT = '/downloads/render';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise(r => server.listen(8599, r));
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
const page = await browser.newPage(); await page.setViewport({ width: 1080, height: 1920 });
page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 300)));
await page.goto('http://127.0.0.1:8599/tools/walltest.html', { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.READY===true', { timeout: 60000 });
const shots = JSON.parse(process.argv[2] || '[{"name":"full","camZ":7.2,"camY":1.75,"fov":34}]');
for (const s of shots) {
  const r = await page.evaluate(o => window.SHOT(o), s);
  writePng('/downloads/wall_' + s.name + '.png', Buffer.from(r.png, 'base64'), r.w, r.h, true);
  console.log('shot', s.name, r.w + 'x' + r.h, 'lines', r.lines);
}
await browser.close(); server.close();
