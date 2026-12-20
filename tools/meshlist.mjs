import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.jpg':'image/jpeg'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8598,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await page.goto('http://127.0.0.1:8598/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||'166.2');
const out=await page.evaluate((tt)=>{
  window.NORENDER=true; window.renderAt(tt);
  const S=window.SCENE, TH=S.THREE, w=S.walker;
  const names=[]; const seen=new Set();
  w.model.traverse(o=>{ if(o.isMesh){ const n=(o.name||o.type); if(!seen.has(n)){seen.add(n); const p=new TH.Vector3(); o.getWorldPosition(p); names.push([n,o.visible,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),o.geometry?o.geometry.type:'']);} }});
  return {names};
  const r=x=>+x.toFixed(3);
  const arms={};
  for(const k of ['armL','armR','legL','legR']){
    const g=w[k]; if(!g) {arms[k]='none'; continue;}
    const wp=new TH.Vector3(); g.getWorldPosition(wp);
    const kids=[];
    g.traverse(o=>{ if(o.isMesh){ const p2=new TH.Vector3(); o.getWorldPosition(p2); kids.push([o.name||o.type,r(p2.x),r(p2.y),r(p2.z)]); }});
    arms[k]={rot:[r(g.rotation.x),r(g.rotation.y),r(g.rotation.z)],world:[r(wp.x),r(wp.y),r(wp.z)],kids:kids.slice(0,8)};
  }

},T);
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
