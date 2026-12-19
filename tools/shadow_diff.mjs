// Does the cast itself change the paving? Render the shot, then render it with the actors
// hidden, and count pixels that changed. If the count is ~0 the cast lays no shadow at all
// and the contact blob is the only thing on the ground.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8111,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8111/index.html?scale=0.5&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||30.54);
const shot=async hide=>page.evaluate(async (t,hide)=>{
  const S=window.SCENE;
  window.renderAt(t);
  if(hide){
    S.qhCast.forEach(a=>{ a.group.visible=false; });
    if(S.crowd) S.crowd.forEach(c=>{ c.group.visible=false; });
    S.renderer.render(S.scene,S.cam);
  }
  const c=document.querySelector('canvas');
  return c.toDataURL('image/png');
},T,hide);
const a=await shot(false), b=await shot(true);
const toBuf=u=>Buffer.from(u.split(',')[1],'base64');
fs.writeFileSync('/tmp/sd_a.png',toBuf(a)); fs.writeFileSync('/tmp/sd_b.png',toBuf(b));
const info=await page.evaluate(()=>{
  const S=window.SCENE, THREE=S.THREE;
  let L=null; S.scene.traverse(o=>{ if(o.isLight&&o.castShadow) L=o; });
  const g=S.qhCast.find(a=>a.group.visible)?.group;
  const p=g?g.getWorldPosition(new THREE.Vector3()):null;
  const lp=L.position.clone(), lt=L.target.position.clone();
  const dir=lt.clone().sub(lp).normalize();
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),dir).normalize();
  const up=new THREE.Vector3().crossVectors(dir,right).normalize();
  const rel=p?p.clone().sub(lt):null;
  return {light:[lp.x,lp.y,lp.z].map(v=>+v.toFixed(1)), target:[lt.x,lt.y,lt.z].map(v=>+v.toFixed(1)),
    actor:p?[p.x,p.y,p.z].map(v=>+v.toFixed(2)):null,
    inLightSpace: rel?[rel.dot(right),rel.dot(up)].map(v=>+v.toFixed(1)):null,
    box:[L.shadow.camera.left,L.shadow.camera.right,L.shadow.camera.top,L.shadow.camera.bottom],
    mapSize:L.shadow.mapSize.width, intensity:+L.intensity.toFixed(2)};
});
console.log(JSON.stringify(info));
await browser.close(); server.close();
