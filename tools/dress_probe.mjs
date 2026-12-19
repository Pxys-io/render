// Dump the mother's mesh inventory: name, vertex/triangle count, shading flags, and the
// model-space boxes the neck fitting depends on (torso top vs head bottom).
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8102,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8102/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  const who=window.QHWHO||['boy','mother','father'];
  const rows=[];
  S.qhCast.forEach((a,i)=>{
    const g=a.group;
    g.updateMatrixWorld(true);
    const toModel=g.matrixWorld.clone().invert();
    g.traverse(o=>{
      if(!o.isMesh||!o.geometry) return;
      const gg=o.geometry;
      const pos=gg.attributes.position?gg.attributes.position.count:0;
      const idx=gg.index?gg.index.count:0;
      const nm=(o.name||'');
      if(!/torso|skirt|dress|coat|jacket|shirt|apron|head|neck|collar|cap|crown|band|brim/i.test(nm)) return;
      gg.computeBoundingBox();
      const b=gg.boundingBox.clone().applyMatrix4(toModel.clone().multiply(o.matrixWorld));
      rows.push({actor:i,nm,vis:o.visible,pos,idx,tris:Math.round((idx||pos)/3),
        flat:!!(o.material&&o.material.flatShading), mat:(o.material&&o.material.type)||'',
        col:(o.material&&o.material.color)?('#'+o.material.color.getHexString()):'',
        ymin:+b.min.y.toFixed(3), ymax:+b.max.y.toFixed(3),
        w:+(b.max.x-b.min.x).toFixed(3), d:+(b.max.z-b.min.z).toFixed(3)});
    });
  });
  return rows;
});
for(const r of out) console.log(JSON.stringify(r));
await browser.close(); server.close();
