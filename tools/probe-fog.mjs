import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wav':'audio/wav','.hdr':'application/octet-stream','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8662,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
await page.setViewport({width:1080,height:1920,deviceScaleFactor:1});
await page.goto('http://127.0.0.1:8662/films/the-fog/index.html',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.READY===true',{timeout:120000});
await new Promise(r=>setTimeout(r,1500));
const times = JSON.parse(process.argv[2] || '[15.4,64.2,85.6,105.7,109.5,112.4]');
const out=await page.evaluate((times)=>{
  const S=window.SCENE, T3=S.THREE, cam=S.cam;
  const res=[];
  for (const t of times){
    window.renderAt(t); window.updatePeople();
    const cands=[];
    S.scene.traverse(o=>{
      if(!o.isMesh && !o.isSkinnedMesh) return;
      let a=o, top=null; for(let i=0;i<6&&a;i++){ if(a.userData && (a.userData.cfg||a.userData.person)) {top=a;break;} a=a.parent; }
      if(!top) return;
      const bb=new T3.Box3().setFromObject(top); if(bb.isEmpty()) return;
      const pts=[]; for(const x of [bb.min.x,bb.max.x]) for(const y of [bb.min.y,bb.max.y]) for(const z of [bb.min.z,bb.max.z]) pts.push(new T3.Vector3(x,y,z).project(cam));
      const xs=pts.map(p=>p.x), ys=pts.map(p=>p.y);
      const h=(Math.max(...ys)-Math.min(...ys))/2*1920, w=(Math.max(...xs)-Math.min(...xs))/2*1080;
      const cx=(Math.max(...xs)+Math.min(...xs))/2, cy=(Math.max(...ys)+Math.min(...ys))/2;
      if (Math.abs(cx)<=1.2 && Math.abs(cy)<=1.2) cands.push({h:Math.round(h),w:Math.round(w),name:top.name||top.type, vis:top.visible});
    });
    cands.sort((a,b)=>b.h-a.h);
    res.push({t, top:cands.slice(0,3)});
  }
  return res;
}, times);
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
