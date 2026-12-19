import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8119,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
await page.goto('http://127.0.0.1:8119/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  window.renderAt(146.9);
  const S=window.SCENE; const a=S.qhCast[2]; const res=[];
  const T=S.THREE;
  const hb=new T.Box3().setFromObject(a.group);
  a.group.traverse(o=>{
    if(!o.isMesh||!o.visible) return;
    const b=new T.Box3().setFromObject(o);
    const c=b.getCenter(new T.Vector3()); const sz=b.getSize(new T.Vector3());
    if(c.y>1.4) res.push({n:o.name||'(unnamed)',w:+sz.x.toFixed(2),h:+sz.y.toFixed(2),d:+sz.z.toFixed(2),x:+c.x.toFixed(2),y:+c.y.toFixed(2),z:+c.z.toFixed(2)});
  });
  return res;
});
console.log(JSON.stringify(out,null,0).slice(0,2500));
await browser.close(); server.close();
