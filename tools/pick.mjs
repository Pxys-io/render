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
const T=Number(process.argv[2]||'166.2');
const pts=(process.argv[3]||'980,900').split(';').map(s=>s.split(',').map(Number));
const out=await page.evaluate((tt,pts)=>{
  window.NORENDER=true; window.renderAt(tt);
  const S=window.SCENE, TH=window.THREE, cam=S.cam, W=1080,H=1920;
  cam.updateMatrixWorld(true); S.scene.updateMatrixWorld(true);
  const res=[];
  for(const [x,y] of pts){
    const ndc=new TH.Vector2((x/W)*2-1, -((y/H)*2-1));
    const ray=new TH.Raycaster(); ray.setFromCamera(ndc,cam);
    const hits=ray.intersectObject(S.scene,true).filter(h=>h.object.visible).slice(0,3);
    res.push({px:[x,y],hits:hits.map(h=>{
      const chain=[]; let o=h.object;
      for(let i=0;i<5&&o;i++){ chain.push(o.name||o.type); o=o.parent; }
      const wp=new TH.Vector3(); h.object.getWorldPosition(wp);
      return {name:h.object.name||h.object.type, chain:chain.join(' < '), dist:+h.distance.toFixed(2),
              geo:h.object.geometry&&h.object.geometry.type, world:[+wp.x.toFixed(2),+wp.y.toFixed(2),+wp.z.toFixed(2)],
              mat:h.object.material&&h.object.material.color?'#'+h.object.material.color.getHexString():null};
    })});
  }
  const cast=S.qhCast.map(a=>({cast:a.userData&&a.userData.cast,pos:[+a.group.position.x.toFixed(2),+a.group.position.z.toFixed(2)]}));
  const w=S.walker?[+S.walker.group.position.x.toFixed(2),+S.walker.group.position.z.toFixed(2)]:null;
  return {res,cast,walker:w,cam:[+cam.position.x.toFixed(2),+cam.position.y.toFixed(2),+cam.position.z.toFixed(2)]};
},T,pts);
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
