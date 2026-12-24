import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8664,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:216,height:384});
page.on('pageerror',e=>console.log('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8664/films/the-seventh-boat/index.html?scale=0.2',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.READY===true',{timeout:120000});
const out=await page.evaluate(()=>{
  const res=[];
  const figs=[];
  window.SCENE.scene.traverse(o=>{ if(o.isGroup && o.children.length>3 && o.position.y<3 && o.position.y>0.5){ figs.push([+o.position.x.toFixed(2),+o.position.y.toFixed(2),+o.position.z.toFixed(2), o.name||'g']); } });
  for (const t of [1, 20, 60, 100, 130]) {
    try { const r=window.renderAt(t); res.push({t, ok:true, rig:r}); }
    catch(e){ res.push({t, ok:false, err:String(e && e.message || e)}); }
  }
  const S=window.SCENE;
  return { figs: figs.slice(0,12), res, rigs:S.RIGS.length, names:S.RIGS.map(r=>r.name) };
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
