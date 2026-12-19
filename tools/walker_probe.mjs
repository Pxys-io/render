import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8109,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8109/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const r=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  window.renderAt(74.8);
  const w=S.walker, g=w.group||w;
  g.updateWorldMatrix(true,true);
  const bb=new THREE.Box3().setFromObject(g);
  const meshes=[]; g.traverse(o=>{ if(o.isMesh) meshes.push({name:o.name,vis:o.visible,mat:(o.material&&o.material.type)}); });
  const cam=S.cam;
  const c=bb.getCenter(new THREE.Vector3()); const ndc=c.clone().project(cam);
  const id=window.IDPASS(74.8);
  const wb=new THREE.Vector3(); g.getWorldPosition(wb);
  const camP=[+cam.position.x.toFixed(2),+cam.position.y.toFixed(2),+cam.position.z.toFixed(2)];
  return {groupPos:[+g.position.x.toFixed(2),+g.position.y.toFixed(2),+g.position.z.toFixed(2)],
          bbMin:[+bb.min.x.toFixed(2),+bb.min.y.toFixed(2),+bb.min.z.toFixed(2)],
          bbMax:[+bb.max.x.toFixed(2),+bb.max.y.toFixed(2),+bb.max.z.toFixed(2)],
          ndc:[+ndc.x.toFixed(2),+ndc.y.toFixed(2),+ndc.z.toFixed(2)],
          meshCount:meshes.length, firstMeshes:meshes.slice(0,6),
          camPos:camP, id: id.subs.filter(s=>s.px>0)};
});
console.log(JSON.stringify(r,null,1));
await browser.close(); server.close();
