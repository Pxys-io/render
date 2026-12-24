// Does each shot move? First frame against last frame, through the page's own render path.
//   node tools/measure-moves.mjs films/<slug>/timeline.json films/<slug>/index.html [count]
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = '/downloads/render';
const [TL, PAGE, LIMIT] = [process.argv[2], process.argv[3], Number(process.argv[4] || 0)];
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); });
});
await new Promise(r => server.listen(8673, r));
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page = await browser.newPage();
await page.setViewport({width:270, height:480, deviceScaleFactor:1});
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8673' + (PAGE.startsWith('/') ? PAGE : '/' + PAGE), {waitUntil:'domcontentloaded', timeout:120000});
await page.waitForFunction('window.READY===true', {timeout:120000});
const tlObj = JSON.parse(fs.readFileSync(TL, 'utf8'));
await page.evaluate((o) => { if (window.__setTimeline) window.__setTimeline(o); }, tlObj);
let shots = tlObj.shots;
if (LIMIT) shots = shots.slice(0, LIMIT);
const rows = [];
for (const sh of shots) {
  const grab = (t) => page.evaluate((tt) => {
    const S = window.SCENE; window.renderAt(tt);
    const g = S.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
    const px = new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);
    const out = []; for (let k=0;k<px.length;k+=4*17) out.push(px[k]*0.299+px[k+1]*0.587+px[k+2]*0.114);
    return out;
  }, t);
  const a = await grab(sh.start + 0.04), b = await grab(sh.end - 0.04);
  let s = 0; const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) s += Math.abs(a[i] - b[i]);
  rows.push({ i: sh.i, line: sh.line, rig: sh.rigName, move: sh.move, dur: +sh.dur.toFixed(2), mad: +(s / n).toFixed(2) });
}
await browser.close(); server.close();
const mads = rows.map(r => r.mad);
const mean = mads.reduce((a, b) => a + b, 0) / mads.length;
const sorted = [...mads].sort((a, b) => a - b);
console.log(`shots ${rows.length}  mean ${mean.toFixed(2)}  median ${sorted[Math.floor(sorted.length/2)].toFixed(2)}  min ${Math.min(...mads).toFixed(2)}  max ${Math.max(...mads).toFixed(2)}`);
console.log('under 2.0: ' + mads.filter(v => v < 2).length + '   under 4.0: ' + mads.filter(v => v < 4).length);
for (const r of rows) console.log(`  ${String(r.i).padStart(2)} ${r.rig.padEnd(12)} ${String(r.move).padEnd(5)} ${r.dur}s  mad ${r.mad}`);
