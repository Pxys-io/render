import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8663,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:200,height:200});
await page.goto('http://127.0.0.1:8663/films/the-seventh-boat/index.html?glass=1',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.READY===true',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE,T3=S.THREE,sc=S.scene;
  const meshes=[]; sc.traverse(o=>{if(o.isMesh)meshes.push(o);});
  const cast=(from,to)=>{
    const rc=new T3.Raycaster(new T3.Vector3(...from), new T3.Vector3(...to).sub(new T3.Vector3(...from)).normalize(), 0.01, 30);
    return rc.intersectObjects(meshes,false).slice(0,3).map(h=>({n:h.object.name||h.object.type, y:+h.point.y.toFixed(2), d:+h.distance.toFixed(2)}));
  };
  const near=[];
  sc.traverse(o=>{ if(!o.isMesh) return;
    const b=new T3.Box3().setFromObject(o);
    if (b.min.z < 7.86 && b.max.z > 6.5 && b.min.y < 3.2 && b.max.y > 2.2 && b.max.x > 2.8)
      near.push({n:o.name||'Mesh', min:b.min.toArray().map(v=>+v.toFixed(2)), max:b.max.toArray().map(v=>+v.toFixed(2))});
  });
  return {
    nearWindowPlane: near.slice(0,12),
    belowSill: cast([2.4,2.2,3.3],[2.4,2.2,7.85]),
    leftOfWindow: cast([1.2,2.9,3.3],[1.2,2.9,7.85]),
    aboveWindow: cast([2.4,3.9,3.3],[2.4,3.9,7.85]),
    throughHole: cast([2.4,3.1,3.3],[2.4,3.1,7.85])
  };
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
