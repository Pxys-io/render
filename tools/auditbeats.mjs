import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8511,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8511/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{const S=window.SCENE,T3=S.THREE; window.NORENDER=true;
 const rows=[];
 for(const [name,start,end] of window.SHOTNAMES()){
   const t0=start+0.06, t1=end-0.06; if(t1<=t0) continue;
   const samp=[];
   for(let t=t0;t<=t1+1e-6;t+=0.1){
     try{ window.renderAt(t); }catch(e){ continue; }
     const s=window.SHOTAT(t); const who=s&&s.subject&&window.ACTORS[s.subject]&&window.ACTORS[s.subject]();
     if(!who) continue;
     const g=who.group||who; g.updateWorldMatrix(true,true);
     const wp=new T3.Vector3(); g.getWorldPosition(wp);
     samp.push({t, x:wp.x, z:wp.z, leg:who.legL?who.legL.rotation.x:0, arm:who.armL?who.armL.rotation.x:0,
       legL:who.legL, actor:who});
   }
   if(samp.length<3) continue;
   const a=samp[0], b=samp[samp.length-1];
   const dt=b.t-a.t; const dist=Math.hypot(b.x-a.x,b.z-a.z); const body=dist/dt;
   if(body<0.05) continue;                       // not a moving beat
   let flips=0; for(let i=1;i<samp.length;i++) if(Math.sign(samp[i].leg)!==Math.sign(samp[i-1].leg)) flips++;
   const cadence=flips/(2*dt);
   const amp=Math.max(...samp.map(s=>Math.abs(s.leg)));
   // hip to foot, measured once on this actor
   let L=null; const lg=samp[0].legL;
   if(lg){ lg.updateWorldMatrix(true,true); const hp=new T3.Vector3(); lg.getWorldPosition(hp); let low=null;
     lg.traverse(o=>{ if(o.isMesh){ o.geometry.computeBoundingBox(); const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if(low===null||bb.min.y<low) low=bb.min.y; } });
     if(low!==null) L=hp.y-low; }
   const legs = L? (2*L*Math.sin(amp))*2*cadence : null;
   rows.push({shot:name,t:+((start+end)/2).toFixed(1),body:+body.toFixed(2),legs:legs!==null?+legs.toFixed(2):null,
     ratio:legs? +(body/legs).toFixed(2):null, amp:+amp.toFixed(2), cadence:+cadence.toFixed(2), L:L?+L.toFixed(2):null});
 }
 return rows;});
console.log(JSON.stringify(out,null,0));
await browser.close(); server.close();
