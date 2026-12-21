import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8201,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8201/films/the-rule/index.html?scale=1&post=0&strict=0&cb='+Date.now(),{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, T=S.THREE;
  window.renderAt(17.0);
  const c=window.__CLEAR||{};
  const hairs=[]; S.scene.traverse(o=>{ if(o.isMesh && /^hair$/i.test(o.name||'')){ const b=new T.Box3().setFromObject(o); hairs.push({n:o.name, vis:o.visible, boxY:[+b.min.y.toFixed(2),+b.max.y.toFixed(2)], boxX:[+b.min.x.toFixed(2),+b.max.x.toFixed(2)], par:o.parent&&o.parent.name}); } });
  return {clear:c, hairs, sceneKids:S.scene.children.length};
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
