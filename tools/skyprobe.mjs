import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8571,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8571/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{const S=window.SCENE; window.NORENDER=true; window.renderAt(2.3);
 const r={bgType:S.scene.background?S.scene.background.type||S.scene.background.constructor.name:null,
   bgColour:S.scene.background&&S.scene.background.isColor?S.scene.background.getHexString():null,
   fog:S.scene.fog?S.scene.fog.color.getHexString():null, bigMeshes:[]};
 S.scene.traverse(o=>{ if(o.isMesh){ o.geometry.computeBoundingSphere(); const rr=o.geometry.boundingSphere?o.geometry.boundingSphere.radius:0; if(rr>20) r.bigMeshes.push({r:+rr.toFixed(1),vis:o.visible,type:o.geometry.type,col:o.material&&o.material.color?o.material.color.getHexString():null}); }});
 return r;});
console.log(JSON.stringify(out));
await browser.close(); server.close();
