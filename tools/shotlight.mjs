import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8311,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8311/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
await page.evaluate(()=>{window.NORENDER=true;});
const res=await page.evaluate(()=>{const S=window.SCENE,T3=S.THREE;
 const shots=window.SHOTNAMES(); const out=[];
 const blockers=new Set();
 for(const [name,start,end] of shots){
   const t=(start+end)/2;
   try{ window.renderAt(t); }catch(e){ out.push({shot:name,t:+t.toFixed(1),err:String(e.message).slice(0,60)}); continue; }
   let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
   // the subject: visible AuxScene nearest the camera
   let best=null,bd=1e9;
   S.scene.traverse(o=>{ if(o.name==='AuxScene'){ let p=o,v=true; while(p){if(p.visible===false)v=false;p=p.parent;} if(!v)return;
     const wp=new T3.Vector3(); o.getWorldPosition(wp); const d=wp.distanceTo(S.cam.position); if(d<bd){bd=d;best=o;} }});
   if(!best||bd>12){ out.push({shot:name,t:+t.toFixed(1),subj:'none'}); continue; }
   const g=new T3.Vector3(); best.getWorldPosition(g); g.y+=1.0;
   const dir=k.position.clone().sub(k.target.position).normalize();
   const ray=new T3.Raycaster(g, dir, 0.05, 200);
   const targets=[]; [S.world,S.city].forEach(r=>{ if(r&&r.visible) r.traverse(o=>{ if(o.isMesh&&o.castShadow) targets.push(o); }); });
   const hits=ray.intersectObjects(targets,false);
   const h=hits.length?hits[0]:null;
   if(h&&h.object.name) blockers.add(h.object.name);
   out.push({shot:name,t:+t.toFixed(1),dist:+bd.toFixed(1),blocked:!!h,blocker:h?(h.object.name||h.object.type):null,bd:h?+h.distance.toFixed(1):null});
 }
 return {shots:out.length, blocked:out.filter(o=>o.blocked).length, noSubj:out.filter(o=>o.subj==='none').length, out};
});
console.log(JSON.stringify(res,null,0).slice(0,4000));
await browser.close(); server.close();
