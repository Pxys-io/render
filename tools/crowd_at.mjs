import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8111,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8111/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
for(const t of [10.0,12.6,14.0,56.7]){
  const r=await page.evaluate((tt)=>{
    const S=window.SCENE, THREE=S.THREE;
    window.renderAt(tt);
    const vis=S.crowd.filter(c=>(c.group||c).visible);
    const bb=new THREE.Box3();
    let n=0;
    for(const c of vis){ const g=c.group||c; g.updateWorldMatrix(true,true); bb.expandByObject(g); n++; }
    const cam=S.cam;
    const ctr=n?bb.getCenter(new THREE.Vector3()):null;
    const ndc=ctr?ctr.clone().project(cam):null;
    return {t:tt, vis:n, bbMin:n?[+bb.min.x.toFixed(1),+bb.min.y.toFixed(1),+bb.min.z.toFixed(1)]:null,
      bbMax:n?[+bb.max.x.toFixed(1),+bb.max.y.toFixed(1),+bb.max.z.toFixed(1)]:null,
      cam:[+cam.position.x.toFixed(1),+cam.position.y.toFixed(1),+cam.position.z.toFixed(1)],
      ndc:ndc?[+ndc.x.toFixed(2),+ndc.y.toFixed(2),+ndc.z.toFixed(2)]:null};
  }, t);
  console.log(JSON.stringify(r));
}
await browser.close(); server.close();
