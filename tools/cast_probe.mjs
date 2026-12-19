import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
  let p=req.url.split('?')[0];
  let file = p.startsWith('/downloads/') ? p : path.join('/downloads/render',p);
  fs.readFile(decodeURIComponent(file),(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream'}); res.end(b); });
});
await new Promise(r=>server.listen(8101,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
await page.setViewport({width:840,height:760,deviceScaleFactor:1});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8101/cast_probe.html',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.RENDERED===true',{timeout:90000});
const rep=await page.evaluate(()=>window.REPORT);
console.log('PIVOTS', JSON.stringify(await page.evaluate(()=>window.PIVOTS)));
for(const r of rep) console.log(r.f, 'h='+r.h, 'foot='+r.foot, 'top='+r.top, 'w='+r.w, 'd='+r.d);
await page.screenshot({path:'/downloads/cast_probe.png',type:'png'});
await browser.close(); server.close();
