import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8141,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8141/index.html?scale=1&post=0&strict=0&cb='+Date.now(),{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const info=await page.evaluate(()=>{
  const S=window.SCENE, T=S.THREE;
  window.renderAt(17.0);
  const cam=S.cam; cam.updateMatrixWorld(true); S.scene.updateMatrixWorld(true);
  const rc=new T.Raycaster(); rc.far=60;
  const report=[];
  // which AuxScene clones have a hood inside the top band of the frame?
  const hits=new Map();
  for(let px=60; px<=1020; px+=40){
    for(let py=40; py<=1100; py+=40){
      rc.setFromCamera(new T.Vector2(px/1080*2-1, -(py/1920*2-1)), cam);
      const h=rc.intersectObjects(S.scene.children,true).filter(o=>{let q=o.object;while(q){if(!q.visible)return false;q=q.parent;}return true;});
      if(!h.length) continue;
      const o=h[0].object;
      if(!/hairhood/i.test(o.name||'')) continue;
      let root=o; while(root.parent && root.parent!==S.scene) root=root.parent;
      hits.set(root.uuid,(hits.get(root.uuid)||0)+1);
    }
  }
  const roots=[...hits.entries()].map(([u,n])=>({u,n}));
  for(const r of roots){
    const g=S.scene.getObjectByProperty('uuid', r.u);
    const wp=new T.Vector3(); g.getWorldPosition(wp);
    report.push({u:r.u,hits:r.n, pos:[+wp.x.toFixed(2),+wp.y.toFixed(2),+wp.z.toFixed(2)], name:g.name||g.type, kids:g.children.length});
  }
  return report;
});
console.log(JSON.stringify(info,null,1));
// hide those roots and render
await page.evaluate((uuids)=>{
  const S=window.SCENE;
  for(const u of uuids){ const g=S.scene.getObjectByProperty('uuid',u); if(g) g.visible=false; }
  window.renderAt(17.0);
  S.renderer.render(S.scene,S.cam);
}, info.map(r=>r.u));
await page.screenshot({path:'/downloads/hood_hidden.png'});
await browser.close(); server.close();
