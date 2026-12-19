import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8142,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8142/index.html?scale=0.5&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
await page.evaluate(()=>{ const S=window.SCENE,T3=S.THREE; window.__sw=()=>{ window.__saved=[]; S.scene.traverse(x=>{ if(x.isMesh&&x.material&&x.material.isMeshStandardMaterial){ window.__saved.push([x,x.material]);
  x.material=new T3.MeshLambertMaterial({color:x.material.color.clone(),map:x.material.map||null,transparent:x.material.transparent,opacity:x.material.opacity,side:x.material.side}); }}); };
  window.__rs=()=>{ for(const [x,m] of window.__saved) x.material=m; }; });
const times=process.argv.slice(2).map(Number);
for(const t of times){
  const r=await page.evaluate(tt=>{ const S=window.SCENE,g=S.renderer.getContext();
    const w=g.drawingBufferWidth,h=g.drawingBufferHeight;
    window.renderAt(tt); const a=new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);
    window.__sw(); window.renderAt(tt); const b=new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);
    window.__rs();
    let sum=0,mx=0,big=0; for(let i=0;i<a.length;i+=4){ const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]); sum+=d; if(d>mx)mx=d; if(d>30)big++; }
    return {mean:+(sum/(a.length/4)/3).toFixed(1), max:mx, pct_gt10:+(100*big/(a.length/4)).toFixed(1)};
  }, t);
  console.log(t, JSON.stringify(r));
}
await browser.close(); server.close();
