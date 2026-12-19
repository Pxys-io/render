import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8108,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8108/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
for(const t of [12.0,34.0,74.0,77.0]){
  const r=await page.evaluate((tt)=>{
    const S=window.SCENE, THREE=S.THREE;
    window.renderAt(tt);
    const cam=S.cam;
    const out=[];
    const people=[['boy',S.qhCast[0]],['mother',S.qhCast[1]],['father',S.qhCast[2]],['grandad',S.qhCast[3]],['walker',S.walker],['dog',S.dog]];
    for(const [n,o] of people){
      const g=o&&(o.group||o); if(!g) continue;
      g.updateWorldMatrix(true,true);
      const p=new THREE.Vector3(); g.getWorldPosition(p);
      const ndc=p.clone().project(cam);
      out.push(`${n}${g.visible?'':' HIDDEN'}@[${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}] ndc(${ndc.x.toFixed(2)},${ndc.y.toFixed(2)},${ndc.z.toFixed(2)})`);
    }
    return {shot:window.DBG_SHOT(tt).name, cam:[+cam.position.x.toFixed(1),+cam.position.y.toFixed(1),+cam.position.z.toFixed(1)], out};
  }, t);
  console.log(`${t}s ${r.shot} cam=${r.cam.join(',')}\n   `+r.out.join('\n   '));
}
await browser.close(); server.close();
