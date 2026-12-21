import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8131,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8131/films/the-rule/index.html?scale=1&post=0&strict=0&cb='+Date.now(),{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, T=S.THREE;
  window.renderAt(17.0);
  const cam=S.cam; cam.updateMatrixWorld(true); S.scene.updateMatrixWorld(true);
  const rc=new T.Raycaster(); rc.far=60;
  const seen=new Map();
  for(let px=120; px<=960; px+=60){
    for(let py=40; py<=900; py+=50){
      rc.setFromCamera(new T.Vector2(px/1080*2-1, -(py/1920*2-1)), cam);
      const hits=rc.intersectObjects(S.scene.children,true).filter(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent;}return true;});
      if(!hits.length) continue;
      const o=hits[0].object;
      const key=o.uuid;
      if(seen.has(key)) { seen.get(key).n++; continue; }
      const chain=[]; let p=o; while(p&&chain.length<6){ chain.push((p.name||p.type||'?')+(p.visible===false?'(hidden)':'')); p=p.parent; }
      const b=new T.Box3().setFromObject(o);
      const col=(o.material&&o.material.color)?o.material.color.getHexString():'?';
      const lum=(o.material&&o.material.color)?(o.material.color.r+o.material.color.g+o.material.color.b):9;
      seen.set(key,{name:o.name||'(unnamed)',col:col,lum:+lum.toFixed(2),mat:(o.material&&o.material.name)||'',type:o.type,n:1,
        chain:chain.join(' < '),
        box:{x:[+b.min.x.toFixed(2),+b.max.x.toFixed(2)],y:[+b.min.y.toFixed(2),+b.max.y.toFixed(2)],z:[+b.min.z.toFixed(2),+b.max.z.toFixed(2)]},
        d:+hits[0].distance.toFixed(2)});
    }
  }
  return [...seen.values()].filter(v=>v.lum<0.9).sort((a,b)=>a.d-b.d);
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
