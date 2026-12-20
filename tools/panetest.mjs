import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8599,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,300)));
await page.goto('http://127.0.0.1:8599/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const r0=await page.evaluate((tt)=>{ window.NORENDER=true; window.renderAt(tt);
  const S=window.SCENE; const lit=window.LITMATS||[]; const gl=window.GLASSMATS||{};
  // one frame, every lit pane pure emissive red at strength ten: if red does not appear the pane
  // is not in the frame or something is drawn over it
  lit.forEach(m=>{ m.color.setHex(0xff0000); m.emissive.setHex(0xff0000); m.emissiveIntensity=10; m.map=null; m.needsUpdate=true; });
  Object.values(gl).forEach(m=>{ m.color.setHex(0x00ff00); m.emissive.setHex(0x00ff00); m.emissiveIntensity=6; m.needsUpdate=true; });
  S.renderer.render(S.scene,S.cam);
  return {litCount:lit.length, darkCount:Object.keys(gl).length};
},T);
console.log('PANES '+JSON.stringify(r0));
const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
writePng('/downloads/panetest.png',Buffer.from(r.s,'base64'),r.w,r.h,true); console.log('shot');
await browser.close(); server.close();
