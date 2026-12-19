// Render three frames per shot (start, middle, end) at low resolution with the
// post stack off, for framing checks: stray geometry, blocked lenses, holes.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8093,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page=await browser.newPage();
await page.setViewport({width:1080,height:1920,deviceScaleFactor:0.3333});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8093/index.html?scale=0.3333&post=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true || window.ERR',{timeout:30000});
const err=await page.evaluate(()=>window.ERR||null); if(err){console.error('ERR',err);process.exit(1);}
const shots=await page.evaluate(()=>window.SHOTNAMES());
const from=Number(process.argv[2]||0), to=Number(process.argv[3]||shots.length);
fs.mkdirSync('/tmp/chk',{recursive:true});
for(let i=from;i<Math.min(to,shots.length);i++){
  const [name,s,e]=shots[i];
  const pts=[s+(e-s)*0.18, (s+e)/2, e-(e-s)*0.18];
  for(let k=0;k<3;k++){
    await page.evaluate(t=>window.renderAt(t),pts[k]);
    await page.screenshot({path:`/tmp/chk/${String(i).padStart(2,'0')}_${k}_${name}.png`,type:'png'});
  }
  console.log('shot',i,name);
}
await browser.close(); server.close();
