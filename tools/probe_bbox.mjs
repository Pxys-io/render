import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8662,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:200,height:200});
await page.goto('http://127.0.0.1:8662/films/the-seventh-boat/index.html',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.READY===true',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE,T3=S.THREE;
  const r={};
  for(const k of ['bldC2','bldC','bldA']) if(S.ASSETS[k]){
    const b=new T3.Box3().setFromObject(S.ASSETS[k]); const sz=b.getSize(new T3.Vector3());
    r[k]={min:b.min.toArray().map(v=>+v.toFixed(2)),max:b.max.toArray().map(v=>+v.toFixed(2)),size:sz.toArray().map(v=>+v.toFixed(2))};
  }
  return r;
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
