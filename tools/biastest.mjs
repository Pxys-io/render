import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8156,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8156/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const grab=async(f)=>{ const s=await page.evaluate(()=>{ const g=window.SCENE.renderer.getContext(); const w=g.drawingBufferWidth,h=g.drawingBufferHeight; const px=new Uint8Array(w*h*4);
  g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px); let t=''; const CH=0x8000; for(let i=0;i<px.length;i+=CH) t+=String.fromCharCode.apply(null,px.subarray(i,i+CH)); return {s:btoa(t),w,h}; });
  writePng(f, Buffer.from(s.s,'base64'), s.w, s.h, true); };
await page.evaluate(()=>{ window.SCENE.city.visible=false; });
const variants=[['base',null],['bias0',[0,0]],['biasNeg',[-0.004,0.0]]];
for(const [name,set] of variants){
  await page.evaluate(([tt,b])=>{ const S=window.SCENE; let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
    if(b){ k.shadow.bias=b[0]; k.shadow.normalBias=b[1]; }
    S.scene.traverse(o=>{ if(o.isMesh&&o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true); } });
    window.renderAt(tt);
  },[T,set]);
  await grab('/downloads/bias_'+name+'.png');
}
await browser.close(); server.close();
