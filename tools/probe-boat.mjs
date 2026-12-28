import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wav':'audio/wav','.mp3':'audio/mpeg','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8665,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8665/films/the-fog/index.html',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.READY===true',{timeout:120000});
const T=Number(process.argv[2]||5.67);
const out=await page.evaluate((t)=>{
  const S=window.SCENE,T3=S.THREE,c=S.cam;
  window.renderAt(t);
  const px=(v)=>{const p=v.clone().project(c);return [Math.round((p.x*0.5+0.5)*540),Math.round((1-(p.y*0.5+0.5))*960)];};
  const r={t, cam:[+c.position.x.toFixed(2),+c.position.y.toFixed(2),+c.position.z.toFixed(2)]};
  const fb=window.FOG_BOAT;
  if(fb){ const b=new T3.Box3().setFromObject(fb); const ctr=b.getCenter(new T3.Vector3());
    r.fogBoat={visible:fb.visible, pos:[+fb.position.x.toFixed(2),+fb.position.y.toFixed(2),+fb.position.z.toFixed(2)],
      ctr_px:px(ctr), min_px:px(b.min), max_px:px(b.max), size:[+(b.max.x-b.min.x).toFixed(2),+(b.max.y-b.min.y).toFixed(2)]}; }
  if(fb){ const b=new T3.Box3().setFromObject(fb);
    r.boatBox={min:[+b.min.x.toFixed(2),+b.min.y.toFixed(2),+b.min.z.toFixed(2)], max:[+b.max.x.toFixed(2),+b.max.y.toFixed(2),+b.max.z.toFixed(2)]}; }
  const cr=window.FOG_CREW;
  if(cr){ const g=cr.group; g.updateMatrixWorld(true); const head=g.localToWorld(new T3.Vector3(0,1.72,0));
    r.crew={visible:g.visible, foot_px:px(new T3.Vector3().setFromMatrixPosition(g.matrixWorld)), head_px:px(head)}; }
  r.ship = window.SCENE.scene.getObjectByName('ship') ? 'named ship' : 'no ship object';
  const ships=[]; S.scene.traverse(o=>{ if(o.name&&/^ship_pinnace/.test(o.name)&&o.parent&&o.parent===S.scene) ships.push(o.name); });
  r.topLevelShips=ships.slice(0,5);
  return r;
}, T);
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
