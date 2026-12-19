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
await page.goto('http://127.0.0.1:8100/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const picks=[['p0_square',1.5],['p0_crowd',12.0],['p0_shoulder',17.6],['p0_boyface',23.7],
             ['p0_dog',33.8],['p0_frozen',44.0],['p0_fountain',56.7],['p0_yard',82.3]];
for(const [label,t] of picks){
  await page.evaluate((tt)=>{window.FAILURES=[];window.renderAt(tt);}, t);
  const f=`/downloads/sheet_${label}.png`;
  // page.screenshot() captures a STALE canvas buffer: the drawing buffer is not preserved
  // between frames, so the PNG shows an older moment while the DOM captions update. Read the
  // canvas itself in the same task as the render instead.
  const url=await page.evaluate(()=>window.SCENE.renderer.domElement.toDataURL('image/png'));
  fs.writeFileSync(f, Buffer.from(url.split(',')[1],'base64'));
  const fl=await page.evaluate(()=>window.FAILURES.slice());
  console.log(f,t,fl.join(' | ')||'ok');
}
await browser.close(); server.close();
