// Why does the cast lay no shadow on the paving while the kiosk does? Count the cast's meshes
// that are not casting, and report the shadow camera the sun is actually using at this instant.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8107,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8107/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  window.renderAt(30.54);
  S.scene.updateMatrixWorld(true);
  const rows=[];
  S.qhCast.forEach((a,i)=>{
    let on=0, off=0, recv=0, skin=0, names=[];
    a.group.traverse(o=>{ if(!o.isMesh) return;
      if(o.castShadow) on++; else { off++; if(names.length<6) names.push(o.name||'(unnamed)'); }
      if(o.receiveShadow) recv++;
      if(o.isSkinnedMesh) skin++;
    });
    rows.push({actor:i, casting:on, notCasting:off, receive:recv, skinned:skin, sampleOff:names});
  });
  const lights=[];
  S.scene.traverse(o=>{ if(o.isLight && o.castShadow) lights.push({type:o.type, intensity:+o.intensity.toFixed(2),
    pos:[+o.position.x.toFixed(1),+o.position.y.toFixed(1),+o.position.z.toFixed(1)],
    shadow:{map:!!o.shadow.map, size:o.shadow.mapSize.width,
      cam:[o.shadow.camera.left,o.shadow.camera.right,o.shadow.camera.top,o.shadow.camera.bottom,o.shadow.camera.near,o.shadow.camera.far]}}); });
  return {rows, lights};
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
