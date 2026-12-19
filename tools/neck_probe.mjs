// After the collar clamp and the neck: where does the torso mesh actually start and end, and how
// big is the neck that was added? Model-space numbers, not guesses from the frame.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8104,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8104/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  const res=[];
  [0,1,2].forEach(i=>{
    const g=S.qhCast[i].group; g.updateMatrixWorld(true);
    const toModel=g.matrixWorld.clone().invert();
    const r={actor:i};
    for(const nm of ['UpperTorso','NeckMesh','Neck','Head']){
      const m=g.getObjectByName(nm); if(!m){ r[nm]='missing'; continue; }
      m.geometry.computeBoundingBox();
      const b=m.geometry.boundingBox.clone().applyMatrix4(toModel.clone().multiply(m.matrixWorld));
      r[nm]={vis:m.visible,y:[+b.min.y.toFixed(3),+b.max.y.toFixed(3)],x:[+b.min.x.toFixed(3),+b.max.x.toFixed(3)]};
    }
    // how many torso vertices sit exactly on one plane (a clamp signature)
    const tm=g.getObjectByName('UpperTorso');
    const p=tm.geometry.attributes.position, m2l=toModel.clone().multiply(tm.matrixWorld);
    const v=new THREE.Vector3(); const ys={};
    for(let k=0;k<p.count;k++){ v.fromBufferAttribute(p,k).applyMatrix4(m2l); const y=+v.y.toFixed(3); ys[y]=(ys[y]||0)+1; }
    const top=Object.entries(ys).sort((a,b)=>b[1]-a[1]).slice(0,3);
    r.flatRows=top;
    res.push(r);
  });
  return res;
});
for(const r of out) console.log(JSON.stringify(r));
await browser.close(); server.close();
