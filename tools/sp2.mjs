import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8119,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8119/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
for(const T of [2.27,30.54]){
  const r=await page.evaluate((t)=>{
    const S=window.SCENE, THREE=S.THREE;
    window.renderAt(t);
    const info={t, shadowEnabled:S.renderer.shadowMap.enabled, shadowType:S.renderer.shadowMap.type,
      casters:0, receivers:0, blobs:0, blobVis:0, blobSample:[], crowd:[], lights:[]};
    S.scene.traverse(o=>{ if(o.isMesh&&o.castShadow) info.casters++; if(o.isMesh&&o.receiveShadow) info.receivers++; });
    S.scene.traverse(o=>{ if(o.userData&&o.userData.contactOnly){ info.blobs++; if(o.visible) info.blobVis++;
      if(info.blobSample.length<4) info.blobSample.push({y:+o.position.y.toFixed(2),x:+o.position.x.toFixed(1),z:+o.position.z.toFixed(1),op:o.material.opacity}); } });
    S.crowd.slice(0,4).forEach(c=>{ const g=c.group; info.crowd.push({vis:g.visible, y:+g.position.y.toFixed(2), x:+g.position.x.toFixed(1), z:+g.position.z.toFixed(1)}); });
    S.scene.traverse(o=>{ if(o.isLight&&o.castShadow) info.lights.push({i:+o.intensity.toFixed(2), p:[o.position.x,o.position.y,o.position.z].map(v=>+v.toFixed(1)), tgt:[o.target.position.x,o.target.position.y,o.target.position.z].map(v=>+v.toFixed(1)), map:!!o.shadow.map}); });
    return info;
  },T);
  console.log(JSON.stringify(r));
}
await browser.close(); server.close();
