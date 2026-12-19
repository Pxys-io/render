import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8094,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page=await browser.newPage();
await page.setCacheEnabled(false);
await page.setViewport({width:600,height:640,deviceScaleFactor:2});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8094/hair_sheet.html',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:30000});
const styles=await page.evaluate(()=>window.STYLES);
fs.mkdirSync('/tmp/hs',{recursive:true});
let i=0;
for(const s of styles){
  await page.evaluate(id=>window.setStyle(id),s);
  await new Promise(r=>setTimeout(r,120));
  i++;
  await page.screenshot({path:`/tmp/hs/s_${String(i).padStart(2,'0')}.png`,type:'png'});
  console.log('style',s);
}
await browser.close(); server.close();
