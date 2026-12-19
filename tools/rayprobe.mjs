import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8123,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8123/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate((pts)=>{
  const S=window.SCENE, T=S.THREE;
  window.renderAt(146.9);
  const cam=S.cam; cam.updateMatrixWorld(true);
  const rc=new T.Raycaster(); const res=[];
  for(const [px,py] of pts){
    rc.setFromCamera(new T.Vector2(px/1080*2-1, -(py/1920*2-1)), cam);
    const hits=rc.intersectObjects(S.scene.children,true).filter(h=>h.object.visible).slice(0,3);
    res.push({px,py,hits:hits.map(h=>({n:h.object.name||'(unnamed)',d:+h.distance.toFixed(2),c:'#'+((h.object.material&&h.object.material.color)?h.object.material.color.getHexString():'?'),x:+h.point.x.toFixed(2),y:+h.point.y.toFixed(2),z:+h.point.z.toFixed(2)}))});
  }
  return res;
},[[818,745],[826,750],[832,755],[824,738],[828,762],[900,750]]);
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
