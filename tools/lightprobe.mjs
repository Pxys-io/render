import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8148,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8148/index.html?scale=0.5&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||100.5);
const out=await page.evaluate(tt=>{ const S=window.SCENE,T3=S.THREE; window.renderAt(tt);
  const lights=[]; S.scene.traverse(o=>{ if(o.isLight && o.visible && o.intensity>0.01){
    const w=new T3.Vector3(); o.getWorldPosition(w);
    lights.push({type:o.type, i:+o.intensity.toFixed(1), pos:[+w.x.toFixed(1),+w.y.toFixed(1),+w.z.toFixed(1)], parent:o.parent?o.parent.name||o.parent.type:'?'});
  }});
  // what mesh sits within 0.6 units of each light
  const near=[];
  for(const L of lights){
    const p=new T3.Vector3(...L.pos); let best=null;
    S.scene.traverse(o=>{ if(!o.isMesh||!o.visible) return; const b=new T3.Box3().setFromObject(o); if(!b.isEmpty() && b.distanceToPoint(p)<0.8){ const d=b.distanceToPoint(p); if(!best||d<best.d) best={n:o.name||'(unnamed)',d:+d.toFixed(2)}; } });
    near.push(best);
  }
  return {lights:lights.slice(0,12), near:near.slice(0,12)};
});
console.log(JSON.stringify(out,null,1).slice(0,1800));
await browser.close(); server.close();
