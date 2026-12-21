import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8191,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8191/films/the-rule/index.html?scale=1&post=0&strict=0&cb='+Date.now(),{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, T=S.THREE;
  window.renderAt(17.0);
  S.scene.updateMatrixWorld(true);
  const hairs=[]; S.scene.traverse(o=>{ if(o.isMesh && /^hair$/i.test(o.name||'') && o.visible) hairs.push(o); });
  const heads=[]; S.scene.traverse(o=>{ if(o.isMesh && /^head$/i.test(o.name||'') && o.visible) heads.push(o); });
  const box=(o)=>{const b=new T.Box3().setFromObject(o);return {x:[+b.min.x.toFixed(2),+b.max.x.toFixed(2)],y:[+b.min.y.toFixed(2),+b.max.y.toFixed(2)],z:[+b.min.z.toFixed(2),+b.max.z.toFixed(2)]};};
  return {
    hairs: hairs.map(h=>({box:box(h), chain:(()=>{const c=[];let p=h;while(p&&c.length<6){c.push(p.name||p.type);p=p.parent;}return c.join(' < ');})()})),
    heads: heads.map(h=>({box:box(h), chain:(()=>{const c=[];let p=h;while(p&&c.length<6){c.push(p.name||p.type);p=p.parent;}return c.join(' < ');})()})).slice(0,8),
    counts:{hairs:hairs.length, heads:heads.length}
  };
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
