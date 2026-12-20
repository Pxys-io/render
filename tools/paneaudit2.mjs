import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8596,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await page.goto('http://127.0.0.1:8596/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate((T)=>{
  window.NORENDER=true; window.renderAt(T);
  const S=window.SCENE, THREE=window.THREE; const cam=S.cam; cam.updateMatrixWorld(true);
  const lit=window.LITMATS||[];
  const litMeshes=[]; S.scene.traverse(o=>{ if(o.isMesh){ const ms=Array.isArray(o.material)?o.material:[o.material]; if(ms.some(m=>lit.includes(m))) litMeshes.push(o);} });
  const one=litMeshes[0]; const wp=new THREE.Vector3(); one.getWorldPosition(wp);
  let chain=[]; let p=one; while(p){ chain.push(p.type+(p.name?':'+p.name:'')+(p.position?'@'+p.position.toArray().map(v=>+v.toFixed(1)).join(','):'')); p=p.parent; }
  // nearest lit pane to the camera
  let best=1e9, bestP=null;
  litMeshes.forEach(m=>{ const w=new THREE.Vector3(); m.getWorldPosition(w); const d=w.distanceTo(cam.position); if(d<best){best=d;bestP=w.toArray().map(v=>+v.toFixed(1));} });
  const gl=Object.values(window.GLASSMATS||{});
  let nearGlass=1e9, nearGP=null;
  S.scene.traverse(o=>{ if(o.isMesh){ const ms=Array.isArray(o.material)?o.material:[o.material]; if(ms.some(m=>gl.includes(m))){ const w=new THREE.Vector3(); o.getWorldPosition(w); const d=w.distanceTo(cam.position); if(d<nearGlass){nearGlass=d;nearGP=w.toArray().map(v=>+v.toFixed(1));} } } });
  // does the scene have an environment map at all? a metalness-1 glass with no env renders black
  const env={hasEnv:!!S.scene.environment, envType:S.scene.environment?S.scene.environment.type:'none',
    glassIsMetal:gl.length?gl[0].metalness:null, glassEnvI:gl.length?gl[0].envMapIntensity:null,
    litEmissive:lit.length?lit[0].emissive.getHexString():null, litEI:lit.length?lit[0].emissiveIntensity:null};
  // paint every pane red at strength ten and count what actually lands on screen
  const paint=(arr,hex,ei)=>{arr.forEach(m=>{m.color.setHex(hex);m.emissive.setHex(hex);m.emissiveIntensity=ei;m.map=null;m.needsUpdate=true;});};
  paint(lit,0xff0000,1.2); paint(gl,0x00ff00,1.2);
  S.renderer.render(S.scene,S.cam);
  const g=S.renderer.getContext(); const w=g.drawingBufferWidth,h=g.drawingBufferHeight;
  const px=new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);
  let red=0,green=0;
  for(let i=0;i<px.length;i+=4){ const r=px[i],gg=px[i+1],b=px[i+2];
    if(r>gg+45&&r>b+45) red++; if(gg>r+45&&gg>b+45) green++; }
  return {cam:cam.position.toArray().map(v=>+v.toFixed(1)), litN:litMeshes.length,
    nearestLitDist:+best.toFixed(1), nearestLit:bestP, nearestGlassDist:+nearGlass.toFixed(1), nearestGlass:nearGP,
    env, redPixels:red, greenPixels:green, totalPx:w*h};
}, Number(process.argv[2]||146.9));
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
