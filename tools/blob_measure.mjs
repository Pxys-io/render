import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8131,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8131/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const grab=async(hide)=>page.evaluate((t,h)=>{
  const S=window.SCENE;
  window.renderAt(t);
  if(h){ S.scene.traverse(o=>{ if(o.userData&&o.userData.contactOnly) o.visible=false; }); }
  S.renderer.render(S.scene,S.cam);
  return S.renderer.domElement.toDataURL('image/png');
},2.27,hide);
const a=await grab(false), b=await grab(true);
fs.writeFileSync('/tmp/bm_a.png',Buffer.from(a.split(',')[1],'base64'));
fs.writeFileSync('/tmp/bm_b.png',Buffer.from(b.split(',')[1],'base64'));
const tex=await page.evaluate(()=>{
  const S=window.SCENE;
  let m=null; S.scene.traverse(o=>{ if(!m&&o.userData&&o.userData.contactOnly) m=o; });
  if(!m) return {none:true};
  const img=m.material.map&&m.material.map.image;
  let px=null;
  if(img){ const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
    const g=c.getContext('2d'); g.drawImage(img,0,0);
    px=Array.from(g.getImageData(64,64,1,1).data); }
  return {hasMap:!!m.material.map, size:img?[img.width,img.height]:null, centerPixel:px, op:m.material.opacity, vis:m.visible};
});
console.log(JSON.stringify(tex));
await browser.close(); server.close();
