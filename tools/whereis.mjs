import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8461,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8461/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{const S=window.SCENE; window.NORENDER=true; window.renderAt(21.4);
 const s=window.SHOTAT(21.4); const who=s&&s.subject&&window.ACTORS[s.subject]&&window.ACTORS[s.subject]();
 const r={shot:s&&s.name, subject:s&&s.subject, cam:[S.cam.position.x,S.cam.position.y,S.cam.position.z].map(v=>+v.toFixed(2)), hasWho:!!who};
 if(who){ const g=who.group||who; const wp=new (S.THREE?S.THREE.Vector3:Object)(); r.actorKeys=Object.keys(who).slice(0,10); r.groupVisible=g.visible;
   r.groupPos=[g.position.x,g.position.y,g.position.z].map(v=>+v.toFixed(2)); }
 r.castVis=S.qhCast.map(a=>({n:a.name||'?',v:a.group.visible,p:[+a.group.position.x.toFixed(2),+a.group.position.z.toFixed(2)]}));
 return r;});
console.log(JSON.stringify(out));
await browser.close(); server.close();
