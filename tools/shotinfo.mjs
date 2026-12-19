import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8109,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8109/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const t=Number(process.argv[2]||146.54);
const info=await page.evaluate((tt)=>{
  const S=window.SCENE;
  window.renderAt(tt);
  const sh=window.SHOTNAMES||null;
  let cur=null, idx=-1;
  if(sh){ for(let i=0;i<sh.length;i++){ if(tt>=sh[i].start-0.001) idx=i; } cur=sh[idx]; }
  return {idx, name: sh? sh[idx] : null, cam:[S.cam.position.x,S.cam.position.y,S.cam.position.z], fov:S.cam.fov,
          dbg: window.DBG_SHOT, names: (sh||[]).slice(Math.max(0,idx-1), idx+3)};
}, t);
console.log(JSON.stringify(info,null,1).slice(0,3000));
await browser.close(); server.close();
