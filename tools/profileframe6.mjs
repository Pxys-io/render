import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8136,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8136/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const r=await page.evaluate(tt=>{ try{
  const S=window.SCENE, R=S.renderer, g=R.getContext(), o={};
  const sync=()=>{ const px=new Uint8Array(4); const a=performance.now(); g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px); return +(performance.now()-a).toFixed(0); };
  window.renderAt(tt); o.sync0=sync();
  window.renderAt(tt+0.1); o.syncFull=sync();
  o.calls=R.info.render.calls; o.tris=R.info.render.triangles; o.programs=R.info.programs.length;
  o.shadowMapSize=S.scene.children.filter(c=>c.isLight&&c.shadow).map(c=>c.shadow.mapSize.x);
  // shadows off
  R.shadowMap.enabled=false; S.scene.traverse(x=>{if(x.isMesh){x.castShadow=false;x.receiveShadow=false;}});
  window.renderAt(tt+0.2); o.syncNoShadow=sync();
  R.shadowMap.enabled=true;
  // half resolution
  R.setSize(540,960,false); window.renderAt(tt+0.3); o.syncHalf=sync();
  R.setSize(1080,1920,false); window.renderAt(tt+0.4); o.syncBack=sync();
  return o;
}catch(err){return {err:String(err)};}}, 20.0);
console.log(JSON.stringify(r));
await browser.close(); server.close();
