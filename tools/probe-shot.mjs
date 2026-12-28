import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wav':'audio/wav','.mp3':'audio/mpeg','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8664,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8664/films/the-fog/index.html',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.READY===true',{timeout:120000});
const T=Number(process.argv[2]||5.67);
const out=await page.evaluate((t)=>{
  const S=window.SCENE,T3=S.THREE,c=S.cam;
  window.renderAt(t);
  const r={t, cam:[+c.position.x.toFixed(2),+c.position.y.toFixed(2),+c.position.z.toFixed(2)], fov:c.fov, near:c.near, far:c.far};
  const W=window.FOGWALL;
  if(W){ const m=W.matrixWorld.elements; r.wall={pos:[+m[12].toFixed(2),+m[13].toFixed(2),+m[14].toFixed(2)], visible:W.visible, scale:[W.scale.x,W.scale.y,W.scale.z]}; }
  const rc=new T3.Raycaster();
  r.grid=[];
  for (const [gx,gy] of [[-0.6,0.6],[0,0.6],[0.6,0.6],[-0.6,0],[0,0],[0.6,0],[-0.6,-0.6],[0,-0.6],[0.6,-0.6]]) {
    rc.setFromCamera(new T3.Vector2(gx,gy), c);
    const h=rc.intersectObjects(S.scene.children, true)[0];
    r.grid.push(h ? (h.object.name||h.object.type)+'@'+h.distance.toFixed(1) : 'none');
  }
  rc.setFromCamera(new T3.Vector2(0,0), c);
  const hits=rc.intersectObjects(S.scene.children, true).slice(0,4).map(h=>{
    const o=h.object; const chain=[]; let q=o; while(q&&chain.length<5){chain.push(q.name||q.type);q=q.parent;}
    const m=o.material||{};
    return {name:o.name||o.type, d:+h.distance.toFixed(2), chain:chain.join('<'),
      geom:o.geometry&&o.geometry.type, color:m.color?('#'+m.color.getHexString()):null,
      transparent:m.transparent, opacity:m.opacity, map:!!m.map,
      pos:[+o.position.x.toFixed(2),+o.position.y.toFixed(2),+o.position.z.toFixed(2)],
      scale:[+o.scale.x.toFixed(2),+o.scale.y.toFixed(2),+o.scale.z.toFixed(2)]};});
  r.center=hits;
  r.sceneFog = S.scene.fog ? {type:S.scene.fog.type||'?', density:S.scene.fog.density} : null;
  return r;
}, T);
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
