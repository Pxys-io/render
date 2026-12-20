import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8149,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8149/index.html?scale=0.5&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(tt=>{ const S=window.SCENE,T3=S.THREE; window.renderAt(tt);
  const gs=[];
  S.scene.traverse(o=>{ if(o.isMesh && /ground|pave|street|road|floor|plaza/i.test(o.name||'')) gs.push({n:o.name, recv:o.receiveShadow, cast:o.castShadow, y:+new T3.Box3().setFromObject(o).min.y.toFixed(2)}); });
  let key=null; S.scene.traverse(o=>{ if(o.isDirectionalLight && o.castShadow) key=o; });
  const k=key?{pos:key.position.toArray().map(v=>+v.toFixed(1)), target:key.target.position.toArray().map(v=>+v.toFixed(1)),
    cam:[key.shadow.camera.left,key.shadow.camera.right,key.shadow.camera.top,key.shadow.camera.bottom,key.shadow.camera.near,key.shadow.camera.far],
    map:key.shadow.mapSize.x, autoUpdate:key.shadow.autoUpdate, needsUpdate:key.shadow.needsUpdate, bias:key.shadow.bias, normalBias:key.shadow.normalBias}:null;
  // crowd feet y vs ground
  const c=Object.keys(S.crowd).filter(x=>/^\d+$/.test(x)).map(x=>S.crowd[x].group).filter(g=>g.visible);
  const feet=c.length?+new T3.Box3().setFromObject(c[0]).min.y.toFixed(2):null;
  return {grounds:gs.slice(0,8), key:k, feet, crowdVisible:c.length};
});
console.log(JSON.stringify(out,null,1).slice(0,1500));
await browser.close(); server.close();
