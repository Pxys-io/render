import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8351,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8351/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
await page.evaluate(()=>{window.NORENDER=true;});
const T=Number(process.argv[2]||20.5);
const out=await page.evaluate(tt=>{const S=window.SCENE,T3=S.THREE; window.renderAt(tt);
 let best=null,bd=1e9; S.scene.traverse(o=>{if(o.name==='AuxScene'){let p=o,v=true;while(p){if(p.visible===false)v=false;p=p.parent;}if(!v)return;const wp=new T3.Vector3();o.getWorldPosition(wp);const d=wp.distanceTo(S.cam.position);if(d<bd){bd=d;best=o;}}});
 if(!best) return {err:'nosubj'};
 const rows=[];
 for(const sn of ['Shoulder_R','Shoulder_L']){
   const sh=best.getObjectByName(sn); if(!sh){rows.push({sn,missing:true});continue;}
   sh.traverse(o=>{ if(!o.isMesh)return; o.geometry.computeBoundingBox(); const b=o.geometry.boundingBox; const s=new T3.Vector3(); b.getSize(s);
     const c=new T3.Vector3(); b.getCenter(c);
     const wp=new T3.Vector3(); o.getWorldPosition(wp);
     rows.push({sn,name:o.name||'?',type:o.geometry.type,size:[+s.x.toFixed(3),+s.y.toFixed(3),+s.z.toFixed(3)],c:[+c.x.toFixed(3),+c.y.toFixed(3),+c.z.toFixed(3)],wp:[+wp.x.toFixed(2),+wp.y.toFixed(2),+wp.z.toFixed(2)],vis:o.visible,col:o.material&&o.material.color?('#'+o.material.color.getHexString()):null}); });
 }
 return {dist:+bd.toFixed(1),rows};
},T);
console.log(JSON.stringify(out));
await browser.close(); server.close();
