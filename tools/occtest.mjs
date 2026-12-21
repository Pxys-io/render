import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8151,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8151/index.html?scale=1&post=0&strict=0&cb='+Date.now(),{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, T=S.THREE;
  window.renderAt(17.0);
  const cam=S.cam; cam.updateMatrixWorld(true); S.scene.updateMatrixWorld(true);
  const chars=[];
  for(const c of S.scene.children){ let has=false; c.traverse?.(o=>{ if(o.isMesh && /hairhood/i.test(o.name||'') && o.visible) has=true; }); if(has) chars.push(c); }
  const rc=new T.Raycaster(); rc.far=60;
  const res=[];
  for(const g of chars){
    // does this character have a visible hood in frame?
    let hoodHit=0;
    for(let px=60; px<=1020; px+=30) for(let py=40; py<=1100; py+=30){
      rc.setFromCamera(new T.Vector2(px/1080*2-1, -(py/1920*2-1)), cam);
      const h=rc.intersectObjects(S.scene.children,true).filter(o=>{let q=o.object;while(q){if(!q.visible)return false;q=q.parent;}return true;});
      if(h.length && /hairhood/i.test(h[0].object.name||'')){
        let root=h[0].object; while(root.parent && root.parent!==S.scene) root=root.parent;
        if(root===g) hoodHit++;
      }
    }
    if(!hoodHit) continue;
    const wp=new T.Vector3(); g.getWorldPosition(wp);
    const body=[];
    for(const dy of [1.0,1.6,2.2]){
      const target=new T.Vector3(wp.x, wp.y+dy, wp.z);
      const dir=target.clone().sub(cam.position).normalize();
      rc.set(cam.position, dir); rc.far=60;
      const h=rc.intersectObjects(S.scene.children,true).filter(o=>{let q=o.object;while(q){if(!q.visible)return false;q=q.parent;}return true;});
      let first=null;
      for(const hit of h){
        let root=hit.object; while(root.parent && root.parent!==S.scene) root=root.parent;
        first={own:root===g, name:hit.object.name||'(unnamed)', d:+hit.distance.toFixed(2), rootName:root.name||root.type};
        break;
      }
      body.push({dy, first});
    }
    res.push({hoodPixels:hoodHit, pos:[+wp.x.toFixed(2),+wp.y.toFixed(2),+wp.z.toFixed(2)], body});
  }
  return res;
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
