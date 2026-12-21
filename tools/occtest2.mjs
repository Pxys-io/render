import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8161,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8161/index.html?scale=1&post=0&strict=0&cb='+Date.now(),{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, T=S.THREE;
  window.renderAt(17.0);
  const cam=S.cam; cam.updateMatrixWorld(true); S.scene.updateMatrixWorld(true);
  const targets=[[-3.62,2.44,22.66],[-5.40,2.43,23.67],[-6.00,2.44,24.94]];
  const rc=new T.Raycaster(); rc.far=60;
  const meshes=[]; S.scene.traverse(o=>{ if(o.isMesh) meshes.push(o); });
  const res=[];
  for(const [x,y,z] of targets){
    const row={at:[x,y,z],rays:[]};
    for(const dy of [1.0,1.8,2.6]){
      const target=new T.Vector3(x,y+dy,z);
      rc.set(cam.position, target.clone().sub(cam.position).normalize()); rc.far=60;
      const h=rc.intersectObjects(meshes,false).filter(o=>{let q=o.object;while(q){if(!q.visible)return false;q=q.parent;}return true;});
      if(!h.length){ row.rays.push({dy,hit:'none'}); continue; }
      const o=h[0].object;
      const chain=[]; let p=o; while(p&&chain.length<5){ chain.push(p.name||p.type); p=p.parent; }
      row.rays.push({dy, d:+h[0].distance.toFixed(2), name:o.name||'(unnamed)', chain:chain.join(' < '), y:+h[0].point.y.toFixed(2)});
    }
    res.push(row);
  }
  return res;
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
