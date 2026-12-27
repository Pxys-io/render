// WHY IS A FRAME WHITE. Loads a film page, renders the given times, and reports the camera, the
// clear colour and every object the lens could be inside of, so a blank frame is a name and not a guess.
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = '/downloads/render';
const PAGE = process.argv[2];
const TIMES = (process.argv[3] || '40.5833').split(',').map(Number);
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.glb':'model/gltf-binary','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); }); });
await new Promise(r => server.listen(8661, r));
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page = await browser.newPage();
await page.setCacheEnabled(false);
await page.setViewport({width:1080, height:1920, deviceScaleFactor:1});
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8661' + PAGE, {waitUntil:'domcontentloaded', timeout:120000});
await page.waitForFunction('window.READY===true', {timeout:120000});
await page.waitForFunction('window.TIMELINE', {timeout:60000}).catch(()=>{});
await new Promise(r => setTimeout(r, 1500));
for (const t of TIMES) {
  const out = await page.evaluate((tt) => {
    const S = window.SCENE, T3 = S.THREE;
    window.renderAt(tt);
    const g = S.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
    const px = new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);
    let sum=0,n=0,mx=0; for (let k=0;k<px.length;k+=4*13){ const v=(px[k]+px[k+1]+px[k+2])/3; sum+=v;n++; if(v>mx)mx=v; }
    const cc = S.renderer.getClearColor(new T3.Color());
    const near = [];
    const cp = S.cam.position.clone();
    S.scene.traverse(o => {
      if (!o.visible || !o.isMesh) return;
      const b = new T3.Box3().setFromObject(o);
      const d = b.distanceToPoint(cp);
      if (d < 0.45) near.push({ name: o.name || o.type, d: +d.toFixed(3), mat: o.material && o.material.type,
        col: o.material && o.material.color ? '#'+o.material.color.getHexString() : null,
        op: o.material ? o.material.opacity : null, blend: o.material ? o.material.blending : null });
    });
    const sh = window.TIMELINE ? (window.TIMELINE.shots.find(s => tt >= s.start && tt < s.end) || null) : null;
    return { t: tt, mean: +(sum/n).toFixed(2), mx, clear: '#'+cc.getHexString(),
      bg: S.scene.background ? (S.scene.background.isColor ? '#'+S.scene.background.getHexString() : S.scene.background.type) : null,
      cam: [cp.x,cp.y,cp.z].map(v => +v.toFixed(3)), fov: +S.cam.fov.toFixed(2),
      rig: window.__rigName, shot: sh ? sh.i : null, near: near.slice(0,10), calls: S.renderer.info.render.calls, tris: S.renderer.info.render.triangles };
  }, t);
  console.log(JSON.stringify(out));
}
await browser.close(); server.close();
