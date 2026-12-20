import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8629,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8629/films/the-tide-mark/scene.html?scale=0.5',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:180000});
const out=await page.evaluate(()=>{
  const {THREE,scene,camera}=window.SCENE;
  const opts={t:18,light:'night',camZ:1.4,camY:1.15,fov:34,lookY:1.05};
  window.SHOT(opts);
  const W=270,H=480;   // quarter of 1080x1920 -> the guard's buffer
  const rt=new THREE.WebGLRenderTarget(W,H); rt.texture.colorSpace=THREE.NoColorSpace;
  const ids=[]; const saved=[]; let i=1;
  scene.traverseVisible(o=>{ if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return; if(i>65024)return;
    const parts=[]; for(let p=o;p&&p!==scene;p=p.parent){const idx=p.parent?p.parent.children.indexOf(p):0; parts.unshift(p.name||`${p.type}[${idx}]`);}
    ids[i]=parts.join('/'); saved.push([o,o.material]);
    o.material=new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB((i%255)/255,Math.floor(i/255)/255,0),fog:false,toneMapped:false}); i++; });
  const bg=scene.background; scene.background=null;
  rendererSet(rt);
  function rendererSet(t){ window.SCENE.renderer.setRenderTarget(t); }
  window.SCENE.renderer.setClearColor(0x000000,1); window.SCENE.renderer.clear();
  window.SCENE.renderer.render(scene,camera);
  const buf=new Uint8Array(W*H*4);
  window.SCENE.renderer.readRenderTargetPixels(rt,0,0,W,H,buf);
  window.SCENE.renderer.setRenderTarget(null); scene.background=bg;
  for(const [o,m] of saved){o.material.dispose();o.material=m;}
  // the wedge in the 540x960 preview is around x 0-60, y 810-845 -> in the 270x480 id buffer: x 0-15, y 405-423
  const seen={};
  for(let y=400;y<430;y++) for(let x=0;x<20;x++){
    const p=(y*W+x)*4; const id=buf[p]+buf[p+1]*255; const k=ids[id]||'(none)';
    seen[k]=(seen[k]||0)+1;
  }
  return {seen, sample:Array.from({length:6},(_,k)=>{const x=k*3,y=415;const p=(y*W+x)*4;return ids[buf[p]+buf[p+1]*255]||'(none)';})};
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
