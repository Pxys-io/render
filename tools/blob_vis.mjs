import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8127,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8127/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const url=await page.evaluate((t)=>{
  const S=window.SCENE, THREE=S.THREE;
  window.renderAt(t);
  S.scene.traverse(o=>{ if(o.userData&&o.userData.contactOnly&&o.visible){
    o.material.depthTest=false; o.material.needsUpdate=true;
    o.renderOrder=999; }});
  S.renderer.render(S.scene,S.cam);
  return S.renderer.domElement.toDataURL('image/png');
},Number(process.argv[2]||2.27));
fs.writeFileSync('/downloads/blob_red.png', Buffer.from(url.split(',')[1],'base64'));
console.log('wrote /downloads/blob_red.png');
await browser.close(); server.close();
