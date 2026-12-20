// The relief test. A bump map is only real if it changes the picture: this renders the same frame twice,
// once with the stones flat and once with relief, and asserts the two differ measurably. It asserts the
// difference, not a value, and it can fail - run it with --same and both renders use the same setting,
// which must report a failure.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const SAME = process.argv.includes('--same');
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const server = http.createServer((q,res)=>{ const p=path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8620,r));
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
const page = await browser.newPage(); await page.setViewport({ width:540, height:960 });
await page.goto('http://127.0.0.1:8620/films/the-tide-mark/scene.html?scale=1', { waitUntil:'domcontentloaded' });
await page.waitForFunction('window.READY===true', { timeout:120000 });
await page.waitForFunction('window.SCENE && window.SCENE.skyReady===true',{timeout:120000}).catch(()=>{});
const result = await page.evaluate(async (same) => {
  const pose = { t:18, camZ:3, camY:1.9, fov:28, lookY:1.85 };
  const grab = async (bumpScale) => {
    window.SCENE.scene.traverse(m=>{ if(m.isMesh && m.name.startsWith('stone_')) { m.material.bumpScale = bumpScale; m.material.needsUpdate = true; } });
    const url = window.SHOTNOW(pose);
    const img = new Image();
    await new Promise(r=>{ img.onload = r; img.src = url; });
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, img.width, img.height).data;
  };
  const a = await grab(0);
  const b = await grab(same ? 0 : 2.5);
  let sum = 0, n = 0;
  for (let i = 0; i < a.length; i += 4) {
    sum += Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2]);
    n += 3;
  }
  return { mean: sum / n, w: a.length / 4 };
}, SAME);
await browser.close(); server.close();
const ok = result.mean > 0.05;
console.log(`${ok ? 'ok  ' : 'FAIL'}  relief changes the picture: mean channel difference ${result.mean.toFixed(3)} over ${result.w} px (threshold 0.05)`);
process.exit(ok ? 0 : 1);
