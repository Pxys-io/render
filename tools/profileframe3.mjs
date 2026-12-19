import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8133,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8133/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const r=await page.evaluate(async tt=>{ try{
  const S=window.SCENE, T=S.THREE, R=S.renderer, o={};
  window.renderAt(tt);
  // A: toBlob png (native encode)
  let a=performance.now();
  const blob=await new Promise(res=>S.renderer.domElement.toBlob(res,'image/png'));
  o.toBlobPng=+(performance.now()-a).toFixed(0); o.blobKB=Math.round(blob.size/1024);
  // B: render target + readRenderTargetPixels
  const rt=new T.WebGLRenderTarget(1080,1920,{type:T.UnsignedByteType});
  a=performance.now(); R.setRenderTarget(rt); R.render(S.scene,S.cam); R.setRenderTarget(null); o.rtDraw=+(performance.now()-a).toFixed(0);
  const px=new Uint8Array(1080*1920*4);
  a=performance.now(); R.readRenderTargetPixels(rt,0,0,1080,1920,px); o.rtRead=+(performance.now()-a).toFixed(0);
  a=performance.now(); let s=''; const CH=0x8000; for(let i=0;i<px.length;i+=CH) s+=String.fromCharCode.apply(null,px.subarray(i,i+CH)); o.b64=+(performance.now()-a).toFixed(0);
  rt.dispose();
  return o;
}catch(err){return {err:String(err)};}}, 20.0);
console.log('alt', JSON.stringify(r));
await browser.close(); server.close();
