// Render one still of THE TIDE MARK's own scene. Same page the film's scene loads in, same camera.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';

const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8601,r));
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width:1080, height:1920, deviceScaleFactor:1 });
page.on('pageerror', e=>console.error('PAGE ERROR:', e.message));
const opts = JSON.parse(process.argv[2] || '[{}]');
await page.goto('http://127.0.0.1:8601/films/the-tide-mark/scene.html?scale=1', { waitUntil:'domcontentloaded' });
await page.waitForFunction('window.READY===true', { timeout:120000 });
await page.waitForFunction('window.SCENE && window.SCENE.skyReady===true',{timeout:120000}).catch(()=>{});
await new Promise(r=>setTimeout(r,600));
for (const o of opts) {
  const url = await page.evaluate((o)=>window.SHOTNOW(o), o);
  const b64 = url.split(',')[1];
  const out = `/downloads/tide_${o.name||'still'}.png`;
  fs.writeFileSync(out, Buffer.from(b64,'base64'));
  const info = await page.evaluate(()=>window.SCENE.wall && {lines:window.SCENE.wall.heights.length});
  console.log('still', out, JSON.stringify(info));
}
await browser.close(); server.close();
