import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8097,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
await page.setViewport({width:1080,height:1920,deviceScaleFactor:0.25});
await page.goto('http://127.0.0.1:8097/index.html?scale=0.25&post=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true || window.ERR',{timeout:30000});
const shots=await page.evaluate(()=>window.SHOTNAMES());
for(let i=0;i<shots.length;i++){
  const [name,s,e]=shots[i];
  const out=[];
  for(const f of [0.18,0.5,0.82]){
    const t=s+(e-s)*f;
    await page.evaluate(tt=>window.renderAt(tt),t);
    const cap=await page.evaluate(()=>{const c=document.querySelector('#cap');return c?c.innerText.replace(/\n/g,' ').trim():'';});
    out.push(`${t.toFixed(1)}s "${cap}"`);
  }
  console.log(`${i}\t${name}\t${s.toFixed(1)}-${e.toFixed(1)}\t${out.join(' | ')}`);
}
await browser.close(); server.close();
