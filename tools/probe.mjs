import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8602,r));
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width:1080, height:1920, deviceScaleFactor:1 });
page.on('pageerror', e=>console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8602/films/the-tide-mark/scene.html?scale=1', { waitUntil:'domcontentloaded' });
await page.waitForFunction('window.READY===true', { timeout:120000 });
await new Promise(r=>setTimeout(r,600));
await page.evaluate(()=>window.SHOTNOW({t:18}));
const out = await page.evaluate(()=>{
  const S=window.SCENE; const cam=S.camera; const THREE=S.THREE;
  const rc=new THREE.Raycaster();
  const res={};
  for (const [k,ny] of [['r1680',-0.75],['r1760',-0.83],['r1880',-0.96]]) {
    rc.setFromCamera(new THREE.Vector2(0,ny), cam);
    const hits=rc.intersectObjects(S.scene.children,true).slice(0,3).map(h=>({name:h.object.name||h.object.type, y:+h.point.y.toFixed(3), z:+h.point.z.toFixed(3), d:+h.distance.toFixed(2)}));
    res[k]=hits;
  }
  res.camPos=cam.position.toArray().map(v=>+v.toFixed(2));
  res.camRot=[+cam.rotation.x.toFixed(3),+cam.rotation.y.toFixed(3)];
  res.fov=cam.fov;
  res.kids=S.scene.children.map(o=>o.name||o.type);
  res.water='n/a';
  return res;
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
