import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8103,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8103/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const rows=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  window.renderAt(17.6);
  const out=[];
  const people=[['boy',S.qhCast[0]],['mother',S.qhCast[1]],['father',S.qhCast[2]],['grandad',S.qhCast[3]],['walker',S.walker]];
  for(const [n,o] of people){
    const g=o&&(o.group||o); if(!g) continue;
    g.updateWorldMatrix(true,true);
    const p=new THREE.Vector3(); g.getWorldPosition(p);
    const bb=new THREE.Box3().setFromObject(g);
    const c=bb.getCenter(new THREE.Vector3());
    const s=bb.getSize(new THREE.Vector3());
    out.push({who:n, vis:g.visible, group:[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)],
      bbCenter:[+c.x.toFixed(2),+c.y.toFixed(2),+c.z.toFixed(2)],
      offset:+c.clone().sub(p).length().toFixed(2),
      size:[+s.x.toFixed(2),+s.y.toFixed(2),+s.z.toFixed(2)]});
  }
  return out;
});
for(const r of rows) console.log(JSON.stringify(r));
await browser.close(); server.close();
