// What is actually under a pixel. Raycasts the running scene at a screen point and prints the object,
// its material parameters and the light list, so a "black face" can be identified instead of guessed.
//   node tools/probe_endface.mjs 822 1300
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8614,r));
const px = Number(process.argv[2] || 822), py = Number(process.argv[3] || 1300);
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width:1080, height:1920, deviceScaleFactor:1 });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.goto('http://127.0.0.1:8614/films/the-tide-mark/scene.html?scale=1', { waitUntil:'domcontentloaded', timeout:180000 });
await page.waitForFunction('window.READY===true', { timeout:180000 });
await page.evaluate((o) => window.SHOTNOW(o), { t:18, light:'night', camZ:7, camY:1.05, fov:32, lookY:0.85 });
const out = await page.evaluate(([px,py]) => {
  const S = window.SCENE || {};
  const scene = S.scene || S.root || (S.isScene ? S : null);
  const cam = S.camera || S.cam;
  const ndc = { x: (px/1080)*2-1, y: -((py/1920)*2-1) };
  const res = { keys: Object.keys(S), lights: [], hit: null };
  if (scene) scene.traverse(o => { if (o.isLight) res.lights.push({ type:o.type, name:o.name, intensity:o.intensity, color:o.color && o.color.getHexString(), ground: o.groundColor && o.groundColor.getHexString(), pos: o.position && [o.position.x,o.position.y,o.position.z] }); });
  if (scene) {
    const blocks = [];
    scene.traverse(o => {
      if (!o.isMesh || !Array.isArray(o.material) || o.material.length !== 6) return;
      const wp = new o.position.constructor(); o.getWorldPosition(wp);
      if (wp.y < 0.4 || wp.y > 1.4) return;
      blocks.push({ pos:[+wp.x.toFixed(3),+wp.y.toFixed(3),+wp.z.toFixed(3)],
        geo:o.geometry.type, visible:o.visible, cast:o.castShadow, recv:o.receiveShadow,
        mats: o.material.map(m => ({ c: m.color && m.color.getHexString(), map: !!m.map, op: m.opacity,
          tr: m.transparent, side: m.side, rough: m.roughness === undefined ? null : +m.roughness.toFixed(2),
          type: m.type })) });
    });
    res.blocks = blocks.slice(0, 2);
    const silts = [];
    scene.traverse(o => { if (o.isMesh && /silt/i.test(o.name||'')) { const wp=new o.position.constructor(); o.getWorldPosition(wp);
      silts.push({ name:o.name, pos:[+wp.x.toFixed(3),+wp.y.toFixed(3),+wp.z.toFixed(3)], visible:o.visible,
        rot:[+o.rotation.x.toFixed(2),+o.rotation.y.toFixed(2)], renderOrder:o.renderOrder,
        mat:{ type:o.material.type, transparent:o.material.transparent, opacity:o.material.opacity, depthTest:o.material.depthTest } }); } });
    res.silts = silts;
    let texUrl = null;
    scene.traverse(o => { if (o.isMesh && /silt/i.test(o.name||'') && o.material && o.material.map && o.material.map.image && o.material.map.image.toDataURL) texUrl = o.material.map.image.toDataURL(); });
    res.siltTex = texUrl;
  }
  const T = S.THREE || window.THREE;
  if (scene && cam && T) {
    const rc = new T.Raycaster();
    rc.setFromCamera(new T.Vector2(ndc.x, ndc.y), cam);
    const hits = rc.intersectObjects(scene.children, true).filter(h => h.object.visible && h.object.isMesh);
    res.hit = hits.slice(0,3).map(h => {
      const m = Array.isArray(h.object.material) ? h.object.material[h.face.materialIndex] : h.object.material;
      const chain = []; let o = h.object; while (o) { chain.push(o.name || o.type); o = o.parent; }
      const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null;
      return { dist: +h.distance.toFixed(3), name: h.object.name, geo: h.object.geometry.type,
        matIndex: h.face && h.face.materialIndex, mat: m.type, color: m.color && m.color.getHexString(),
        map: !!m.map, roughness: m.roughness, metalness: m.metalness, chain: chain.join('<'),
        normal: n ? [+n.x.toFixed(2),+n.y.toFixed(2),+n.z.toFixed(2)] : null,
        worldPos: [+h.point.x.toFixed(2),+h.point.y.toFixed(2),+h.point.z.toFixed(2)] };
    });
  }
  return res;
}, [px,py]);
const tex = out.siltTex; delete out.siltTex;
console.log(JSON.stringify(out, null, 1));
if (tex) { fs.writeFileSync('/downloads/silt_tex.png', Buffer.from(tex.split(',')[1],'base64')); console.log('TEX WRITTEN'); }
await browser.close(); server.close();
