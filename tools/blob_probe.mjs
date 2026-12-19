import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8123,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8123/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate((t)=>{
  const S=window.SCENE, THREE=S.THREE;
  window.renderAt(t);
  const res=[];
  const rc=new THREE.Raycaster();
  const blobs=[]; S.scene.traverse(o=>{ if(o.userData&&o.userData.contactOnly) blobs.push(o); });
  const vis=blobs.filter(b=>b.visible);
  for(const b of vis.slice(0,6)){
    const p=b.position.clone().project(S.cam);
    res.push({pos:[b.position.x,b.position.y,b.position.z].map(v=>+v.toFixed(2)),
      scale:[+b.scale.x.toFixed(2),+b.scale.z.toFixed(2)], op:b.material.opacity, map:!!b.material.map,
      ndc:[+p.x.toFixed(2),+p.y.toFixed(2)], renderOrder:b.renderOrder, depthTest:b.material.depthTest});
  }
  return {t, blobs:blobs.length, vis:vis.length, sample:res, cam:[S.cam.position.x,S.cam.position.y,S.cam.position.z].map(v=>+v.toFixed(1))};
},2.27);
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
