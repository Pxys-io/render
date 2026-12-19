// Vertical profile of each actor's torso mesh: max x/z extent per height band, so we can see
// where the shoulders end and whether the top of the mesh is a narrow neck stub or a collar.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8103,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8103/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  const res=[];
  S.qhCast.forEach((a,i)=>{
    const g=a.group; g.updateMatrixWorld(true);
    const toModel=g.matrixWorld.clone().invert();
    const box=new THREE.Box3().setFromObject(g);
    res.push({actor:i, figure:[+box.min.y.toFixed(3),+box.max.y.toFixed(3)]});
    for(const nm of ['UpperTorso','LowerTorso']){
      const m=g.getObjectByName(nm); if(!m) continue;
      const p=m.geometry.attributes.position;
      const v=new THREE.Vector3();
      const pts=[];
      for(let k=0;k<p.count;k++){ v.fromBufferAttribute(p,k).applyMatrix4(toModel.clone().multiply(m.matrixWorld)); pts.push([v.x,v.y,v.z]); }
      const ys=pts.map(q=>q[1]); const y0=Math.min(...ys), y1=Math.max(...ys);
      const cx=pts.reduce((s,q)=>s+q[0],0)/pts.length, cz=pts.reduce((s,q)=>s+q[2],0)/pts.length;
      const bands=12, prof=[];
      for(let b=0;b<bands;b++){
        const lo=y0+(y1-y0)*b/bands, hi=y0+(y1-y0)*(b+1)/bands;
        const inb=pts.filter(q=>q[1]>=lo&&q[1]<=hi);
        if(!inb.length){ prof.push('--'); continue; }
        const rx=Math.max(...inb.map(q=>Math.abs(q[0]-cx)));
        const rz=Math.max(...inb.map(q=>Math.abs(q[2]-cz)));
        prof.push(rx.toFixed(3)+'/'+rz.toFixed(3)+'@'+((lo+hi)/2).toFixed(2));
      }
      res.push({actor:i,mesh:nm,y0:+y0.toFixed(3),y1:+y1.toFixed(3),prof});
    }
  });
  return res;
});
for(const r of out) console.log(JSON.stringify(r));
await browser.close(); server.close();
