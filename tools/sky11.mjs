import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8592,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await page.goto('http://127.0.0.1:8592/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const shoot=async(f,fn,arg)=>{ await page.evaluate(fn,arg);
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng(f,Buffer.from(r.s,'base64'),r.w,r.h,true); console.log('shot',f); };
await page.evaluate(async(tt)=>{ const THREE=await import('three'); window.__T=THREE; window.NORENDER=true; window.renderAt(tt); },T);
// 1: magenta background, fog off - if the upper frame turns magenta, the background is what we see
await shoot('/downloads/sky11_nofog.png',()=>{ const S=window.SCENE,TH=window.__T;
  S.scene.fog=null; S.scene.background=new TH.Color(0xff00ff); S.scene.backgroundIntensity=1.0;
  S.renderer.render(S.scene,S.cam); },{});
// 2: same, but camera tilted up 30 degrees - does anything besides the background fill the sky?
await shoot('/downloads/sky11_up.png',()=>{ const S=window.SCENE,TH=window.__T;
  S.cam.rotation.x = S.cam.rotation.x + 0.5; S.cam.updateMatrixWorld(true);
  S.renderer.render(S.scene,S.cam); },{});
await browser.close(); server.close();
