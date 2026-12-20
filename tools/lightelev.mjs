import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8321,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8321/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
await page.evaluate(()=>{window.NORENDER=true;});
const out=await page.evaluate(()=>{const S=window.SCENE,T3=S.THREE;
 const shots=window.SHOTNAMES();
 let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
 const baseDir=k.position.clone().sub(k.target.position).normalize();
 const az=Math.atan2(baseDir.x,baseDir.z);
 const res=[];
 for(const elevDeg of [0,15,25,35,45,55,65,75]){
   const e=elevDeg*Math.PI/180;
   const dir=new T3.Vector3(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e)).normalize();
   let blocked=0,tested=0;
   for(const [name,start,end] of shots){
     const t=(start+end)/2;
     k.position.copy(k.target.position).add(dir.clone().multiplyScalar(60)); k.updateMatrixWorld(true);
     try{ window.renderAt(t); }catch(err){ continue; }
     let best=null,bd=1e9;
     S.scene.traverse(o=>{ if(o.name==='AuxScene'){ let p=o,v=true; while(p){if(p.visible===false)v=false;p=p.parent;} if(!v)return;
       const wp=new T3.Vector3(); o.getWorldPosition(wp); const d=wp.distanceTo(S.cam.position); if(d<bd){bd=d;best=o;} }});
     if(!best||bd>12) continue;
     tested++;
     const g=new T3.Vector3(); best.getWorldPosition(g); g.y+=1.0;
     const ray=new T3.Raycaster(g, dir, 0.05, 200);
     const targets=[]; [S.world,S.city].forEach(r=>{ if(r&&r.visible) r.traverse(o=>{ if(o.isMesh&&o.castShadow) targets.push(o); }); });
     if(ray.intersectObjects(targets,false).length) blocked++;
   }
   res.push({elev:elevDeg,tested,blocked,clear:tested-blocked});
 }
 return {baseElev:+(Math.asin(baseDir.y)*180/Math.PI).toFixed(1), az:+(az*180/Math.PI).toFixed(1), res};
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
