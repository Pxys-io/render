import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8391,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8391/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{const S=window.SCENE,T3=S.THREE; window.NORENDER=true;
 const rows=[];
 for(const [name,start,end] of window.SHOTNAMES()){
   const t=(start+end)/2;
   try{ window.renderAt(t); }catch(e){ continue; }
   let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
   let best=null,bd=1e9;
   S.scene.traverse(o=>{ if(o.name==='AuxScene'){ let p=o,v=true; while(p){if(p.visible===false)v=false;p=p.parent;} if(!v)return;
     const wp=new T3.Vector3(); o.getWorldPosition(wp); const d=wp.distanceTo(S.cam.position); if(d<bd){bd=d;best=o;} }});
   if(!best||bd>12) continue;
   const g=new T3.Vector3(); best.getWorldPosition(g); g.y+=1.0;
   const dir=k.position.clone().sub(k.target.position).normalize();
   const targets=[]; [S.world,S.city].forEach(r=>{ if(r&&r.visible) r.traverse(o=>{ if(o.isMesh&&o.castShadow) targets.push(o); }); });
   const hits=new T3.Raycaster(g,dir,0.05,200).intersectObjects(targets,false);
   if(!hits.length) continue;
   const h=hits[0].object; const box=new T3.Box3().setFromObject(h); const sz=box.getSize(new T3.Vector3()); const c=box.getCenter(new T3.Vector3());
   let owner='?'; let p=h; while(p){ if(p===S.world){owner='world';break;} if(p===S.city){owner='city';break;} p=p.parent; }
   rows.push({shot:name,t:+t.toFixed(1),subj:[+g.x.toFixed(1),+g.y.toFixed(1),+g.z.toFixed(1)],
     owner, hitName:h.name||h.type, hitSize:[+sz.x.toFixed(1),+sz.y.toFixed(1),+sz.z.toFixed(1)], hitCentre:[+c.x.toFixed(1),+c.y.toFixed(1),+c.z.toFixed(1)], dist:+hits[0].distance.toFixed(1)});
 }
 return rows;
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
