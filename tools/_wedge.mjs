import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8627,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8627/films/the-tide-mark/scene.html?scale=0.5',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:180000});
const out=await page.evaluate(()=>{
  const {THREE,scene,camera,wall}=window.SCENE;
  window.SHOT({t:18,light:'night',camZ:1.4,camY:1.15,fov:34,lookY:1.05});
  const band=wall.band;
  const res={marks:band.marks.length, near:[]};
  const v=new THREE.Vector3();
  for (const m of band.marks) {
    v.set(m.xMetres, m.yMetres, m.z).applyMatrix4(band.group.matrixWorld).project(camera);
    const px=(v.x*0.5+0.5)*540, py=(1-(v.y*0.5+0.5))*960;
    // the wedge is at about x 0-60, y 820-840 in this 540x960 frame
    const d=Math.hypot(px-20, py-830);
    res.near.push({d:Math.round(d), px:Math.round(px), py:Math.round(py),
      len:+m.lengthM.toFixed(3), th:+m.thicknessM.toFixed(3), ang:+m.angleDeg.toFixed(1), coat:m.coat,
      x:+m.xMetres.toFixed(3), y:+m.yMetres.toFixed(3), z:+m.z.toFixed(4)});
  }
  res.near.sort((a,b)=>a.d-b.d);
  res.near=res.near.slice(0,6);
  return res;
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
