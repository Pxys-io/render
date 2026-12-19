import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8100,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
await page.setViewport({width:540,height:960,deviceScaleFactor:1});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8100/index.html?scale=0.5&post=1&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const picks=[['01_square',1.5],['02_crowd',12.0],['03_shoulder',17.6],['04_boyface',23.7],
             ['05_dog',33.8],['06_frozen',44.0],['07_fountain',56.7],['08_yard',82.3]];
for(const [label,t] of picks){
  await page.evaluate((tt)=>{window.FAILURES=[];window.renderAt(tt);}, t);
  await new Promise(r=>setTimeout(r,250));
  const f=`/downloads/sheet_${label}.png`;
  await page.screenshot({path:f});
  const fl=await page.evaluate(()=>window.FAILURES.slice());
  console.log(f,t,fl.join(' | ')||'ok');
}
await browser.close(); server.close();
