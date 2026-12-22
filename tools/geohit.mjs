import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8173,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8173/films/the-rule/index.html?scale=0.3&post=0&strict=0&cb='+Date.now(),{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const times=[]; for(let t=0;t<96;t+=3) times.push(t);
const out=[];
for(const t of times){
  const hits=await page.evaluate((T)=>{ window.renderAt(T); return window.__GEOHID||[]; }, t);
  out.push({t, hits});
}
const byKey=new Map();
for(const {t,hits} of out){ for(const h of hits){ const k=h.name+'|'+h.hex+'|'+JSON.stringify(h.box); if(!byKey.has(k)) byKey.set(k,{...h,shots:[]}); byKey.get(k).shots.push(t);} }
console.log(JSON.stringify({samples:times.length, totalHides: out.reduce((a,b)=>a+b.hits.length,0), perShot: out.map(o=>[o.t,o.hits.length]), distinct:[...byKey.values()]},null,1));
await browser.close(); server.close();
