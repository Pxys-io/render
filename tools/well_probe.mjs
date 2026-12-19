import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8116,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
await page.goto('http://127.0.0.1:8116/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const r=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  window.renderAt(10.0);
  const hits=[];
  S.scene.traverse(o=>{
    const n=(o.name||'').toLowerCase();
    if((n.includes('well')||n.includes('parapet')) && o.isObject3D){
      const bb=new THREE.Box3().setFromObject(o);
      if(isFinite(bb.min.x)) hits.push({name:o.name, min:[+bb.min.x.toFixed(1),+bb.min.y.toFixed(1),+bb.min.z.toFixed(1)], max:[+bb.max.x.toFixed(1),+bb.max.y.toFixed(1),+bb.max.z.toFixed(1)]});
    }
  });
  const vis=S.crowd.filter(c=>(c.group||c).visible);
  const bb=new THREE.Box3(); for(const c of vis){const g=c.group||c; g.updateWorldMatrix(true,true); bb.expandByObject(g);}
  return {wells:hits.slice(0,6), crowd:[+bb.min.x.toFixed(1),+bb.min.y.toFixed(1),+bb.min.z.toFixed(1),+bb.max.x.toFixed(1),+bb.max.z.toFixed(1)]};
});
console.log(JSON.stringify(r,null,1));
await browser.close(); server.close();
