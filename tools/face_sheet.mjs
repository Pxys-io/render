import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8095,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page=await browser.newPage();
await page.setViewport({width:1080,height:1920,deviceScaleFactor:0.5});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8095/index.html?scale=0.35',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true || window.ERR',{timeout:120000});
const times=(process.argv[2]||'23.2').split(',').map(Number);
fs.mkdirSync('/tmp/fs',{recursive:true});
for(let i=0;i<times.length;i++){
  await page.evaluate(t=>window.renderAt(t),times[i]);
  await page.screenshot({path:`/tmp/fs/f_${String(i).padStart(2,'0')}.png`,type:'png'});
  console.log('t',times[i]);
}
await browser.close(); server.close();
