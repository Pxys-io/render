import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8110,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8110/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
for(const t of [74.0,74.8]){
  const r=await page.evaluate((tt)=>{
    const S=window.SCENE, THREE=S.THREE;
    window.renderAt(tt);
    const cam=S.cam; cam.updateMatrixWorld(true);
    const w=S.walker, g=w.group||w; g.updateWorldMatrix(true,true);
    const c=new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
    const ndc=c.clone().project(cam);
    const dir=c.clone().sub(cam.position); const dist=dir.length(); dir.normalize();
    const ray=new THREE.Raycaster(cam.position.clone(), dir, 0.01, dist);
    const hits=ray.intersectObject(S.scene,true).filter(h=>{
      const o=h.object; if(!o.geometry||!o.visible||!o.material) return false;
      if(o.material.opacity===0) return false;
      let n=o; while(n){ if(n===g) return false; n=n.parent; }
      return true;
    });
    return {t:tt, cam:[+cam.position.x.toFixed(2),+cam.position.y.toFixed(2),+cam.position.z.toFixed(2)],
      walker:[+c.x.toFixed(2),+c.y.toFixed(2),+c.z.toFixed(2)], ndc:[+ndc.x.toFixed(2),+ndc.y.toFixed(2),+ndc.z.toFixed(2)],
      dist:+dist.toFixed(2), blocker: hits.length? `${hits[0].object.name||hits[0].object.type}@${hits[0].distance.toFixed(2)}` : 'none'};
  }, t);
  console.log(JSON.stringify(r));
}
await browser.close(); server.close();
