import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8251,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8251/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const out=await page.evaluate(tt=>{const S=window.SCENE,T3=S.THREE,cam=S.cam; window.renderAt(tt);
 const r={camPos:cam.position.toArray().map(v=>+v.toFixed(2))};
 let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
 r.keyPos=k.position.toArray().map(v=>+v.toFixed(2)); r.keyTarget=k.target.position.toArray().map(v=>+v.toFixed(2));
 r.dir=k.position.clone().sub(k.target.position).normalize().toArray().map(v=>+v.toFixed(2));
 const fwd=new T3.Vector3(); cam.getWorldDirection(fwd);
 const centre=cam.position.clone().add(fwd.clone().multiplyScalar(12));
 r.boxCentre=centre.toArray().map(v=>+v.toFixed(2));
 // distance from box centre to each visible figure
 const figs=[]; S.scene.traverse(o=>{ if(o.name==='AuxScene'){ let p=o,v=true; while(p){if(p.visible===false)v=false;p=p.parent;} if(!v)return;
   const wp=new T3.Vector3(); o.getWorldPosition(wp); figs.push({d:+wp.distanceTo(centre).toFixed(2), dc:+wp.distanceTo(cam.position).toFixed(2), wp:wp.toArray().map(x=>+x.toFixed(2))});}});
 figs.sort((a,b)=>a.d-b.d); r.figs=figs.slice(0,4);
 // light-space coords of the nearest figure to the camera
 const nearest=figs.slice().sort((a,b)=>a.dc-b.dc)[0];
 if(nearest){ const p=new T3.Vector3(...nearest.wp); const sc=k.shadow.camera; sc.updateMatrixWorld(true);
  const loc=p.applyMatrix4(sc.matrixWorldInverse); r.nearestToCam=nearest; r.nearestLightSpace=loc.toArray().map(v=>+v.toFixed(2));
  r.insideBox=(loc.x>-14&&loc.x<14&&loc.y>-14&&loc.y<14);}
 return r;});
console.log(JSON.stringify(out));
await browser.close(); server.close();
