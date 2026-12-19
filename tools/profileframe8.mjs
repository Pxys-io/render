import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8138,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8138/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const r=await page.evaluate(tt=>{ try{
  const S=window.SCENE, R=S.renderer, g=R.getContext(), o={};
  const sync=()=>{ const px=new Uint8Array(4); const a=performance.now(); g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px); return +(performance.now()-a).toFixed(0); };
  window.renderAt(tt); o.base=sync(); o.baseCalls=R.info.render.calls;
  // hide the city group
  S.city.visible=false; window.renderAt(tt); o.noCity=sync(); o.noCityCalls=R.info.render.calls;
  S.city.visible=true;
  // hide the crowd
  S.crowd.visible=false; window.renderAt(tt); o.noCrowd=sync(); o.noCrowdCalls=R.info.render.calls;
  S.crowd.visible=true;
  // cheapest possible fragment shader everywhere
  const saved=[];
  S.scene.traverse(x=>{ if(x.isMesh&&x.material&&x.material.isMeshStandardMaterial){ saved.push([x,x.material]); x.material=new S.THREE.MeshLambertMaterial({color:x.material.color.clone()}); } });
  window.renderAt(tt); o.lambert=sync();
  for(const [x,m] of saved) x.material=m;
  window.renderAt(tt); o.restored=sync();
  return o;
}catch(err){return {err:String(err)};}}, 20.0);
console.log(JSON.stringify(r));
await browser.close(); server.close();
