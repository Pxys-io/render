import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8134,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8134/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const r=await page.evaluate(tt=>{ try{
  const S=window.SCENE, T=S.THREE, R=S.renderer, g=R.getContext(), o={};
  window.renderAt(tt);
  const small=new Uint8Array(64*64*4);
  let a=performance.now(); g.readPixels(0,0,64,64,g.RGBA,g.UNSIGNED_BYTE,small); o.default64=+(performance.now()-a).toFixed(0);
  for(const [w,h] of [[270,480],[540,960],[1080,1920]]){
    const rt=new T.WebGLRenderTarget(w,h,{type:T.UnsignedByteType});
    R.setRenderTarget(rt); R.render(S.scene,S.cam); R.setRenderTarget(null);
    const px=new Uint8Array(w*h*4);
    a=performance.now(); R.readRenderTargetPixels(rt,0,0,w,h,px); o['rt_'+w]=+(performance.now()-a).toFixed(0);
    rt.dispose();
  }
  // toDataURL at a smaller canvas size, to see if encode scales with pixels
  const c=S.renderer.domElement;
  a=performance.now(); c.toDataURL('image/png'); o.png1080=+(performance.now()-a).toFixed(0);
  return o;
}catch(err){return {err:String(err)};}}, 20.0);
console.log(JSON.stringify(r));
await browser.close(); server.close();
