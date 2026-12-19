import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.join('/downloads/render',decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8104,r));
const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await b.newPage(); await page.setViewport({width:540,height:960,deviceScaleFactor:0.5});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8104/index.html?scale=0.3&post=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true || window.ERR',{timeout:90000});
const out=await page.evaluate(()=>{
  window.renderAt(1.0);
  const S=window.SCENE, T=S.THREE;
  return S.crowd.slice(0,6).map((c,i)=>{
    const bb=new T.Box3().setFromObject(c.group);
    const p=new T.Vector3(); c.group.getWorldPosition(p);
    return {i, vis:c.group.visible, pos:p.toArray().map(v=>+v.toFixed(2)),
            min:bb.min.toArray().map(v=>+v.toFixed(2)), max:bb.max.toArray().map(v=>+v.toFixed(2)),
            h:+(bb.max.y-bb.min.y).toFixed(2)};
  });
});
console.log(JSON.stringify(out,null,1).slice(0,1200));
await b.close(); server.close();
