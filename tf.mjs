import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8099,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page=await browser.newPage();
await page.setViewport({width:1080,height:1920,deviceScaleFactor:1});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
page.on('console',m=>{ if(m.type()==='error') console.error('CONSOLE:',m.text()); });
await page.goto('http://127.0.0.1:8099/index.html?scale=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true || window.ERR',{timeout:25000});
const err=await page.evaluate(()=>window.ERR||null); if(err){console.error('SCENE LOAD ERROR:',err);process.exit(1);}
const times=(process.argv[2]||'3,8').split(',').map(Number);
fs.mkdirSync('/tmp/tf',{recursive:true});
for(const t of times){
  const t0=Date.now();
  const name=await page.evaluate(tt=>window.renderAt(tt),t);
  await page.screenshot({path:`/tmp/tf/t_${String(t).replace('.','_')}.png`,type:'png'});
  console.log('t',t,'shot',name,(Date.now()-t0)+'ms');
}
await browser.close(); server.close();
