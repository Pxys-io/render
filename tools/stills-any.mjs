// Render one frame per rig from any page in the repo. Same contract as stills7.mjs: the page sets
// window.READY and window.SCENE, the rig list comes from /tmp/rigs.json, output lands in /tmp/stills.
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT = '/downloads/render';
const PAGE = process.argv[2];
const OUT = process.argv[3] || '/tmp/stills';
if (!PAGE) { console.error('usage: node tools/stills-any.mjs <page path> [out dir]'); process.exit(2); }
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); });
});
await new Promise(r => server.listen(8660, r));
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page = await browser.newPage();
await page.setCacheEnabled(false);   // a stale page renders the last edit's picture and looks like a no-op
await page.setViewport({width:1080, height:1920, deviceScaleFactor:1});
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE:', m.text()); });
await page.goto('http://127.0.0.1:8660' + PAGE, {waitUntil:'domcontentloaded', timeout:120000});
await page.waitForFunction('window.READY===true', {timeout:120000});
fs.mkdirSync(OUT, {recursive:true});
for (const r of JSON.parse(fs.readFileSync('/tmp/rigs.json','utf8'))) {
  const s = await page.evaluate((rig) => {
    const S = window.SCENE, T3 = S.THREE, c = S.cam;
    if (rig.mirror && window.mirrorCamera) { const m = window.mirrorCamera(rig); rig.p = m.p; rig.look = m.look; rig.fov = m.fov; }
    if (rig.sunken && window.sunkenCamera) { const m = window.sunkenCamera(rig); rig.p = m.p; rig.look = m.look; rig.fov = m.fov; }
    if (window.MIRROR) window.MIRROR.visible = !!rig.mirror;
    const wtr = S.scene.getObjectByName('water');
    if (wtr) { wtr.material.transparent = !!(rig.mirror||rig.sunken); wtr.material.opacity = rig.mirror ? 0.52 : (rig.sunken ? 0.85 : 1);
      wtr.material.side = rig.sunken ? S.THREE.DoubleSide : S.THREE.FrontSide; wtr.material.needsUpdate = true; }
    if (window.CURTAIN_FILL) window.CURTAIN_FILL.visible = !!rig.fill;
    if (rig.reach && window.HOUSE && window.HOUSE.mum && window.HOUSE.mum.arms) {
      const a = window.HOUSE.mum.arms[0], b = window.HOUSE.mum.arms[1];
      a.rotation.set(-1.42, 0, 0.40); b.rotation.set(-0.20, 0, -0.16);
    }
    if (rig.state && window.HOUSE) { const st = rig.state === 'curtainOpen' ? 'open' : 'closed';
      window.HOUSE.setCurtains(st); if (window.HOUSE.stageCurtain) window.HOUSE.stageCurtain(st); }
    if (window.SCENE && window.SCENE.scene) { const cf = window.SCENE.scene.getObjectByProperty && null; }
    if (window.SUNLIGHT) window.SUNLIGHT.visible = !!rig.sunken;
    if (rig.sunken) { S.scene.fog = new S.THREE.FogExp2(0x0b1c28, 0.030);
      S.scene.traverse(o => { if (o.userData && o.userData.moored !== undefined) o.visible = false; }); }
    else { S.scene.fog = null; }
    c.fov = rig.fov; c.position.set(...rig.p); c.lookAt(new T3.Vector3(...rig.look));
    c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    if (window.CHAR_FILL) window.CHAR_FILL.position.copy(c.position);
    S.renderer.render(S.scene, c);
    const g = S.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
    const px = new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);
    let str = ''; const CH = 0x8000;
    for (let k = 0; k < px.length; k += CH) str += String.fromCharCode.apply(null, px.subarray(k, k+CH));
    let sum=0,sum2=0,n=0,mx=0;
    for (let k=0;k<px.length;k+=4*13){ const v=(px[k]+px[k+1]+px[k+2])/3; sum+=v; sum2+=v*v; n++; if(v>mx)mx=v; }
    const m=sum/n;
    return { s: btoa(str), w, h, mean:+m.toFixed(1), sd:+Math.sqrt(Math.max(0,sum2/n-m*m)).toFixed(1), mx };
  }, r);
  writePng(path.join(OUT, r.name + '.png'), Buffer.from(s.s, 'base64'), s.w, s.h, true);
  console.log(r.name, 'mean', s.mean, 'sd', s.sd, 'max', s.mx);
}
await browser.close(); server.close();
