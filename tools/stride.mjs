import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8481,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8481/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{const S=window.SCENE,T3=S.THREE; window.NORENDER=true;
 const res={};
 for(const [name,t0,t1] of [['qh_walk_home',87.05,88.25],['qh_run',62.8,64.2]]){
   const rows=[];
   for(let t=t0;t<=t1;t+=0.1){
     try{ window.renderAt(t); }catch(e){ continue; }
     const s=window.SHOTAT(t); const who=s&&s.subject&&window.ACTORS[s.subject]&&window.ACTORS[s.subject]();
     if(!who) continue;
     const g=who.group||who; g.updateWorldMatrix(true,true);
     const wp=new T3.Vector3(); g.getWorldPosition(wp);
     rows.push({t:+t.toFixed(1), x:+wp.x.toFixed(3), z:+wp.z.toFixed(3),
       legL:+(who.legL?who.legL.rotation.x:0).toFixed(3), legR:+(who.legR?who.legR.rotation.x:0).toFixed(3),
       armL:+(who.armL?who.armL.rotation.x:0).toFixed(3)});
   }
   if(rows.length>2){
     const d=Math.hypot(rows[rows.length-1].x-rows[0].x, rows[rows.length-1].z-rows[0].z);
     const dt=rows[rows.length-1].t-rows[0].t;
     const ampL=Math.max(...rows.map(r=>Math.abs(r.legL)));
     const ampR=Math.max(...rows.map(r=>Math.abs(r.legR)));
     // sign changes of legL give the cadence: half a cycle per sign flip
     let flips=0; for(let i=1;i<rows.length;i++) if(Math.sign(rows[i].legL)!==Math.sign(rows[i-1].legL)) flips++;
     res[name]={samples:rows.length, bodySpeed:+(d/dt).toFixed(3), dist:+d.toFixed(2), dt:+dt.toFixed(1), ampL, ampR, flips, first:rows[0], last:rows[rows.length-1]};
   } else res[name]={samples:rows.length};
 }
 return res;});
console.log(JSON.stringify(out));
await browser.close(); server.close();
