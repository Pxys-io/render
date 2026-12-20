import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8411,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8411/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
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
   const g=new T3.Vector3(); best.getWorldPosition(g);
   const dir=k.position.clone().sub(k.target.position).normalize();
   const targets=[]; [S.world,S.city].forEach(r=>{ if(r&&r.visible) r.traverse(o=>{ if(o.isMesh&&o.castShadow) targets.push(o); }); });
   // walk across the street at the subject's z, 0.5 unit steps, from -16 to +16 of his own x
   const lit=[]; let band=null, bands=[];
   for(let dx=-16;dx<=16;dx+=0.5){
     const p=new T3.Vector3(g.x+dx, 1.0, g.z);
     const clear=new T3.Raycaster(p,dir,0.05,200).intersectObjects(targets,false).length===0;
     if(clear){ if(!band) band={a:dx,b:dx}; else band.b=dx; }
     else if(band){ bands.push(band); band=null; }
   }
   if(band) bands.push(band);
   bands.sort((x,y)=>(y.b-y.a)-(x.b-x.a));
   const widest=bands[0]||null;
   const subjLit=new T3.Raycaster(new T3.Vector3(g.x,1.0,g.z),dir,0.05,200).intersectObjects(targets,false).length===0;
   rows.push({shot:name,t:+t.toFixed(1),subjLit,widest:widest?+(widest.b-widest.a+0.5).toFixed(1):0,
     band:widest?[+widest.a.toFixed(1),+widest.b.toFixed(1)]:null, nBands:bands.length});
 }
 const byShot={}; rows.forEach(r=>{ if(!byShot[r.shot]) byShot[r.shot]=r; });
 return Object.values(byShot);
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
