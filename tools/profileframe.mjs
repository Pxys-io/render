import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8131,r));
const args=['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];
const browser=await puppeteer.launch({headless:'new',args});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
const tLoad0=Date.now();
await page.goto('http://127.0.0.1:8131/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
console.log('load_s', ((Date.now()-tLoad0)/1000).toFixed(1));
const gl=await page.evaluate(()=>{ try{
  const S=window.SCENE, g=S.renderer.getContext();
  const e=g.getExtension('WEBGL_debug_renderer_info');
  return {vendor:e?g.getParameter(e.UNMASKED_VENDOR_WEBGL):'?', renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?',
    buf:[g.drawingBufferWidth,g.drawingBufferHeight], shadowOn:S.renderer.shadowMap.enabled,
    calls:S.renderer.info.render.calls, tris:S.renderer.info.render.triangles, pixelRatio:S.renderer.getPixelRatio()};
}catch(err){return {err:String(err)};}});
console.log('GL', JSON.stringify(gl));
for (const t of [20.0,20.0,60.0]) {
  const r=await page.evaluate(tt=>{ try{
    const S=window.SCENE, o={};
    let a=performance.now(); window.renderAt(tt); o.render=+(performance.now()-a).toFixed(0);
    a=performance.now(); const u=S.renderer.domElement.toDataURL('image/png'); o.png=+(performance.now()-a).toFixed(0); o.kb=Math.round(u.length/1365);
    return o;
  }catch(err){return {err:String(err)};}}, t);
  console.log('t',t,JSON.stringify(r));
}
const split=await page.evaluate(()=>{ try{
  const S=window.SCENE, o={};
  let a=performance.now(); S.renderer.render(S.scene,S.cam); o.draw1=+(performance.now()-a).toFixed(0);
  a=performance.now(); S.renderer.render(S.scene,S.cam); o.draw2=+(performance.now()-a).toFixed(0);
  S.renderer.shadowMap.enabled=false;
  a=performance.now(); S.renderer.render(S.scene,S.cam); o.drawNoShadow1=+(performance.now()-a).toFixed(0);
  a=performance.now(); S.renderer.render(S.scene,S.cam); o.drawNoShadow2=+(performance.now()-a).toFixed(0);
  return o;
}catch(err){return {err:String(err)};}});
console.log('split',JSON.stringify(split));
await browser.close(); server.close();
