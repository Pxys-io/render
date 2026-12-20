import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8491,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8491/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{const S=window.SCENE,T3=S.THREE; window.NORENDER=true;
 const res={};
 for(const [name,t,t2] of [['walk',88.5,89.4],['run',64.5,65.4]]){
   window.renderAt(t);
   const s=window.SHOTAT(t); const who=s&&s.subject&&window.ACTORS[s.subject]&&window.ACTORS[s.subject]();
   if(!who){res[name]={err:'nowho'};continue;}
   const g=who.group||who; g.updateWorldMatrix(true,true);
   const gp=new T3.Vector3(); g.getWorldPosition(gp);
   const legL=who.legL; let foot=null;
   if(legL){ legL.updateWorldMatrix(true,true); legL.traverse(o=>{ if(!foot) foot=o; }); }
   // hip = leg group's world y; foot = lowest mesh point of the leg group in world space
   const hp=new T3.Vector3(); if(legL) legL.getWorldPosition(hp);
   let lowest=null;
   if(legL){ legL.traverse(o=>{ if(o.isMesh){ o.geometry.computeBoundingBox(); const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if(!lowest||bb.min.y<lowest) lowest=bb.min.y; } }); }
   // also sample at the other extreme of the swing and keep the longer leg
   window.renderAt(t2);
   const who2=(()=>{const s2=window.SHOTAT(t2); return s2&&s2.subject&&window.ACTORS[s2.subject]&&window.ACTORS[s2.subject]();})();
   let hf2=null;
   if(who2&&who2.legL){ const l2=who2.legL; l2.updateWorldMatrix(true,true); const hp2=new T3.Vector3(); l2.getWorldPosition(hp2);
     let low2=null; l2.traverse(o=>{ if(o.isMesh){ o.geometry.computeBoundingBox(); const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if(low2===null||bb.min.y<low2) low2=bb.min.y; } });
     if(low2!==null) hf2=+(hp2.y-low2).toFixed(3); }
   res[name]={hipToFoot:lowest!==null?+(hp.y-lowest).toFixed(3):null, hipToFoot2:hf2,
     legRot:+((who.legL&&who.legL.rotation.x)||0).toFixed(3)};
 }
 return res;});
console.log(JSON.stringify(out));
await browser.close(); server.close();
