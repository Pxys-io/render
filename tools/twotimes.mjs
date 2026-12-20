import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8261,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8261/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
for(const T of [20.5,146.9]){
  const stage=await page.evaluate(tt=>window.renderAt(tt),T);
  const info=await page.evaluate(()=>{const S=window.SCENE,T3=S.THREE;
    let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
    const c=S.cam.position;
    let figs=0,figCast=0; const camPos=S.cam.position;
    S.scene.traverse(o=>{ if(o.name==='AuxScene'){ let p=o,v=true; while(p){if(p.visible===false)v=false;p=p.parent;} if(!v)return; figs++; let cs=0,n=0; o.traverse(x=>{if(x.isMesh){n++;if(x.castShadow)cs++;}}); if(cs===n&&n>0)figCast++; }});
    const rt=k.shadow.map; let dark=-1; if(rt){const sz=rt.width,px=new Uint8Array(sz*sz*4);S.renderer.readRenderTargetPixels(rt,0,0,sz,sz,px);dark=0;for(let i=0;i<px.length;i+=4)if(px[i]<250||px[i+1]<250||px[i+2]<250)dark++;}
    return {shot:window.__lastShot||'', keyIntensity:k.intensity, keyCast:k.castShadow, mapSize:rt?rt.width:0, dark,
      camFinite:[isFinite(c.x),isFinite(c.y),isFinite(c.z)], camX:c.x, camZ:c.z,
      keyPosFinite:[isFinite(k.position.x),isFinite(k.position.z)], keyX:k.position.x, keyZ:k.position.z,
      figs, figCastAll:figCast};});
  console.log(T+' '+JSON.stringify(info));
}
await browser.close(); server.close();
