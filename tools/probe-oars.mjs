import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8661,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
await page.goto('http://127.0.0.1:8661/films/the-oars-at-night/index.html',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.READY===true',{timeout:120000});
await new Promise(r=>setTimeout(r,1200));
const out=await page.evaluate(()=>{
  const S=window.SCENE, T3=S.THREE, O=window.OARS;
  if(!O) return {err:'no OARS'};
  window.renderAt(116.5);
  window.updatePeople();
  const bb=new T3.Box3().setFromObject(O.boy.group);
  const c=S.cam;
  return { line: window.__shotLine, rig: window.__rigName,
           boyVisible: O.boy.group.visible, boyPos: O.boy.group.position.toArray().map(v=>+v.toFixed(2)),
           bbMin: bb.min.toArray().map(v=>+v.toFixed(2)), bbMax: bb.max.toArray().map(v=>+v.toFixed(2)),
           cam: c.position.toArray().map(v=>+v.toFixed(2)),
           distToFocus: +c.position.distanceTo(new T3.Vector3(-1.90,1.80,4.55)).toFixed(2),
           cast: (window.SET_CAST||[]).length };
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
