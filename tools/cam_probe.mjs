import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8102,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8102/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const info=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  window.renderAt(17.6);
  const cam=S.cam; cam.updateMatrixWorld(true);
  const m=S.qhCast[1]; const g=m.group||m; g.updateWorldMatrix(true,true);
  const head=new THREE.Vector3(); g.getWorldPosition(head);
  const p=head.clone(); p.y+=1.6; const ndc=p.clone().project(cam);
  // second render to see if a second call changes anything
  const before={x:cam.position.x,y:cam.position.y,z:cam.position.z,fov:cam.fov};
  window.renderAt(17.6);
  const after={x:cam.position.x,y:cam.position.y,z:cam.position.z,fov:cam.fov};
  return {camPos:before, camAfterSecond:after, headWorld:[+head.x.toFixed(2),+head.y.toFixed(2),+head.z.toFixed(2)],
          ndc:[+ndc.x.toFixed(3),+ndc.y.toFixed(3),+ndc.z.toFixed(3)], fov:cam.fov,
          renderer: S.renderer? {w:S.renderer.domElement.width,h:S.renderer.domElement.height}:null};
});
console.log(JSON.stringify(info));
await new Promise(r=>setTimeout(r,300));
await page.screenshot({path:'/downloads/camprobe.png'});
await browser.close(); server.close();
