// A frame per shot, small and cheap, for the one question the picture gate cannot answer: is every shot
// actually drawn? The gate compares pictures; a black frame compares to nothing. Renders at 270x480 so a
// whole film is a couple of minutes instead of twenty.
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = '/downloads/render';
const PAGE = process.argv[2];
const TL = process.argv[3];
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); });
});
await new Promise(r => server.listen(8662, r));
const shots = JSON.parse(fs.readFileSync(TL, 'utf8')).shots;
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page = await browser.newPage();
await page.setCacheEnabled(false);
await page.setViewport({width:270, height:480, deviceScaleFactor:1});
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8662' + PAGE, {waitUntil:'domcontentloaded', timeout:120000});
await page.waitForFunction('window.READY===true', {timeout:120000});
await new Promise(r => setTimeout(r, 1200));
const rows = [];
// IN BATCHES, FROM NODE. One evaluate over fifty-three renders kept the renderer alive long enough to be
// killed: the target closed mid-sweep and the tool reported a protocol error instead of a number. Six at a
// time, printed as they land, so a crash still leaves the shots before it.
for (let k = 0; k < shots.length; k += 6) {
  const batch = shots.slice(k, k + 6);
  const part = await page.evaluate((list) => {
    const S = window.SCENE, out = [];
    for (const sh of list) {
      const t = (sh.start + sh.end) / 2;
      window.renderAt(t);
      const gl = S.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const px = new Uint8Array(w*h*4); gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
      let sum=0, sum2=0, n=0, mx=0;
      for (let i=0;i<px.length;i+=4){ const v=(px[i]+px[i+1]+px[i+2])/3; sum+=v; sum2+=v*v; n++; if(v>mx)mx=v; }
      const mean=sum/n;
      out.push({ i: sh.i, rig: sh.rigName, line: sh.line, t:+t.toFixed(2), mean:+mean.toFixed(1), sd:+Math.sqrt(Math.max(0,sum2/n-mean*mean)).toFixed(1), mx:+mx.toFixed(0) });
    }
    return out;
  }, batch);
  for (const r of part) rows.push(r);
  console.log('batch ' + k + ' done');
}
rows.sort((a,b) => a.mean - b.mean);
for (const r of rows) console.log(`${String(r.mean).padStart(6)} sd ${String(r.sd).padStart(5)} mx ${String(r.mx).padStart(3)}  shot ${r.i} line ${r.line} ${r.rig} @${r.t}`);
await browser.close(); server.close();
