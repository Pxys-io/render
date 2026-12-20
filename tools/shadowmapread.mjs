import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8158,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8158/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const meta=await page.evaluate(tt=>{ const S=window.SCENE,T3=S.THREE; S.city.visible=false;
  let k=null; S.scene.traverse(o=>{ if(o.isDirectionalLight&&o.castShadow) k=o; });
  k.shadow.mapSize.set(1024,1024);
  if(k.shadow.map){ k.shadow.map.dispose(); k.shadow.map=null; }
  window.renderAt(tt);
  const g=S.renderer.getContext();
  // read the shadow target
  const rt=k.shadow.map; if(!rt) return {err:'no shadow map after render'};
  const sz=rt.width; const px=new Uint8Array(sz*sz*4);
  S.renderer.readRenderTargetPixels(rt,0,0,sz,sz,px);
  let lit=0, dark=0;
  for(let i=0;i<px.length;i+=4){ if(px[i]>250&&px[i+1]>250&&px[i+2]>250) lit++; else dark++; }
  window.__SMAP={px,sz};
  return {sz, lit, dark, frac:+((dark/(lit+dark))*100).toFixed(1)};
});
console.log(JSON.stringify(meta));
const png=await page.evaluate(()=>{ const s=window.__SMAP; let t=''; const CH=0x8000; for(let i=0;i<s.px.length;i+=CH) t+=String.fromCharCode.apply(null,s.px.subarray(i,i+CH)); return {s:btoa(t),sz:s.sz}; });
writePng('/downloads/shadowmap.png', Buffer.from(png.s,'base64'), png.sz, png.sz, true);
await browser.close(); server.close();
