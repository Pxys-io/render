import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8108,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8108/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const t=Number(process.argv[2]||169.6);
const rows=await page.evaluate((tt)=>{
  window.renderAt(tt);
  const S=window.SCENE, out=[];
  const actors=[];
  (S.qhCast||[]).forEach((a,i)=>actors.push(['qhCast'+i, a.group||a]));
  if(S.walker) actors.push(['walker', S.walker.group||S.walker]);
  if(S.crowd&&S.crowd.children) S.crowd.children.forEach((g,i)=>actors.push(['crowd'+i, g]));
  for(const [name,g] of actors){
    if(!g||!g.updateMatrixWorld) continue;
    g.updateMatrixWorld(true);
    g.traverse(o=>{
      if(!o.isMesh||!o.geometry||!/hair/i.test(o.name||'')) return;
      o.geometry.computeBoundingBox();
      const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      const c=b.getCenter(b.min.clone());
      out.push({actor:name, mesh:o.name, vis:o.visible,
        x:+c.x.toFixed(2), y:+c.y.toFixed(2), z:+c.z.toFixed(2),
        w:+(b.max.x-b.min.x).toFixed(2), h:+(b.max.y-b.min.y).toFixed(2), d:+(b.max.z-b.min.z).toFixed(2)});
    });
  }
  return out;
}, t);
console.log(rows.map(r=>`${r.actor}\t${r.mesh}\tvis=${r.vis}\t${r.w}x${r.h}x${r.d}\tat ${r.x},${r.y},${r.z}`).join('\n'));
await browser.close(); server.close();
