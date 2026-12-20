import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8401,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8401/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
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
   const targets=[]; [S.world,S.city].forEach(r=>{ if(r&&r.visible) r.traverse(o=>{ if(o.isMesh&&o.castShadow) targets.push(o); }); });
   const d0=k.position.clone().sub(k.target.position).normalize();
   const az0=Math.atan2(d0.x,d0.z)*180/Math.PI;
   const er=60*Math.PI/180; const clear=[];
   for(let a=0;a<360;a+=10){ const ar=a*Math.PI/180;
     const d=new T3.Vector3(Math.sin(ar)*Math.cos(er),Math.sin(er),Math.cos(ar)*Math.cos(er)).normalize();
     if(new T3.Raycaster(g,d,0.05,200).intersectObjects(targets,false).length===0) clear.push(a); }
   rows.push({shot:name,t:+t.toFixed(1),az0:+az0.toFixed(0),clear});
 }
 const tally={}; for(let a=0;a<360;a+=10){ tally[a]=rows.filter(r=>r.clear.includes(a)).length; }
 const ranked=Object.entries(tally).map(([a,n])=>({az:+a,n})).sort((x,y)=>y.n-x.n);
 return {n:rows.length, best:ranked.slice(0,6), worstShots:rows.filter(r=>!r.clear.includes(ranked[0].az)).map(r=>r.shot+'@'+r.t)};
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
