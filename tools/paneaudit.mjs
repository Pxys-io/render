import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8597,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await page.goto('http://127.0.0.1:8597/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate((T)=>{
  window.NORENDER=true; window.renderAt(T);
  const S=window.SCENE, THREE=window.THREE;
  const cam=S.cam; cam.updateMatrixWorld(true);
  const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const box=(m)=>{ m.updateMatrixWorld(true); const b=new THREE.Box3().setFromObject(m); return b; };
  const stats=(arr)=>{ let inF=0, pts=[]; arr.forEach(m=>{ const b=box(m); if(fr.intersectsBox(b)) inF++; if(pts.length<3) pts.push([+b.min.x.toFixed(1),+b.min.y.toFixed(1),+b.min.z.toFixed(1)]); });
    return {n:arr.length, inFrustum:inF, sample:pts}; };
  const lit=window.LITMATS||[];
  const litMeshes=[]; S.scene.traverse(o=>{ if(o.isMesh){ const ms=Array.isArray(o.material)?o.material:[o.material]; if(ms.some(m=>lit.includes(m))) litMeshes.push(o); } });
  const gl=Object.values(window.GLASSMATS||{});
  const glassMeshes=[]; S.scene.traverse(o=>{ if(o.isMesh){ const ms=Array.isArray(o.material)?o.material:[o.material]; if(ms.some(m=>gl.includes(m))) glassMeshes.push(o); } });
  // what is actually under a window pixel? march the frustum in a grid and collect what the glass-like hits are
  const rc=new THREE.Raycaster(); const seen={};
  for(let gx=-0.9;gx<=0.9;gx+=0.1) for(let gy=-0.9;gy<=0.9;gy+=0.1){
    rc.setFromCamera(new THREE.Vector2(gx,gy),cam);
    const hits=rc.intersectObjects(S.scene.children,true).filter(h=>h.object.visible);
    if(!hits.length) continue;
    const m=hits[0].object.material; const key=(m&&m.type)+'|'+(m&&m.color?m.color.getHexString():'')+'|e'+(m&&m.emissive?m.emissive.getHexString():'')+'|r'+(m&&m.roughness!==undefined?m.roughness.toFixed(2):'');
    seen[key]=(seen[key]||0)+1;
  }
  const top=Object.entries(seen).sort((a,b)=>b[1]-a[1]).slice(0,12);
  return {lit:stats(litMeshes), glass:stats(glassMeshes), topHits:top, camPos:cam.position.toArray().map(v=>+v.toFixed(1))};
}, Number(process.argv[2]||146.9));
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
