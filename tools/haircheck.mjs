import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8597,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,300)));
await page.goto('http://127.0.0.1:8597/tools/castcheck.html',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:120000});
const keys=await page.evaluate(()=>window.CASTKEYS);
for(const k of keys){
  const r=await page.evaluate(kk=>window.HAIRCHECK(kk),k);
  console.log(r.key.padEnd(20), 'rays',String(r.n).padStart(3), 'skinShows',String(r.badCount).padStart(3), r.badCount?JSON.stringify(r.bad.slice(0,10)):'');
}
await browser.close(); server.close();
