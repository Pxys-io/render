import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8341,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8341/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
for(const e of [60,80]){
  await page.evaluate(({tt,e})=>{const S=window.SCENE,T3=S.THREE;
    let k=null;S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
    const d0=k.position.clone().sub(k.target.position).normalize(); const az=Math.atan2(d0.x,d0.z); const er=e*Math.PI/180;
    const dir=new T3.Vector3(Math.sin(az)*Math.cos(er),Math.sin(er),Math.cos(az)*Math.cos(er)).normalize();
    k.position.copy(k.target.position).add(dir.multiplyScalar(60)); k.updateMatrixWorld(true);
    window.renderAt(tt);},{tt:T,e});
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng(`/downloads/elev${e}.png`,Buffer.from(r.s,'base64'),r.w,r.h,true);
  console.log('done',e);
}
await browser.close(); server.close();
