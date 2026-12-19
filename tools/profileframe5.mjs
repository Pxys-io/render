import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8135,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8135/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
// steady state, exact render.mjs pattern
for (let i=0;i<4;i++){
  const t=20+i*0.1, t0=Date.now();
  await page.evaluate(tt=>window.renderAt(tt), t);
  const t1=Date.now();
  const u=await page.evaluate(()=>window.SCENE.renderer.domElement.toDataURL('image/png'));
  const t2=Date.now();
  fs.writeFileSync('/tmp/pf.png', Buffer.from(u.split(',')[1],'base64'));
  console.log('render_ms',t1-t0,'png_roundtrip_ms',t2-t1,'total_ms',Date.now()-t0);
}
// screenshot path
for (let i=0;i<2;i++){
  const t=21+i*0.1, t0=Date.now();
  await page.evaluate(tt=>window.renderAt(tt), t);
  const b=await page.screenshot({type:'png', clip:{x:0,y:0,width:1080,height:1920}});
  console.log('screenshot_ms',Date.now()-t0,'kb',Math.round(b.length/1024));
}
await browser.close(); server.close();
