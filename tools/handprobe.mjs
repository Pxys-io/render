import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8121,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
await page.goto('http://127.0.0.1:8121/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  window.renderAt(150.0);
  const S=window.SCENE, T=S.THREE, a=S.qhCast[2];
  const res={cam:[+S.cam.position.x.toFixed(2),+S.cam.position.y.toFixed(2),+S.cam.position.z.toFixed(2)], hands:[], legs:[]};
  a.group.traverse(o=>{ if(o.isMesh && /handmesh/i.test(o.name||'')){ const b=new T.Box3().setFromObject(o); const c=b.getCenter(new T.Vector3()); const p=c.clone().project(S.cam); res.hands.push({x:+c.x.toFixed(2),y:+c.y.toFixed(2),z:+c.z.toFixed(2),ndc:[+p.x.toFixed(2),+p.y.toFixed(2)]}); } });
  for(const lg of [a.legL,a.legR]){ const b=new T.Box3().setFromObject(lg); const c=b.min.clone(); const p=c.clone().project(S.cam); res.legs.push({x:+c.x.toFixed(2),y:+c.y.toFixed(2),z:+c.z.toFixed(2),ndc:[+p.x.toFixed(2),+p.y.toFixed(2)]}); }
  return res;
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
