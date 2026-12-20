import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8625,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8625/films/the-tide-mark/scene.html?scale=0.5',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:180000});
const shot={t:18,light:'night',camZ:1.4,camY:1.15,fov:34,lookY:1.05};
const info=await page.evaluate((o)=>{
  const {scene,THREE}=window.SCENE;
  const band=scene.getObjectByName('whitewashBandMesh');
  const out={};
  band.visible=false; out.noband=window.SHOTNOW(o); band.visible=true;
  // which object owns the pixel at that point? run the id pass and read one pixel
  return out;
},shot);
fs.writeFileSync('/downloads/tri_noband.png', Buffer.from(info.noband.split(',')[1],'base64'));
await browser.close(); server.close(); console.log('ok');
