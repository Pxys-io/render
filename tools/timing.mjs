import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8621,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
const t0=Date.now();
await page.goto('http://127.0.0.1:8621/films/the-tide-mark/scene.html?scale=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:180000});
const tLoad=Date.now()-t0;
const N=8; const t1=Date.now();
for (let i=0;i<N;i++){
  await page.evaluate((t)=>window.SHOTNOW({t,camZ:5,camY:1.6,fov:30,lookY:1.4}), 18+i*0.05);
}
const per=(Date.now()-t1)/N/1000;
console.log(`page load ${(tLoad/1000).toFixed(1)} s, ${N} frames at 1080x1920 in ${((Date.now()-t1)/1000).toFixed(1)} s = ${per.toFixed(2)} s/frame`);
console.log(`a 137 s film at 24 fps is ${Math.round(137*24)} frames = ${(137*24*per/3600).toFixed(1)} h`);
await browser.close(); server.close();
