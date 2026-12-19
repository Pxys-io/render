import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8132,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8132/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const t=20.0;
// 1. warm + in-page readPixels timing
const r=await page.evaluate(tt=>{ try{
  const S=window.SCENE, g=S.renderer.getContext(), o={};
  let a=performance.now(); window.renderAt(tt); o.render=+(performance.now()-a).toFixed(0);
  a=performance.now(); window.renderAt(tt+0.1); o.render2=+(performance.now()-a).toFixed(0);
  const w=g.drawingBufferWidth,h=g.drawingBufferHeight, px=new Uint8Array(w*h*4);
  a=performance.now(); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px); o.readPixels=+(performance.now()-a).toFixed(0);
  a=performance.now(); let s=''; const CH=0x8000;
  for(let i=0;i<px.length;i+=CH) s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));
  o.b64=+(performance.now()-a).toFixed(0); o.bytes=px.length;
  a=performance.now(); const blob=new Blob([px],{type:'image/png'}); o.blob=+(performance.now()-a).toFixed(0);
  return o;
}catch(err){return {err:String(err)};}}, t);
console.log('readback', JSON.stringify(r));
// 2. transfer the raw bytes out of the page and time the round trip
const t0=Date.now();
const b64=await page.evaluate(tt=>{ const S=window.SCENE, g=S.renderer.getContext();
  window.renderAt(tt); const w=g.drawingBufferWidth,h=g.drawingBufferHeight, px=new Uint8Array(w*h*4);
  g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px); let s=''; const CH=0x8000;
  for(let i=0;i<px.length;i+=CH) s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));
  return btoa(s); }, t);
console.log('roundtrip_ms', Date.now()-t0, 'b64_kb', Math.round(b64.length/1024));
await browser.close(); server.close();
