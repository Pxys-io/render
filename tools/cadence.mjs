import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8531,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8531/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{const S=window.SCENE; window.NORENDER=true;
 const res={};
 for(const [name,a,b] of [['qh_walk_home',86.97,88.29],['qh_hall',92.24,93.56]]){
   const ts=[],vs=[];
   for(let t=a+0.02;t<=b-0.02;t+=0.02){
     window.renderAt(t);
     const s=window.SHOTAT(t); const who=s&&s.subject&&window.ACTORS[s.subject]&&window.ACTORS[s.subject]();
     const act=who||S.walker; const leg=act&&act.legL?act.legL.rotation.x:null;
     if(leg!==null){ ts.push(t); vs.push(leg); }
   }
   // peak-to-peak: find local maxima by sign change of the derivative
   const peaks=[];
   for(let i=1;i<vs.length-1;i++) if(vs[i]>vs[i-1]&&vs[i]>=vs[i+1]&&vs[i]>0.05) peaks.push(ts[i]);
   const troughs=[];
   for(let i=1;i<vs.length-1;i++) if(vs[i]<vs[i-1]&&vs[i]<=vs[i+1]&&vs[i]<-0.05) troughs.push(ts[i]);
   const per=(peaks.length>1)? (peaks[peaks.length-1]-peaks[0])/(peaks.length-1) : null;
   res[name]={samples:vs.length, peaks:peaks.length, troughs:troughs.length, period:per?+per.toFixed(3):null,
     cadence:per? +(1/per).toFixed(2):null, amp:+Math.max(...vs.map(Math.abs)).toFixed(3)};
 }
 return res;});
console.log(JSON.stringify(out));
await browser.close(); server.close();
