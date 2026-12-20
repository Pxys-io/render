import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8155,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8155/index.html?scale=0.5&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(tt=>{ const S=window.SCENE; window.renderAt(tt);
  const a=S.qhCast[2]; const rows=[];
  a.group.traverse(o=>{ if(!o.isMesh) return;
    rows.push({n:o.name||'(unnamed)', skinned:!!o.isSkinnedMesh, cast:o.castShadow, recv:o.receiveShadow,
      layerMask:o.layers.mask, culled:o.frustumCulled, mat:o.material&&o.material.type, transparent:o.material&&o.material.transparent,
      depthWrite:o.material&&o.material.depthWrite});
  });
  const sceneLayers={}; S.scene.traverse(o=>{ if(o.isLight) sceneLayers[o.type]=(sceneLayers[o.type]||0)+1; });
  return {rows:rows.slice(0,10), n:rows.length, skinned:rows.filter(r=>r.skinned).length, castOn:rows.filter(r=>r.cast).length, layers:[...new Set(rows.map(r=>r.layerMask))]};
});
console.log(JSON.stringify(out,null,1).slice(0,1400));
await browser.close(); server.close();
